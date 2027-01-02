import "server-only";
import { timingSafeEqual } from "node:crypto";
import { runWebPushBatch } from "@/lib/web-push/processor";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.6.3.4
 * Ruta interna para el futuro programador Web Push.
 * POST autenticado exclusivamente con un secreto de servidor de 32 bytes.
 * Sin acceso por sesiones de usuario, cookies, GET o parametros URL.
 * No activa registro/envio ni instala un programador.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const SECRET_PATTERN = /^[a-f0-9]{64}$/;
const BEARER_PATTERN = /^Bearer ([a-f0-9]{64})$/;

const HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
};

function response(body: object, status: number): Response {
  return Response.json(body, { status, headers: HEADERS });
}

function authorized(request: Request): boolean {
  // Fallo cerrado fuera de produccion. Un preview no debe procesar
  // notificaciones del proyecto Supabase productivo.
  if (process.env.VERCEL_ENV !== "production") return false;

  // No reutilizar VAPID, credenciales Supabase ni secretos del comercio.
  // Este secreto se configura mas adelante, solo en Vercel Production
  // y en el almacen protegido del programador.
  const expected = process.env.FP_WEB_PUSH_WORKER_SECRET ?? "";
  if (!SECRET_PATTERN.test(expected)) return false;

  const match = BEARER_PATTERN.exec(request.headers.get("authorization") ?? "");
  if (!match) return false;

  const supplied = Buffer.from(match[1], "hex");
  const reference = Buffer.from(expected, "hex");
  try {
    // Ambos buffers tienen longitud fija. No comparar los secretos
    // como cadenas y no devolver pistas sobre su valor o configuracion.
    return timingSafeEqual(supplied, reference);
  } finally {
    supplied.fill(0);
    reference.fill(0);
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!authorized(request)) {
    return response({ ok: false, code: "unauthorized" }, 401);
  }

  // Sin llamadas desde una pagina web ni parametros de control externos.
  // El cuerpo de la solicitud no se usa, no se lee y no modifica
  // el lote, los destinatarios, los endpoints ni el contenido.
  if (request.headers.has("origin") || request.headers.has("sec-fetch-site") ||
      new URL(request.url).search !== "") {
    return response({ ok: false, code: "invalid_request" }, 400);
  }

  try {
    // La RPC claim revisa el interruptor de envio, y prepare vuelve
    // a revisar vigencia, sesion, destinatario y autorizacion.
    // No existe ninguna opcion para forzar el envio.
    const summary = await runWebPushBatch();

    // Proyeccion numerica explicita de resultados del servidor.
    // Nunca retornar IDs de trabajo, tokens de reserva, suscripciones,
    // endpoints, claves, mensajes ni cuerpo de respuesta del proveedor.
    return response({
      ok: summary.ok,
      enabled: summary.enabled,
      code: summary.code,
      enqueued: summary.enqueued,
      claimed: summary.claimed,
      provider_accepted: summary.providerAccepted,
      retry: summary.retry,
      failed: summary.failed,
      cancelled: summary.cancelled,
      expired: summary.expired,
      deferred: summary.deferred,
      unconfirmed: summary.unconfirmed,
      unprocessed: summary.unprocessed,
    }, summary.ok ? 200 : 503);
  } catch {
    // No registrar errores del proveedor, headers de autenticacion,
    // datos de Supabase ni claves VAPID. La cola recupera reservas vencidas.
    return response({ ok: false, code: "service_unavailable" }, 503);
  }
}

// Sin GET, HEAD o rutas adicionales que ejecuten el procesador.
// El framework rechaza metodos no soportados (OPTIONS no ejecuta el lote).
