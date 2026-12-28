// FidelizaPRO | NEG-38.4.3.3.1.1 | lib/contexto-operativo.ts
import "server-only";
import type { createClient } from "@/lib/supabase/server";

const CLAVES=[
 "clientes","registro","compras","canjes","reversion","programas","agenda",
 "estadisticas","exportar","negocio","crm","contactos","cumpleanos",
 "inactivos","referidos","accesos_clientes","historial"
] as const;
export type PermisoOperativo=typeof CLAVES[number];
export type RolOperativo="owner"|"admin"|"employee";
type ClienteServidor=Awaited<ReturnType<typeof createClient>>;
export type AmbitoOperativo={usuarioId:string;negocioId:string};
export type ContextoOperativo=AmbitoOperativo&{
 rol:RolOperativo;
 enforcement:boolean;
 permisos:Record<PermisoOperativo,boolean>|null;
};
export type ResultadoContextoOperativo=
 |{success:true;contexto:ContextoOperativo}
 |{success:false;code:"SESION_REQUERIDA"|"ACCESO_DENEGADO"|"ERROR_SERVIDOR"};

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esUUID=(v:unknown):v is string=>typeof v==="string"&&UUID.test(v);
const esRol=(v:unknown):v is RolOperativo=>v==="owner"||v==="admin"||v==="employee";
const obj=(v:unknown):Record<string,unknown>|null=>
 v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:null;

export function permisoOperativo(ctx:ContextoOperativo,permiso:PermisoOperativo):boolean{
 if(!CLAVES.includes(permiso))return false;
 if(ctx.rol!=="owner"&&["estadisticas","exportar","contactos","negocio","cumpleanos","inactivos","referidos"].includes(permiso))return false;
 if(ctx.enforcement)return ctx.permisos?.[permiso]===true;
 // Compatibilidad anterior, no se conceden permisos individuales antes de activar.
 // Las condiciones originales de plan y acceso de cada RPC siguen aplicando.
 return ctx.rol==="owner"||ctx.rol==="admin";
}

// Obten el contexto desde el servidor con la misma sesion que ejecutara la operacion.
// Ningun negocio, actor o rol recibido del navegador se usa como autorizacion.
// No cachear esta funcion: las revocaciones se verifican en cada operacion.
export async function resolverContextoOperativo(
 supabase:ClienteServidor,
 requeridos:readonly PermisoOperativo[],
 esperado?:AmbitoOperativo
):Promise<ResultadoContextoOperativo>{
 try{
  if(!Array.isArray(requeridos)||requeridos.length===0||requeridos.length>CLAVES.length||
     !requeridos.every(p=>CLAVES.includes(p)))return {success:false,code:"ACCESO_DENEGADO"};
  if(esperado!==undefined&&(!esperado||!esUUID(esperado.usuarioId)||!esUUID(esperado.negocioId)))
   return {success:false,code:"ACCESO_DENEGADO"};
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user||!esUUID(user.id))return {success:false,code:"SESION_REQUERIDA"};
  if(esperado&&esperado.usuarioId!==user.id)return {success:false,code:"ACCESO_DENEGADO"};

  // No seleccionar el primer negocio ni unir permisos. Las pantallas actuales
  // utilizan exactamente un negocio activo por cuenta en su contexto operativo.
  const {data:miembros,error:eMiembros}=await supabase.from("business_members")
   .select("business_id,role").eq("user_id",user.id).eq("is_active",true)
   .in("role",["owner","admin","employee"]).limit(2);
  if(eMiembros||!Array.isArray(miembros))return {success:false,code:"ERROR_SERVIDOR"};
  if(miembros.length!==1)return {success:false,code:"ACCESO_DENEGADO"};
  const m=miembros[0];
  if(!esUUID(m.business_id)||!esRol(m.role))return {success:false,code:"ERROR_SERVIDOR"};
  if(esperado&&esperado.negocioId!==m.business_id)return {success:false,code:"ACCESO_DENEGADO"};

  const {data:negocio,error:eNegocio}=await supabase.from("businesses")
   .select("id,owner_id").eq("id",m.business_id).eq("active",true).maybeSingle();
  if(eNegocio)return {success:false,code:"ERROR_SERVIDOR"};
  if(!negocio||negocio.id!==m.business_id||!esUUID(negocio.owner_id))
   return {success:false,code:"ACCESO_DENEGADO"};
  if((m.role==="owner")!==(negocio.owner_id===user.id))
   return {success:false,code:"ACCESO_DENEGADO"};

  // El motor protegido verifica vigencia, rol real y version aplicada.
  const {data,error}=await supabase.rpc("fp_team_my_access",{p_business:m.business_id});
  const acceso=obj(data);
  const permisos=obj(acceso?.permissions);
  if(error||!acceso||acceso.business_id!==m.business_id||acceso.role!==m.role||
    typeof acceso.enforcement_enabled!=="boolean"||!permisos||
    !CLAVES.every(p=>typeof permisos[p]==="boolean"))
   return {success:false,code:"ERROR_SERVIDOR"};

  const contexto:ContextoOperativo={
   usuarioId:user.id,negocioId:m.business_id,rol:m.role,
   enforcement:acceso.enforcement_enabled,
   permisos:acceso.enforcement_enabled
    ?Object.fromEntries(CLAVES.map(p=>[p,permisos[p]])) as Record<PermisoOperativo,boolean>
    :null
  };
  if(!requeridos.every(p=>permisoOperativo(contexto,p)))
   return {success:false,code:"ACCESO_DENEGADO"};
  return {success:true,contexto};
 }catch{
  // Un error nunca se interpreta como permiso.
  return {success:false,code:"ERROR_SERVIDOR"};
 }
}
