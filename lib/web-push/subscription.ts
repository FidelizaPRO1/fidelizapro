import "server-only";
import { ECDH } from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.5.4.4.2.1
 * Validacion compartida de las rutas de suscripcion.
 * No hace solicitudes al endpoint Push, ni registra credenciales o payloads.
 */
export type PushProfile = "master" | "business" | "customer";
export type PushAction = "status" | "register" | "revoke" | "recover";
export type PushLanguage = "es" | "en" | "pt" | "fr" | "it";
type Obj = Record<string, unknown>;
export type PushRequest = {
  profile: PushProfile;
  business_id: string | null;
  expected_customer_id: string | null;
  legacy_status: boolean;
  action: PushAction;
  endpoint: string | null;
  p256dh: string | null;
  auth_key: string | null;
  language: PushLanguage;
};

const MAX_BODY = 8192;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ENDPOINT = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)+notify\.windows\.com)\/[^\s<>#]+$/;
const HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "Pragma": "no-cache",
  "Expires": "0",
  "Vary": "Origin, Cookie, Authorization",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const obj = (x: unknown): x is Obj => !!x && typeof x === "object" && !Array.isArray(x);
export const isPushId = (x: unknown): x is string => typeof x === "string" && UUID.test(x);
const profile = (x: unknown): x is PushProfile => x === "master" || x === "business" || x === "customer";
const action = (x: unknown): x is PushAction => x === "status" || x === "register" || x === "revoke" || x === "recover";
const needsKeys = (a: PushAction): boolean => a === "register" || a === "recover";
const language = (x: unknown): x is PushLanguage => x === "es" || x === "en" || x === "pt" || x === "fr" || x === "it";
const date = (v: unknown): v is string => typeof v === "string" && Number.isFinite(Date.parse(v));

export function pushReply(body: Obj, status = 200) {
  return Response.json(body, { status, headers: HEADERS });
}
export function pushError(code: string, status: number) {
  return pushReply({ ok: false, code }, status);
}

// POST incluso para status: el endpoint secreto no debe quedar en una URL,
// query string, historial, enlaces ni caches. Solo mismo origen.
export function validPushPost(req: NextRequest): boolean {
  const site = req.headers.get("sec-fetch-site");
  const encoding = req.headers.get("content-encoding");
  return req.headers.get("origin") === req.nextUrl.origin
    && (site === null || site === "same-origin")
    && (!encoding || encoding.toLowerCase() === "identity")
    && /^application\/json(?:\s*;.*)?$/i.test(req.headers.get("content-type") ?? "")
    && req.nextUrl.searchParams.size === 0;
}

export function readBearer(req: NextRequest): string | null | false {
  const value = req.headers.get("authorization");
  if (value === null) return null;
  // No fallback a cookies cuando llega una cabecera Authorization invalida.
  if (value.length > 8192) return false;
  const m = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(value);
  return m ? m[1] : false;
}

async function readBody(req: NextRequest): Promise<Obj | null> {
  const declared = req.headers.get("content-length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > MAX_BODY)) return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  try {
    let length = 0;
    const chunks: Uint8Array[] = [];
    while (true) {
      const piece = await reader.read();
      if (piece.done) break;
      length += piece.value.byteLength;
      if (length > MAX_BODY) {
        await reader.cancel();
        return null;
      }
      chunks.push(piece.value);
    }
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
    return obj(parsed) ? parsed : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function validEndpoint(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 2048 || v.length < 12 ||
    /[\u0000-\u001f\u007f\\]/.test(v) || !ENDPOINT.test(v)) return false;
  try {
    const u = new URL(v);
    // Conserva la identidad canonica y la lista permitida de la base de datos.
    return u.protocol === "https:" && !u.username && !u.password && !u.port &&
      !u.hash && u.href === v;
  } catch {
    return false;
  }
}

function keyBytes(v: unknown, length: number): Buffer | null {
  if (typeof v !== "string" || v.length !== Math.ceil(length * 8 / 6) ||
    !/^[A-Za-z0-9_-]+$/.test(v)) return null;
  const b = Buffer.from(v, "base64url");
  return b.length === length && b.toString("base64url") === v ? b : null;
}

function validKeys(p256dh: unknown, authKey: unknown): boolean {
  const p = keyBytes(p256dh, 65);
  const a = keyBytes(authKey, 16);
  try {
    if (!p || p[0] !== 4 || !a) return false;
    // Valida que el punto publico pertenezca a P-256.
    const point = ECDH.convertKey(p, "prime256v1", undefined, undefined, "uncompressed");
    return Buffer.isBuffer(point) && point.equals(p);
  } catch {
    return false;
  } finally {
    a?.fill(0);
  }
}

/**
 * deviceBusiness=null equivale a la ruta de sesiones Supabase.
 * Para PIN, el negocio se toma de la ruta y el perfil se fija a customer.
 * expected_customer_id es una PRECONDICION; la identidad real es la del
 * JWT o la cookie validada en Supabase. No se admiten user_id, customer_id
 * como autoridad, digests, tokens o claves VAPID privadas en el cuerpo.
 * Solo status sin la nueva precondicion es compatible con pestanas V1.
 */
export async function parsePushRequest(req: NextRequest, deviceBusiness: string | null): Promise<PushRequest | null> {
  const body = await readBody(req);
  if (!body || !action(body.action)) return null;
  const fields = deviceBusiness === null
    ? ["profile", "business_id", "expected_customer_id", "action", "endpoint", "p256dh", "auth_key", "language"]
    : ["expected_customer_id", "action", "endpoint", "p256dh", "auth_key", "language"];
  if (Object.keys(body).some(k => !fields.includes(k))) return null;

  let p: PushProfile;
  let business: string | null;
  if (deviceBusiness !== null) {
    if (!isPushId(deviceBusiness)) return null;
    p = "customer";
    business = deviceBusiness;
  } else {
    if (!profile(body.profile)) return null;
    p = body.profile;
    if (p === "master") {
      if (body.business_id !== null) return null;
      business = null;
    } else {
      if (!isPushId(body.business_id)) return null;
      business = body.business_id;
    }
  }
  const legacy = !Object.prototype.hasOwnProperty.call(body, "expected_customer_id");
  let expected: string | null = null;
  if (legacy) {
    // Una interfaz antigua puede consultar, nunca registrar o revocar.
    if (body.action !== "status") return null;
  } else if (p === "customer") {
    if (!isPushId(body.expected_customer_id)) return null;
    expected = body.expected_customer_id;
  } else if (body.expected_customer_id !== null) {
    return null;
  }

  const lang = body.language === undefined ? "es" : body.language;
  if (!language(lang)) return null;
  const endpoint = body.endpoint ?? null;
  if (endpoint === null) {
    if (body.action !== "status") return null;
  } else if (!validEndpoint(endpoint)) return null;

  // Recuperacion: exige el endpoint y las claves del registro local,
  // igual que un alta. No acepta metadatos de su titular anterior.
  if (needsKeys(body.action)) {
    if (!validKeys(body.p256dh, body.auth_key)) return null;
  } else if (body.p256dh !== undefined || body.auth_key !== undefined) {
    return null;
  }
  return {
    profile: p, business_id: business, expected_customer_id: expected,
    legacy_status: legacy, action: body.action, endpoint,
    p256dh: needsKeys(body.action) ? body.p256dh as string : null,
    auth_key: needsKeys(body.action) ? body.auth_key as string : null,
    language: lang,
  };
}

export function pushRpcError(error: unknown) {
  const code = obj(error) ? error.code : undefined;
  if (code === "42501" || code === "PGRST301") return pushError("session_required", 401);
  if (code === "22023") return pushError("invalid_request", 400);
  return pushError("service_unavailable", 503);
}

export function projectPushReply(data: unknown, request: PushRequest): Response {
  if (obj(data) && data.ok === false) {
    if (data.code === "limit_reached") return pushError("limit_reached", 429);
    if (data.code === "registration_disabled") return pushError("registration_disabled", 409);
    if (data.code === "subscription_unavailable") return pushError("subscription_unavailable", 409);
    return pushError("service_unavailable", 503);
  }
  if (!obj(data) || data.ok !== true || data.scope !== "web_push_self_only" ||
    data.profile !== request.profile || data.business_id !== request.business_id ||
    (request.profile === "customer" ? !isPushId(data.customer_id) : data.customer_id !== null) ||
    (!request.legacy_status && data.customer_id !== request.expected_customer_id) ||
    typeof data.registration_enabled !== "boolean" || typeof data.dispatch_enabled !== "boolean" ||
    typeof data.registered !== "boolean" || typeof data.active !== "boolean" ||
    (data.active && !data.registered) ||
    (data.registered ? !isPushId(data.subscription_id) || !date(data.valid_until)
      : data.subscription_id !== null || data.valid_until !== null) ||
    (request.action === "revoke" && (data.registered || data.active)) ||
    (needsKeys(request.action) && (!data.registered || !data.active))) {
    return pushError("service_unavailable", 503);
  }
  // Lista blanca: ni siquiera una respuesta SQL inesperada puede incluir
  // URL de endpoint, claves de cifrado, cookies u otros campos privados.
  return pushReply({
    ok: true, scope: "web_push_self_only", profile: request.profile,
    business_id: request.business_id, customer_id: data.customer_id,
    registration_enabled: data.registration_enabled,
    dispatch_enabled: data.dispatch_enabled,
    registered: data.registered, active: data.active,
    subscription_id: data.subscription_id, valid_until: data.valid_until,
  });
}
