// FidelizaPRO | NEG-25.2.5.5.4.2.2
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
// La sesion SQL conserva 90 dias; la cookie dura 30 dias adicionales
// exclusivamente para verificar el PIN despues de vencer la sesion.
const MAX_AGE = 120 * 24 * 60 * 60;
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

// Contrato del historial personal aprobado en NEG-25.2.4.2.4.3.3.1.
// Filtros acotados; la identidad siempre se resuelve por la cookie.
const HIST_FILTERS = ["all","operation","purchase","visit","adjustment","redemption","reversal"] as const;
const HIST_STATES = ["confirmed","reversed","reversal_applied","incomplete"];
const HIST_CATEGORIES = ["operation","adjustment","redemption","reversal"];
const HIST_ID = /^(operation|operation_reversal|earned_redemption|legacy_redemption|points|program):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isCount = (v:unknown):v is number => typeof v==="number" && Number.isSafeInteger(v) && v>=0;
const optionalText = (v:unknown):v is string|null => v===null || typeof v==="string";
const optionalInteger = (v:unknown):v is string|null => v===null || (typeof v==="string"&&/^-?\d{1,19}$/.test(v));
function historyQuery(params: URLSearchParams) {
  let valid=true;
  params.forEach((_value,key)=>{if(!["seccion","tipo","pagina"].includes(key)||params.getAll(key).length!==1)valid=false;});
  const tipo=params.get("tipo")??"all",raw=params.get("pagina")??"1";
  if(!valid||!HIST_FILTERS.some(x=>x===tipo)||!/^[1-9]\d{0,5}$/.test(raw)||Number(raw)>100000)return null;
  return {tipo,pagina:Number(raw)};
}
function projectHistory(data:unknown,id:string,tipo:string,pagina:number):Obj|null {
  const h=obj(data), summary=obj(h.summary);
  if(h.business_id!==id||!UUID.test(str(h.customer_id))||h.filter!==tipo||
     typeof h.time_zone!=="string"||!h.time_zone||h.time_zone.length>100||
     typeof h.server_time!=="string"||!Number.isFinite(Date.parse(h.server_time))||
     h.page_size!==10||!isCount(h.total_records)||!isCount(h.total_pages)||h.total_pages!==Math.max(1,Math.ceil(h.total_records/10))||
     !isCount(h.page)||h.page!==Math.min(h.total_pages,pagina)||
     !Array.isArray(h.records)||h.records.length!==Math.min(10,Math.max(0,h.total_records-(h.page-1)*10)))return null;
  const summaryKeys=["purchases","visits","services","renewals","redemptions"] as const;
  if(!summaryKeys.every(k=>isCount(summary[k])))return null;
  const records:Obj[]=[];const ids=new Set<string>();
  for(const raw of h.records){
    const r=obj(raw),eventId=str(r.event_id);
    if(!HIST_ID.test(eventId)||ids.has(eventId)||
      !HIST_CATEGORIES.includes(str(r.category))||!HIST_STATES.includes(str(r.event_status))||
      typeof r.event_type!=="string"||!r.event_type||
      (r.event_at!==null&&(typeof r.event_at!=="string"||!Number.isFinite(Date.parse(r.event_at))))||
      !optionalInteger(r.points_delta)||!optionalInteger(r.points_balance_after)||
      !optionalText(r.amount)||!optionalText(r.currency_code)||!optionalText(r.reward_name)||
      !optionalText(r.service_name)||!optionalInteger(r.product_quantity)||
      !Array.isArray(r.program_effects))return null;
    ids.add(eventId);
    const effects:Obj[]=[];
    for(const rawEffect of r.program_effects){
      const e=obj(rawEffect);
      if(!optionalText(e.program_name)||!optionalText(e.rule_type)||!optionalText(e.movement_type)||
        !optionalInteger(e.quantity_change)||!optionalInteger(e.balance_after))return null;
      effects.push({program_name:e.program_name,rule_type:e.rule_type,movement_type:e.movement_type,quantity_change:e.quantity_change,balance_after:e.balance_after});
    }
    // Segunda lista de campos permitidos; nunca se transmiten razones internas,
    // datos del administrador ni metadatos adicionales aunque una RPC cambie.
    records.push({event_id:eventId,event_at:r.event_at,category:r.category,event_type:r.event_type,event_status:r.event_status,
      amount:r.amount,currency_code:r.currency_code,points_delta:r.points_delta,points_balance_after:r.points_balance_after,
      reward_name:r.reward_name,service_name:r.service_name,product_quantity:r.product_quantity,program_effects:effects});
  }
  return {business_id:id,customer_id:h.customer_id,time_zone:h.time_zone,server_time:h.server_time,filter:tipo,page:h.page,page_size:10,
    total_pages:h.total_pages,total_records:h.total_records,summary:Object.fromEntries(summaryKeys.map(k=>[k,summary[k]])),records};
}

// Referidos personales: contrato instalado en NEG-25.2.4.2.4.3.4.1.
// Solo lectura, sin permisos de administracion, altas, atribuciones ni canjes.
const REF_STATES=["pending","qualified","reversed"];
const REWARD_STATES=["available","requested","redeemed","expired","revoked"];
const REWARD_TYPES=["discount","product","service","other"];
const REF_CLAIM_DAYS=[7,15,30,60,90];
const validDate=(v:unknown):v is string=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const nullableDate=(v:unknown)=>v===null||validDate(v);
function referralsQuery(params:URLSearchParams){
 let valid=true;
 params.forEach((_value,key)=>{if(!["seccion","lista","pagina"].includes(key)||params.getAll(key).length!==1)valid=false;});
 const lista=params.get("lista")??"referidos",raw=params.get("pagina")??"1";
 if(!valid||!["referidos","beneficios"].includes(lista)||!/^[1-9]\d{0,5}$/.test(raw)||Number(raw)>100000)return null;
 return {lista,pagina:Number(raw)};
}
function projectReferrals(value:unknown,id:string,lista:string,pagina:number):Obj|null{
 const d=obj(value),r=obj(d.referrals),b=obj(d.rewards);
 if(d.business_id!==id||!UUID.test(str(d.customer_id))||d.list!==lista||
 typeof d.time_zone!=="string"||!d.time_zone||d.time_zone.length>100||!validDate(d.server_time)||
 d.page_size!==10||!isCount(d.total_records)||!isCount(d.total_pages)||d.total_pages!==Math.max(1,Math.ceil(d.total_records/10))||
 !isCount(d.page)||d.page!==Math.min(pagina,d.total_pages)||
 !Array.isArray(d.records)||d.records.length!==Math.min(10,Math.max(0,d.total_records-(d.page-1)*10)))return null;
 const refKeys=["total",...REF_STATES],rewardKeys=["total",...REWARD_STATES];
 if(!refKeys.every(k=>isCount(r[k]))||!rewardKeys.every(k=>isCount(b[k]))||
 r.total!==REF_STATES.reduce((n,k)=>n+Number(r[k]),0)||b.total!==REWARD_STATES.reduce((n,k)=>n+Number(b[k]),0)||
 d.total_records!==(lista==="referidos"?r.total:b.total))return null;
 let program:Obj|null=null,link:Obj|null=null;
 if(d.program!==null){
   const p=obj(d.program);
   if(!UUID.test(str(p.id))||!str(p.name)||!isCount(p.version_number)||p.version_number<1||
    !["active","paused"].includes(str(p.state))||typeof p.min_purchase_amount!=="string"||!/^\d+(?:\.\d{1,4})?$/.test(p.min_purchase_amount)||Number(p.min_purchase_amount)<=0||
    !/^[A-Z]{3}$/.test(str(p.currency_code))||!["referrer","new_customer","both"].includes(str(p.beneficiary))||
    !REWARD_TYPES.includes(str(p.reward_type))||!str(p.reward_name)||!str(p.reward_terms)||
    typeof p.claim_days!=="number"||!REF_CLAIM_DAYS.includes(p.claim_days))return null;
   program={id:p.id,name:p.name,version_number:p.version_number,state:p.state,min_purchase_amount:p.min_purchase_amount,
     currency_code:p.currency_code,beneficiary:p.beneficiary,reward_type:p.reward_type,reward_name:p.reward_name,reward_terms:p.reward_terms,claim_days:p.claim_days};
 }
 if(d.link!==null){
   const l=obj(d.link);
   if(typeof l.is_active!=="boolean"||!validDate(l.created_at)||
      (l.token!==null&&(!UUID.test(str(l.token))||!l.is_active||program?.state!=="active")))return null;
   link={is_active:l.is_active,token:l.token,created_at:l.created_at};
 }
 const records:Obj[]=[];const ids=new Set<string>();
 for(const raw of d.records){
   const e=obj(raw),entryId=str(e.id);
   if(!UUID.test(entryId)||ids.has(entryId))return null;
   ids.add(entryId);
   if(lista==="referidos"){
     if(!REF_STATES.includes(str(e.state))||!validDate(e.attributed_at)||!nullableDate(e.qualified_at)||!nullableDate(e.reversed_at))return null;
     records.push({id:entryId,attributed_at:e.attributed_at,qualified_at:e.qualified_at,reversed_at:e.reversed_at,state:e.state});
   }else{
     if(!REWARD_STATES.includes(str(e.state))||!["referrer","new_customer"].includes(str(e.recipient_kind))||
       !REWARD_TYPES.includes(str(e.reward_type))||!str(e.reward_name)||!str(e.reward_terms)||!str(e.program_name)||
       typeof e.claim_days!=="number"||!REF_CLAIM_DAYS.includes(e.claim_days)||!validDate(e.earned_at)||!validDate(e.expires_at)||
       !nullableDate(e.requested_at)||!nullableDate(e.redeemed_at))return null;
     records.push({id:entryId,recipient_kind:e.recipient_kind,reward_type:e.reward_type,reward_name:e.reward_name,reward_terms:e.reward_terms,
       claim_days:e.claim_days,earned_at:e.earned_at,expires_at:e.expires_at,requested_at:e.requested_at,redeemed_at:e.redeemed_at,
       program_name:e.program_name,state:e.state});
   }
 }
 // Doble proyeccion: no se devuelven nombres, correos, telefonos ni importes
 // de los clientes referidos, motivos internos o metadatos de administracion.
 return {business_id:id,customer_id:d.customer_id,time_zone:d.time_zone,server_time:d.server_time,program,link,
   referrals:Object.fromEntries(refKeys.map(k=>[k,r[k]])),rewards:Object.fromEntries(rewardKeys.map(k=>[k,b[k]])),
   list:lista,page:d.page,page_size:10,total_pages:d.total_pages,total_records:d.total_records,records};
}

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
  // Historial personal, solo lectura: no cambia la cookie ni revalida el PIN.
  if (req.nextUrl.searchParams.get("seccion") === "historial") {
    if (!token) return denied();
    const filtro=historyQuery(req.nextUrl.searchParams);
    if (!filtro) return invalid();
    try {
      const supabase=serverClient();
      const {data,error}=await supabase.rpc("fp_cliente_historial_dispositivo",{
        p_business_id:id,p_session_digest:digest(token),p_tipo:filtro.tipo,p_pagina:filtro.pagina,
      });
      if(error)return failure("historial_rpc",error);
      if(!data)return denied();
      const historial=projectHistory(data,id,filtro.tipo,filtro.pagina);
      if(!historial)return failure("historial_formato");
      return reply({ok:true,historial});
    }catch{return failure("historial_excepcion");}
  }
  // Consulta privada del motor de referidos. No crea ni rota enlaces.
  if (req.nextUrl.searchParams.get("seccion") === "referidos") {
    if (!token) return denied();
    const filtro=referralsQuery(req.nextUrl.searchParams);
    if (!filtro) return invalid();
    try {
      const supabase=serverClient();
      const {data,error}=await supabase.rpc("fp_cliente_referidos_dispositivo",{
        p_business_id:id,p_session_digest:digest(token),p_lista:filtro.lista,p_pagina:filtro.pagina,
      });
      if(error)return failure("referidos_rpc",error);
      if(!data)return denied();
      const referidos=projectReferrals(data,id,filtro.lista,filtro.pagina);
      if(!referidos)return failure("referidos_formato");
      return reply({ok:true,referidos});
    }catch{return failure("referidos_excepcion");}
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

    if (action === "reentry_info" || action === "reenter") {
      // Solo la cookie privada identifica la ficha. Nunca se acepta un
      // customer_id, telefono, digest ni token suministrado en el JSON.
      const allowed = action === "reenter" ? ["action", "pin"] : ["action"];
      if (Object.keys(body).some(key => !allowed.includes(key))) return invalid();
      const pin = str(body.pin);
      if (action === "reenter" && !PIN.test(pin)) return invalid();
      const token = session(req, id);
      if (!token) return unavailable();

      stage = pinSecret().state;
      if (stage !== "configuracion_pin_lista") return failure(stage);
      const supabase = serverClient();
      const args = { p_business_id: id, p_session_digest: digest(token) };
      stage = "reingreso_info_rpc";
      const { data: raw, error } = await supabase.rpc(
        "fp_cliente_info_reingreso_dispositivo", args
      );
      if (error) return failure(stage, error);
      const info = obj(raw);
      const customerId = str(info.customer_id);
      if (!UUID.test(customerId) || typeof info.locked !== "boolean")
        return unavailable();
      if (info.locked) return reply({ ok: false, code: "pin_locked" }, 423);
      if (action === "reentry_info") return reply({ ok: true });

      // La base vuelve a comprobar vigencia, ficha y limite de intentos
      // bajo bloqueo y rota la credencial de forma atomica.
      const sessionToken = randomBytes(32).toString("hex");
      stage = "reingreso_rpc";
      const { data, error: reentryError } = await supabase.rpc(
        "fp_cliente_reingresar_dispositivo", {
          ...args,
          p_pin_verifier: verifier(id, customerId, pin),
          p_new_session_digest: digest(sessionToken),
        }
      );
      if (reentryError) return failure(stage, reentryError);
      const result = obj(data);
      if (result.success !== true) {
        if (result.code === "pin_incorrect")
          return reply({ ok: false, code: "pin_incorrect" }, 400);
        if (result.code === "pin_locked")
          return reply({ ok: false, code: "pin_locked" }, 423);
        return unavailable();
      }
      if (result.business_id !== id) return failure("reingreso_formato");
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
