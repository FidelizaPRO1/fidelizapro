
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

const obj=(x:unknown):Record<string,unknown>=>
 x&&typeof x==="object"&&!Array.isArray(x)
 ?x as Record<string,unknown>:{};

const str=(x:unknown):x is string=>
 typeof x==="string";

const validId=(x:unknown):x is string=>
 str(x)&&UUID.test(x);

const validDate=(x:unknown):x is string=>
 str(x)&&Number.isFinite(Date.parse(x));

function parse(
 value:unknown,
 business:string,
 customer:string
){
 const d=obj(value);

 if(
  d.business_id!==business||
  d.customer_id!==customer||
  d.page!==1||
  !validDate(d.server_time)||
  !Array.isArray(d.items)||
  d.items.length>10
 )throw new Error("Scope");

 const serverTime=Date.parse(d.server_time);
 const ids=new Set<string>();
 const ofertas:Oferta[]=[];

 for(const raw of d.items){

  const p=obj(raw);

  if(
   !validId(p.id)||
   ids.has(p.id)||
   !str(p.title)||
   !p.title.trim()||
   p.title.length>160||
   !str(p.offer_price)||
   !/^\d{1,14}(?:\.\d{1,4})?$/.test(p.offer_price)||
   Number(p.offer_price)<=0||
   !str(p.currency_code)||
   !/^[A-Z]{3}$/.test(p.currency_code)||
   !validDate(p.starts_at)||
   !validDate(p.ends_at)||
   Date.parse(p.starts_at)>serverTime||
   Date.parse(p.ends_at)<=serverTime
  )throw new Error("Offer");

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

function money(
 n:string,
 c:string,
 idioma:IdiomaCliente
){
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

// CLI-19.1: rotacion automatica de promociones.

const EXPOSICION=5000;
const PAUSA=45000;
const VIGENCIA_LECTURA=90000;
const INTERVALO_CONSULTA=60000;
const LIMITE_CONSULTA=12000;

type Seleccion={
 key:string;
 id:string;
 hasta:number;
};

function vigentes(
 lectura:Lectura|null,
 ahora:number
):Oferta[]{

 if(!lectura)return [];

 const elapsed=Math.max(
  0,
  ahora-lectura.received
 );

 if(elapsed>VIGENCIA_LECTURA)return [];

 const now=lectura.serverTime+elapsed;

 return lectura.ofertas.filter(
  p=>Date.parse(p.starts)<=now&&
  now<Date.parse(p.ends)
 );
}

function elegir(
 ofertas:Oferta[],
 vistas:Set<string>,
 ultima:string|null
):Oferta|null{

 if(!ofertas.length)return null;

 let disponibles=ofertas.filter(
  p=>!vistas.has(p.id)
 );

 if(!disponibles.length){
  vistas.clear();
  disponibles=ofertas;
 }

 const distintas=disponibles.filter(
  p=>p.id!==ultima
 );

 if(distintas.length)disponibles=distintas;

 const elegida=disponibles[
  Math.floor(Math.random()*disponibles.length)
 ];

 vistas.add(elegida.id);

 return elegida;
}

export default function useAvisosPromociones({
 business,
 customer,
 source,
 activo,
 idioma
}:Props):AvisoCliente[]{

 const key=activo&&validId(business)&&validId(customer)&&source?
  [source,business,customer].join(":"):"";

 const [lectura,setLectura]=useState<Lectura|null>(null);
 const [seleccion,setSeleccion]=useState<Seleccion|null>(null);

 useEffect(()=>{

  setLectura(null);
  setSeleccion(null);

  if(!key||!customer||!source)return;

  let alive=true;
  let controller:AbortController|null=null;
  let pending=false;
  let refreshAfter=false;
  let datos:Lectura|null=null;
  let actual:Seleccion|null=null;
  let ultima:string|null=null;
  let siguiente=0;

  const vistas=new Set<string>();

  function ocultar(ahora:number){

   if(!actual)return;

   actual=null;
   siguiente=ahora+PAUSA;

   if(alive)setSeleccion(null);
  }

  function avanzar(){

   if(!alive)return;

   const ahora=performance.now();

   if(document.visibilityState!=="visible"){
    ocultar(ahora);
    return;
   }

   const ofertas=vigentes(datos,ahora);

   if(actual){

    if(
     ahora>=actual.hasta||
     !ofertas.some(p=>p.id===actual?.id)
    ){
     ocultar(ahora);
    }

    return;
   }

   if(ahora<siguiente||!ofertas.length)return;

   const elegida=elegir(
    ofertas,
    vistas,
    ultima
   );

   if(!elegida)return;

   ultima=elegida.id;

   actual={
    key,
    id:elegida.id,
    hasta:ahora+EXPOSICION
   };

   setSeleccion(actual);
  }

  async function cargar(){

   if(!alive||document.visibilityState!=="visible")return;

   if(pending){
    refreshAfter=true;
    return;
   }

   pending=true;

   const c=new AbortController();
   controller=c;

   const timeout=window.setTimeout(
    ()=>c.abort(),
    LIMITE_CONSULTA
   );

   try{

    const path="/api/cliente/dispositivo/"+
     encodeURIComponent(business)+
     "/promociones";

    const query=new URLSearchParams({
     modo:source!,
     pagina:"1"
    });

    const res=await fetch(
     path+"?"+query.toString(),
     {
      cache:"no-store",
      credentials:"same-origin",
      signal:c.signal
     }
    );

    const response=await res.json();

    if(!res.ok||response?.ok!==true)
     throw new Error("Promotions");

    const data=parse(
     response.promociones,
     business,
     customer!
    );

    if(
     alive&&
     !c.signal.aborted&&
     document.visibilityState==="visible"
    ){

     datos={
      key,
      received:performance.now(),
      ...data
     };

     setLectura(datos);
     avanzar();
    }

   }catch{

    if(alive){
     datos=null;
     setLectura(null);
     ocultar(performance.now());
    }

   }finally{

    window.clearTimeout(timeout);

    if(controller===c)controller=null;

    pending=false;

    if(alive&&refreshAfter){
     refreshAfter=false;
     void cargar();
    }
   }
  }

  const refresh=()=>{
   void cargar();
  };

  const visibilidad=()=>{

   if(document.visibilityState!=="visible"){

    datos=null;
    setLectura(null);
    ocultar(performance.now());
    refreshAfter=false;
    controller?.abort();

   }else{
    refresh();
   }
  };

  refresh();

  const polling=window.setInterval(
   refresh,
   INTERVALO_CONSULTA
  );

  const ticker=window.setInterval(
   avanzar,
   250
  );

  window.addEventListener("focus",refresh);

  document.addEventListener(
   "visibilitychange",
   visibilidad
  );

  return ()=>{

   alive=false;
   controller?.abort();

   window.clearInterval(polling);
   window.clearInterval(ticker);

   window.removeEventListener(
    "focus",
    refresh
   );

   document.removeEventListener(
    "visibilitychange",
    visibilidad
   );
  };

 },[key,business,customer,source]);

 if(
  !key||
  lectura?.key!==key||
  seleccion?.key!==key
 )return [];

 const ahora=performance.now();

 if(ahora>=seleccion.hasta)return [];

 const oferta=vigentes(
  lectura,
  ahora
 ).find(p=>p.id===seleccion.id);

 if(!oferta)return [];

 return [{
  id:"promo:"+oferta.id+":"+oferta.starts+":"+oferta.ends,
  tipo:"promocion",
  titulo:oferta.title,
  detalle:priceLabels[idioma]+": "+
   money(oferta.price,oferta.currency,idioma),
  inicio:oferta.starts,
  fin:oferta.ends,
  destino:"promociones"
 }];

}
