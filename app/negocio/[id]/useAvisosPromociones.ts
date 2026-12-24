"use client";

import {useEffect,useState} from "react";
import type {AvisoCliente,IdiomaCliente} from "./InterfazCliente";

type Props={
 business:string;
 customer:string|null;
 source:"device"|"email"|null;
 activo:boolean;
 idioma:IdiomaCliente;
};

type Oferta={
 id:string;
 title:string;
 price:string;
 currency:string;
 starts:string;
 ends:string;
};

type Lectura={
 key:string;
 serverTime:number;
 received:number;
 ofertas:Oferta[];
};

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const locales={
 ES:"es-CO",
 EN:"en-US",
 PT:"pt-BR",
 FR:"fr-FR",
 IT:"it-IT"
};

const priceLabels={
 ES:"Precio en oferta",
 EN:"Offer price",
 PT:"Preço promocional",
 FR:"Prix promotionnel",
 IT:"Prezzo in offerta"
};

const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};

const str=(x:unknown):x is string=>typeof x==="string";

const validId=(x:unknown):x is string=>str(x)&&UUID.test(x);

const validDate=(x:unknown):x is string=>str(x)&&Number.isFinite(Date.parse(x));

function parse(value:unknown,business:string,customer:string){

 const d=obj(value);

 if(d.business_id!==business||d.customer_id!==customer||d.page!==1||
 !validDate(d.server_time)||!Array.isArray(d.items)||d.items.length>10)throw new Error("Scope");

 const serverTime=Date.parse(d.server_time);
 const ids=new Set<string>();
 const ofertas:Oferta[]=[];

 for(const raw of d.items){

  const p=obj(raw);

  if(!validId(p.id)||ids.has(p.id)||!str(p.title)||!p.title.trim()||p.title.length>160||
   !str(p.offer_price)||!/^\d{1,14}(?:\.\d{1,4})?$/.test(p.offer_price)||Number(p.offer_price)<=0||
   !str(p.currency_code)||!/^[A-Z]{3}$/.test(p.currency_code)||
   !validDate(p.starts_at)||!validDate(p.ends_at)||
   Date.parse(p.starts_at)>serverTime||Date.parse(p.ends_at)<=serverTime)throw new Error("Offer");

  ids.add(p.id);

  ofertas.push({
   id:p.id,
   title:p.title,
   price:p.offer_price,
   currency:p.currency_code,
   starts:p.starts_at,
   ends:p.ends_at
  });
 }

 return {serverTime,ofertas};
}

function money(n:string,c:string,idioma:IdiomaCliente){

 try{

  const value=Number(n);

  return Number.isFinite(value)&&Math.abs(value)<1e11?
   new Intl.NumberFormat(locales[idioma],{
    style:"currency",
    currency:c,
    maximumFractionDigits:4
   }).format(value):
   n+" "+c;

 }catch{return n+" "+c;}
}

export default function useAvisosPromociones({
 business,customer,source,activo,idioma
}:Props):AvisoCliente[]{

 const key=activo&&validId(business)&&validId(customer)&&source?
  [source,business,customer].join(":"):"";

 const [lectura,setLectura]=useState<Lectura|null>(null);
 const [tick,setTick]=useState(0);

 useEffect(()=>{

  if(!key||!customer||!source){
   setLectura(null);
   return;
  }

  let alive=true;
  let controller:AbortController|null=null;
  let pending=false;

  const cargar=async()=>{

   if(!alive||pending||document.visibilityState==="hidden")return;

   pending=true;
   controller=new AbortController();

   try{

    const path="/api/cliente/dispositivo/"+encodeURIComponent(business)+"/promociones";

    const query=new URLSearchParams({
     modo:source,
     pagina:"1"
    });

    const res=await fetch(path+"?"+query.toString(),{
     cache:"no-store",
     credentials:"same-origin",
     signal:controller.signal
    });

    const response=await res.json();

    if(!res.ok||response?.ok!==true)throw new Error("Promotions");

    const data=parse(response.promociones,business,customer);

    if(alive)setLectura({
     key,
     received:performance.now(),
     ...data
    });

   }catch{

    if(alive)setLectura(null);

   }finally{

    pending=false;

   }
  };

  const refresh=()=>{void cargar();};

  refresh();

  const polling=window.setInterval(refresh,60000);
  const ticker=window.setInterval(()=>setTick(n=>n+1),5000);

  window.addEventListener("focus",refresh);
  document.addEventListener("visibilitychange",refresh);

  return()=>{

   alive=false;
   controller?.abort();

   window.clearInterval(polling);
   window.clearInterval(ticker);

   window.removeEventListener("focus",refresh);
   document.removeEventListener("visibilitychange",refresh);

  };

 },[key,business,customer,source]);

 void tick;

 if(!key||lectura?.key!==key)return [];

 const elapsed=Math.max(0,performance.now()-lectura.received);

 // No usar ofertas viejas si se pierde la conexion.
 if(elapsed>90000)return [];

 const now=lectura.serverTime+elapsed;

 return lectura.ofertas
 .filter(p=>Date.parse(p.starts)<=now&&now<Date.parse(p.ends))
 .map(p=>({
  id:"promo:"+p.id+":"+p.starts+":"+p.ends,
  tipo:"promocion",
  titulo:p.title,
  detalle:priceLabels[idioma]+": "+money(p.price,p.currency,idioma),
  inicio:p.starts,
  fin:p.ends,
  destino:"promociones"
 }));
}
