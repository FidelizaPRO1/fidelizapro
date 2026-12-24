// FidelizaPRO | NEG-25.2.4.2.4.3.7.4.2
// app/api/cliente/dispositivo/[id]/foto/route.ts

import { createHash } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSessionClient } from "../../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
type Action = "read" | "save" | "delete";
type Obj = Record<string,unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const MAX = 153600;

const HEADERS = {
 "Cache-Control":"private, no-store, max-age=0",
 "Pragma":"no-cache",
 "Vary":"Cookie",
 "X-Content-Type-Options":"nosniff",
 "Referrer-Policy":"no-referrer",
 "Cross-Origin-Resource-Policy":"same-origin"
};

const obj=(v:unknown):Obj =>
 v&&typeof v==="object"&&!Array.isArray(v)
 ?v as Obj:{};

const uuid=(v:unknown):v is string =>
 typeof v==="string"&&UUID.test(v);

function json(body:Obj,status=200){
 return NextResponse.json(body,{
  status,headers:HEADERS
 });
}

function error(code:string,status:number){
 return json({ok:false,code},status);
}

function failure(stage:string){
 console.warn("[FP-FOTO]",stage);
 return error("service_unavailable",503);
}

function service(){

 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const secret=process.env.SUPABASE_SECRET_KEY;

 if(!url||!secret)
  throw new Error("Servicio no configurado");

 return createServiceClient(url,secret,{
  auth:{
   persistSession:false,
   autoRefreshToken:false,
   detectSessionInUrl:false
  }
 });
}

// JPEG privado de hasta 512 x 512.
// Elimina segmentos APP y comentarios.

function jpeg(b:Buffer):Buffer|null {

 if(
  b.length<16||
  b.length>MAX||
  b[0]!==255||
  b[1]!==216
 )return null;

 const parts:Buffer[]=[b.subarray(0,2)];

 let pos=2,frame=false,components=0;

 while(pos+3<b.length){

  const start=pos;

  if(b[pos++]!==255)return null;

  while(pos<b.length&&b[pos]===255)pos++;

  const marker=b[pos++];

  if(pos+2>b.length)return null;

  const len=b.readUInt16BE(pos);

  if(len<2||pos+len>b.length)return null;

  const end=pos+len;

  if(marker===192){

   if(frame||len<11||b[pos+2]!==8)return null;

   const h=b.readUInt16BE(pos+3);
   const w=b.readUInt16BE(pos+5);

   components=b[pos+7];

   if(
    !w||!h||
    w>512||h>512||
    ![1,3].includes(components)||
    len!==8+3*components
   )return null;

   frame=true;

  }else if(marker===218){

   if(
    !frame||
    len!==6+2*components||
    b[pos+2]!==components||
    b[end-3]!==0||
    b[end-2]!==63||
    b[end-1]!==0
   )return null;

   let i=end;

   while(i<b.length){

    if(b[i++]!==255)continue;

    while(i<b.length&&b[i]===255)i++;

    if(i>=b.length)return null;

    const m=b[i++];

    if(m===0||(m>=208&&m<=215))continue;

    if(m!==217||i!==b.length||i<=end+2)return null;

    parts.push(b.subarray(start,i));

    return Buffer.concat(parts);
   }

   return null;

  }else if(
   ![196,219,221].includes(marker)&&
   !(marker>=224&&marker<=239)&&
   marker!==254
  )return null;

  if(!(marker>=224&&marker<=239)&&marker!==254)
   parts.push(b.subarray(start,end));

  pos=end;
 }

 return null;
}

async function body(req:NextRequest){

 if(!req.body)return null;

 const reader=req.body.getReader();
 const chunks:Uint8Array[]=[];

 let size=0;

 try{

  while(true){

   const {done,value}=await reader.read();

   if(done)break;

   size+=value.byteLength;

   if(size>MAX){
    await reader.cancel();
    return null;
   }

   chunks.push(value);
  }

  return Buffer.concat(chunks);

 }finally{
  reader.releaseLock();
 }
}

async function run(
 req:NextRequest,
 context:Context,
 action:Action
){

 const {id}=await context.params;
 const q=req.nextUrl.searchParams;

 const modo=q.get("modo");
 const rev=q.get("rev");

 let valid=true;

 q.forEach((_v,k)=>{
  if(
   (k!=="modo"&&(k!=="rev"||action!=="read"))||
   q.getAll(k).length!==1
  )valid=false;
 });

 if(
  !valid||
  !uuid(id)||
  (modo!=="device"&&modo!=="email")||
  (rev!==null&&!uuid(rev))
 )return error("invalid_request",400);

 if(
  action!=="read"&&
  (
   req.headers.get("origin")!==req.nextUrl.origin||
   (req.headers.get("sec-fetch-site")??"same-origin")!=="same-origin"
  )
 )return error("forbidden",403);

 try{

  let digest:string|null=null;
  let user:string|null=null;

  if(modo==="device"){

   const token=req.cookies.get(
    "__Secure-fp_cliente_"+id.replace(/-/g,"")
   )?.value??"";

   if(!TOKEN.test(token))
    return error("session_required",401);

   digest=createHash("sha256")
    .update(token,"utf8").digest("hex");

  }else{

   const auth=await (
    await createSessionClient()
   ).auth.getUser();

   if(auth.error||!uuid(auth.data.user?.id))
    return error("session_required",401);

   user=auth.data.user.id;
  }

  let encoded:string|null=null;

  if(action==="save"){

   if(
    (req.headers.get("content-type")??"")
     .split(";")[0].trim()!=="image/jpeg"
   )return error("invalid_image",400);

   const length=req.headers.get("content-length");

   if(
    length!==null&&
    (!/^\d+$/.test(length)||Number(length)>MAX)
   )return error("invalid_image",400);

   const bytes=await body(req);
   const clean=bytes&&jpeg(bytes);

   if(!clean)return error("invalid_image",400);

   encoded=clean.toString("base64");
  }

  const result=await service().rpc(
   "fp_cliente_foto_perfil",
   {
    p_business_id:id,
    p_session_digest:digest,
    p_user_id:user,
    p_action:action,
    p_photo_base64:encoded
   }
  );

  if(result.error)return failure("rpc");

  if(result.data===null||result.data===undefined)
   return error("session_required",401);

  const d=obj(result.data);

  if(d.business_id!==id||!uuid(d.customer_id))
   return failure("scope");

  if(action==="read"){

   if(
    d.photo_base64===null&&
    d.avatar_revision===null
   )return error("image_unavailable",404);

   if(
    !uuid(d.avatar_revision)||
    typeof d.photo_base64!=="string"||
    d.photo_base64.length>210000
   )return failure("image_payload");

   if(rev&&rev!==d.avatar_revision)
    return error("image_unavailable",404);

   const clean=jpeg(
    Buffer.from(
     d.photo_base64.replace(/\s/g,""),
     "base64"
    )
   );

   if(!clean)return failure("image_format");

   return new Response(
    Uint8Array.from(clean).buffer,
    {
     headers:{
      ...HEADERS,
      "Content-Type":"image/jpeg",
      "Content-Disposition":"inline",
      "Content-Security-Policy":"default-src 'none'; sandbox"
     }
    }
   );
  }

  if(
   action==="save"&&
   (
    d.avatar_mode!=="personal"||
    !uuid(d.avatar_revision)
   )
  )return failure("save_payload");

  if(
   action==="delete"&&
   (
    d.avatar_revision!==null||
    (d.avatar_mode!=="initials"&&d.avatar_mode!=="business")
   )
  )return failure("delete_payload");

  return json({
   ok:true,
   avatar_mode:d.avatar_mode,
   avatar_revision:d.avatar_revision
  });

 }catch{
  return failure("exception");
 }
}

export async function GET(
 req:NextRequest,c:Context
){
 return run(req,c,"read");
}

export async function POST(
 req:NextRequest,c:Context
){
 return run(req,c,"save");
}

export async function DELETE(
 req:NextRequest,c:Context
){
 return run(req,c,"delete");
}
