import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { buildEncryptedWebPush, webPushEncryptionConfigured } from "./encryption";
import { sendEncryptedWebPush } from "./transport";
import type { PushTransportResult } from "./transport";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.6.3.3.1
 * Procesador exclusivamente del servidor Node.js.
 * Vincula claim -> prepare -> cifrado VAPID -> HTTPS -> finish.
 * Nunca se ejecuta al importar este archivo. No expone rutas, no instala
 * cron y no modifica los interruptores de Supabase.
 * Solo procesa avisos oficiales, tal como las RPC instaladas.
 */

type Obj = Record<string, unknown>;
// Contrato exacto de las tres funciones SQL instaladas. El cliente
// generico sin esquema causaba una inferencia incorrecta de Args en Vercel.
type Json = string | number | boolean | null |
  { [key: string]: Json | undefined } | Json[];

type ClaimArgs = { p_limit: number };
type PrepareArgs = { p_job_id: string; p_lease_token: string };
type FinishArgs = {
  p_job_id: string;
  p_lease_token: string;
  p_result: PushTransportResult["result"];
  p_retry_after_seconds: number | null;
};

type PushDatabase = {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: {
      fp_web_push_claim_v1: { Args: ClaimArgs; Returns: Json };
      fp_web_push_prepare_v1: { Args: PrepareArgs; Returns: Json };
      fp_web_push_finish_v1: { Args: FinishArgs; Returns: Json };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
type ServiceClient = SupabaseClient<PushDatabase>;

type RpcCall =
  | [name: "fp_web_push_claim_v1", args: ClaimArgs]
  | [name: "fp_web_push_prepare_v1", args: PrepareArgs]
  | [name: "fp_web_push_finish_v1", args: FinishArgs];

type Reservation = Readonly<{
  jobId: string;
  leaseToken: string;
  leasedUntil: number;
}>;

type Outcome =
  | "providerAccepted" | "retry" | "failed" | "cancelled" | "expired"
  | "deferred" | "unconfirmed" | "unprocessed";

export type WebPushBatchSummary = {
  ok: boolean;
  enabled: boolean | null;
  code: "completed" | "disabled" | "configuration_unavailable" |
    "service_unavailable" | "partial";
  enqueued: number;
  claimed: number;
  providerAccepted: number;
  retry: number;
  failed: number;
  cancelled: number;
  expired: number;
  deferred: number;
  unconfirmed: number;
  unprocessed: number;
};

// Inicialmente lotes conservadores. Se puede escalar en el programador
// sin modificar las autorizaciones, ni ampliar ilimitadamente una solicitud.
const DEFAULT_LIMIT = 8;
const MAX_LIMIT = 8;
const PARALLEL = 4;
const RPC_TIMEOUT_MS = 5000;
const BUDGET_MS = 55000;
const MIN_JOB_TIME_MS = 24000;
const PROJECT_ORIGIN = "https://gddvzhtjewysikyozdev.supabase.co";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function obj(value: unknown): Obj | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Obj : null;
}

function uuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function dateValue(value: unknown): number | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const n = Date.parse(value);
  return Number.isFinite(n) ? n : null;
}

function emptySummary(): WebPushBatchSummary {
  return {
    ok: false, enabled: null, code: "configuration_unavailable",
    enqueued: 0, claimed: 0, providerAccepted: 0, retry: 0,
    failed: 0, cancelled: 0, expired: 0, deferred: 0,
    unconfirmed: 0, unprocessed: 0,
  };
}

// Se reutiliza la clave de servidor que ya usa el portal cliente.
// Se rechazan claves anon/publishable. Supabase verifica la clave real.
function validServiceKey(key: string): boolean {
  if (key.length > 4096 || /\s/.test(key)) return false;
  if (/^sb_secret_[A-Za-z0-9_-]{20,}$/.test(key)) return true;
  try {
    const parts = key.split(".");
    if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) {
      return false;
    }
    const claims = obj(JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")));
    return claims?.role === "service_role";
  } catch {
    return false;
  }
}

function serviceClient(): ServiceClient | null {
  try {
    const urlValue = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
    const key = (process.env.SUPABASE_SECRET_KEY ?? "").trim();
    if (!urlValue || !validServiceKey(key)) return null;
    const url = new URL(urlValue);
    if (url.origin !== PROJECT_ORIGIN || url.pathname !== "/" ||
        url.username || url.password || url.search || url.hash) return null;

    return createClient<PushDatabase>(url.origin, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        // Credenciales de servidor nunca se reenvian por una redireccion.
        fetch: (input, init) => fetch(input, {
          ...init, redirect: "error", cache: "no-store",
        }),
      },
    });
  } catch {
    return null;
  }
}

type RpcResult = { ok: true; value: unknown } | { ok: false };

async function rpc(
  client: ServiceClient,
  ...call: RpcCall
): Promise<RpcResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS);
  try {
    // Cada rama usa la firma concreta, evitando la inferencia de una
    // union de nombres con Args incompatibles en supabase-js.
    const query = call[0] === "fp_web_push_claim_v1"
      ? client.rpc("fp_web_push_claim_v1", call[1])
      : call[0] === "fp_web_push_prepare_v1"
        ? client.rpc("fp_web_push_prepare_v1", call[1])
        : client.rpc("fp_web_push_finish_v1", call[1]);
    const { data, error } = await query.abortSignal(controller.signal);
    if (error) return { ok: false };
    return { ok: true, value: data };
  } catch {
    // No registrar error, URL, claves, reservas o cuerpo de respuesta.
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

function parseReservations(value: unknown, max: number): Reservation[] | null {
  if (!Array.isArray(value) || value.length > max) return null;
  const jobs: Reservation[] = [];
  const ids = new Set<string>();
  const tokens = new Set<string>();
  for (const item of value) {
    const p = obj(item);
    if (!p || !uuid(p.job_id) || !uuid(p.lease_token)) return null;
    const until = dateValue(p.leased_until);
    const jobId = p.job_id.toLowerCase();
    const leaseToken = p.lease_token.toLowerCase();
    if (until === null || ids.has(jobId) || tokens.has(leaseToken)) return null;
    ids.add(jobId);
    tokens.add(leaseToken);
    jobs.push({ jobId, leaseToken, leasedUntil: until });
  }
  return jobs;
}

// Los estados terminales de prepare ya quedaron registrados en Supabase.
// Las reservas pausadas o deshabilitadas se liberan en la propia RPC.
function refused(p: Obj): Outcome {
  if (p.status === "cancelled" || p.status === "expired" || p.status === "failed") {
    return p.status;
  }
  if (p.code === "notice_paused" || p.code === "dispatch_disabled" ||
      p.code === "lease_unavailable") return "deferred";
  return "unconfirmed";
}

async function finish(
  client: ServiceClient,
  job: Reservation,
  delivery: PushTransportResult,
): Promise<Outcome> {
  // No repetir la peticion de envio aunque la escritura de confirmacion falle.
  // Si una respuesta de red es incierta, Supabase recupera su reserva al vencer.
  const confirmed = await rpc(client, "fp_web_push_finish_v1", {
    p_job_id: job.jobId,
    p_lease_token: job.leaseToken,
    p_result: delivery.result,
    p_retry_after_seconds: delivery.retryAfterSeconds,
  });
  if (!confirmed.ok) return "unconfirmed";
  const p = obj(confirmed.value);
  if (!p || p.ok !== true) return "unconfirmed";

  if (delivery.result === "provider_accepted") {
    return p.status === "provider_accepted" ? "providerAccepted" : "unconfirmed";
  }
  if (p.status === "retry" || p.status === "failed" || p.status === "expired") {
    return p.status;
  }
  return "unconfirmed";
}

async function processOne(
  client: ServiceClient,
  job: Reservation,
  deadline: number,
): Promise<Outcome> {
  // Reservar no consume intento; si falta tiempo, dejar que la cola
  // recupere el trabajo automaticamente. No iniciar una peticion tardia.
  if (Math.min(job.leasedUntil, deadline) - Date.now() < MIN_JOB_TIME_MS) {
    return "unprocessed";
  }

  const prepared = await rpc(client, "fp_web_push_prepare_v1", {
    p_job_id: job.jobId,
    p_lease_token: job.leaseToken,
  });

  // Posible timeout despues de una transaccion confirmada en la BD:
  // nunca se envia sin una respuesta prepare valida.
  if (!prepared.ok) return "unconfirmed";
  const p = obj(prepared.value);
  if (!p) return "unconfirmed";
  if (p.ok === false) return refused(p);
  if (p.ok !== true || !uuid(p.job_id) || !uuid(p.lease_token) ||
      p.job_id.toLowerCase() !== job.jobId ||
      p.lease_token.toLowerCase() !== job.leaseToken ||
      dateValue(p.leased_until) !== job.leasedUntil) return "unconfirmed";

  let delivery: PushTransportResult;
  try {
    // prepare revalida elegibilidad y registra un intento. Cifrar no
    // contacta al proveedor. Datos solo en memoria del servidor.
    const encrypted = await buildEncryptedWebPush(p);
    if (!encrypted.ok) {
      delivery = { result: encrypted.result, retryAfterSeconds: null };
    } else if (Math.min(job.leasedUntil, deadline) - Date.now() < 17000) {
      delivery = { result: "timeout", retryAfterSeconds: null };
    } else {
      // Un unico envio por reserva. El transporte no sigue redirecciones
      // y limita DNS/TLS/HTTP. Nunca se utiliza sendNotification directo.
      delivery = await sendEncryptedWebPush(encrypted.request);
    }
  } catch {
    delivery = { result: "internal", retryAfterSeconds: null };
  }
  return finish(client, job, delivery);
}

/**
 * Invocar exclusivamente desde la futura ruta interna autenticada.
 * El unico resultado autorizado para esa ruta sera este resumen agregado.
 * Nunca exportar la clave de servicio, ni la respuesta de prepare/claim.
 */
export async function runWebPushBatch(
  requestedLimit: number = DEFAULT_LIMIT,
): Promise<WebPushBatchSummary> {
  const summary = emptySummary();
  const deadline = Date.now() + BUDGET_MS;
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(MAX_LIMIT, Math.max(1, Math.floor(requestedLimit)))
    : DEFAULT_LIMIT;

  if (!webPushEncryptionConfigured()) return summary;
  const client = serviceClient();
  if (!client) return summary;

  const claim = await rpc(client, "fp_web_push_claim_v1", { p_limit: limit });
  if (!claim.ok) {
    summary.code = "service_unavailable";
    return summary;
  }

  const value = obj(claim.value);
  if (!value || value.ok !== true || typeof value.enabled !== "boolean") {
    summary.code = "service_unavailable";
    return summary;
  }
  const jobs = parseReservations(value.jobs, limit);
  if (!jobs || (value.enabled === false && jobs.length !== 0)) {
    summary.code = "service_unavailable";
    return summary;
  }
  summary.enabled = value.enabled;
  if (!value.enabled) {
    summary.ok = true;
    summary.code = "disabled";
    return summary;
  }
  if (typeof value.enqueued !== "number" || !Number.isInteger(value.enqueued) ||
      value.enqueued < 0 || value.enqueued > 100) {
    summary.code = "service_unavailable";
    return summary;
  }

  summary.enqueued = value.enqueued;
  summary.claimed = jobs.length;

  // Paralelismo acotado. Supabase usa bloqueo y token de reserva, incluso
  // cuando se ejecutan varias instancias de servidor al mismo tiempo.
  for (let i = 0; i < jobs.length; i += PARALLEL) {
    if (deadline - Date.now() < MIN_JOB_TIME_MS) {
      summary.unprocessed += jobs.length - i;
      break;
    }
    const outcomes = await Promise.all(jobs.slice(i, i + PARALLEL).map(
      async (job): Promise<Outcome> => {
        try {
          return await processOne(client, job, deadline);
        } catch {
          return "unconfirmed";
        }
      },
    ));
    for (const outcome of outcomes) summary[outcome] += 1;
  }

  summary.ok = summary.unconfirmed === 0 && summary.unprocessed === 0;
  summary.code = summary.ok ? "completed" : "partial";
  return summary;
}
