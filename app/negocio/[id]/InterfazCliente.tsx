"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import {Bell,Check,ChevronLeft,ChevronRight,ExternalLink,Megaphone,RefreshCw,ShieldCheck,X} from "lucide-react";
import type {IdiomaCliente} from "./InterfazCliente";

type Modo="device"|"email";
type Kind="information"|"news"|"important"|"maintenance";
type Action="read"|"dismiss";
type Aviso={id:string;revision:number;kind:Kind;title:string;message:string;language_used:string;fallback_to_es:boolean;starts_at:string;ends_at:string;banner_seconds:5|10|null;leido:boolean;read_at:string|null;link_url:string|null;channel:"inbox"|"banner"};
type Lista={scope:string;business_id:string;customer_id:string;as_of:string;requested_language:string;limit:number;offset:number;inbox_total:number;unread_count:number;banner_total:number;inbox:Aviso[];banners:Aviso[]};
type Datos={key:string;first:Lista;page:Lista;received:number};
type Args={business:string;customer:string|null;source:Modo|null;activo:boolean;idioma:IdiomaCliente;sonido:boolean;onSound:()=>boolean};
const SCOPE="official_notices_customer_only",LIMIT=50,INTERVAL=30000,MAX_AGE=90000;
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const date=(v:unknown):v is string=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const int=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
function link(v:unknown):string|null{
 if(typeof v!=="string")return null;
 try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
function aviso(v:unknown,channel:Aviso["channel"],asOf:number):v is Aviso{
 return record(v)&&uuid(v.id)&&int(v.revision)&&["information","news","important","maintenance"].includes(String(v.kind))&&
 typeof v.title==="string"&&typeof v.message==="string"&&typeof v.language_used==="string"&&typeof v.fallback_to_es==="boolean"&&
 date(v.starts_at)&&date(v.ends_at)&&Date.parse(v.starts_at)<=asOf&&Date.parse(v.ends_at)>asOf&&
 (v.banner_seconds===null||v.banner_seconds===5||v.banner_seconds===10)&&
 (!(v.kind==="important"||v.kind==="maintenance")||v.banner_seconds===null)&&
 typeof v.leido==="boolean"&&(v.leido?date(v.read_at):v.read_at===null)&&
 (v.link_url===null||link(v.link_url)!==null)&&v.channel===channel;
}
function leerLista(v:unknown,business:string,customer:string,lang:string,offset:number):Lista{
 if(!record(v)||v.scope!==SCOPE||v.business_id!==business||v.customer_id!==customer||v.requested_language!==lang||
 !date(v.as_of)||v.limit!==LIMIT||v.offset!==offset||!int(v.inbox_total)||!int(v.unread_count)||v.unread_count>v.inbox_total||
 !int(v.banner_total)||!Array.isArray(v.inbox)||!Array.isArray(v.banners)||
 v.inbox.length!==Math.min(LIMIT,Math.max(0,v.inbox_total-offset))||v.banners.length!==Math.min(10,v.banner_total)||
 !v.inbox.every(x=>aviso(x,"inbox",Date.parse(v.as_of as string)))||!v.banners.every(x=>aviso(x,"banner",Date.parse(v.as_of as string)))||
 new Set(v.inbox.map(x=>x.id)).size!==v.inbox.length||new Set(v.banners.map(x=>x.id)).size!==v.banners.length)throw Error("invalid_scope");
 return v as unknown as Lista;
}
const copy={
 ES:{title:"Avisos oficiales",brand:"FidelizaPRO · Aviso oficial",empty:"No tienes avisos oficiales vigentes.",loading:"Consultando avisos...",error:"No se pudieron actualizar los avisos oficiales. Inténtalo de nuevo.",markError:"No se confirmó el cambio. Actualiza e inténtalo de nuevo.",read:"Marcar como leído",seen:"Leído",unread:"Sin leer",refresh:"Actualizar avisos",close:"Cerrar aviso",more:"Ver más",previous:"Anterior",next:"Siguiente",fallback:"Contenido disponible en español",kinds:["Información","Novedad","Importante","Mantenimiento"]},
 EN:{title:"Official notices",brand:"FidelizaPRO · Official notice",empty:"You have no current official notices.",loading:"Loading notices...",error:"Official notices could not be updated. Try again.",markError:"The change was not confirmed. Refresh and try again.",read:"Mark as read",seen:"Read",unread:"Unread",refresh:"Refresh notices",close:"Dismiss notice",more:"Learn more",previous:"Previous",next:"Next",fallback:"Content available in Spanish",kinds:["Information","News","Important","Maintenance"]},
 PT:{title:"Avisos oficiais",brand:"FidelizaPRO · Aviso oficial",empty:"Você não tem avisos oficiais vigentes.",loading:"Consultando avisos...",error:"Não foi possível atualizar os avisos oficiais. Tente novamente.",markError:"A alteração não foi confirmada. Atualize e tente novamente.",read:"Marcar como lido",seen:"Lido",unread:"Não lidos",refresh:"Atualizar avisos",close:"Fechar aviso",more:"Saiba mais",previous:"Anterior",next:"Próximo",fallback:"Conteúdo disponível em espanhol",kinds:["Informação","Novidade","Importante","Manutenção"]},
 FR:{title:"Avis officiels",brand:"FidelizaPRO · Avis officiel",empty:"Aucun avis officiel en cours.",loading:"Chargement des avis...",error:"Impossible d’actualiser les avis officiels. Réessayez.",markError:"La modification n’a pas été confirmée. Actualisez et réessayez.",read:"Marquer comme lu",seen:"Lu",unread:"Non lus",refresh:"Actualiser les avis",close:"Fermer l’avis",more:"En savoir plus",previous:"Précédent",next:"Suivant",fallback:"Contenu disponible en espagnol",kinds:["Information","Nouveauté","Important","Maintenance"]},
 IT:{title:"Avvisi ufficiali",brand:"FidelizaPRO · Avviso ufficiale",empty:"Non hai avvisi ufficiali attivi.",loading:"Caricamento avvisi...",error:"Impossibile aggiornare gli avvisi ufficiali. Riprova.",markError:"La modifica non è stata confermata. Aggiorna e riprova.",read:"Segna come letto",seen:"Letto",unread:"Non letti",refresh:"Aggiorna avvisi",close:"Chiudi avviso",more:"Scopri di più",previous:"Precedente",next:"Successivo",fallback:"Contenuto disponibile in spagnolo",kinds:["Informazione","Novità","Importante","Manutenzione"]}
} satisfies Record<IdiomaCliente,Record<string,string|string[]>>;
const kinds:Kind[]=["information","news","important","maintenance"];
const locales={ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"};

export function useAvisosOficialesCliente(p:Args){
 const identity=p.activo&&uuid(p.business)&&uuid(p.customer)&&p.source?`${p.source}:${p.business}:${p.customer}`:"";
 const lang=p.idioma.toLowerCase(),key=identity?identity+":"+lang:"";
 const [datos,setDatos]=useState<Datos|null>(null);
 const [pagina,setPagina]=useState({identity:"",offset:0});
 const offset=pagina.identity===identity?pagina.offset:0;
 const [revision,setRevision]=useState(0);
 const [estado,setEstado]=useState<{key:string;error:boolean;loading:boolean}>({key:"",error:false,loading:true});
 const [accion,setAccion]=useState<{identity:string;id:string}|null>(null);
 const [errorAccion,setErrorAccion]=useState("");
 const [ocultos,setOcultos]=useState<{identity:string;ids:string[]}>({identity:"",ids:[]});
 const [reloj,setReloj]=useState(0);
 const current=useRef({identity,key,sonido:p.sonido,onSound:p.onSound});
 current.current={identity,key,sonido:p.sonido,onSound:p.onSound};
 const busy=useRef<{identity:string;token:object}|null>(null);
 const request=useRef<AbortController|null>(null);
 const seen=useRef<{identity:string;ids:Set<string>;asOf:number;unread:number;banners:number}|null>(null);
 const refresh=useCallback(()=>setRevision(v=>v+1),[]);
 useEffect(()=>{
   if(!identity){setDatos(null);seen.current=null;setOcultos({identity:"",ids:[]});return;}
   if(seen.current?.identity!==identity)seen.current=null;
   setErrorAccion("");
 },[identity]);
 useEffect(()=>{
   if(!key||!p.customer||!p.source)return;
   const customer=p.customer,source=p.source,business=p.business;
   let live=true,inFlight=false,controller:AbortController|null=null;
   const endpoint=`/api/cliente/dispositivo/${encodeURIComponent(business)}/avisos-oficiales`;
   async function consultar(n:number,signal:AbortSignal){
     const res=await fetch(endpoint+"?"+new URLSearchParams({modo:source,idioma:lang,offset:String(n)}),{credentials:"same-origin",cache:"no-store",signal});
     const body:unknown=await res.json();
     if(!res.ok||!record(body)||body.ok!==true)throw Error("unavailable");
     return leerLista(body.avisos,business,customer,lang,n);
   }
   async function cargar(){
     if(!live||inFlight||busy.current?.identity===identity||document.visibilityState==="hidden")return;
     inFlight=true;controller=new AbortController();request.current=controller;
     const c=controller;
     setEstado({key,error:false,loading:true});
     const timeout=window.setTimeout(()=>c.abort(),12000);
     try{
       const first=await consultar(0,c.signal);
       const actualOffset=offset>=first.inbox_total&&offset>0?Math.max(0,Math.floor((first.inbox_total-1)/LIMIT)*LIMIT):offset;
       const page=actualOffset===0?first:await consultar(actualOffset,c.signal);
       if(!live||c.signal.aborted||current.current.key!==key||busy.current?.identity===identity)return;
       const old=seen.current,asOf=Date.parse(first.as_of),received=Date.now();
       const relevant=[...first.inbox.filter(a=>!a.leido),...first.banners];
       if(old?.identity===identity&&asOf>=old.asOf){
         const fresh=relevant.some(a=>!old.ids.has(a.id)&&(Date.parse(a.starts_at)>=old.asOf||first.unread_count>old.unread||first.banner_total>old.banners));
         if(fresh&&current.current.sonido&&document.visibilityState==="visible")current.current.onSound();
       }
       const ids=old?.identity===identity?old.ids:new Set<string>();
       for(const a of [...first.inbox,...first.banners,...page.inbox])ids.add(a.id);
       seen.current={identity,ids,asOf,unread:first.unread_count,banners:first.banner_total};
       setDatos({key,first,page,received});setReloj(received);
       if(actualOffset!==offset)setPagina({identity,offset:actualOffset});
       setEstado({key,error:false,loading:false});
     }catch{
       if(live&&current.current.key===key&&busy.current?.identity!==identity){
         setDatos(null);setEstado({key,error:true,loading:false});
       }
     }finally{window.clearTimeout(timeout);inFlight=false;if(request.current===c)request.current=null;}
   }
   const wake=()=>{if(document.visibilityState==="visible")void cargar();};
   void cargar();
   const timer=window.setInterval(wake,INTERVAL);
   window.addEventListener("focus",wake);window.addEventListener("online",wake);document.addEventListener("visibilitychange",wake);
   return()=>{live=false;controller?.abort();window.clearInterval(timer);window.removeEventListener("focus",wake);window.removeEventListener("online",wake);document.removeEventListener("visibilitychange",wake);};
 },[identity,key,p.business,p.customer,p.source,lang,offset,revision]);
 useEffect(()=>{
   if(!key)return;
   const tick=()=>setReloj(Date.now());
   const timer=window.setInterval(tick,1000);
   document.addEventListener("visibilitychange",tick);
   return()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
 },[key]);
 const actual=datos?.key===key&&key&&Math.max(0,reloj-datos.received)<MAX_AGE?datos:null;
 const now=actual?Date.parse(actual.first.as_of)+Math.max(0,reloj-actual.received):0;
 const vigente=(a:Aviso)=>Date.parse(a.starts_at)<=now&&Date.parse(a.ends_at)>now;
 const inbox=actual?.page.offset===offset?actual.page.inbox.filter(vigente):[];
 const banner=actual?.first.banners.find(a=>vigente(a)&&!(ocultos.identity===identity&&ocultos.ids.includes(a.id)))??null;
 const bannerId=banner?.id,seconds=banner?.banner_seconds;
 const ocultarLocal=useCallback((id:string)=>setOcultos(prev=>({identity,ids:[...new Set([...(prev.identity===identity?prev.ids:[]),id])]})),[identity]);
 // Ocultamiento automático local: no se confunde con un cierre voluntario ni una lectura.
 useEffect(()=>{
   if(!identity||!bannerId||!seconds)return;
   let timer:number|undefined;
   const start=()=>{if(timer!==undefined)window.clearTimeout(timer);if(document.visibilityState==="visible")timer=window.setTimeout(()=>ocultarLocal(bannerId),seconds*1000);};
   start();document.addEventListener("visibilitychange",start);
   return()=>{if(timer!==undefined)window.clearTimeout(timer);document.removeEventListener("visibilitychange",start);};
 },[identity,bannerId,seconds,ocultarLocal]);
 async function marcar(id:string,action:Action){
   if(!identity||!key||!p.customer||!p.source||current.current.key!==key||busy.current?.identity===identity||!uuid(id))return;
   if(action==="read"&&!inbox.some(a=>a.id===id&&!a.leido))return;
   if(action==="dismiss"&&banner?.id!==id)return;
   const token={},controller=new AbortController();
   busy.current={identity,token};request.current?.abort();setAccion({identity,id});setErrorAccion("");
   const timeout=window.setTimeout(()=>controller.abort(),12000);
   try{
     const res=await fetch(`/api/cliente/dispositivo/${encodeURIComponent(p.business)}/avisos-oficiales`,{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({modo:p.source,notice_id:id,action}),signal:controller.signal});
     const body:unknown=await res.json();
     if(!res.ok||!record(body)||body.ok!==true||!record(body.registro))throw Error("unconfirmed");
     const r=body.registro;
     if(r.scope!==SCOPE||r.business_id!==p.business||r.customer_id!==p.customer||r.notice_id!==id||r.action!==action||
       (action==="read"&&!date(r.read_at))||(action==="dismiss"&&!date(r.dismissed_at)))throw Error("invalid_receipt");
     if(current.current.identity!==identity)return;
     if(action==="dismiss")ocultarLocal(id);
     if(action==="read"&&date(r.read_at)){
       const timestamp=r.read_at;
       // Solo anticipamos el cambio confirmado por el servidor.
       setDatos(d=>{
         if(!d||d.key!==current.current.key||current.current.identity!==identity)return d;
         const wasUnread=d.page.inbox.some(a=>a.id===id&&!a.leido)||d.first.inbox.some(a=>a.id===id&&!a.leido);
         const update=(a:Aviso)=>a.id===id?{...a,leido:true,read_at:timestamp}:a;
         const updateList=(l:Lista)=>({...l,unread_count:Math.max(0,l.unread_count-(wasUnread?1:0)),inbox:l.inbox.map(update),banners:l.banners.map(update)});
         return {...d,first:updateList(d.first),page:updateList(d.page)};
       });
     }
   }catch{if(current.current.identity===identity)setErrorAccion(identity);}
   finally{
     window.clearTimeout(timeout);
     if(busy.current?.token===token){busy.current=null;setAccion(a=>a?.identity===identity?null:a);if(current.current.identity===identity)refresh();}
   }
 }
 const expired=actual?.first.inbox.filter(a=>!a.leido&&!vigente(a)).length??0;
 return {banner,inbox,noLeidos:Math.max(0,(actual?.first.unread_count??0)-expired),total:actual?.first.inbox_total??0,offset,
   loading:!!key&&(!actual&&estado.key!==key||estado.key===key&&estado.loading||!!actual&&actual.page.offset!==offset),error:!!key&&((estado.key===key&&estado.error)||(!actual&&datos?.key===key)),
   escribiendo:accion?.identity===identity,accionId:accion?.identity===identity?accion.id:null,errorAccion:errorAccion===identity&&!!identity,
   refresh,marcar,paginar:(n:number)=>{if(identity&&n>=0&&n%LIMIT===0)setPagina({identity,offset:n});}};
}
type Hook=ReturnType<typeof useAvisosOficialesCliente>;
function Enlace({a,idioma}:{a:Aviso;idioma:IdiomaCliente}){
 const href=link(a.link_url);return href?<a className="fpo-link" href={href} target="_blank" rel="noopener noreferrer">{copy[idioma].more}<ExternalLink size={14}/></a>:null;
}
export function BannerOficialCliente({datos,idioma}:{datos:Hook;idioma:IdiomaCliente}){
 const a=datos.banner,t=copy[idioma];if(!a)return null;
 return <aside className="fc-alert fpo-banner" data-kind={a.kind} role="status">
   <style>{CSS}</style><Megaphone size={21} aria-hidden="true"/>
   <div className="fpo-body"><small>{t.brand} · {t.kinds[kinds.indexOf(a.kind)]}</small><strong>{a.title}</strong><span>{a.message}</span>{a.fallback_to_es&&<small>{t.fallback}</small>}<Enlace a={a} idioma={idioma}/>
   {datos.errorAccion&&<small role="alert">{t.markError}</small>}</div>
   <button type="button" className="fc-icon" aria-label={t.close} title={t.close} disabled={datos.escribiendo} onClick={()=>void datos.marcar(a.id,"dismiss")}><X size={19}/></button>
 </aside>;
}
export function PanelAvisosOficialesCliente({datos,idioma}:{datos:Hook;idioma:IdiomaCliente}){
 const t=copy[idioma];
 return <section className="fpc-box fpo-panel" aria-label={t.title}>
   <style>{CSS}</style><div className="fpo-head"><ShieldCheck size={21}/><h2>{t.title}</h2><button type="button" className="fpc-button fpo-refresh" onClick={datos.refresh} disabled={datos.loading||datos.escribiendo} aria-label={t.refresh} title={t.refresh}><RefreshCw size={18}/></button></div>
   <div className="fpo-count"><Bell size={15}/><span>{t.unread}: {datos.noLeidos}</span></div>
   {datos.error&&<p role="alert">{t.error}</p>}{datos.errorAccion&&<p role="alert">{t.markError}</p>}
   {datos.loading&&datos.inbox.length===0?<p role="status">{t.loading}</p>:!datos.error&&datos.inbox.length===0?<p>{t.empty}</p>:null}
   {datos.inbox.map(a=><article key={a.id} className="fpc-event fpo-event" data-unread={!a.leido} data-kind={a.kind}>
    <div className="fpo-head"><strong>{a.title}</strong><small>{a.leido?t.seen:t.unread}</small></div>
    <small>{t.kinds[kinds.indexOf(a.kind)]} · {new Date(a.starts_at).toLocaleString(locales[idioma])}</small>
    <p>{a.message}</p>{a.fallback_to_es&&<small>{t.fallback}</small>}<Enlace a={a} idioma={idioma}/>
    {!a.leido&&<button type="button" className="fpc-button" disabled={datos.escribiendo} onClick={()=>void datos.marcar(a.id,"read")}><Check size={17}/>{t.read}</button>}
   </article>)}
   {(datos.offset>0||datos.offset+LIMIT<datos.total)&&<div className="fpo-pages">
     <button className="fpc-button" type="button" disabled={datos.offset===0||datos.loading||datos.escribiendo} onClick={()=>datos.paginar(datos.offset-LIMIT)}><ChevronLeft size={17}/>{t.previous}</button>
     <button className="fpc-button" type="button" disabled={datos.offset+LIMIT>=datos.total||datos.loading||datos.escribiendo} onClick={()=>datos.paginar(datos.offset+LIMIT)}>{t.next}<ChevronRight size={17}/></button>
   </div>}
 </section>;
}
const CSS=`
.fc .fpo-banner{--notice:#0d9488;align-items:flex-start;padding:12px 8px 12px 12px;border-left:4px solid var(--notice);background:color-mix(in srgb,var(--notice) 14%,var(--fc-fondo));color:var(--fc-texto)}
.fc .fpo-banner[data-kind="important"],.fc .fpo-banner[data-kind="maintenance"]{--notice:#d97706}
.fc .fpo-banner[data-kind="news"]{--notice:#2563eb}
.fc .fpo-banner>svg,.fc .fpo-head>svg,.fc .fpo-count>svg{flex:none;color:var(--notice,#14b8a6)}
.fc .fpo-body{flex:1;min-width:0;display:grid;gap:3px;overflow-wrap:anywhere;white-space:pre-wrap}
.fc .fpo-body small,.fc .fpo-event small{font-size:12px;opacity:.82}.fc .fpo-body>span{font-size:14px;line-height:1.4}
.fc .fpo-banner>.fc-icon{flex:none;min-width:38px;min-height:38px}
.fc .fpo-head{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.fc .fpo-head h2{flex:1;margin:0}
.fc .fpo-head strong{flex:1;overflow-wrap:anywhere;min-width:0}.fc .fpo-refresh{margin-left:auto}
.fc .fpo-count{display:flex;align-items:center;gap:8px;font-size:13px;margin:10px 0}
.fc .fpo-event{border-left:3px solid #14b8a6;overflow-wrap:anywhere}.fc .fpo-event[data-kind="important"],.fc .fpo-event[data-kind="maintenance"]{border-left-color:#d97706}
.fc .fpo-event[data-kind="news"]{border-left-color:#2563eb}.fc .fpo-event p{white-space:pre-wrap}
.fc .fpo-link{display:inline-flex;align-items:center;gap:5px;text-decoration:underline;font-size:13px;width:fit-content;margin:4px 0;color:inherit}
.fc .fpo-pages{display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between}
`;
