// FidelizaPRO | NEG-25.2.4.2.4.2.3
// Reemplazo completo: app/api/cliente/dispositivo/[id]/route.ts
// La clave de Supabase y el secreto de PIN se utilizan exclusivamente en Node.js.
// Los siguientes métodos solo exponen acciones explícitas; no son un proxy RPC genérico.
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
function cookiePath(id: string) { return "/api/cliente/dispositivo/" + id; }
function session(req: NextRequest, id: string) {
  const value = req.cookies.get(cookieName(id))?.value ?? "";
  return TOKEN.test(value) ? value : "";
}
function setSession(response: NextResponse, id: string, token: string, maxAge = MAX_AGE) {
  response.cookies.set(cookieName(id), token, {
    httpOnly: true, secure: true, sameSite: "strict",
    path: cookiePath(id), maxAge,
  });
  return response;
}
function serverClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Servicio no configurado");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
function pinSecret() {
  const value = process.env.FP_CUSTOMER_PIN_SECRET;
  const key = (value || "").trim().toLowerCase();
  return { key, state: !key ? "configuracion_pin_ausente" : TOKEN.test(key)
    ? "configuracion_pin_lista" : "configuracion_pin_formato_invalido" };
}
function verifier(businessId: string, customerId: string, pin: string): string {
  const { key, state } = pinSecret();
  if (state !== "configuracion_pin_lista") throw new Error("Protección PIN no configurada");
  return createHmac("sha256", Buffer.from(key, "hex"))
    .update(["fidelizapro/customer-pin/v1", businessId, customerId, pin].join("\0"), "utf8")
    .digest("hex");
}
function weakPin(pin: string) {
  const numbers = "0123456789012";
  const reversed = "9876543210987";
  return /^(\d)\1{3}$/.test(pin) || /^([0-9]{2})\1$/.test(pin)
    || numbers.includes(pin) || reversed.includes(pin)
    || ["2580", "0852", "1379", "1973", "2468", "1357"].includes(pin);
}

function validOrigin(req: NextRequest) {
  // Las peticiones de la interfaz son fetch del mismo origen.
  // No se aceptan POST sin Origin, ni formularios o solicitudes de otros sitios.
  return req.headers.get("origin") === req.nextUrl.origin
    && !["cross-site", "same-site"].includes(req.headers.get("sec-fetch-site") || "")
    && /^application\/json(?:\s*;.*)?$/i.test(req.headers.get("content-type") || "");
}

async function readJson(req: NextRequest): Promise<Obj | null> {
  const declared = req.headers.get("content-length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > MAX_BODY)) return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  try {
    let length = 0;
    const chunks: Uint8Array[] = [];
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > MAX_BODY) { await reader.cancel(); return null; }
      chunks.push(part.value);
    }
    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return data && typeof data === "object" && !Array.isArray(data) ? data as Obj : null;
  } catch { return null; }
  finally { reader.releaseLock(); }
}

const unavailable = () => reply({ ok: false, code: "unavailable" }, 409);
const denied = () => reply({ ok: false, code: "session_required" }, 401);
const invalid = () => reply({ ok: false, code: "invalid_request" }, 400);
// Diagnóstico seguro: solo etapas fijas y códigos técnicos de Supabase.
function diagnostic(stage: string, error?: unknown) {
  const code = str(obj(error).code);
  console.warn("[FP-ACCESO]", stage, /^[A-Z0-9]{5,10}$/.test(code) ? code : "");
}
const failure = (stage: string, error?: unknown) => {
  diagnostic(stage, error);
  return reply({ ok: false, code: "service_unavailable" }, 503);
};

export async function GET(req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID.test(id)) return invalid();
  // Sonda de disponibilidad: no consulta Supabase, no usa sesiones,
  // no lee ni revela información de clientes y no modifica datos.
  if (req.nextUrl.searchParams.get("verificar") === "configuracion") {
    const { state } = pinSecret();
    if (state !== "configuracion_pin_lista") return failure(state);
    return reply({ ok: true, estado: "Configuracion PIN lista" });
  }
  const token = session(req, id);
  // Consulta independiente del contexto: un fallo de tarjetas no invalida
  // el acceso personal ya aprobado. No se acepta un customer_id externo.
  if (req.nextUrl.searchParams.get("seccion") === "tarjetas") {
    if (!token) return denied();
    try {
      const supabase = serverClient();
      const { data, error } = await supabase.rpc("fp_cliente_tarjetas_dispositivo", {
        p_business_id: id, p_session_digest: digest(token),
      });
      if (error) return failure("tarjetas_rpc", error);
      if (!data) return denied();
      const tarjetas = obj(data);
      if (tarjetas.business_id !== id || !UUID.test(str(tarjetas.customer_id))
        || !Array.isArray(tarjetas.programs) || !Array.isArray(tarjetas.transition_programs)
        || !Array.isArray(tarjetas.rewards)) return failure("tarjetas_formato");
      return reply({ ok: true, tarjetas });
    } catch { return failure("tarjetas_excepcion"); }
  }
  if (!token) return reply({ ok: true, context: null });
  try {
    const supabase = serverClient();
    const { data, error } = await supabase.rpc("fp_cliente_contexto_dispositivo", {
      p_business_id: id, p_session_digest: digest(token),
    });
    if (error) return failure("contexto_rpc", error);
    if (!data) {
      // No se elimina aquí una sesión solo porque la membresía está suspendida.
      // Al renovar, la sesión puede volver a funcionar si aún está vigente.
      return reply({ ok: true, context: null });
    }
    const context = obj(data);
    if (context.business_id !== id || !UUID.test(str(obj(context.cliente).id))) return failure("contexto_formato");
    return setSession(reply({ ok: true, context }), id, token);
  } catch { return failure("contexto_excepcion"); }
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID.test(id)) return invalid();
  if (!validOrigin(req)) {
    diagnostic("origen_rechazado");
    return reply({ ok: false, code: "origin_denied" }, 403);
  }
  const body = await readJson(req);
  if (!body) return invalid();
  const action = str(body.action);
  let stage = "peticion";
  try {
    if (action === "info" || action === "activate") {
      const invite = str(body.token);
      if (!TOKEN.test(invite)) return invalid();
      const pin = str(body.pin);
      if (action === "activate" && !PIN.test(pin)) return invalid();
      stage = "configuracion_supabase";
      const supabase = serverClient();
      stage = "invitacion_rpc";
      // El customer_id solo se usa en el servidor para derivar el verificador.
      const { data: raw, error } = await supabase.rpc("fp_cliente_info_invitacion_dispositivo", {
        p_business_id: id, p_token: invite,
      });
      if (error) return failure(stage, error);
      const info = obj(raw);
      const customerId = str(info.customer_id);
      const mode = str(info.mode);
      if (!UUID.test(customerId) || !["initial", "transfer", "reset"].includes(mode)) return unavailable();
      if (action === "info") return reply({ ok: true, mode });
      // No se rechaza un PIN de transferencia por reglas posteriores de creación.
      if (mode !== "transfer" && weakPin(pin)) return reply({ ok: false, code: "weak_pin" }, 400);
      stage = pinSecret().state;
      if (stage !== "configuracion_pin_lista") return failure(stage);
      stage = "configuracion_pin";
      const pinVerifier = verifier(id, customerId, pin);
      stage = "activacion_rpc";
      const sessionToken = randomBytes(32).toString("hex");
      const { data, error: activationError } = await supabase.rpc("fp_cliente_activar_dispositivo", {
        p_business_id: id, p_token: invite,
        p_pin_verifier: pinVerifier,
        p_session_digest: digest(sessionToken),
      });
      if (activationError) return failure(stage, activationError);
      const result = obj(data);
      if (result.success !== true) {
        if (result.code === "pin_incorrect") return reply({ ok: false, code: "pin_incorrect" }, 400);
        if (result.code === "pin_locked") return reply({ ok: false, code: "pin_locked" }, 423);
        return unavailable();
      }
      if (result.business_id !== id) return failure("activacion_formato");
      // No se devuelve el token de sesión ni el PIN al navegador en JSON.
      stage = "activacion_cookie";
      return setSession(reply({ ok: true }), id, sessionToken);
    }

    if (!["logout", "sound", "read"].includes(action)) return invalid();
    const token = session(req, id);
    if (action === "logout" && !token) return setSession(reply({ ok: true }), id, "", 0);
    if (!token) return denied();
    stage = "configuracion_supabase";
    const supabase = serverClient();
    stage = "sesion_rpc";
    const args = { p_business_id: id, p_session_digest: digest(token) };
    if (action === "logout") {
      const { error } = await supabase.rpc("fp_cliente_cerrar_dispositivo", args);
      if (error) return failure(stage, error);
      return setSession(reply({ ok: true }), id, "", 0);
    }
    if (action === "sound") {
      if (typeof body.enabled !== "boolean") return invalid();
      const { data, error } = await supabase.rpc("fp_cliente_sonido_dispositivo", {
        ...args, p_enabled: body.enabled,
      });
      if (error) return failure(stage, error);
      return data === true ? reply({ ok: true }) : denied();
    }
    const eventId = str(body.eventId);
    if (!UUID.test(eventId)) return invalid();
    const { data, error } = await supabase.rpc("fp_cliente_leer_aviso_dispositivo", {
      ...args, p_event_id: eventId,
    });
    if (error) return failure(stage, error);
    return data === true ? reply({ ok: true }) : denied();
  } catch {
    // No se registran tokens, PIN, cookies, verificadores ni respuestas privadas.
    return failure(stage);
  }
}
