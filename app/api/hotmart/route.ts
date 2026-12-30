import { createHash, timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyHotmartPurchase } from "@/lib/hotmart/verificar-compra";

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

    // Las pruebas y los demas eventos se registran sin conceder beneficios.
    // Solo una compra reconocida y aprobada llega a la API de verificacion.
    if (stored.event !== "PURCHASE_APPROVED" ||
        stored.hotmart_event_kind !== "purchase_identified") {
      return reply({
        received: true,
        duplicate,
        verification: "not_applicable",
        membership_activated: false,
        message: "Notificacion registrada. Sin activacion automatica.",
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

    // Rechazos de seguridad, renovaciones o casos ambiguos quedan registrados.
    // Este paso no modifica ni crea ninguna membresia, tampoco vitalicias.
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
