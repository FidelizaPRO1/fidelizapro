"use server";
// FidelizaPRO | NEG-38.4.3.3.4.3.1.2 | app/clientes/[id]/puntos/AccionesCanjesHistorial.ts
import {createClient} from "@/lib/supabase/server";
import {resolverContextoOperativo,permisoOperativo} from "@/lib/contexto-operativo";
import type {PermisoOperativo} from "@/lib/contexto-operativo";

type Ambito={p_business_id:string;p_customer_id:string;p_expected_user_id:string};
type Referencia=Ambito & {p_request_id:string};
type Canje=Referencia & {p_earned_reward_id:string;p_redemption_channel:"in_person"|"remote"};
type Reversion=Referencia & {p_operation_id:string;p_reason:string};
type Historial=Ambito & {p_before_created_at:string|null;p_before_operation_id:string|null};
type Accion="recompensas"|"canje_estado"|"canje_confirmar"|"canje_cancelar"|
 "historial"|"reversion_estado"|"reversion_confirmar"|"reversion_cancelar";

const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const objeto=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const ambitoValido=(v:unknown):v is Ambito=>objeto(v)
 &&uuid(v.p_business_id)&&uuid(v.p_customer_id)&&uuid(v.p_expected_user_id);
const referenciaValida=(v:unknown):v is Referencia=>ambitoValido(v)&&uuid((v as Referencia).p_request_id);
function canjeValido(v:unknown):v is Canje{
 if(!referenciaValida(v))return false;
 const s=v as Canje;
 return uuid(s.p_earned_reward_id)&&["in_person","remote"].includes(s.p_redemption_channel);
}
function reversionValida(v:unknown):v is Reversion{
 if(!referenciaValida(v))return false;
 const s=v as Reversion;
 return uuid(s.p_operation_id)&&typeof s.p_reason==="string"&&s.p_reason.trim().length>=1&&s.p_reason.length<=500;
}
function historialValido(v:unknown):v is Historial{
 if(!ambitoValido(v))return false;
 const s=v as Historial;
 return (s.p_before_created_at===null&&s.p_before_operation_id===null)
  ||(typeof s.p_before_created_at==="string"&&s.p_before_created_at.length<=64
  &&Number.isFinite(Date.parse(s.p_before_created_at))&&uuid(s.p_before_operation_id));
}
function fallo(code:string){return {data:null,error:{code}};}

// Se conserva la estructura JSON de las RPC existentes; cada formulario valida sus campos.
type ResultadoRPC={data:any;error:{code:string}|null};
async function ejecutar(accion:Accion,entrada:unknown):Promise<ResultadoRPC>{
 try{
  if(!ambitoValido(entrada))return fallo("SOLICITUD_INVALIDA");
  const esCanje=accion.startsWith("canje_");
  const esReversion=accion.startsWith("reversion_");
  if(esCanje&&!canjeValido(entrada))return fallo("SOLICITUD_INVALIDA");
  if(esReversion&&!reversionValida(entrada))return fallo("SOLICITUD_INVALIDA");
  if(accion==="historial"&&!historialValido(entrada))return fallo("SOLICITUD_INVALIDA");
  const requeridos:PermisoOperativo[]=esReversion?["clientes","historial","reversion"]:
   accion==="historial"?["clientes","historial"]:["clientes","canjes"];
  const supabase=await createClient();
  const acceso=await resolverContextoOperativo(supabase,requeridos,{
   usuarioId:entrada.p_expected_user_id,negocioId:entrada.p_business_id
  });
  if(!acceso.success)return fallo(acceso.code);
  const ambito={
   p_business_id:acceso.contexto.negocioId,p_customer_id:entrada.p_customer_id,
   p_expected_user_id:acceso.contexto.usuarioId
  };
  const {data:ficha,error:eFicha}=await supabase.from("customers")
   .select("id,business_id").eq("id",ambito.p_customer_id)
   .eq("business_id",ambito.p_business_id).maybeSingle();
  if(eFicha)return fallo("ERROR_SERVIDOR");
  if(!ficha||ficha.id!==ambito.p_customer_id||ficha.business_id!==ambito.p_business_id)
   return fallo("ACCESO_DENEGADO");
  const coincide=(data:unknown):data is Record<string,unknown>=>objeto(data)
   &&data.business_id===ambito.p_business_id&&data.customer_id===ambito.p_customer_id;
  if(accion==="recompensas"){
   const {data,error}=await supabase.rpc("consultar_recompensas_obtenidas_cliente",ambito);
   return !error&&coincide(data)&&Array.isArray(data.rewards)?{data,error:null}:fallo("RESULTADO_NO_CONFIRMADO");
  }
  if(accion==="historial"){
   const s=entrada as Historial;
   const {data,error}=await supabase.rpc("consultar_historial_operaciones_fidelizacion_paginado",{
    ...ambito,p_before_created_at:s.p_before_created_at,p_before_operation_id:s.p_before_operation_id
   });
   if(error||!coincide(data)||!Array.isArray(data.operations))return fallo("RESULTADO_NO_CONFIRMADO");
   // La capacidad de revertir nunca se deriva exclusivamente de poder leer el historial.
   return {data:{...data,can_manage_reversals:data.can_manage_reversals===true&&
    permisoOperativo(acceso.contexto,"reversion")},error:null};
  }
  if(esCanje){
   const s=entrada as Canje;
   const ref={...ambito,p_earned_reward_id:s.p_earned_reward_id,
    p_request_id:s.p_request_id,p_redemption_channel:s.p_redemption_channel};
   const verificar=(d:unknown):d is Record<string,unknown>=>coincide(d)
    &&d.earned_reward_id===ref.p_earned_reward_id&&d.request_id===ref.p_request_id;
   if(accion==="canje_estado"){
    const {data,error}=await supabase.rpc("consultar_estado_canje_recompensa_obtenida",ref);
    return !error&&verificar(data)?{data,error:null}:fallo("RESULTADO_NO_CONFIRMADO");
   }
   if(accion==="canje_cancelar"){
    const {data,error}=await supabase.rpc("cancelar_solicitud_canje_recompensa_obtenida",{
     ...ref,p_reason:"Cancelación solicitada por el responsable del negocio."
    });
    return !error&&verificar(data)?{data,error:null}:fallo("RESULTADO_NO_CONFIRMADO");
   }
   // La RPC de estado comprueba la pertenencia exacta de la recompensa a la ficha
   // antes de invocar la RPC de escritura, que conserva su idempotencia.
   const estado=await supabase.rpc("consultar_estado_canje_recompensa_obtenida",ref);
   if(estado.error||!verificar(estado.data))return fallo("RESULTADO_NO_CONFIRMADO");
   if(estado.data.status==="redeemed")return {data:estado.data,error:null};
   if(estado.data.status!=="not_found")return fallo("RESULTADO_NO_CONFIRMADO");
   const {data,error}=await supabase.rpc("confirmar_canje_recompensa_obtenida_segura",{
    p_business_id:ref.p_business_id,p_earned_reward_id:ref.p_earned_reward_id,
    p_expected_user_id:ref.p_expected_user_id,p_request_id:ref.p_request_id,
    p_redemption_channel:ref.p_redemption_channel
   });
   return !error&&verificar(data)?{data,error:null}:fallo("RESULTADO_NO_CONFIRMADO");
  }
  const s=entrada as Reversion;
  const ref={...ambito,p_operation_id:s.p_operation_id,p_request_id:s.p_request_id,p_reason:s.p_reason};
  const verificar=(d:unknown):d is Record<string,unknown>=>coincide(d)
   &&d.operation_id===ref.p_operation_id&&d.request_id===ref.p_request_id;
  if(accion==="reversion_estado"){
   const {data,error}=await supabase.rpc("consultar_estado_reversion_fidelizacion",ref);
   return !error&&verificar(data)?{data,error:null}:fallo("RESULTADO_NO_CONFIRMADO");
  }
  if(accion==="reversion_cancelar"){
   const {data,error}=await supabase.rpc("cancelar_solicitud_reversion_fidelizacion",{
    ...ref,p_cancellation_reason:"Cancelación solicitada por el administrador."
   });
   return !error&&verificar(data)?{data,error:null}:fallo("RESULTADO_NO_CONFIRMADO");
  }
  const estado=await supabase.rpc("consultar_estado_reversion_fidelizacion",ref);
  if(estado.error||!verificar(estado.data))return fallo("RESULTADO_NO_CONFIRMADO");
  if(estado.data.status==="reversed")return {data:estado.data,error:null};
  if(estado.data.status!=="not_found")return fallo("RESULTADO_NO_CONFIRMADO");
  const {data,error}=await supabase.rpc("revertir_operacion_fidelizacion_segura",{
   p_business_id:ref.p_business_id,p_operation_id:ref.p_operation_id,
   p_expected_user_id:ref.p_expected_user_id,p_request_id:ref.p_request_id,p_reason:ref.p_reason
  });
  return !error&&verificar(data)?{data,error:null}:fallo("RESULTADO_NO_CONFIRMADO");
 }catch{return fallo("RESULTADO_NO_CONFIRMADO");}
}
export async function consultarRecompensasFicha(entrada:Ambito){return ejecutar("recompensas",entrada);}
export async function consultarEstadoCanjeFicha(entrada:Canje){return ejecutar("canje_estado",entrada);}
export async function confirmarCanjeFicha(entrada:Canje){return ejecutar("canje_confirmar",entrada);}
export async function cancelarCanjeFicha(entrada:Canje){return ejecutar("canje_cancelar",entrada);}
export async function consultarHistorialFicha(entrada:Historial){return ejecutar("historial",entrada);}
export async function consultarEstadoReversionFicha(entrada:Reversion){return ejecutar("reversion_estado",entrada);}
export async function confirmarReversionFicha(entrada:Reversion){return ejecutar("reversion_confirmar",entrada);}
export async function cancelarReversionFicha(entrada:Reversion){return ejecutar("reversion_cancelar",entrada);}
