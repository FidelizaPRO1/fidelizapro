"use client";

// FidelizaPRO: lectura y marcado desde la misma sesion web del banner.
// La autorizacion se comprueba en las RPC de Supabase, no en el navegador.
import { createClient } from "@/lib/supabase/client";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidValido=(x:unknown):x is string=>typeof x==="string"&&UUID.test(x);
const objeto=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const fechaValida=(x:unknown):x is string=>typeof x==="string"&&Number.isFinite(Date.parse(x));
const entero=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
const NIVEL=50;
const IDIOMAS=["es","en","pt","fr","it"];
const TIPOS=["information","news","important","maintenance"] as const;
type TipoOficial=typeof TIPOS[number];

function enlaceSeguro(x:unknown):string|null{
  if(typeof x!=="string"||x.length>2048)return null;
  try{
    const u=new URL(x);
    if(u.protocol!=="https:"||u.username||u.password||/[\s<>"]/.test(x)||x.includes(String.fromCharCode(92)))return null;
    return u.href;
  }catch{return null}
}

export async function consultarAvisosOficialesCliente(idioma:string,offset=0){
  const fallo={success:false as const};
  try{
    const lang=typeof idioma==="string"&&IDIOMAS.includes(idioma.toLowerCase())?idioma.toLowerCase():"es";
    if(!entero(offset)||offset>100000||offset%NIVEL!==0)return fallo;
    const supabase=createClient();
    const sesion=await supabase.auth.getUser();
    const actorId=sesion.data.user?.id;
    if(sesion.error||!uuidValido(actorId))return fallo;
    const r=await supabase.rpc("fp_business_official_notices_inbox_v1",{
      p_language:lang,p_limit:NIVEL,p_offset:offset
    });
    const d:unknown=r.data;
    if(r.error||!objeto(d)||d.ok!==true||d.scope!=="official_notices_business_inbox_only"||
      d.actor_id!==actorId||d.requested_language!==lang||!fechaValida(d.as_of)||
      d.limit!==NIVEL||d.offset!==offset||!entero(d.total)||!entero(d.unread_count)||
      d.unread_count>d.total||!Array.isArray(d.notices)||d.notices.length!==Math.min(NIVEL,Math.max(0,d.total-offset)))return fallo;
    if(d.eligible===false&&d.business_id===null&&d.total===0&&d.unread_count===0)
      return {success:true as const,actorId,negocioId:null,total:0,no_leidos:0,offset,avisos:[]};
    if(d.eligible!==true||!uuidValido(d.business_id))return fallo;
    const negocioId=d.business_id;
    const vistos=new Set<string>();
    const avisos=[];
    const asOf=Date.parse(d.as_of);
    for(const n of d.notices){
      if(!objeto(n)||!uuidValido(n.id)||vistos.has(n.id)||typeof n.title!=="string"||
        !n.title.trim()||n.title.length>160||typeof n.message!=="string"||!n.message.trim()||
        n.message.length>1000||!TIPOS.includes(n.kind as TipoOficial)||
        !fechaValida(n.starts_at)||!fechaValida(n.ends_at)||Date.parse(n.starts_at)>asOf||
        Date.parse(n.ends_at)<=asOf||typeof n.leido!=="boolean"||
        (n.leido?!fechaValida(n.read_at):n.read_at!==null)||
        (n.language_used!==lang&&n.language_used!=="es")||
        n.fallback_to_es!==(n.language_used!==lang))return fallo;
      vistos.add(n.id);
      avisos.push({
        id:"official:"+n.id,origen:"oficial" as const,titulo:n.title,mensaje:n.message,
        tipo:n.kind as TipoOficial,fecha:n.starts_at,fechaFin:n.ends_at,
        leido:n.leido,enlace:enlaceSeguro(n.link_url),idiomaAlternativo:n.fallback_to_es as boolean
      });
    }
    const final=await supabase.auth.getUser();
    if(final.error||final.data.user?.id!==actorId)return fallo;
    return {success:true as const,actorId,negocioId,total:d.total,no_leidos:d.unread_count,offset,avisos};
  }catch{return fallo}
}

export async function marcarAvisoOficialLeidoCliente(id:string,negocioEsperado:string,actorEsperado:string){
  const fallo={success:false};
  if(typeof id!=="string"||!id.startsWith("official:")||!uuidValido(id.slice(9))||
    !uuidValido(negocioEsperado)||!uuidValido(actorEsperado))return fallo;
  const avisoId=id.slice(9);
  try{
    const supabase=createClient();
    const sesion=await supabase.auth.getUser();
    if(sesion.error||sesion.data.user?.id!==actorEsperado)return fallo;
    const r=await supabase.rpc("fp_business_official_notice_read_v1",{
      p_notice_id:avisoId,p_expected_business_id:negocioEsperado,p_expected_actor_id:actorEsperado
    });
    const d:unknown=r.data;
    return {success:!r.error&&objeto(d)&&d.ok===true&&d.scope==="own_official_notice_read_only"&&
      d.notice_id===avisoId&&d.business_id===negocioEsperado&&d.actor_id===actorEsperado&&
      d.leido===true&&fechaValida(d.read_at)};
  }catch{return fallo}
}
