import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient as createBusinessClient } from "@/lib/supabase/server";
import { verifyHotmartPurchase } from "@/lib/hotmart/verificar-compra";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TRANSACTION = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,119}$/;
const MAX_BODY_BYTES = 8192;

type Dict = Record<string, unknown>;

function obj(value: unknown): Dict {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Dict : {};
}

function uuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function reply(body: Dict, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

function fail(code: string, status = 400) {
  return reply({ ok: false, code }, status);
}

function safeFailure(code: unknown) {
  switch (code) {
    case "not_enabled": return fail("not_enabled", 423);
    case "verified_email_required": return fail("verified_email_required", 403);
    case "purchase_unavailable": return fail("purchase_unavailable", 404);
    case "retry_later": return fail("retry_later", 429);
    case "business_information_required": return fail("business_information_required", 400);
    case "business_unavailable": return fail("business_unavailable", 409);
    case "verification_required": return fail("verification_required", 409);
    case "purchase_review_required": return fail("purchase_review_required", 409);
    case "subscription_already_linked": return fail("subscription_already_linked", 409);
    default: return fail("activation_unavailable", 503);
  }
}

async function readBody(request: Request): Promise<Dict | null> {
  const claimedLength = request.headers.get("content-length");
  if (claimedLength && Number(claimedLength) > MAX_BODY_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let raw = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return null;
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Dict : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

type ClaimArgs = {
  p_transaction_code: string;
  p_business_id: string | null;
  p_business_name: string | null;
  p_category_id: string | null;
  p_country_code: string | null;
  p_currency_code: string | null;
  p_time_zone: string | null;
};

function parseClaim(body: Dict): ClaimArgs | null {
  const transaction = body.transactionCode;
  if (typeof transaction !== "string" || !TRANSACTION.test(transaction)) return null;

  const businessId = body.businessId ?? null;
  if (businessId !== null && !uuid(businessId)) return null;

  // Activar un negocio pendiente propio no permite cambiar su identidad.
  // El motor SQL valida que el negocio y la membresia sean elegibles.
  if (businessId !== null) {
    return {
      p_transaction_code: transaction,
      p_business_id: businessId,
      p_business_name: null,
      p_category_id: null,
      p_country_code: null,
      p_currency_code: null,
      p_time_zone: null,
    };
  }

  // Para una compra ya reclamada no es necesario volver a pedir datos.
  // Para una compra nueva, el motor SQL exige todos los campos validos.
  const noDetails = ["businessName","categoryId","countryCode","currencyCode","timeZone"]
    .every(key => body[key] == null);
  if (noDetails) {
    return {
      p_transaction_code: transaction,
      p_business_id: null,
      p_business_name: null,
      p_category_id: null,
      p_country_code: null,
      p_currency_code: null,
      p_time_zone: null,
    };
  }

  const name = typeof body.businessName === "string" ? body.businessName.trim() : "";
  if (name.length < 2 || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)
    || !uuid(body.categoryId)
    || typeof body.countryCode !== "string" || !/^[A-Z]{2}$/.test(body.countryCode)
    || typeof body.currencyCode !== "string" || !/^[A-Z]{3}$/.test(body.currencyCode)
    || typeof body.timeZone !== "string" || body.timeZone.length < 1 || body.timeZone.length > 100
    || !/^[A-Za-z0-9_+\-/]+$/.test(body.timeZone)) {
    return null;
  }

  return {
    p_transaction_code: transaction,
    p_business_id: null,
    p_business_name: name,
    p_category_id: body.categoryId,
    p_country_code: body.countryCode,
    p_currency_code: body.currencyCode,
    p_time_zone: body.timeZone,
  };
}

export async function POST(request: Request) {
  // Proteccion de las peticiones autenticadas por cookie.
  // No aceptar activaciones desde paginas de terceros ni formularios externos.
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!origin || origin !== new URL(request.url).origin
    || (fetchSite !== null && fetchSite !== "same-origin")) {
    return fail("origin_not_allowed", 403);
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) {
    return fail("invalid_content_type", 415);
  }

  try {
    // Se usa la sesion del Panel Negocio, no la del Panel Maestro.
    const userClient = await createBusinessClient();
    const { data: auth, error: authError } = await userClient.auth.getUser();
    if (authError || !auth.user) return fail("sign_in_required", 401);
    if (!auth.user.email || !auth.user.email_confirmed_at) return fail("verified_email_required", 403);

    const body = await readBody(request);
    const args = body ? parseClaim(body) : null;
    if (!args) return fail("invalid_registration_data", 400);

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) return fail("activation_unavailable", 503);

    const admin = createAdminClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    // La identidad se obtiene del servidor, nunca de la solicitud del cliente.
    // Esta RPC comprueba el correo confirmado, el interruptor de lanzamiento
    // y la coincidencia de la compra; limita los reintentos por transaccion.
    const context = await admin.rpc("fp_hotmart_claim_context_v1", {
      p_actor: auth.user.id,
      p_transaction_code: args.p_transaction_code,
    });

    if (context.error) return fail("activation_unavailable", 503);
    const ctx = obj(context.data);
    if (ctx.ok !== true) return safeFailure(ctx.code);

    if (ctx.code === "refresh_required") {
      if (!uuid(ctx.source_event_id)) return fail("activation_unavailable", 503);

      // Revalidar la compra en Hotmart antes de enviar la solicitud al motor.
      // Un resultado ambiguo, reembolso o suscripcion inactiva no activa acceso.
      const verified = await verifyHotmartPurchase(ctx.source_event_id);
      if (!verified.ok || verified.code !== "verified_pending_claim") {
        const temporary = new Set([
          "server_not_configured", "event_read_failed", "invalid_sales_response",
          "sale_not_confirmed", "invalid_subscription_response", "subscription_not_confirmed",
          "verification_storage_failed", "verification_temporarily_unavailable",
        ]);
        return temporary.has(verified.code)
          ? fail("verification_temporarily_unavailable", 503)
          : fail("purchase_review_required", 409);
      }
    } else if (ctx.code !== "already_claimed") {
      return fail("activation_unavailable", 503);
    }

    // El motor ejecuta con el JWT real del comprador. No usar el cliente
    // administrativo para reclamar: la base vuelve a verificar auth.uid().
    const activation = await userClient.rpc("fp_hotmart_complete_registration_v1", args);
    if (activation.error) {
      if (activation.error.code === "23514") return fail("business_unavailable", 409);
      return fail("activation_unavailable", 503);
    }

    const result = obj(activation.data);
    if (result.ok !== true) return safeFailure(result.code);
    if ((result.code !== "activated" && result.code !== "already_activated")
      || !uuid(result.business_id)) {
      return fail("activation_unavailable", 503);
    }

    return reply({
      ok: true,
      code: result.code,
      business_id: result.business_id,
      redirect: "/panel",
    });
  } catch {
    // No retornar trazas, tokens, claves, correos o respuestas de Hotmart.
    return fail("activation_unavailable", 503);
  }
}
