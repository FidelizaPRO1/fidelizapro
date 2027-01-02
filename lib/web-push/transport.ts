import "server-only";
import { Resolver } from "node:dns/promises";
import { request } from "node:https";
import { isIPv4, BlockList } from "node:net";
import { checkServerIdentity } from "node:tls";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.6.3.1
 * Transporte de un mensaje Web Push YA cifrado y firmado por el emisor.
 * Exclusivamente Node.js. Sin ruta publica, sin cron y sin invocaciones
 * automaticas. No lee ni registra claves VAPID o credenciales Supabase.
 */

export type PushTransportResultCode =
  | "provider_accepted" | "http_400" | "http_401" | "http_403"
  | "http_404" | "http_410" | "http_413" | "http_429" | "http_5xx"
  | "timeout" | "network" | "provider_unavailable"
  | "invalid_subscription" | "internal";

export type PushTransportResult = Readonly<{
  result: PushTransportResultCode;
  retryAfterSeconds: number | null;
}>;

export type EncryptedPushRequest = Readonly<{
  endpoint: string;
  authorization: string;
  body: Uint8Array;
  ttlSeconds: number;
  expiresAt: string;
  leasedUntil: string;
  topic: string;
}>;

const DNS_TIMEOUT_MS = 2000;
const HTTP_TIMEOUT_MS = 8000;
const LEASE_MARGIN_MS = 2000;
const MAX_BODY = 4096;
const ALLOWED_HOST =
  /^(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)+notify\.windows\.com)$/;

// Solo IPv4 publica, con conexion fijada a la IP comprobada.
// Se bloquean redes especiales, privadas, de prueba y multicast.
const blocked = new BlockList();
const ranges: ReadonlyArray<readonly [string, number]> = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10],
  ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];
for (const [base, bits] of ranges) {
  blocked.addSubnet(base, bits, "ipv4");
}

function reply(
  result: PushTransportResultCode,
  retryAfterSeconds: number | null = null,
): PushTransportResult {
  return { result, retryAfterSeconds };
}

function parseEndpoint(value: string): URL | null {
  if (typeof value !== "string" || value.length > 2048 ||
      !/^https:\/\/[a-z0-9.-]+\/[^\s<>#\\]+$/.test(value) ||
      /[\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password ||
        url.port || url.hash || !ALLOWED_HOST.test(url.hostname) ||
        url.href !== value) return null;
    return url;
  } catch {
    return null;
  }
}

function publicAddress(value: string): boolean {
  return isIPv4(value) && !blocked.check(value, "ipv4");
}

async function resolvePublic(host: string): Promise<string | null> {
  const resolver = new Resolver({ timeout: DNS_TIMEOUT_MS, tries: 1 });
  const timer = setTimeout(() => resolver.cancel(), DNS_TIMEOUT_MS);
  try {
    const addresses = await resolver.resolve4(host);
    if (!addresses.length || addresses.length > 64 ||
        !addresses.every(publicAddress)) return null;
    return addresses[0];
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function retryAfter(value: string | string[] | undefined): number | null {
  if (typeof value !== "string" || value.length > 100) return null;
  if (/^\d{1,12}$/.test(value)) {
    return Math.min(86400, Number(value));
  }
  // Solo fechas HTTP GMT canonicas, sin formatos ambiguos.
  if (!/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value)) {
    return null;
  }
  const date = Date.parse(value);
  if (!Number.isFinite(date)) return null;
  return Math.min(86400, Math.max(0, Math.ceil((date - Date.now()) / 1000)));
}

function providerResult(
  status: number, retry: number | null,
): PushTransportResult {
  if (status >= 200 && status < 300) return reply("provider_accepted");
  switch (status) {
    case 400: return reply("http_400");
    case 401: return reply("http_401");
    case 403: return reply("http_403");
    case 404: return reply("http_404");
    case 410: return reply("http_410");
    case 413: return reply("http_413");
    case 429: return reply("http_429", retry);
  }
  if (status >= 500 && status <= 599) return reply("http_5xx", retry);
  if (status === 408) return reply("timeout", retry);
  // Cualquier redireccion queda bloqueada. Nunca se sigue Location.
  if (status >= 300 && status < 400) return reply("provider_unavailable");
  if (status >= 400 && status < 500) return reply("http_400");
  return reply("provider_unavailable", retry);
}

/**
 * Solo se llamara desde el futuro procesador servidor, despues de la RPC
 * prepare. El JWT VAPID y el cuerpo aes128gcm deben venir de la biblioteca
 * criptografica, nunca desde una peticion del navegador.
 */
export async function sendEncryptedWebPush(
  input: EncryptedPushRequest,
): Promise<PushTransportResult> {
  const url = parseEndpoint(input.endpoint);
  if (!url) return reply("invalid_subscription");

  const expires = Date.parse(input.expiresAt);
  const lease = Date.parse(input.leasedUntil);
  if (!Number.isFinite(expires) || !Number.isFinite(lease) ||
      !Number.isInteger(input.ttlSeconds) ||
      input.ttlSeconds < 1 || input.ttlSeconds > 3600 ||
      !/^[A-Za-z0-9_-]{1,32}$/.test(input.topic) ||
      typeof input.authorization !== "string" ||
      input.authorization.length > 2048 ||
      !/^vapid t=[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+,\s*k=[A-Za-z0-9_-]{87}$/.test(input.authorization) ||
      /[\r\n\u0000]/.test(input.authorization) ||
      !(input.body instanceof Uint8Array) ||
      input.body.byteLength < 103 || input.body.byteLength > MAX_BODY) {
    return reply("internal");
  }
  if (expires <= Date.now() ||
      lease - Date.now() <= DNS_TIMEOUT_MS + HTTP_TIMEOUT_MS + LEASE_MARGIN_MS) {
    return reply("timeout");
  }

  // No se pasa una URL arbitraria a fetch(), ni se usa proxy o agente externo.
  // La IP validada es el destino real; nombre SNI, Host y certificado
  // se comprueban contra el dominio permitido original.
  const address = await resolvePublic(url.hostname);
  if (!address) return reply("network");

  const remaining = Math.floor((expires - Date.now()) / 1000);
  const ttl = Math.min(input.ttlSeconds, remaining);
  if (ttl < 1 || lease - Date.now() <= HTTP_TIMEOUT_MS + LEASE_MARGIN_MS) {
    return reply("timeout");
  }
  const body = Buffer.from(input.body);

  return new Promise<PushTransportResult>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: PushTransportResult) => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) clearTimeout(timer);
      resolve(result);
    };

    try {
      const req = request({
        hostname: address,
        port: 443,
        family: 4,
        servername: url.hostname,
        checkServerIdentity: (_name, cert) => checkServerIdentity(url.hostname, cert),
        rejectUnauthorized: true,
        minVersion: "TLSv1.2",
        agent: false,
        method: "POST",
        path: url.pathname + url.search,
        maxHeaderSize: 8192,
        headers: {
          Host: url.hostname,
          Authorization: input.authorization,
          "Content-Encoding": "aes128gcm",
          "Content-Type": "application/octet-stream",
          "Content-Length": String(body.byteLength),
          TTL: String(ttl),
          Urgency: "normal",
          Topic: input.topic,
        },
      }, (res) => {
        // No leer ni persistir texto del proveedor, Location ni identificadores.
        // El estado HTTP es suficiente para la cola. Nunca equivale a lectura.
        res.on("error", () => finish(reply("network")));
        const result = providerResult(res.statusCode ?? 0, retryAfter(res.headers["retry-after"]));
        finish(result);
        res.destroy();
      });
      req.on("error", () => finish(reply("network")));
      timer = setTimeout(() => {
        finish(reply("timeout"));
        req.destroy();
      }, HTTP_TIMEOUT_MS);
      req.end(body);
    } catch {
      finish(reply("internal"));
    }
  });
}
