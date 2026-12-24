// FidelizaPRO · NEG-25.2.4.2.4.3.8.3
// Ruta del consumidor: app/negocio/[id]/cliente/page.tsx.
// Conserva intacta la ruta pública y el QR comercial impreso.
// Solo se envían datos públicos de marca. El cliente obtiene su información
// privada mediante RPC autorizadas con su propia sesión.
import {createClient} from "@supabase/supabase-js";
import {notFound} from "next/navigation";
import ClienteConectado from "../ClienteConectado";
import type {MarcaCliente} from "../InterfazCliente";

export const dynamic="force-dynamic";
export const runtime="nodejs";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const auth={autoRefreshToken:false,persistSession:false,detectSessionInUrl:false};
const str=(v:unknown)=>typeof v==="string"?v:"";
const record=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const color=(v:unknown,f:string)=>/^#[a-f0-9]{6}$/i.test(str(v))?str(v):f;
function safeUrl(v:unknown){try{const u=new URL(str(v));return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}}
function whatsappComercial(value:unknown):string|null{
  if(typeof value!=="string")return null;
  let numero=value.trim();
  if(!numero||numero.length>500)return null;

  // Acepta numeros comerciales y enlaces directos de WhatsApp.
  if(/^(?:https:\/\/)?(?:wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(numero)){
    try{
      const u=new URL(numero.toLowerCase().startsWith("https://")?numero:"https://"+numero);
      if(u.protocol!=="https:"||u.username||u.password||u.port)return null;
      if(u.hostname==="wa.me"){
        if(!/^\/[1-9][0-9]{6,14}\/?$/.test(u.pathname))return null;
        numero=u.pathname.slice(1).replace(/\/$/,"");
      }else if((u.hostname==="api.whatsapp.com"||u.hostname==="web.whatsapp.com")&&u.pathname.replace(/\/$/,"")==="/send"){
        if(u.searchParams.getAll("phone").length!==1)return null;
        numero=u.searchParams.get("phone")??"";
      }else return null;
    }catch{return null;}
  }

  // Nunca se toma un telefono del cliente ni se inventa un prefijo.
  if(!/^\+?[0-9\s().-]+$/.test(numero))return null;
  let n=numero.replace(/[\s().-]/g,"");
  if(n.startsWith("+"))n=n.slice(1);
  else if(n.startsWith("00"))n=n.slice(2);
  return /^[1-9][0-9]{6,14}$/.test(n)?n:null;
}
const socials=[["facebook_url","Facebook"],["instagram_url","Instagram"],["tiktok_url","TikTok"],["youtube_url","YouTube"],["website_url","Sitio web"],["google_business_url","Google Business"]] as const;

export default async function PaginaCliente({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  if(!UUID.test(id))notFound();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)throw new Error("Servicio público no configurado");
  const client=createClient(url,key,{auth});
  const {data,error}=await client.rpc("consultar_perfil_publico_negocio",{p_business_id:id});
  if(error)throw new Error("No se pudo consultar el negocio");
  if(!data)notFound();
  const p=record(data);
  if(str(p.id)!==id||!str(p.name))notFound();
  let logo="",banner="";
  // Igual que la ruta comercial ya aprobada: solo imágenes públicas
  // seleccionadas por la RPC de servidor, rutas acotadas a negocio y tipo.
  // La credencial de servidor jamás se envía al navegador.
  const secret=process.env.SUPABASE_SECRET_KEY;
  if(secret){
    const admin=createClient(url,secret,{auth});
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
  }
  const marca:MarcaCliente={
    nombre:str(p.name),logo:logo||null,banner:banner||null,
    principal:color(p.primary_color,"#14B8A6"),
    fondo:color(p.background_color,"#111827"),
    texto:color(p.text_color,"#FFFFFF"),
    maps:safeUrl(p.google_maps_url)||null,
    redes:socials.flatMap(([campo,nombre])=>{const u=safeUrl(p[campo]);return u?[{nombre,url:u}]:[];})
  };
  // Estos campos ya existen en la RPC pública aprobada; no se consultan
  // las tablas privadas ni se modifica ninguna configuración comercial.
  const categoria=str(p.category).trim()||null;
  const marco=str(p.card_frame);
  const marcoValido=marco==="elegante"||marco==="moderno"||marco==="sin_marco"?marco:null;
  // Mismo identificador público de despliegue que /api/version.
  // No se envían credenciales ni se altera la sesión del cliente.
  const version=process.env.VERCEL_DEPLOYMENT_ID||
    process.env.VERCEL_URL||
    process.env.VERCEL_GIT_COMMIT_SHA||
    null;
  return <ClienteConectado businessId={id} marca={marca} whatsapp={whatsappComercial(p.whatsapp)} categoria={categoria} marco={marcoValido} version={version}/>;
}
