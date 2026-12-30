import { createHash, timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyHotmartPurchase } from "@/lib/hotmart/verificar-compra";
import { verifyHotmartLifecycle } from "@/lib/hotmart/verificar-ciclo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 512 * 1024;

type EventRow = {
  id: string;
  event: string;
  hotmart_event_kind: string | null;
};

function reply(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function equalSecret(received: string, expected: string): boolean {
  const a = createHash("sha256").update(received).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

class InvalidBody extends Error {
  constructor(public readonly status: 400 | 413) {
    super("invalid_body");
  }
}

async function readNotification(request: NextRequest): Promise<Record<string, unknown>> {
  const size = request.headers.get("content-length");
  if (size && Number(size) > MAX_BODY_BYTES) throw new InvalidBody(413);

  const reader = request.body?.getReader();
  if (!reader) throw new InvalidBody(400);

  const decoder = new TextDecoder("utf-8", { fatal: true });
  let total = 0;
  let raw = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        throw new InvalidBody(413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new InvalidBody(400);
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof InvalidBody) throw error;
    throw new InvalidBody(400);
  } finally {
    reader.releaseLock();
  }
}

// Una notificacion guardada no equivale a una compra aprobada.
// Estos resultados requieren reintento o seguimiento del servidor, no acceso.
const RETRYABLE = new Set([
  "server_not_configured",
  "event_read_failed",
  "invalid_sales_response",
  "sale_not_confirmed",
  "invalid_subscription_response",
  "subscription_not_confirmed",
  "verification_storage_failed",
  "verification_temporarily_unavailable",
]);

// El procesador de ciclo solo actua sobre eventos identificados o
// cancelaciones de suscripcion que el motor SQL vuelve a validar.
const LIFECYCLE_EVENTS = new Set([
  "PURCHASE_APPROVED",
  "PURCHASE_COMPLETE",
  "PURCHASE_CANCELED",
  "PURCHASE_REFUNDED",
  "PURCHASE_CHARGEBACK",
  "PURCHASE_PROTEST",
  "PURCHASE_DELAYED",
  "PURCHASE_EXPIRED",
  "PURCHASE_BILLET_PRINTED",
  "SUBSCRIPTION_CANCELLATION",
]);

// Codigos de resultado conocidos. Una revision no equivale a una
// renovacion ni a un cambio de permisos.
const CYCLE_OUTCOMES = new Set([
  "renewed",
  "current_payment_suspended",
  "cancellation_recorded_paid_period_preserved",
  "overdue_recorded_paid_period_preserved",
  "expired_charge_recorded_paid_period_preserved",
  "awaiting_payment_recorded",
  "transaction_already_registered",
  "already_processed",
  "existing_restriction_preserved",
  "administrative_review_required",
  "plan_change_review_required",
  "period_review_required",
  "payment_review_required",
  "previous_transaction_review",
  "refund_request_review_required",
  "review_required",
]);

const REVIEW_OUTCOMES = new Set([
  "administrative_review_required",
  "plan_change_review_required",
  "period_review_required",
  "payment_review_required",
  "previous_transaction_review",
  "refund_request_review_required",
  "review_required",
]);

export async function POST(request: NextRequest) {
  const expectedHottok = process.env.HOTMART_HOTTOK;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!expectedHottok || !supabaseUrl || !supabaseSecretKey) {
    return reply({ error: "Servicio no configurado" }, 503);
  }

  // Verificar el HOTTOK antes de leer el cuerpo o consultar la base de datos.
  const receivedHottok = request.headers.get("x-hotmart-hottok");
  if (!receivedHottok || !equalSecret(receivedHottok, expectedHottok)) {
    return reply({ error: "Notificacion no autorizada" }, 401);
  }

  let notification: Record<string, unknown>;
  try {
    notification = await readNotification(request);
  } catch (error) {
    const status = error instanceof InvalidBody ? error.status : 400;
    return reply({ error: status === 413 ? "Notificacion demasiado grande" : "JSON invalido" }, status);
  }

  const eventId = notification.id;
  const eventName = notification.event;
  if (
    typeof eventId !== "string" || !eventId.trim() || eventId.length > 200 ||
    eventId !== eventId.trim() ||
    typeof eventName !== "string" || !/^[A-Z][A-Z0-9_]{0,119}$/.test(eventName)
  ) {
    return reply({ error: "Identificador o evento no valido" }, 400);
  }

  try {
    const supabaseAdmin = createClient(supabaseUrl, supabaseSecretKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    // La base conserva el evento original y aplica su clasificador protegido.
    // Nunca se toma la clasificacion de un campo enviado por el remitente.
    const inserted = await supabaseAdmin
      .from("payment_events")
      .insert({
        provider: "hotmart",
        event_id: eventId,
        event: eventName,
        payload: notification,
      })
      .select("id,event,hotmart_event_kind")
      .single();

    let stored: EventRow;
    let duplicate = false;

    if (inserted.error) {
      if (inserted.error.code !== "23505") {
        return reply({ error: "No se pudo registrar la notificacion" }, 503);
      }
      // Si Hotmart reenvia el evento, se recupera exactamente la fila
      // original. No se reemplazan datos ni se crean otras transacciones.
      const existing = await supabaseAdmin
        .from("payment_events")
        .select("id,event,hotmart_event_kind")
        .eq("provider", "hotmart")
        .eq("event_id", eventId)
        .maybeSingle();
      if (existing.error || !existing.data) {
        return reply({ error: "No se pudo recuperar la notificacion" }, 503);
      }
      if (existing.data.event !== eventName) {
        return reply({ error: "Identificador en conflicto" }, 409);
      }
      stored = existing.data as EventRow;
      duplicate = true;
    } else {
      if (!inserted.data) {
        return reply({ error: "No se pudo confirmar el registro" }, 503);
      }
      stored = inserted.data as EventRow;
    }

    // No procesar pruebas como pagos reales. Los eventos desconocidos
    // (incluidos cambios de plan o fecha sin pago) quedan en el historial.
    const eligibleCycle =
      LIFECYCLE_EVENTS.has(stored.event) &&
      stored.hotmart_event_kind !== "test" &&
      (stored.hotmart_event_kind === "purchase_identified" ||
        (stored.event === "SUBSCRIPTION_CANCELLATION" &&
          stored.hotmart_event_kind === "review_required"));

    if (!eligibleCycle) {
      return reply({
        received: true,
        duplicate,
        verification: stored.hotmart_event_kind === "review_required"
          ? "review_required" : "not_applicable",
        membership_activated: false,
        membership_changed: false,
        message: "Notificacion registrada. Sin cambio de membresia.",
      });
    }

    // Primero verificar si ya existe un vinculo de suscripcion.
    // Nunca crear una segunda membresia con una renovacion.
    const lifecycle = await verifyHotmartLifecycle(stored.id);

    if (lifecycle.ok) {
      const outcome = CYCLE_OUTCOMES.has(lifecycle.code)
        ? lifecycle.code : "review_required";
      const changed = outcome === "renewed" ||
        outcome === "current_payment_suspended";
      return reply({
        received: true,
        duplicate,
        verification: REVIEW_OUTCOMES.has(outcome)
          ? "review_required" : "lifecycle_verified",
        lifecycle: outcome,
        membership_activated: false,
        membership_changed: changed,
        message: changed
          ? "Cambio de membresia verificado y registrado."
          : "Notificacion registrada sin nuevo cambio de membresia.",
      });
    }

    if (lifecycle.retryable) {
      console.warn("[Hotmart] Verificacion del ciclo pendiente:", lifecycle.code);
      return reply({
        received: true,
        duplicate,
        verification: "retry_required",
        membership_activated: false,
        message: "Notificacion guardada. Verificacion pendiente.",
      }, 503);
    }

    // Solamente una compra aprobada sin vinculo anterior puede llegar
    // al verificador inicial. Este exige recurrencia 1 y deja el pago
    // pendiente de reclamacion protegida, sin crear el negocio.
    const initialPurchase =
      lifecycle.code === "subscription_not_linked" &&
      stored.event === "PURCHASE_APPROVED" &&
      stored.hotmart_event_kind === "purchase_identified";

    if (!initialPurchase) {
      // Licencias vitalicias, pagos sin vinculo y casos ambiguos
      // permanecen intactos; el evento original no se pierde.
      console.warn("[Hotmart] Evento de ciclo para revision:", lifecycle.code);
      return reply({
        received: true,
        duplicate,
        verification: lifecycle.code === "protected_membership"
          ? "protected_membership" : "review_required",
        membership_activated: false,
        membership_changed: false,
        message: "Notificacion registrada sin cambio de membresia.",
      });
    }

    const verification = await verifyHotmartPurchase(stored.id);

    if (verification.ok && verification.code === "verified_pending_claim") {
      return reply({
        received: true,
        duplicate,
        verification: "verified_pending_claim",
        membership_activated: false,
        message: "Compra verificada. Pendiente de reclamacion protegida.",
      });
    }

    // El evento quedo guardado. Los codigos no contienen datos del comprador.
    // El reenvio puede reintentar la verificacion usando la misma fila.
    console.warn("[Hotmart] Verificacion pendiente:", verification.code);

    if (RETRYABLE.has(verification.code)) {
      return reply({
        received: true,
        duplicate,
        verification: "retry_required",
        membership_activated: false,
        message: "Notificacion guardada. Verificacion pendiente.",
      }, 503);
    }

    // La verificacion inicial rechaza las recurrencias y casos ambiguos.
    // No crea una membresia ni concede acceso.
    return reply({
      received: true,
      duplicate,
      verification: "review_required",
      membership_activated: false,
      message: "Notificacion registrada. Requiere revision.",
    });
  } catch {
    // No divulgar errores brutos, peticiones, credenciales ni datos personales.
    return reply({ error: "Servicio temporalmente no disponible" }, 503);
  }
}
