import "server-only";
import { ECDH } from "node:crypto";
import { generateRequestDetails } from "web-push";
import { getVapidServerConfig } from "./vapid";
import type { EncryptedPushRequest, PushTransportResultCode } from "./transport";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.6.3.2.2
 * Cifrado de contenido aes128gcm y firma VAPID por la biblioteca web-push.
 * Solo acepta el resultado de prepare del procesador de cola del servidor.
 * No abre conexiones de red, no activa flags, no registra datos ni envia
 * mensajes. El transporte validado se invocara desde el procesador posterior.
 */

type Obj = Record<string, unknown>;
type Failure = Extract<PushTransportResultCode,
  "invalid_subscription" | "provider_unavailable" | "timeout" | "internal">;

export type PushEncryptionResult =
  | { ok: true; request: EncryptedPushRequest }
  | { ok: false; result: Failure };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HOST =
  /^(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)+notify\.windows\.com)$/;
const LANG = new Set(["es", "en", "pt", "fr", "it"]);

function obj(value: unknown): Obj | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Obj : null;
}

function uuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) &&
    value >= min && value <= max;
}

function timestamp(value: unknown): number | null {
  if (typeof value !== "string" || value.length > 40 ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const n = Date.parse(value);
  return Number.isFinite(n) ? n : null;
}

function endpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048 ||
      !/^https:\/\/[a-z0-9.-]+\/[^\s<>#\\]+$/.test(value) ||
      /[\u0000-\u001f\u007f]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && !url.username &&
      !url.password && !url.hash && HOST.test(url.hostname) && url.href === value;
  } catch {
    return false;
  }
}

function canonicalKey(value: unknown, bytes: number): value is string {
  if (typeof value !== "string" || value.length !== Math.ceil(bytes * 8 / 6) ||
      !/^[A-Za-z0-9_-]+$/.test(value)) return false;
  const raw = Buffer.from(value, "base64url");
  try {
    if (raw.length !== bytes || raw.toString("base64url") !== value) return false;
    if (bytes === 65) {
      if (raw[0] !== 4) return false;
      // Comprobacion del punto P-256 antes de cifrar, sin reutilizar
      // la clave VAPID para el intercambio de claves de contenido.
      ECDH.convertKey(raw, "prime256v1", undefined, undefined, "uncompressed");
    }
    return true;
  } catch {
    return false;
  } finally {
    raw.fill(0);
  }
}

function header(headers: unknown, name: string): string | null {
  const source = obj(headers);
  if (!source) return null;
  const entries = Object.entries(source).filter(([key]) => key.toLowerCase() === name);
  if (entries.length !== 1 || typeof entries[0][1] !== "string") return null;
  return entries[0][1];
}

function fail(result: Failure): PushEncryptionResult {
  return { ok: false, result };
}

// Verificar ANTES de reclamar trabajos, cuando se conecte el worker.
// No revela ninguna clave ni la direccion de contacto.
export function webPushEncryptionConfigured(): boolean {
  return getVapidServerConfig() !== null;
}

export async function buildEncryptedWebPush(
  prepared: unknown,
): Promise<PushEncryptionResult> {
  const p = obj(prepared);
  if (!p || p.ok !== true || !uuid(p.job_id) || !uuid(p.lease_token) ||
      !integer(p.attempt, 1, 8) || !integer(p.ttl_seconds, 1, 3600)) {
    return fail("internal");
  }
  const sub = obj(p.subscription);
  if (!sub || !endpoint(sub.endpoint) || !canonicalKey(sub.p256dh, 65) ||
      !canonicalKey(sub.auth, 16)) {
    return fail("invalid_subscription");
  }
  const payload = obj(p.payload);
  if (!payload || payload.v !== 1 || !uuid(payload.delivery_id) ||
      payload.delivery_id.toLowerCase() !== p.job_id.toLowerCase() ||
      (payload.profile !== "business" && payload.profile !== "customer") ||
      !uuid(payload.business_id) || payload.event_kind !== "official_notice" ||
      typeof payload.event_key !== "string" || !payload.event_key.startsWith("official:") ||
      !uuid(payload.event_key.slice(9)) ||
      typeof payload.language !== "string" || !LANG.has(payload.language)) {
    return fail("internal");
  }
  const expires = timestamp(payload.expires_at);
  const lease = timestamp(p.leased_until);
  if (expires === null || lease === null) return fail("internal");
  const ttl = Math.min(p.ttl_seconds, Math.floor((expires - Date.now()) / 1000));
  if (ttl < 1 || lease - Date.now() <= 12000) return fail("timeout");

  const cfg = getVapidServerConfig();
  if (!cfg) return fail("provider_unavailable");

  // Proyeccion explicita: sin tokens, URL de suscripcion, identidad de
  // cliente, titulo, mensaje, claves, correo, PIN ni datos de pagos.
  // El Service Worker presenta el aviso generico y el panel protegido
  // consulta el contenido real segun la sesion.
  const text = JSON.stringify({
    v: 1,
    delivery_id: p.job_id.toLowerCase(),
    profile: payload.profile,
    business_id: payload.business_id.toLowerCase(),
    language: payload.language,
    event_kind: "official_notice",
    event_key: "official:" + payload.event_key.slice(9).toLowerCase(),
    expires_at: new Date(expires).toISOString(),
  });
  if (Buffer.byteLength(text, "utf8") > 1024) return fail("internal");

  // Topic estable de 32 caracteres para agrupar reintentos del mismo trabajo.
  // No garantiza entrega unica ni evita todas las duplicaciones del proveedor.
  const topic = p.job_id.toLowerCase().replace(/-/g, "");

  try {
    // Genera exclusivamente los detalles de peticion: no llama sendNotification.
    // La biblioteca crea material efimero para cifrar el payload con aes128gcm
    // y firma la autorizacion VAPID con el par configurado en Vercel.
    const details = await generateRequestDetails(
      {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth },
      },
      text,
      {
        TTL: ttl,
        urgency: "normal",
        topic,
        contentEncoding: "aes128gcm",
        vapidDetails: {
          subject: cfg.subject,
          publicKey: cfg.publicKey,
          privateKey: cfg.privateKey,
        },
      },
    );

    const encoding = header(details.headers, "content-encoding");
    const authorization = header(details.headers, "authorization");
    if (details.endpoint !== sub.endpoint || details.method !== "POST" ||
        encoding !== "aes128gcm" || !authorization ||
        /[\r\n\u0000]/.test(authorization) || authorization.length > 2048 ||
        !/^vapid t=[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+,\s*k=[A-Za-z0-9_-]{87}$/.test(authorization) ||
        !authorization.endsWith("k=" + cfg.publicKey) ||
        !Buffer.isBuffer(details.body) || details.body.byteLength < 103 ||
        details.body.byteLength > 4096) return fail("internal");

    if (expires <= Date.now() || lease - Date.now() <= 12000) {
      return fail("timeout");
    }

    // Solo datos indispensables. El transporte fija DNS, TLS y cabeceras;
    // no delegamos la red a la biblioteca de cifrado.
    return {
      ok: true,
      request: {
        endpoint: sub.endpoint,
        authorization,
        body: details.body,
        ttlSeconds: ttl,
        expiresAt: new Date(expires).toISOString(),
        leasedUntil: new Date(lease).toISOString(),
        topic,
      },
    };
  } catch {
    // Nunca registrar detalles de excepciones, claves, endpoints ni payloads.
    return fail("internal");
  }
}
