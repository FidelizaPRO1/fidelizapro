// FidelizaPRO | NEG-25.2.4.2.5.4.3
// app/negocio/[id]/registro/page.tsx
// Ruta publica separada del portal privado y del QR comercial existente.
import {createClient} from "@supabase/supabase-js";
import {notFound} from "next/navigation";
import AutorregistroCliente from "./AutorregistroCliente";
import type {Metadata} from "next";

export const dynamic="force-dynamic";
export const runtime="nodejs";
export const revalidate=0;
export const metadata:Metadata={
 title:"Solicita tu tarjeta digital | FidelizaPRO",
 robots:{index:false,follow:false},
 referrer:"no-referrer"
};

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const auth={autoRefreshToken:false,persistSession:false,detectSessionInUrl:false};
const str=(v:unknown)=>typeof v==="string"?v:"";
const record=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const color=(v:unknown,f:string)=>/^#[a-f0-9]{6}$/i.test(str(v))?str(v):f;
type Props={
 params:Promise<{id:string}>;
 searchParams:Promise<Record<string,string|string[]|undefined>>;
};

function fechaCivil(zona:string,now:Date){
 try{
  if(!zona)throw new Error("Zona no configurada");
  const partes=new Intl.DateTimeFormat("en-CA",{timeZone:zona,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const valor=(tipo:string)=>partes.find(x=>x.type===tipo)?.value??"";
  const fecha=valor("year")+"-"+valor("month")+"-"+valor("day");
  if(/^\d{4}-\d{2}-\d{2}$/.test(fecha))return fecha;
 }catch{/* La RPC conserva la validacion definitiva por zona horaria. */}
 // Limite superior global solo para el control de fecha del formulario.
 // Si la zona del negocio falta, la RPC no aceptara una fecha suministrada.
 // Se permite enviar el registro sin fecha; no se inventa la zona del negocio.
 return new Date(now.getTime()+14*60*60*1000).toISOString().slice(0,10);
}

export default async function PaginaAutorregistro({params,searchParams}:Props){
 const {id:rawId}=await params;
 const id=str(rawId).toLowerCase();
 if(!UUID.test(id))notFound();
 const query=await searchParams;
 const ref=typeof query.ref==="string"?query.ref.toLowerCase():"";
 // No se confirma ni se consulta el titular del referido en una pagina publica.
 // La solicitud y la aprobacion vuelven a verificarlo dentro del mismo negocio.
 const referral=UUID.test(ref)?ref:null;
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 const secret=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key||!secret)throw new Error("Servicio de registro no disponible");
 const publico=createClient(url,key,{auth});
 const {data,error}=await publico.rpc("consultar_perfil_publico_negocio",{p_business_id:id});
 if(error)throw new Error("Servicio de registro no disponible");
 const p=record(data);
 if(p.id!==id||!str(p.name).trim())notFound();

 // Lecturas exclusivamente de servidor, con columnas minimas y ambito del negocio.
 // No se envian datos de membresias ni credenciales al navegador.
 const admin=createClient(url,secret,{auth});
 const now=new Date(),instant=now.toISOString();
 const [business,membership]=await Promise.all([
  admin.from("businesses").select("id,country_code,time_zone").eq("id",id).eq("active",true).maybeSingle(),
  admin.from("memberships").select("business_id").eq("business_id",id).eq("status","active")
    .or("is_lifetime.eq.true,and(current_period_start.lte."+instant+",current_period_end.gt."+instant+")").limit(1).maybeSingle()
 ]);
 if(business.error||membership.error)throw new Error("Servicio de registro no disponible");
 const b=record(business.data),m=record(membership.data);
 if(b.id!==id||m.business_id!==id)notFound();
 const pais=str(b.country_code).trim().toUpperCase();
 const fechaLocal=fechaCivil(str(b.time_zone),now);

 // Misma biblioteca privada de imagenes de la pagina cliente aprobada.
 // Solo se firman las rutas de marca del negocio y del tipo exacto.
 let logo="",banner="";
 const {data:paths,error:imageError}=await admin.rpc("consultar_imagenes_publicas_negocio",{p_business_id:id});
 if(!imageError&&paths){
  const r=record(paths);
  async function sign(v:unknown,kind:"logos"|"banners"){
   const path=str(v),parts=path.split("/");
   if(parts.length!==3||parts[0]!==id||parts[1]!==kind||!parts[2].endsWith(".webp")||!UUID.test(parts[2].slice(0,-5)))return "";
   const {data,error}=await admin.storage.from("business-brand-images").createSignedUrl(path,900);
   return error?"":data?.signedUrl??"";
  }
  [logo,banner]=await Promise.all([sign(r.logo_path,"logos"),sign(r.banner_path,"banners")]);
 }
 return <AutorregistroCliente
  key={id}
  businessId={id}
  nombre={str(p.name)}
  logo={logo||null}
  banner={banner||null}
  principal={color(p.primary_color,"#14B8A6")}
  pais={/^[A-Z]{2}$/.test(pais)?pais:null}
  fechaLocal={fechaLocal}
  referral={referral}
 />;
}
