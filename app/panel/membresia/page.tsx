// FidelizaPRO | NEG-36.1.3.2
// app/panel/membresia/page.tsx
// El layout del panel permanece intacto. Solo datos de la sesion autorizada.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MiMembresia, { type Membresia, type CapacidadClave } from "./MiMembresia";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const record=(v:unknown):Record<string,unknown> =>
  v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const num=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const positive=(v:unknown):v is number=>num(v)&&v>0;
const date=(v:unknown):v is string=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const keys:CapacidadClave[]=[
  "customers","active_programs","draft_programs","monthly_creations",
  "program_images","active_promotions","promotion_images"
];
const planKeys=[
  "clientes","programas_activos","borradores","creaciones_mes","imagenes_programas",
  "bytes_por_imagen_programa","promociones_activas","imagenes_promociones",
  "bytes_por_imagen_promocion"
];

function parse(raw:unknown,id:string):Membresia|null {
  const d=record(raw);
  if(d.business_id!==id||typeof d.business_name!=="string"||!d.business_name.trim()
    ||typeof d.time_zone!=="string"||!d.time_zone||d.status!=="active"
    ||typeof d.is_lifetime!=="boolean"||!date(d.server_time)
    ||!["monthly","annual","lifetime"].includes(String(d.plan))
    ||!["monthly","annual"].includes(String(d.benefits_plan)))return null;
  try{new Intl.DateTimeFormat("en-US",{timeZone:d.time_zone}).format(0);}catch{return null;}
  if(d.is_lifetime){
    if(d.plan!=="lifetime"||d.benefits_plan!=="annual"||d.period_start!==null||d.period_end!==null)return null;
  }else{
    if(d.plan!==d.benefits_plan||!date(d.period_start)||!date(d.period_end)
      ||Date.parse(d.period_start)>Date.parse(d.server_time)
      ||Date.parse(d.period_end)<=Date.parse(d.server_time))return null;
  }
  const cap=record(d.capacity);
  for(const k of keys){
    const c=record(cap[k]);
    if(!num(c.used)||!positive(c.max))return null;
    if(k==="active_promotions"&&!num(c.scheduled))return null;
    if((k==="program_images"||k==="promotion_images")&&!positive(c.max_bytes_per_image))return null;
  }
  const comparison=record(d.plan_comparison);
  for(const k of ["monthly","annual"]){
    const p=record(comparison[k]);
    if(!planKeys.every(field=>positive(p[field])))return null;
  }
  // Proyeccion explicita: no enviar a la interfaz campos no previstos.
  const capacity=Object.fromEntries(keys.map(k=>{
    const c=record(cap[k]);
    return [k,{
      used:c.used,max:c.max,
      ...(k==="active_promotions"?{scheduled:c.scheduled}:{}),
      ...(k==="program_images"||k==="promotion_images"?{max_bytes_per_image:c.max_bytes_per_image}:{})
    }];
  }));
  const plan_comparison=Object.fromEntries(["monthly","annual"].map(k=>{
    const p=record(comparison[k]);
    return [k,Object.fromEntries(planKeys.map(field=>[field,p[field]]))];
  }));
  return {
    business_id:d.business_id,business_name:d.business_name,time_zone:d.time_zone,
    plan:d.plan,benefits_plan:d.benefits_plan,status:d.status,is_lifetime:d.is_lifetime,
    period_start:d.period_start,period_end:d.period_end,server_time:d.server_time,
    capacity,plan_comparison
  } as Membresia;
}

export default async function MembresiaPage({
  searchParams
}: {
  searchParams: Promise<{ negocio?: string|string[] }>;
}) {
  const supabase=await createClient();
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)redirect("/login");

  const {data:members,error:memberError}=await supabase.from("business_members")
    .select("business_id").eq("user_id",user.id).eq("is_active",true)
    .in("role",["owner","admin"]);
  if(memberError||!Array.isArray(members))
    return <MiMembresia datos={null} opciones={[]} error/>;

  const ids=[...new Set(members.map(m=>m.business_id))];
  if(ids.some(id=>typeof id!=="string"||!UUID.test(id)))
    return <MiMembresia datos={null} opciones={[]} error/>;
  if(!ids.length)return <MiMembresia datos={null} opciones={[]}/>;

  const {data:negocios,error:businessError}=await supabase.from("businesses")
    .select("id,name").in("id",ids).eq("active",true).order("name");
  if(businessError||!Array.isArray(negocios))
    return <MiMembresia datos={null} opciones={[]} error/>;

  const disponibles:Membresia[]=[];
  let fallo=false;
  // Resolver exclusivamente negocios propios; la RPC verifica vigencia y rol.
  // No presentar licencias suspendidas ni negocios ajenos.
  // Procesar en lotes acotados para cuentas con varios negocios.
  for(let i=0;i<negocios.length;i+=4){
    const lote=negocios.slice(i,i+4);
    const resultados=await Promise.all(lote.map(async n=>{
      if(typeof n.id!=="string"||!ids.includes(n.id))return {datos:null,error:true};
      try{
        const {data,error}=await supabase.rpc("fp_negocio_mi_membresia",{
          p_business_id:n.id
        });
        if(error)return {datos:null,error:error.code!=="42501"};
        const datos=parse(data,n.id);
        return {datos,error:datos===null};
      }catch{return {datos:null,error:true};}
    }));
    for(const r of resultados){
      if(r.datos)disponibles.push(r.datos);
      if(r.error)fallo=true;
    }
  }
  const opciones=disponibles.map(d=>({id:d.business_id,nombre:d.business_name}));
  const {negocio}=await searchParams;
  if(negocio!==undefined){
    if(typeof negocio!=="string"||!UUID.test(negocio))
      return <MiMembresia datos={null} opciones={opciones} error/>;
    const elegido=disponibles.find(d=>d.business_id===negocio);
    return <MiMembresia datos={elegido??null} opciones={opciones} error={!elegido}/>;
  }
  // Solo elegir automaticamente si existe una sola membresia valida.
  return <MiMembresia
    datos={disponibles.length===1?disponibles[0]:null}
    opciones={opciones}
    error={disponibles.length===0&&fallo}
  />;
}
