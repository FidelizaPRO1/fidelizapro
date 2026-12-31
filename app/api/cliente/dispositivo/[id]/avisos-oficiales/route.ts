// FidelizaPRO | FP-24.2.3.10.1.4.6.2.2
// app/api/cliente/dispositivo/[id]/avisos-oficiales/route.ts
// Ruta protegida: no acepta identificadores de cliente ni credenciales de
// Supabase desde el navegador. Identidad por cookie/PIN o correo autenticado.
import { createHash } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSessionClient } from "../../../../../../lib/supabase/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const revalidate=0;

type Context={params:Promise<{id:string}>};
type Obj=Record<string,unknown>;
type Modo="device"|"email";
type Accion="dismiss"|"read";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN=/^[0-9a-f]{64}$/;
const LANGS=["es","en","pt","fr","it"] as const;
const KINDS=["information","news","important","maintenance"] as const;
const LIMIT=50;
const MAX_BODY=2048;
const obj=(v:unknown):v is Obj=>!!v&&typeof v==="object"&&!Array.isArray(v);
const uuid=(v:unknown):v is string=>typeof v==="string"&&UUID.test(v);
const date=(v:unknown):v is string=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const int=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const mode=(v:unknown):v is Modo=>v==="device"||v==="email";
const action=(v:unknown):v is Accion=>v==="dismiss"||v==="read";
const langs=(v:unknown):v is typeof LANGS[number]=>typeof v==="string"&&(LANGS as readonly string[]).includes(v);
const kind=(v:unknown):v is typeof KINDS[number]=>typeof v==="string"&&(KINDS as readonly string[]).includes(v);

const HEADERS={
 "Cache-Control":"private, no-store, max-age=0",
 "Pragma":"no-cache","Expires":"0","Vary":"Cookie",
 "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",
 "Cross-Origin-Resource-Policy":"same-origin"
};

function reply(body:Obj,status=200){return NextResponse.json(body,{status,headers:HEADERS});}
function error(code:string,status:number){return reply({ok:false,code},status);}
function failure(stage:string,e?:unknown){
 // Nunca se registran tokens, datos personales, cuerpos o mensajes SQL.
 const code=obj(e)&&typeof e.code==="string"&&/^[A-Z0-9]{5,10}$/.test(e.code)?e.code:"";
 console.warn("[FP-AVISOS-CLIENTE]",stage,code);
 return error("service_unavailable",503);
}

function service(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)throw new Error("Servicio no configurado");
 return createServiceClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}

function getDigest(req:NextRequest,id:string){
 const cookie=req.cookies.get("__Secure-fp_cliente_"+id.replace(/-/g,""))?.value??"";
 return TOKEN.test(cookie)?createHash("sha256").update(cookie,"utf8").digest("hex"):null;
}

function sameSiteGuard(req:NextRequest){
 const site=req.headers.get("sec-fetch-site");
 const origin=req.headers.get("origin");
 return site!=="cross-site"&&site!=="same-site"&&(!origin||origin===req.nextUrl.origin);
}
function validPost(req:NextRequest){
 return sameSiteGuard(req)&&req.headers.get("origin")===req.nextUrl.origin
   &&/^application\/json(?:\s*;.*)?$/i.test(req.headers.get("content-type")||"")
   &&req.nextUrl.searchParams.size===0;
}
function query(params:URLSearchParams){
 let valid=true;
 params.forEach((_v,k)=>{if(!["modo","idioma","offset"].includes(k)||params.getAll(k).length!==1)valid=false;});
 const modo=params.get("modo"),idioma=params.get("idioma")??"es",s=params.get("offset")??"0";
 if(!valid||!mode(modo)||!langs(idioma)||! /^(0|[1-9]\d{0,5})$/.test(s)||Number(s)>100000)return null;
 return {modo,idioma,offset:Number(s)};
}

async function readJson(req:NextRequest):Promise<Obj|null>{
 const declared=req.headers.get("content-length");
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX_BODY))return null;
 const reader=req.body?.getReader();if(!reader)return null;
 try{
   const chunks:Uint8Array[]=[];let length=0;
   while(true){
     const part=await reader.read();if(part.done)break;
     length+=part.value.byteLength;
     if(length>MAX_BODY){await reader.cancel();return null;}
     chunks.push(part.value);
   }
   const body:unknown=JSON.parse(Buffer.concat(chunks).toString("utf8"));
   return obj(body)?body:null;
 }catch{return null;}
 finally{reader.releaseLock();}
}

function safeLink(v:unknown):v is string|null{
 if(v===null)return true;
 if(typeof v!=="string"||v.length>2048||/[\s<>"\\]/.test(v)||
  !/^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(?::[0-9]{1,5})?(?:[/?#].*)?$/.test(v))return false;
 try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}
}

function projectNotice(v:unknown,lang:typeof LANGS[number],asOf:number,banner:boolean){
 if(!obj(v)||!uuid(v.id)||!int(v.revision)||v.revision<1||!kind(v.kind)||
  typeof v.title!=="string"||!v.title.trim()||v.title.length>80||
  typeof v.message!=="string"||!v.message.trim()||v.message.length>500||
  !langs(v.language_used)||typeof v.fallback_to_es!=="boolean"||
  v.fallback_to_es!==(v.language_used!==lang)||
  (v.language_used!==lang&&v.language_used!=="es")||
  !date(v.starts_at)||!date(v.ends_at)||Date.parse(v.starts_at)>asOf||
  Date.parse(v.ends_at)<=asOf||
  (v.banner_seconds!==null&&v.banner_seconds!==5&&v.banner_seconds!==10)||
  ((v.kind==="important"||v.kind==="maintenance")&&v.banner_seconds!==null)||
  typeof v.leido!=="boolean"||
  (v.leido?!date(v.read_at):v.read_at!==null)||!safeLink(v.link_url))return null;
 // El servidor proyecta solo los campos esperados, sin otras columnas privadas.
 return {id:v.id,revision:v.revision,kind:v.kind,title:v.title,message:v.message,
   language_used:v.language_used,fallback_to_es:v.fallback_to_es,
   starts_at:v.starts_at,ends_at:v.ends_at,
   banner_seconds:v.banner_seconds,leido:v.leido,read_at:v.read_at,
   link_url:v.link_url,channel:banner?"banner" as const:"inbox" as const};
}
function projectList(v:unknown,id:string,lang:typeof LANGS[number],offset:number){
 if(!obj(v)||v.ok!==true||v.scope!=="official_notices_customer_only"||
  v.business_id!==id||!uuid(v.customer_id)||!date(v.as_of)||v.requested_language!==lang||
  v.limit!==LIMIT||v.offset!==offset||!int(v.inbox_total)||!int(v.unread_count)||
  v.unread_count>v.inbox_total||!int(v.banner_total)||
  !Array.isArray(v.inbox)||!Array.isArray(v.banners)||
  v.inbox.length!==Math.min(LIMIT,Math.max(0,v.inbox_total-offset))||
  v.banners.length!==Math.min(10,v.banner_total))return null;
 const time=Date.parse(v.as_of);
 const inbox=v.inbox.map(x=>projectNotice(x,lang,time,false));
 const banners=v.banners.map(x=>projectNotice(x,lang,time,true));
 if(inbox.some(x=>x===null)||banners.some(x=>x===null)||
   new Set(inbox.map(x=>x?.id)).size!==inbox.length||
   new Set(banners.map(x=>x?.id)).size!==banners.length)return null;
 return {scope:v.scope,business_id:id,customer_id:v.customer_id,as_of:v.as_of,
   requested_language:lang,limit:LIMIT,offset,inbox_total:v.inbox_total,
   unread_count:v.unread_count,banner_total:v.banner_total,inbox,banners};
}
function projectMark(v:unknown,id:string,notice:string,accion:Accion){
 if(!obj(v)||v.ok!==true||v.scope!=="official_notices_customer_only"||
  v.business_id!==id||!uuid(v.customer_id)||v.notice_id!==notice||v.action!==accion||
  (v.dismissed_at!==null&&!date(v.dismissed_at))||(v.read_at!==null&&!date(v.read_at))||
  (accion==="dismiss"&&!date(v.dismissed_at))||(accion==="read"&&!date(v.read_at)))return null;
 return {scope:v.scope,business_id:id,customer_id:v.customer_id,notice_id:notice,
  action:accion,dismissed_at:v.dismissed_at,read_at:v.read_at};
}

export async function GET(req:NextRequest,{params}:Context){
 const {id}=await params;
 if(!uuid(id)||!sameSiteGuard(req))return error("invalid_request",400);
 const q=query(req.nextUrl.searchParams);
 if(!q)return error("invalid_request",400);
 try{
   let raw:unknown;
   if(q.modo==="device"){
     const digest=getDigest(req,id);
     if(!digest)return error("session_required",401);
     const r=await service().rpc("fp_cliente_avisos_oficiales_dispositivo_v1",{
       p_business_id:id,p_session_digest:digest,p_language:q.idioma,p_limit:LIMIT,p_offset:q.offset
     });
     if(r.error)return failure("device_list",r.error);
     raw=r.data;
   }else{
     const client=await createSessionClient();
     const auth=await client.auth.getUser();
     if(auth.error||!auth.data.user)return error("session_required",401);
     const r=await client.rpc("fp_cliente_avisos_oficiales_email_v1",{
       p_business_id:id,p_language:q.idioma,p_limit:LIMIT,p_offset:q.offset
     });
     if(r.error)return failure("email_list",r.error);
     raw=r.data;
   }
   if(raw===null||raw===undefined)return error("session_required",401);
   const avisos=projectList(raw,id,q.idioma,q.offset);
   return avisos?reply({ok:true,avisos}):failure("invalid_list");
 }catch(e){return failure("list_exception",e);}
}

export async function POST(req:NextRequest,{params}:Context){
 const {id}=await params;
 if(!uuid(id)||!validPost(req))return error("invalid_request",400);
 const p=await readJson(req);
 if(!p||Object.keys(p).length!==3||Object.keys(p).some(k=>!["modo","notice_id","action"].includes(k))
  ||!mode(p.modo)||!uuid(p.notice_id)||!action(p.action))return error("invalid_request",400);
 try{
   let raw:unknown;
   if(p.modo==="device"){
     const digest=getDigest(req,id);
     if(!digest)return error("session_required",401);
     const r=await service().rpc("fp_cliente_avisos_oficiales_marcar_dispositivo_v1",{
       p_business_id:id,p_session_digest:digest,p_notice_id:p.notice_id,p_action:p.action
     });
     if(r.error)return failure("device_mark",r.error);
     raw=r.data;
   }else{
     const client=await createSessionClient();
     const auth=await client.auth.getUser();
     if(auth.error||!auth.data.user)return error("session_required",401);
     const r=await client.rpc("fp_cliente_avisos_oficiales_marcar_email_v1",{
       p_business_id:id,p_notice_id:p.notice_id,p_action:p.action
     });
     if(r.error)return failure("email_mark",r.error);
     raw=r.data;
   }
   if(raw===null||raw===undefined)return error("session_required",401);
   if(obj(raw)&&raw.ok===false&&raw.code==="not_available")return error("not_available",409);
   const registro=projectMark(raw,id,p.notice_id,p.action);
   return registro?reply({ok:true,registro}):failure("invalid_mark");
 }catch(e){return failure("mark_exception",e);}
}
