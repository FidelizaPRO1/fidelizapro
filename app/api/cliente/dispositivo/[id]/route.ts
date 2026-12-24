// FidelizaPRO | NEG-25.2.4.2.4.3.4.2
// Reemplazo completo: app/api/cliente/dispositivo/[id]/route.ts
// Las claves privadas se utilizan exclusivamente en el servidor.

import { createHash, createHmac, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };
type Obj = Record<string, unknown>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const PIN = /^[0-9]{4}$/;
const MAX_AGE = 90 * 24 * 60 * 60;
const MAX_BODY = 4096;
const obj = (x: unknown): Obj => x && typeof x === "object" && !Array.isArray(x) ? x as Obj : {};
const str = (x: unknown): string => typeof x === "string" ? x : "";
const digest = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");

function reply(body: Obj, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Pragma": "no-cache",
      "Expires": "0",
      "Vary": "Cookie",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function cookieName(id: string) {
  return "__Secure-fp_cliente_" + id.replace(/-/g, "");
}

function cookiePath(id: string) {
  return "/api/cliente/dispositivo/" + id;
}

function session(req: NextRequest, id: string) {
  const value = req.cookies.get(cookieName(id))?.value ?? "";
  return TOKEN.test(value) ? value : "";
}

function setSession(response: NextResponse, id: string, token: string, maxAge = MAX_AGE) {
  response.cookies.set(cookieName(id), token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: cookiePath(id),
    maxAge,
  });
  return response;
}

function serverClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Servicio no configurado");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function pinSecret() {
  const value = process.env.FP_CUSTOMER_PIN_SECRET;
  const key = (value || "").trim().toLowerCase();
  return {
    key,
    state: !key
      ? "configuracion_pin_ausente"
      : TOKEN.test(key)
      ? "configuracion_pin_lista"
      : "configuracion_pin_formato_invalido",
  };
}

function verifier(businessId: string, customerId: string, pin: string): string {
  const { key, state } = pinSecret();
  if (state !== "configuracion_pin_lista") {
    throw new Error("Protección PIN no configurada");
  }
  return createHmac("sha256", Buffer.from(key, "hex"))
    .update(
      ["fidelizapro/customer-pin/v1", businessId, customerId, pin].join("\0"),
      "utf8"
    )
    .digest("hex");
}

function weakPin(pin: string) {
  const numbers = "0123456789012";
  const reversed = "9876543210987";
  return /^(\d)\1{3}$/.test(pin)
    || /^([0-9]{2})\1$/.test(pin)
    || numbers.includes(pin)
    || reversed.includes(pin)
    || ["2580", "0852", "1379", "1973", "2468", "1357"].includes(pin);
}

function validOrigin(req: NextRequest) {
  return req.headers.get("origin") === req.nextUrl.origin
    && !["cross-site", "same-site"].includes(req.headers.get("sec-fetch-site") || "")
    && /^application\/json(?:\s*;.*)?$/i.test(req.headers.get("content-type") || "");
}

async function readJson(req: NextRequest): Promise<Obj | null> {
  const declared = req.headers.get("content-length");

  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > MAX_BODY)) {
    return null;
  }

  const reader = req.body?.getReader();
  if (!reader) return null;

  try {
    let length = 0;
    const chunks: Uint8Array[] = [];

    while (true) {
      const part = await reader.read();
      if (part.done) break;

      length += part.value.byteLength;

      if (length > MAX_BODY) {
        await reader.cancel();
        return null;
      }

      chunks.push(part.value);
    }

    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));

    return data && typeof data === "object" && !Array.isArray(data)
      ? data as Obj
      : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

const unavailable = () => reply({ ok: false, code: "unavailable" }, 409);
const denied = () => reply({ ok: false, code: "session_required" }, 401);
const invalid = () => reply({ ok: false, code: "invalid_request" }, 400);

function diagnostic(stage: string, error?: unknown) {
  const code = str(obj(error).code);
  console.warn("[FP-ACCESO]", stage, /^[A-Z0-9]{5,10}$/.test(code) ? code : "");
}

const failure = (stage: string, error?: unknown) => {
  diagnostic(stage, error);
  return reply({ ok: false, code: "service_unavailable" }, 503);
};

// HISTORIAL PERSONAL

const HIST_FILTERS = [
  "all",
  "operation",
  "purchase",
  "visit",
  "adjustment",
  "redemption",
  "reversal"
] as const;

const HIST_STATES = [
  "confirmed",
  "reversed",
  "reversal_applied",
  "incomplete"
];

const HIST_CATEGORIES = [
  "operation",
  "adjustment",
  "redemption",
  "reversal"
];

const HIST_ID = /^(operation|operation_reversal|earned_redemption|legacy_redemption|points|program):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

const optionalText = (v: unknown): v is string | null =>
  v === null || typeof v === "string";

const optionalInteger = (v: unknown): v is string | null =>
  v === null || (typeof v === "string" && /^-?\d{1,19}$/.test(v));

function historyQuery(params: URLSearchParams) {
  let valid = true;

  params.forEach((_value, key) => {
    if (
      !["seccion", "tipo", "pagina"].includes(key)
      || params.getAll(key).length !== 1
    ) valid = false;
  });

  const tipo = params.get("tipo") ?? "all";
  const raw = params.get("pagina") ?? "1";

  if (
    !valid
    || !HIST_FILTERS.some(x => x === tipo)
    || !/^[1-9]\d{0,5}$/.test(raw)
    || Number(raw) > 100000
  ) return null;

  return { tipo, pagina: Number(raw) };
}

function projectHistory(data: unknown, id: string, tipo: string, pagina: number): Obj | null {
  const h = obj(data);
  const summary = obj(h.summary);

  if (
    h.business_id !== id
    || !UUID.test(str(h.customer_id))
    || h.filter !== tipo
    || typeof h.time_zone !== "string"
    || !h.time_zone
    || h.time_zone.length > 100
    || typeof h.server_time !== "string"
    || !Number.isFinite(Date.parse(h.server_time))
    || h.page_size !== 10
    || !isCount(h.total_records)
    || !isCount(h.total_pages)
    || h.total_pages !== Math.max(1, Math.ceil(h.total_records / 10))
    || !isCount(h.page)
    || h.page !== Math.min(h.total_pages, pagina)
    || !Array.isArray(h.records)
    || h.records.length !== Math.min(10, Math.max(0, h.total_records - (h.page - 1) * 10))
  ) return null;

  const summaryKeys = ["purchases", "visits", "services", "renewals", "redemptions"] as const;

  if (!summaryKeys.every(k => isCount(summary[k]))) return null;

  const records: Obj[] = [];
  const ids = new Set<string>();

  for (const raw of h.records) {
    const r = obj(raw);
    const eventId = str(r.event_id);

    if (
      !HIST_ID.test(eventId)
      || ids.has(eventId)
      || !HIST_CATEGORIES.includes(str(r.category))
      || !HIST_STATES.includes(str(r.event_status))
      || typeof r.event_type !== "string"
      || !r.event_type
      || (r.event_at !== null && (
        typeof r.event_at !== "string"
        || !Number.isFinite(Date.parse(r.event_at))
      ))
      || !optionalInteger(r.points_delta)
      || !optionalInteger(r.points_balance_after)
      || !optionalText(r.amount)
      || !optionalText(r.currency_code)
      || !optionalText(r.reward_name)
      || !optionalText(r.service_name)
      || !optionalInteger(r.product_quantity)
      || !Array.isArray(r.program_effects)
    ) return null;

    ids.add(eventId);

    const effects: Obj[] = [];

    for (const rawEffect of r.program_effects) {
      const e = obj(rawEffect);

      if (
        !optionalText(e.program_name)
        || !optionalText(e.rule_type)
        || !optionalText(e.movement_type)
        || !optionalInteger(e.quantity_change)
        || !optionalInteger(e.balance_after)
      ) return null;

      effects.push({
        program_name: e.program_name,
        rule_type: e.rule_type,
        movement_type: e.movement_type,
        quantity_change: e.quantity_change,
        balance_after: e.balance_after,
      });
    }

    records.push({
      event_id: eventId,
      event_at: r.event_at,
      category: r.category,
      event_type: r.event_type,
      event_status: r.event_status,
      amount: r.amount,
      currency_code: r.currency_code,
      points_delta: r.points_delta,
      points_balance_after: r.points_balance_after,
      reward_name: r.reward_name,
      service_name: r.service_name,
      product_quantity: r.product_quantity,
      program_effects: effects,
    });
  }

  return {
    business_id: id,
    customer_id: h.customer_id,
    time_zone: h.time_zone,
    server_time: h.server_time,
    filter: tipo,
    page: h.page,
    page_size: 10,
    total_pages: h.total_pages,
    total_records: h.total_records,
    summary: Object.fromEntries(summaryKeys.map(k => [k, summary[k]])),
    records,
  };
}

// REFERIDOS Y BENEFICIOS PERSONALES

const REF_STATES = ["pending", "qualified", "reversed"];

const REWARD_STATES = [
  "available",
  "requested",
  "redeemed",
  "expired",
  "revoked"
];

const REWARD_TYPES = ["discount", "product", "service", "other"];
const REF_CLAIM_DAYS = [7, 15, 30, 60, 90];

const validDate = (v: unknown): v is string =>
  typeof v === "string" && Number.isFinite(Date.parse(v));

const nullableDate = (v: unknown) => v === null || validDate(v);

function referralsQuery(params: URL
