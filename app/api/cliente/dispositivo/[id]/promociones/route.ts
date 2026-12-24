// FidelizaPRO | NEG-25.2.4.2.4.3.5.3
// app/api/cliente/dispositivo/[id]/promociones/route.ts
import { createHash } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSessionClient } from "../../../../../../lib/supabase/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";

type Context={params:Promise<{id:string}>};
type Obj=Record<string,unknown>;

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN=/^[0-9a-f]{64}$/;

const MIME={
 "image/jpeg":".jpg",
 "image/png":".png",
 "image/webp":".webp"
} as const;

type Mime=keyof typeof MIME;
type Image={id:string;mime:Mime};

const obj=(v:unknown):Obj=>v&&typeof v==="object"&&!Array.isArray(v)?v as Obj:{};
const text=(v:unknown):v is string=>typeof v==="string";
const uuid=(v:unknown):v is string=>text(v)&&UUID.test(v);
const count=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const date=(v:unknown):v is string=>text(v)&&Number.isFinite(Date.parse(v));
const day=(v:unknown):v is string=>text(v)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&date(v);
const mime=(v:unknown):v is Mime=>text(v)&&Object.prototype.hasOwnProperty.call(MIME,v);
const price=(v:unknown):v is string=>text(v)&&/^\d{1,14}(?:\.\d{1,4})?$/.test(v);

function units(v:string){
 const [whole,fraction=""]=v.split(".");
 return BigInt(whole+fraction.padEnd(4,"0"));
}

const HEADERS={
 "Cache-Control":"private, no-store, max-age=0",
 "Pragma":"no-cache",
 "Expires":"0",
 "Vary":"Cookie",
 "X-Content-Type-Options":"nosniff",
 "Referrer-Policy":"no-referrer",
 "Cross-Origin-Resource-Policy":"same-origin"
};

function reply(body:Obj,status=200){
 return NextResponse.json(body,{status,headers:HEADERS});
}

function error(code:string,status:number){
 return reply({ok:false,code},status);
}

function failure(stage:string){
 console.warn("[FP-PROMOCIONES]",stage);
 return error("service_unavailable",503);
}

function query(params:URLSearchParams){
 let valid=true;

 params.forEach((_v,k)=>{
  if(!["modo","pagina","imagen"].includes(k)||params.getAll(k).length!==1)valid=false;
 });

 const modo=params.get("modo"),pagina=params.get("pagina")??"1",imagen=params.get("imagen");

 if(!valid||(modo!=="device"&&modo!=="email")||
 !/^[1-9]\d{0,5}$/.test(pagina)||Number(pagina)>100000||
 (imagen!==null&&(!UUID.test(imagen)||pagina!=="1")))return null;

 return {modo,pagina:Number(pagina),imagen};
}

function service(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const secret=process.env.SUPABASE_SECRET_KEY;

 if(!url||!secret)throw new Error("Servicio no configurado");

 return createServiceClient(url,secret,{auth:{
  persistSession:false,
  autoRefreshToken:false,
  detectSessionInUrl:false
 }});
}

function project(value:unknown,business:string,pagina:number,imagen:string|null){
 const d=obj(value);

 if(d.business_id!==business||!uuid(d.customer_id)||!date(d.server_time)||
 d.page_size!==10||!count(d.total_records)||!count(d.total_pages)||
 d.total_pages!==Math.max(1,Math.ceil(d.total_records/10))||
 !count(d.page)||d.page!==Math.min(pagina,d.total_pages)||
 !Array.isArray(d.items)||d.items.length!==Math.min(10,Math.max(0,d.total_records-(d.page-1)*10)))return null;

 if(imagen&&d.total_records>1)return null;

 const items:Obj[]=[];
 const ids=new Set<string>();
 const now=Date.parse(d.server_time);

 let image:Image|null=null;

 for(const raw of d.items){
  const o=obj(raw);

  if(!uuid(o.id)||ids.has(o.id)||!text(o.title)||!o.title.trim()||o.title.length>160||
   (o.conditions!==null&&(!text(o.conditions)||o.conditions.length>600))||
   !text(o.currency_code)||!/^[A-Z]{3}$/.test(o.currency_code)||
   !price(o.normal_price)||!price(o.offer_price)||
   units(o.offer_price)<=BigInt(0)||units(o.offer_price)>=units(o.normal_price)||
   !day(o.start_date)||!day(o.end_date)||o.start_date>o.end_date||
   !date(o.starts_at)||!date(o.ends_at)||Date.parse(o.starts_at)>now||
   Date.parse(o.ends_at)<=now||!text(o.time_zone)||!o.time_zone||o.time_zone.length>100)return null;

  if(o.image_id===null){

   if(o.image_mime!==null||imagen!==null)return null;

  }else{

   if(!uuid(o.image_id)||!mime(o.image_mime)||(imagen!==null&&o.image_id!==imagen))return null;

   if(imagen!==null)image={id:o.image_id,mime:o.image_mime};
  }

  ids.add(o.id);

  items.push({
   id:o.id,
   title:o.title,
   conditions:o.conditions??"",
   currency_code:o.currency_code,
   normal_price:o.normal_price,
   offer_price:o.offer_price,
   start_date:o.start_date,
   end_date:o.end_date,
   starts_at:o.starts_at,
   ends_at:o.ends_at,
   time_zone:o.time_zone,
   image_id:o.image_id
  });
 }

 return {
  data:{
   business_id:business,
   customer_id:d.customer_id,
   server_time:d.server_time,
   page:d.page,
   page_size:10,
   total_pages:d.total_pages,
   total_records:d.total_records,
   items
  },
  image
 };
}

function validImage(bytes:Uint8Array,type:Mime){

 if(bytes.length<12||bytes.length>307200)return false;

 if(type==="image/jpeg")return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;

 if(type==="image/png")return [137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n);

 return String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&
 String.fromCharCode(...bytes.slice(8,12))==="WEBP";
}

export async function GET(req:NextRequest,{params}:Context){

 const {id}=await params;

 if(!UUID.test(id))return error("invalid_request",400);

 const q=query(req.nextUrl.searchParams);

 if(!q)return error("invalid_request",400);

 try{
  let raw:unknown;

  if(q.modo==="device"){

   const cookie="__Secure-fp_cliente_"+id.replace(/-/g,"");
   const token=req.cookies.get(cookie)?.value??"";

   if(!TOKEN.test(token))return error("session_required",401);

   const digest=createHash("sha256").update(token,"utf8").digest("hex");

   const result=await service().rpc("fp_cliente_promociones_dispositivo",{
    p_business_id:id,
    p_session_digest:digest,
    p_pagina:q.pagina,
    p_imagen:q.imagen
   });

   if(result.error)return failure("device_rpc");

   raw=result.data;

  }else{

   const client=await createSessionClient();
   const auth=await client.auth.getUser();

   if(auth.error||!auth.data.user)return error("session_required",401);

   const result=await client.rpc("fp_cliente_promociones_email",{
    p_business_id:id,
    p_pagina:q.pagina,
    p_imagen:q.imagen
   });

   if(result.error)return failure("email_rpc");

   raw=result.data;
  }

  if(raw===null||raw===undefined)return error("session_required",401);

  const result=project(raw,id,q.pagina,q.imagen);

  if(!result)return failure("invalid_payload");

  if(q.imagen===null)return reply({ok:true,promociones:result.data});

  // Revalida la sesion, el negocio y la vigencia antes de cada imagen.
  // No se generan enlaces publicos ni se devuelve la ruta de Storage.

  const image=result.image;

  if(!image)return error("image_unavailable",404);

  const path=id+"/"+image.id+MIME[image.mime];

  const file=await service().storage.from("promotion-images").download(path);

  if(file.error||!file.data)return error("image_unavailable",404);

  if(file.data.size<12||file.data.size>307200)return error("image_unavailable",404);

  const buffer=await file.data.arrayBuffer();

  if(!validImage(new Uint8Array(buffer),image.mime))return error("image_unavailable",404);

  return new Response(buffer,{
   status:200,
   headers:{
    ...HEADERS,
    "Content-Type":image.mime,
    "Content-Security-Policy":"default-src 'none'; sandbox",
    "Content-Disposition":"inline"
   }
  });

 }catch{return failure("exception");}
}
