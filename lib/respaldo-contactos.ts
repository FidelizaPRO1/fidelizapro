import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizarTelefono } from "@/lib/telefonia";

// FidelizaPRO | NEG-35.2.3.2
// Archivo: lib/respaldo-contactos.ts
// Adaptador unico de la interfaz para las RPC NEG-35.2.2.1/2/3 y la ruta
// app/api/respaldo-contactos/route.ts. Compatible con componentes cliente.
// No consulta tablas directamente ni guarda PII en localStorage/IndexedDB.
// No envia mensajes, no inicia llamadas ni importa contactos por si mismo.

export const IDIOMAS_RESPALDO = ["ES","EN","PT","FR","IT"] as const;
export type IdiomaRespaldo = typeof IDIOMAS_RESPALDO[number];
export type PlanRespaldo = "monthly" | "annual" | "lifetime";
export type CanalContacto = "call" | "whatsapp";
export type FuentePermiso = "in_person" | "phone" | "whatsapp" | "email" | "web" | "other";
export const FUENTES_PERMISO:readonly FuentePermiso[]=["in_person","phone","whatsapp","email","web","other"];
export type FormatoRespaldo = "xlsx" | "vcf";
export type EstadoTelefono = "valid" | "review" | "missing";
export type TelefonoRespaldo = {status:EstadoTelefono;international:string|null};
export type IdentidadRespaldo = {negocioId:string;usuarioEsperadoId:string};
export type CapacidadesRespaldo = {
  contacts:true;call:true;whatsapp:true;templates:5|10;
  excel_export:boolean;export_history:boolean;backup_reminder:boolean;page_size:20;
};
export type ContextoRespaldo = {
  business_id:string;business_name:string;business_country:string|null;
  time_zone:string|null;plan:PlanRespaldo;capabilities:CapacidadesRespaldo;
};
export type ContactoRespaldo = {
  customer_id:string;full_name:string|null;phone_raw:string|null;email:string|null;
  phone_present:boolean;whatsapp_authorized:boolean;whatsapp_permission_event_id:string|null;
  call_authorized:boolean;call_permission_event_id:string|null;
};
export type ListaContactosRespaldo = ContextoRespaldo & {
  schema_version:1;source:"customers";server_time:string;
  summary:{total_contacts:number;with_phone:number;with_email:number};
  page:number;page_size:20;total_filtered:number;total_pages:number;items:ContactoRespaldo[];
  phone_policy:"preserve_original_validate_international_no_guessed_prefix";
  contact_policy:"separate_current_permission_per_channel";
};
export type ConfiguracionRespaldo = ContextoRespaldo & {
  locale:IdiomaRespaldo;version:number;templates:string[];default_templates:string[];
  reminder_enabled:boolean;variables:["{nombre}","{negocio}"];
};
export type PermisoContacto = {
  channel:CanalContacto;event_id:string;customer_id:string;
  permission_event_id:string;authorized:boolean;recorded_at:string;source:FuentePermiso;
};
export type PreparacionBloqueada = {
  ok:false;error:"CONTACT_PERMISSION_REQUIRED"|"PHONE_REVIEW_REQUIRED"|"PHONE_MISSING";
  channel:CanalContacto;customer_id:string;permission_event_id?:string|null;
};
type PreparacionBase = {
  ok:true;customer_id:string;phone_raw:string;business_country:string|null;
  phone_international:string;permission_event_id:string;status:"PREPARED_NOT_SENT";
  requires_phone_validation:true;
};
export type LlamadaPreparada = PreparacionBase & {channel:"call"};
export type WhatsAppPreparado = PreparacionBase & {
  channel:"whatsapp";locale:IdiomaRespaldo;template_number:number;assignment_id:string;
  settings_version:number;message:string;reused_assignment:boolean;template_limit:5|10;
};
export type PreparacionContacto=PreparacionBloqueada|LlamadaPreparada|WhatsAppPreparado;
export type RespaldoGenerado = {
  export_id:string;format:FormatoRespaldo;generated_at:string;contact_count:number;
  file_bytes:number;phone_valid_count:number;phone_review_count:number;phone_missing_count:number;
  status:"generated";download_verified:false;import_verified:false;
};
export type HistorialRespaldo = ContextoRespaldo & {
  page:number;page_size:20;total:number;total_pages:number;items:RespaldoGenerado[];
  last_generated_at:string|null;version:number;reminder_enabled:boolean;reminder_days:30;
  reminder_started_at:string|null;next_reminder_at:string|null;reminder_due:boolean;
  reminder_type:"in_app_only";download_verified:false;
};
export type ArchivoRespaldo = {
  blob:Blob;nombre:string;formato:FormatoRespaldo;modo:"masivo"|"individual";
  contactos:number;validos:number;revisar:number;sinTelefono:number;generadoEn:string|null;
};
export type CodigoErrorRespaldo =
  |"INVALID_REQUEST"|"INVALID_RESPONSE"|"SESSION_REQUIRED"|"ACCESS_DENIED"
  |"STALE_CONFIGURATION"|"RPC_UNAVAILABLE"|"TEMPLATES_INVALID"
  |"PHONE_REVIEW_REQUIRED"|"PHONE_MISSING"|"CONTACT_PERMISSION_REQUIRED"
  |"EXPORT_TOO_LARGE"|"EXPORT_REQUEST_CHANGED"|"EXPORT_UNAVAILABLE"|"NO_CONTACTS"
  |"DOWNLOAD_INVALID"|"COPY_UNAVAILABLE"|"ABORTED";
export class ErrorRespaldo extends Error{
  constructor(public readonly code:CodigoErrorRespaldo){super(code);this.name="ErrorRespaldo";}
}

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const E164=/^\+[1-9][0-9]{6,14}$/;
const PAGE_SIZE=20;
const FILE_LIMIT=4*1024*1024;
const EXPORT_LIMIT=10000;
const record=(v:unknown):v is Record<string,unknown>=>typeof v==="object"&&v!==null&&!Array.isArray(v);
const uuid=(v:unknown):v is string=>typeof v==="string"&&UUID.test(v);
const entero=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const positivo=(v:unknown):v is number=>entero(v)&&v>=1;
const strNull=(v:unknown):v is string|null=>v===null||typeof v==="string";
const uuidNull=(v:unknown):v is string|null=>v===null||uuid(v);
const fecha=(v:unknown):v is string=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const fechaNull=(v:unknown):v is string|null=>v===null||fecha(v);
const idioma=(v:unknown):v is IdiomaRespaldo=>typeof v==="string"&&(IDIOMAS_RESPALDO as readonly string[]).includes(v);
const canal=(v:unknown):v is CanalContacto=>v==="call"||v==="whatsapp";
const fuente=(v:unknown):v is FuentePermiso=>typeof v==="string"&&(FUENTES_PERMISO as readonly string[]).includes(v);
const formato=(v:unknown):v is FormatoRespaldo=>v==="xlsx"||v==="vcf";
const longitud=(s:string)=>Array.from(s).length;
const invalid=():never=>{throw new ErrorRespaldo("INVALID_RESPONSE");};
function igualId(a:string,b:string){return a.toLowerCase()===b.toLowerCase();}
function idArgs(identity:IdentidadRespaldo){
  if(!uuid(identity.negocioId)||!uuid(identity.usuarioEsperadoId))throw new ErrorRespaldo("INVALID_REQUEST");
  return {p_business_id:identity.negocioId.toLowerCase(),p_expected_user_id:identity.usuarioEsperadoId.toLowerCase()};
}
function pageArg(page:number){if(!positivo(page)||page>50000)throw new ErrorRespaldo("INVALID_REQUEST");return page;}
function checkCliente(id:string){if(!uuid(id))throw new ErrorRespaldo("INVALID_REQUEST");return id.toLowerCase();}
function checkIdioma(value:IdiomaRespaldo){if(!idioma(value))throw new ErrorRespaldo("INVALID_REQUEST");return value;}
export function nuevaSolicitudRespaldo():string{
  if(typeof globalThis.crypto?.randomUUID!=="function")throw new ErrorRespaldo("INVALID_REQUEST");
  return globalThis.crypto.randomUUID();
}

function rpcError(e:unknown):never{
  const code=record(e)&&typeof e.code==="string"?e.code:"";
  if(code==="42501")throw new ErrorRespaldo("ACCESS_DENIED");
  if(code==="PGRST301"||code==="PGRST302"||code==="PGRST303")throw new ErrorRespaldo("SESSION_REQUIRED");
  if(code==="40001")throw new ErrorRespaldo("STALE_CONFIGURATION");
  if(code==="22023")throw new ErrorRespaldo("INVALID_REQUEST");
  if(code==="54000")throw new ErrorRespaldo("EXPORT_TOO_LARGE");
  throw new ErrorRespaldo("RPC_UNAVAILABLE");
}
async function rpc(client:SupabaseClient,name:string,args:Record<string,unknown>):Promise<unknown>{
  // Las RPC usan auth.uid() + usuario esperado + negocio, y comprueban
  // permisos/tipo de membresia en cada llamada. No confiar en la UI.
  const {data,error}=await client.rpc(name,args);
  if(error)rpcError(error);
  return data as unknown;
}
export async function comprobarSesionRespaldo(client:SupabaseClient,identity:IdentidadRespaldo){
  idArgs(identity);
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user||!igualId(user.id,identity.usuarioEsperadoId))
    throw new ErrorRespaldo("SESSION_REQUIRED");
}
function context(value:unknown,identity:IdentidadRespaldo):ContextoRespaldo{
  if(!record(value)||!uuid(value.business_id)||!igualId(value.business_id,identity.negocioId)
    ||typeof value.business_name!=="string"||!value.business_name.trim()
    ||!strNull(value.business_country)||!strNull(value.time_zone)
    ||(value.plan!=="monthly"&&value.plan!=="annual"&&value.plan!=="lifetime")
    ||!record(value.capabilities))return invalid();
  const c=value.capabilities,premium=value.plan!=="monthly";
  if(c.contacts!==true||c.call!==true||c.whatsapp!==true||c.page_size!==20
    ||c.templates!==(premium?10:5)||c.excel_export!==premium
    ||c.export_history!==premium||c.backup_reminder!==premium)return invalid();
  return {business_id:value.business_id,business_name:value.business_name,
    business_country:value.business_country,time_zone:value.time_zone,plan:value.plan,
    capabilities:{contacts:true,call:true,whatsapp:true,page_size:20,templates:premium?10:5,
      excel_export:premium,export_history:premium,backup_reminder:premium}};
}
function verifyPage(page:unknown,pageSize:unknown,totalPages:unknown,total:unknown,items:unknown){
  if(!positivo(page)||pageSize!==PAGE_SIZE||!positivo(totalPages)||!entero(total)
    ||totalPages!==Math.max(1,Math.ceil(total/PAGE_SIZE))||page>totalPages||!Array.isArray(items)
    ||items.length!==Math.min(PAGE_SIZE,Math.max(0,total-(page-1)*PAGE_SIZE)))return invalid();
}
function contacto(value:unknown):ContactoRespaldo{
  if(!record(value)||!uuid(value.customer_id)||!strNull(value.full_name)||!strNull(value.phone_raw)
    ||!strNull(value.email)||typeof value.phone_present!=="boolean"
    ||value.phone_present!==(value.phone_raw!==null)
    ||typeof value.whatsapp_authorized!=="boolean"||typeof value.call_authorized!=="boolean"
    ||!uuidNull(value.whatsapp_permission_event_id)||!uuidNull(value.call_permission_event_id)
    ||(value.whatsapp_authorized&&value.whatsapp_permission_event_id===null)
    ||(value.call_authorized&&value.call_permission_event_id===null))return invalid();
  return {customer_id:value.customer_id,full_name:value.full_name,phone_raw:value.phone_raw,email:value.email,
    phone_present:value.phone_present,whatsapp_authorized:value.whatsapp_authorized,
    whatsapp_permission_event_id:value.whatsapp_permission_event_id,call_authorized:value.call_authorized,
    call_permission_event_id:value.call_permission_event_id};
}
function uniqueIds(ids:string[]){if(new Set(ids.map(s=>s.toLowerCase())).size!==ids.length)return invalid();}
export async function consultarContactosRespaldo(client:SupabaseClient,identity:IdentidadRespaldo,search="",page=1):Promise<ListaContactosRespaldo>{
  if(typeof search!=="string"||longitud(search.trim())>150)throw new ErrorRespaldo("INVALID_REQUEST");
  const data=await rpc(client,"fp_contactos_consultar",{...idArgs(identity),p_search:search.trim(),p_page:pageArg(page)});
  const ctx=context(data,identity);
  if(!record(data)||data.schema_version!==1||data.source!=="customers"||!fecha(data.server_time)
    ||data.phone_policy!=="preserve_original_validate_international_no_guessed_prefix"
    ||data.contact_policy!=="separate_current_permission_per_channel"||!record(data.summary)
    ||!entero(data.summary.total_contacts)||!entero(data.summary.with_phone)||!entero(data.summary.with_email)
    ||data.summary.with_phone>data.summary.total_contacts||data.summary.with_email>data.summary.total_contacts
    ||!entero(data.total_filtered)||data.total_filtered>data.summary.total_contacts)return invalid();
  verifyPage(data.page,data.page_size,data.total_pages,data.total_filtered,data.items);
  const items=(data.items as unknown[]).map(contacto);
  uniqueIds(items.map(x=>x.customer_id));
  return {...ctx,schema_version:1,source:"customers",server_time:data.server_time,
    summary:{total_contacts:data.summary.total_contacts,with_phone:data.summary.with_phone,with_email:data.summary.with_email},
    page:data.page as number,page_size:20,total_filtered:data.total_filtered,total_pages:data.total_pages as number,items,
    phone_policy:"preserve_original_validate_international_no_guessed_prefix",contact_policy:"separate_current_permission_per_channel"};
}

// Misma politica que el generador NEG-35.2.3.1 y el registro existente.
// Comparar interpretacion nacional/internacional, no adivinar un indicativo.
// El estado valid NO confirma que WhatsApp exista ni concede consentimiento.
export function telefonoContactoRespaldo(rawValue:string|null,countryValue:string|null):TelefonoRespaldo{
  const raw=(rawValue??"").trim();
  const country=countryValue&&/^[A-Za-z]{2}$/.test(countryValue)?countryValue.toUpperCase():null;
  if(!raw)return {status:"missing",international:null};
  if(raw.length>60||!/^[+0-9 ().-]+$/.test(raw)
    ||(raw.includes("+")&&!raw.startsWith("+"))||(raw.match(/\+/g)??[]).length>1)
    return {status:"review",international:null};
  const evaluate=(text:string,region:string|null):string|null=>{
    const parsed=normalizarTelefono(text,region);
    if(!parsed.valido||typeof parsed.whatsapp!=="string")return null;
    const international="+"+parsed.whatsapp;
    return E164.test(international)?international:null;
  };
  try{
    let result:string|null;
    if(raw.startsWith("+")||raw.startsWith("00"))result=evaluate(raw,null);
    else{
      if(!country)return {status:"review",international:null};
      const international=evaluate("+"+raw.replace(/[^0-9]/g,""),null);
      const local=evaluate(raw,country);
      if(local&&international&&local!==international)return {status:"review",international:null};
      result=international??local;
    }
    return result?{status:"valid",international:result}:{status:"review",international:null};
  }catch{return {status:"review",international:null};}
}
export function validarModelosRespaldo(templates:readonly string[],limit:5|10):boolean{
  if(!Array.isArray(templates)||templates.length!==limit)return false;
  if(templates.some(t=>typeof t!=="string"||longitud(t)>1000||!t.trim()
    ||!t.includes("{nombre}")||!t.includes("{negocio}")||/[{}]/.test(t.replace(/\{(?:nombre|negocio)\}/g,""))))return false;
  return new Set(templates.map(t=>t.trim().toLowerCase())).size===limit;
}
function config(value:unknown,identity:IdentidadRespaldo,lang:IdiomaRespaldo):ConfiguracionRespaldo{
  const ctx=context(value,identity);
  if(!record(value)||value.locale!==lang||!positivo(value.version)||!Array.isArray(value.templates)
    ||!Array.isArray(value.default_templates)||typeof value.reminder_enabled!=="boolean"
    ||(!ctx.capabilities.backup_reminder&&value.reminder_enabled)
    ||!Array.isArray(value.variables)||value.variables.length!==2||value.variables[0]!=="{nombre}"||value.variables[1]!=="{negocio}")return invalid();
  // Tras subir de plan, las variantes premium ocultas se conservan. Pueden
  // coincidir en texto por una personalizacion mensual posterior; permitir
  // verlas/editar, pero no guardar duplicados en el conjunto permitido.
  const structurallyValid=(a:unknown[])=>a.length===ctx.capabilities.templates&&a.every(t=>
    typeof t==="string"&&longitud(t)<=1000&&!!t.trim()&&t.includes("{nombre}")&&t.includes("{negocio}")
    &&!/[{}]/.test(t.replace(/\{(?:nombre|negocio)\}/g,"")));
  if(!structurallyValid(value.templates)||!structurallyValid(value.default_templates))return invalid();
  return {...ctx,locale:lang,version:value.version,templates:[...value.templates] as string[],
    default_templates:[...value.default_templates] as string[],reminder_enabled:value.reminder_enabled,
    variables:["{nombre}","{negocio}"]};
}
export async function consultarMensajesRespaldo(client:SupabaseClient,identity:IdentidadRespaldo,lang:IdiomaRespaldo):Promise<ConfiguracionRespaldo>{
  return config(await rpc(client,"fp_contactos_configuracion",{...idArgs(identity),p_locale:checkIdioma(lang)}),identity,lang);
}
export async function guardarMensajesRespaldo(client:SupabaseClient,identity:IdentidadRespaldo,actual:ConfiguracionRespaldo,templates:readonly string[]):Promise<ConfiguracionRespaldo>{
  if(!igualId(actual.business_id,identity.negocioId)||!positivo(actual.version)||!idioma(actual.locale))throw new ErrorRespaldo("INVALID_REQUEST");
  if(!validarModelosRespaldo(templates,actual.capabilities.templates))throw new ErrorRespaldo("TEMPLATES_INVALID");
  const data=await rpc(client,"fp_contactos_guardar_mensajes",{...idArgs(identity),p_locale:actual.locale,
    p_expected_version:actual.version,p_templates:templates.map(s=>s.trim())});
  return config(data,identity,actual.locale);
}
export async function registrarPermisoRespaldo(client:SupabaseClient,identity:IdentidadRespaldo,input:{
  customerId:string;channel:CanalContacto;requestId:string;authorized:boolean;source:FuentePermiso;evidenceNote?:string;
}):Promise<PermisoContacto>{
  if(!canal(input.channel)||!uuid(input.requestId)||typeof input.authorized!=="boolean"
    ||!fuente(input.source)||(input.evidenceNote!==undefined&&(typeof input.evidenceNote!=="string"||longitud(input.evidenceNote.trim())>250)))
    throw new ErrorRespaldo("INVALID_REQUEST");
  const customer=checkCliente(input.customerId);
  const data=await rpc(client,"fp_contactos_registrar_permiso",{...idArgs(identity),p_customer_id:customer,p_channel:input.channel,
    p_request_id:input.requestId,p_authorized:input.authorized,p_source:input.source,p_evidence_note:input.evidenceNote?.trim()||null});
  if(!record(data)||data.channel!==input.channel||!uuid(data.event_id)||!uuid(data.customer_id)
    ||!igualId(data.customer_id,customer)||!uuid(data.permission_event_id)||typeof data.authorized!=="boolean"
    ||!fecha(data.recorded_at)||!fuente(data.source))return invalid();
  // Una autorizacion posterior puede haber cambiado el estado. Devolver
  // el permiso VIGENTE; no asumir que coincide con el boton pulsado.
  return {channel:input.channel,event_id:data.event_id,customer_id:data.customer_id,
    permission_event_id:data.permission_event_id,authorized:data.authorized,recorded_at:data.recorded_at,source:data.source};
}
export async function prepararContactoRespaldo(client:SupabaseClient,identity:IdentidadRespaldo,input:{
  customerId:string;channel:CanalContacto;locale:IdiomaRespaldo;previousAssignmentId?:string|null;
}):Promise<PreparacionContacto>{
  const customer=checkCliente(input.customerId);
  if(!canal(input.channel)||!idioma(input.locale)
    ||(input.previousAssignmentId!=null&&(!uuid(input.previousAssignmentId)||input.channel!=="whatsapp")))
    throw new ErrorRespaldo("INVALID_REQUEST");
  const data=await rpc(client,"fp_contactos_preparar",{...idArgs(identity),p_customer_id:customer,p_channel:input.channel,
    p_locale:input.locale,p_previous_assignment_id:input.previousAssignmentId??null});
  if(!record(data)||data.channel!==input.channel||!uuid(data.customer_id)||!igualId(data.customer_id,customer))return invalid();
  if(data.ok===false){
    if(data.error!=="CONTACT_PERMISSION_REQUIRED"&&data.error!=="PHONE_REVIEW_REQUIRED")return invalid();
    if(data.permission_event_id!==undefined&&!uuidNull(data.permission_event_id))return invalid();
    return {ok:false,error:data.error,customer_id:customer,channel:input.channel,
      ...(data.permission_event_id!==undefined?{permission_event_id:data.permission_event_id}:{})};
  }
  if(data.ok!==true||data.status!=="PREPARED_NOT_SENT"||data.requires_phone_validation!==true
    ||typeof data.phone_raw!=="string"||!strNull(data.business_country)||!uuid(data.permission_event_id))return invalid();
  const phone=telefonoContactoRespaldo(data.phone_raw,data.business_country);
  if(phone.status!=="valid"||!phone.international)return {ok:false,customer_id:customer,channel:input.channel,
    error:phone.status==="missing"?"PHONE_MISSING":"PHONE_REVIEW_REQUIRED",permission_event_id:data.permission_event_id};
  const base:PreparacionBase={ok:true,customer_id:customer,phone_raw:data.phone_raw,
    business_country:data.business_country,phone_international:phone.international,
    permission_event_id:data.permission_event_id,status:"PREPARED_NOT_SENT",requires_phone_validation:true};
  if(input.channel==="call")return {...base,channel:"call"};
  if(data.locale!==input.locale||(data.template_limit!==5&&data.template_limit!==10)
    ||!positivo(data.template_number)||data.template_number>data.template_limit||!uuid(data.assignment_id)
    ||!entero(data.settings_version)||typeof data.message!=="string"||!data.message.trim()
    ||longitud(data.message)>2000||typeof data.reused_assignment!=="boolean")return invalid();
  return {...base,channel:"whatsapp",locale:input.locale,template_number:data.template_number,
    assignment_id:data.assignment_id,settings_version:data.settings_version,message:data.message,
    reused_assignment:data.reused_assignment,template_limit:data.template_limit};
}

// Crear enlace SOLO tras recibir preparacion autorizada y con telefono valido.
// El componente debe volver a llamar prepararContactoRespaldo al confirmar
// la apertura y verificar que el cliente/numero no cambio. No se envia nada.
export function enlaceLlamadaRespaldo(prepared:LlamadaPreparada):string{
  if(prepared.ok!==true||prepared.channel!=="call"||!E164.test(prepared.phone_international))
    throw new ErrorRespaldo("CONTACT_PERMISSION_REQUIRED");
  return "tel:"+prepared.phone_international;
}
export function enlaceWhatsAppRespaldo(prepared:WhatsAppPreparado,message=prepared.message):string{
  if(prepared.ok!==true||prepared.channel!=="whatsapp"||!E164.test(prepared.phone_international))
    throw new ErrorRespaldo("CONTACT_PERMISSION_REQUIRED");
  if(typeof message!=="string"||!message.trim()||longitud(message)>2000)throw new ErrorRespaldo("TEMPLATES_INVALID");
  try{return "https://wa.me/"+prepared.phone_international.slice(1)+"?text="+encodeURIComponent(message);}
  catch{throw new ErrorRespaldo("TEMPLATES_INVALID");}
}
export async function copiarTelefonoRespaldo(phone:TelefonoRespaldo){
  if(phone.status!=="valid"||!phone.international||!E164.test(phone.international))
    throw new ErrorRespaldo(phone.status==="missing"?"PHONE_MISSING":"PHONE_REVIEW_REQUIRED");
  if(typeof navigator==="undefined"||!navigator.clipboard?.writeText)throw new ErrorRespaldo("COPY_UNAVAILABLE");
  try{await navigator.clipboard.writeText(phone.international);}
  catch{throw new ErrorRespaldo("COPY_UNAVAILABLE");}
}

function evento(value:unknown):RespaldoGenerado{
  if(!record(value)||!uuid(value.export_id)||!formato(value.format)||!fecha(value.generated_at)
    ||!entero(value.contact_count)||value.contact_count>EXPORT_LIMIT||!positivo(value.file_bytes)||value.file_bytes>33554432
    ||!entero(value.phone_valid_count)||!entero(value.phone_review_count)||!entero(value.phone_missing_count)
    ||value.phone_valid_count+value.phone_review_count+value.phone_missing_count!==value.contact_count
    ||value.status!=="generated"||value.download_verified!==false||value.import_verified!==false)return invalid();
  return {export_id:value.export_id,format:value.format,generated_at:value.generated_at,
    contact_count:value.contact_count,file_bytes:value.file_bytes,phone_valid_count:value.phone_valid_count,
    phone_review_count:value.phone_review_count,phone_missing_count:value.phone_missing_count,
    status:"generated",download_verified:false,import_verified:false};
}
function historial(value:unknown,identity:IdentidadRespaldo):HistorialRespaldo{
  const ctx=context(value,identity);
  if(!ctx.capabilities.export_history||!record(value)||!entero(value.total)||!fechaNull(value.last_generated_at)
    ||!positivo(value.version)||typeof value.reminder_enabled!=="boolean"||value.reminder_days!==30
    ||!fechaNull(value.reminder_started_at)||!fechaNull(value.next_reminder_at)||typeof value.reminder_due!=="boolean"
    ||value.reminder_type!=="in_app_only"||value.download_verified!==false
    ||(value.total===0)!==(value.last_generated_at===null)
    ||(value.reminder_enabled?(value.reminder_started_at===null||value.next_reminder_at===null):
      (value.reminder_started_at!==null||value.next_reminder_at!==null||value.reminder_due)))return invalid();
  verifyPage(value.page,value.page_size,value.total_pages,value.total,value.items);
  const items=(value.items as unknown[]).map(evento);
  uniqueIds(items.map(x=>x.export_id));
  return {...ctx,page:value.page as number,page_size:20,total:value.total,total_pages:value.total_pages as number,items,
    last_generated_at:value.last_generated_at,version:value.version,reminder_enabled:value.reminder_enabled,
    reminder_days:30,reminder_started_at:value.reminder_started_at,next_reminder_at:value.next_reminder_at,
    reminder_due:value.reminder_due,reminder_type:"in_app_only",download_verified:false};
}
export async function consultarHistorialRespaldo(client:SupabaseClient,identity:IdentidadRespaldo,page=1):Promise<HistorialRespaldo>{
  return historial(await rpc(client,"fp_contactos_historial",{...idArgs(identity),p_page:pageArg(page)}),identity);
}
export async function guardarRecordatorioRespaldo(client:SupabaseClient,identity:IdentidadRespaldo,actual:HistorialRespaldo,enabled:boolean):Promise<HistorialRespaldo>{
  if(!igualId(actual.business_id,identity.negocioId)||!actual.capabilities.backup_reminder
    ||!positivo(actual.version)||typeof enabled!=="boolean")throw new ErrorRespaldo("INVALID_REQUEST");
  return historial(await rpc(client,"fp_contactos_guardar_recordatorio",{...idArgs(identity),p_expected_version:actual.version,p_enabled:enabled}),identity);
}

type OpcionesArchivo = {idioma:IdiomaRespaldo;signal?:AbortSignal} & (
  {modo:"individual";formato:"vcf";clienteId:string} |
  {modo:"masivo";formato:FormatoRespaldo;solicitudId:string}
);
const API_ERRORS:readonly CodigoErrorRespaldo[]=[
  "SESSION_REQUIRED","ACCESS_DENIED","PHONE_MISSING","PHONE_REVIEW_REQUIRED","EXPORT_TOO_LARGE",
  "EXPORT_REQUEST_CHANGED","EXPORT_UNAVAILABLE","NO_CONTACTS","INVALID_REQUEST",
];
function headerCount(headers:Headers,key:string){
  const value=headers.get(key);
  if(value===null||!/^\d+$/.test(value))throw new ErrorRespaldo("DOWNLOAD_INVALID");
  const n=Number(value);
  if(!entero(n)||n>EXPORT_LIMIT)throw new ErrorRespaldo("DOWNLOAD_INVALID");
  return n;
}
export async function generarArchivoRespaldo(client:SupabaseClient,identity:IdentidadRespaldo,options:OpcionesArchivo):Promise<ArchivoRespaldo>{
  idArgs(identity);checkIdioma(options.idioma);
  if(options.signal?.aborted)throw new ErrorRespaldo("ABORTED");
  const body={negocioId:identity.negocioId,usuarioEsperadoId:identity.usuarioEsperadoId,
    idioma:options.idioma,modo:options.modo,formato:options.formato,
    ...(options.modo==="individual"?{clienteId:checkCliente(options.clienteId)}:
      {solicitudId:checkCliente(options.solicitudId)})};
  if(!formato(body.formato)||(body.modo!=="individual"&&body.modo!=="masivo")||
    (body.modo==="individual"&&body.formato!=="vcf"))throw new ErrorRespaldo("INVALID_REQUEST");
  await comprobarSesionRespaldo(client,identity);
  if(options.signal?.aborted)throw new ErrorRespaldo("ABORTED");
  let response:Response;
  try{
    response=await fetch("/api/respaldo-contactos",{method:"POST",credentials:"same-origin",cache:"no-store",
      headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:options.signal});
  }catch{throw new ErrorRespaldo(options.signal?.aborted?"ABORTED":"EXPORT_UNAVAILABLE");}
  if(!response.ok){
    const e:unknown=await response.json().catch(()=>null);
    if(record(e)&&typeof e.error==="string"&&(API_ERRORS as readonly string[]).includes(e.error))
      throw new ErrorRespaldo(e.error as CodigoErrorRespaldo);
    throw new ErrorRespaldo(response.status===401?"SESSION_REQUIRED":response.status===403?"ACCESS_DENIED":
      response.status===413?"EXPORT_TOO_LARGE":"EXPORT_UNAVAILABLE");
  }
  const mime=(response.headers.get("content-type")??"").split(";")[0].trim().toLowerCase();
  const requiredMime=options.formato==="xlsx"?"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"text/vcard";
  const name=response.headers.get("content-disposition")?.match(/filename="([^"]+)"/i)?.[1]??"";
  const namePattern=options.modo==="individual"?/^FidelizaPRO-Contacto\.vcf$/:
    new RegExp("^FidelizaPRO-Contactos-\\d{4}-\\d{2}-\\d{2}\\."+options.formato+"$");
  if(mime!==requiredMime||!namePattern.test(name))throw new ErrorRespaldo("DOWNLOAD_INVALID");
  const length=response.headers.get("content-length");
  if(length!==null&&(!/^\d+$/.test(length)||!positivo(Number(length))||Number(length)>FILE_LIMIT))
    throw new ErrorRespaldo("DOWNLOAD_INVALID");
  const contactos=headerCount(response.headers,"X-FP-Contact-Count");
  const validos=headerCount(response.headers,"X-FP-Phone-Valid");
  const revisar=headerCount(response.headers,"X-FP-Phone-Review");
  const sinTelefono=headerCount(response.headers,"X-FP-Phone-Missing");
  const generadoEn=response.headers.get("X-FP-Generated-At");
  if(validos+revisar+sinTelefono!==contactos||
    (options.modo==="individual"?(contactos!==1||validos!==1||generadoEn!==null):!fecha(generadoEn)))
    throw new ErrorRespaldo("DOWNLOAD_INVALID");
  // Leer acotado para no acumular archivos inesperadamente grandes.
  if(!response.body)throw new ErrorRespaldo("DOWNLOAD_INVALID");
  const reader=response.body.getReader(),parts:Uint8Array<ArrayBuffer>[]=[];
  let size=0;
  try{
    while(true){
      if(options.signal?.aborted){await reader.cancel().catch(()=>{});throw new ErrorRespaldo("ABORTED");}
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>FILE_LIMIT){await reader.cancel().catch(()=>{});throw new ErrorRespaldo("EXPORT_TOO_LARGE");}
      parts.push(Uint8Array.from(value));
    }
  }catch(e){if(e instanceof ErrorRespaldo)throw e;throw new ErrorRespaldo(options.signal?.aborted?"ABORTED":"DOWNLOAD_INVALID");}
  finally{reader.releaseLock();}
  if(!size||(length!==null&&Number(length)!==size))throw new ErrorRespaldo("DOWNLOAD_INVALID");
  const blob=new Blob(parts,{type:requiredMime});
  if(options.formato==="xlsx"){
    const signature=new Uint8Array(await blob.slice(0,4).arrayBuffer());
    if(signature.length!==4||signature[0]!==0x50||signature[1]!==0x4b||signature[2]!==3||signature[3]!==4)
      throw new ErrorRespaldo("DOWNLOAD_INVALID");
  }else{
    const lines=(await blob.text()).split("\r\n");
    if(contactos===0||lines[0]!=="BEGIN:VCARD"||lines[lines.length-2]!=="END:VCARD"
      ||lines.filter(s=>s==="BEGIN:VCARD").length!==contactos||lines.filter(s=>s==="END:VCARD").length!==contactos)
      throw new ErrorRespaldo("DOWNLOAD_INVALID");
  }
  // No entregar datos de la cuenta anterior si se cerro/cambio de sesion.
  await comprobarSesionRespaldo(client,identity);
  if(options.signal?.aborted)throw new ErrorRespaldo("ABORTED");
  return {blob,nombre:name,formato:options.formato,modo:options.modo,contactos,validos,revisar,sinTelefono,generadoEn};
}
// Se solicita una descarga al navegador, no se afirma que fue guardada ni
// importada en la agenda. La interfaz debe explicarlo y ofrecer una accion
// explicita de guardar/compartir archivo, especialmente en telefonos.
export function solicitarDescargaRespaldo(archivo:ArchivoRespaldo){
  if(typeof document==="undefined"||typeof URL.createObjectURL!=="function"||!archivo.blob.size
    ||archivo.blob.size>FILE_LIMIT)throw new ErrorRespaldo("DOWNLOAD_INVALID");
  const url=URL.createObjectURL(archivo.blob);
  const a=document.createElement("a");a.href=url;a.download=archivo.nombre;a.rel="noopener";a.style.display="none";
  try{document.body.appendChild(a);a.click();}
  finally{a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);}
}
