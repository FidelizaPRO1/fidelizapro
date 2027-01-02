"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Megaphone, Plus, RefreshCw, ShieldCheck, Bell, CalendarClock, CalendarDays, FileText, CheckCircle2, Clock, Pause, Search, Copy, Pencil, Eye, Globe, AlertTriangle, X, ChevronLeft, ChevronRight, Archive, Trash2 } from "lucide-react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";

type Idioma=0|1|2|3|4;
const LANGS=["es","en","pt","fr","it"] as const;
const LANG_NAMES=["Español","English","Português","Français","Italiano"] as const;
const LOCALES=["es-CO","en-US","pt-BR","fr-FR","it-IT"] as const;
type Lang=typeof LANGS[number];
type Textos=Partial<Record<Lang,{title:string;message:string}>>;
const STATES=["draft","scheduled","published","paused","finished","archived"] as const;
type Estado=typeof STATES[number];
const KINDS=["information","news","important","maintenance"] as const;
type Tipo=typeof KINDS[number];
const AUDIENCES=["business","customer","both"] as const;
type Audiencia=typeof AUDIENCES[number];
const PLANS=["all","monthly","annual","lifetime"] as const;
type Plan=typeof PLANS[number];
type Notice={
  id:string;revision:number;effective_status:Estado;kind:Tipo;audience:Audiencia;plan:Plan;
  country_code:string|null;category_id:string|null;translations:Textos;link_url:string|null;
  show_banner:boolean;show_inbox:boolean;banner_seconds:5|10|null;starts_at:string|null;ends_at:string|null;
  updated_at:string;created_at:string;archived_at:string|null;archive_due_at:string|null;purge_due_at:string|null;purged_at:null;
};
type Form={kind:Tipo;audience:Audiencia;plan:Plan;country_code:string;category_id:string;translations:Textos;link_url:string;show_banner:boolean;show_inbox:boolean;banner_seconds:5|10|null;starts_at:string;ends_at:string};
type Lista={owner_id:string;total:number;limit:number;offset:number;as_of:string;summary:Record<Estado,number>;notices:Notice[]};
type Alcance={owner_id:string;selection:{plan:Plan;country:string|null;category:string|null};counts:{eligible_businesses:number;monthly:number;annual:number;lifetime:number};countries:string[];categories:{id:string;name:string}[]};
type CierreAviso={notice_id:string;dismissals:number;businesses_with_dismissal:number;marked_read:number;businesses_with_read:number;customer_dismissals:number;customer_marked_read:number;customer_businesses_with_dismissal:number;customer_businesses_with_read:number};
type EstadoPush="disabled"|"registration_ready"|"dispatch_enabled"|"review";
const PUSH_STATES=["disabled","registration_ready","dispatch_enabled","review"] as const;
type Recepcion={owner_id:string;as_of:string;banner_backend_ready:boolean;inbox_backend_ready:boolean;web_push_state:EstadoPush;customer_banner_backend_ready:boolean;customer_inbox_backend_ready:boolean;actual_deliveries:null;receipts_by_notice:CierreAviso[]};
type Comando="save"|"publish"|"pause"|"resume"|"finish";
type Respuesta={ok:true;owner_id:string;id:string;revision:number;effective_status:Estado;delivery_connected:false;messages_sent:0;scope:"internal_official_notice_management"};
type Filtro="all"|Estado;
type Confirm={action:Exclude<Comando,"save">;id:string;revision:number;title:string;details?:string};
const LIMIT=20;
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const entero=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
const uuid=(x:unknown):x is string=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const fechaValida=(x:unknown):x is string=>typeof x==="string"&&Number.isFinite(Date.parse(x));
const paisValido=(x:unknown):x is string=>typeof x==="string"&&/^[A-Z]{2}$/.test(x);
const pertenece=<T extends string>(arr:readonly T[],v:unknown):v is T=>typeof v==="string"&&(arr as readonly string[]).includes(v);
const texto=(v:unknown):v is {title:string;message:string}=>obj(v)&&typeof v.title==="string"&&typeof v.message==="string"&&v.title.trim().length>0&&v.title.length<=80&&v.message.trim().length>0&&v.message.length<=500;
const contenido=(v:unknown):v is Textos=>obj(v)&&texto(v.es)&&Object.entries(v).every(([k,x])=>pertenece(LANGS,k)&&texto(x));
function enlaceSeguro(s:string){if(!s)return true;try{const u=new URL(s);return s.length<=2048&&u.protocol==="https:"&&!u.username&&!u.password&&!/[\s<>"\\]/.test(s)&&/^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(?::[0-9]{1,5})?(?:[/?#].*)?$/.test(s)}catch{return false}}
function esAviso(v:unknown):v is Notice {
  return obj(v)&&uuid(v.id)&&entero(v.revision)&&v.revision>0&&pertenece(STATES,v.effective_status)&&pertenece(KINDS,v.kind)&&pertenece(AUDIENCES,v.audience)&&pertenece(PLANS,v.plan)&&
    (v.country_code===null||paisValido(v.country_code))&&(v.category_id===null||(typeof v.category_id==="string"&&v.category_id.length>0&&v.category_id.length<=100))&&contenido(v.translations)&&
    (v.link_url===null||(typeof v.link_url==="string"&&enlaceSeguro(v.link_url)))&&typeof v.show_banner==="boolean"&&typeof v.show_inbox==="boolean"&&(v.show_banner||v.show_inbox)&&
    (v.banner_seconds===null||v.banner_seconds===5||v.banner_seconds===10)&&(v.starts_at===null||fechaValida(v.starts_at))&&(v.ends_at===null||fechaValida(v.ends_at))&&fechaValida(v.updated_at)&&fechaValida(v.created_at)&&v.purged_at===null&&
    (v.archive_due_at===null||fechaValida(v.archive_due_at))&&
    (v.effective_status==="archived"?fechaValida(v.archived_at)&&fechaValida(v.purge_due_at):v.archived_at===null&&v.purge_due_at===null);
}
function esLista(v:unknown,a:string,offset:number,filtro:Filtro):v is Lista{
  if(!obj(v)||v.ok!==true||v.owner_id!==a||v.scope!=="official_notices_master_only"||v.delivery_connected!==false||v.default_audience!=="business"||v.default_plan!=="all"||v.timezone!=="America/Bogota"||!fechaValida(v.as_of)||!entero(v.total)||v.limit!==LIMIT||v.offset!==offset||!obj(v.summary)||!Array.isArray(v.notices))return false;
  const s=v.summary;
  return STATES.every(k=>entero(s[k]))&&v.notices.length<=LIMIT&&v.notices.every(esAviso)&&v.notices.every(n=>filtro==="all"?n.effective_status!=="archived":n.effective_status===filtro)&&new Set(v.notices.map(n=>n.id)).size===v.notices.length;
}
function esAlcance(v:unknown,a:string,p:Plan,c:string|null,k:string|null):v is Alcance {
  if(!obj(v)||v.ok!==true||v.owner_id!==a||v.scope!=="active_real_businesses_only"||v.delivery_connected!==false||v.actual_recipient_count!==null||!obj(v.selection)||v.selection.plan!==p||v.selection.country!==c||v.selection.category!==k||!obj(v.counts)||!Array.isArray(v.countries)||!Array.isArray(v.categories))return false;
  const x=v.counts;
  return entero(x.eligible_businesses)&&entero(x.monthly)&&entero(x.annual)&&entero(x.lifetime)&&x.eligible_businesses===x.monthly+x.annual+x.lifetime&&v.countries.every(paisValido)&&v.categories.every(y=>obj(y)&&typeof y.id==="string"&&y.id.length>0&&typeof y.name==="string");
}
function esRecepcion(v:unknown,a:string,ids:string[]):v is Recepcion{
  if(!obj(v)||v.ok!==true||v.scope!=="official_notices_reception_master_only"||v.owner_id!==a||
    !fechaValida(v.as_of)||typeof v.banner_backend_ready!=="boolean"||typeof v.inbox_backend_ready!=="boolean"||
    !pertenece(PUSH_STATES,v.web_push_state)||typeof v.customer_banner_backend_ready!=="boolean"||typeof v.customer_inbox_backend_ready!=="boolean"||v.actual_deliveries!==null||
    !Array.isArray(v.receipts_by_notice)||v.receipts_by_notice.length!==ids.length)return false;
  const registros=v.receipts_by_notice;
  return registros.every(x=>obj(x)&&uuid(x.notice_id)&&ids.includes(x.notice_id)&&entero(x.dismissals)&&entero(x.businesses_with_dismissal)&&x.businesses_with_dismissal<=x.dismissals&&entero(x.marked_read)&&entero(x.businesses_with_read)&&x.businesses_with_read<=x.marked_read&&entero(x.customer_dismissals)&&entero(x.customer_marked_read)&&entero(x.customer_businesses_with_dismissal)&&x.customer_businesses_with_dismissal<=x.customer_dismissals&&entero(x.customer_businesses_with_read)&&x.customer_businesses_with_read<=x.customer_marked_read)
    &&new Set(registros.map(x=>x.notice_id)).size===ids.length;
}
function esRespuesta(v:unknown,a:string,id:string|null):v is Respuesta{
  return obj(v)&&v.ok===true&&v.owner_id===a&&uuid(v.id)&&(id===null||v.id===id)&&entero(v.revision)&&v.revision>0&&pertenece(STATES,v.effective_status)&&v.delivery_connected===false&&v.messages_sent===0&&v.scope==="internal_official_notice_management";
}
function nuevo():Form{return{kind:"news",audience:"business",plan:"all",country_code:"",category_id:"",translations:{es:{title:"",message:""}},link_url:"",show_banner:true,show_inbox:true,banner_seconds:5,starts_at:"",ends_at:""}}
function bogota(s:string|null){if(!s||!fechaValida(s))return "";return new Date(Date.parse(s)-5*3600000).toISOString().slice(0,16)}
function utc(s:string){if(!s)return null;if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)||!fechaValida(s+":00-05:00"))return null;const d=new Date(s+":00-05:00").toISOString();return bogota(d)===s?d:null}
function desdeAviso(n:Notice,copia=false):Form{return{kind:n.kind,audience:n.audience,plan:n.plan,country_code:n.country_code??"",category_id:n.category_id??"",translations:JSON.parse(JSON.stringify(n.translations)) as Textos,link_url:n.link_url??"",show_banner:n.show_banner,show_inbox:n.show_inbox,banner_seconds:n.banner_seconds,starts_at:copia?"":bogota(n.starts_at),ends_at:copia?"":bogota(n.ends_at)}}

// Selector de fecha y hora con calendario visible y respaldo nativo.
function CampoFechaAviso({label,help,pickerLabel,value,onChange,disabled}:{
  label:string;help:string;pickerLabel:string;value:string;
  onChange:(value:string)=>void;disabled:boolean;
}){
  const id=useId();
  const inputRef=useRef<HTMLInputElement>(null);
  const [picker,setPicker]=useState(false);
  useEffect(()=>{setPicker(typeof inputRef.current?.showPicker==="function")},[]);
  function abrirCalendario(){
    const input=inputRef.current;
    if(!input||disabled)return;
    try{input.showPicker()}
    catch{setPicker(false);input.focus()}
  }
  return <div className="fpa-date-field">
    <label htmlFor={id}>{label}</label>
    <div className={"fpa-date-control"+(picker?" has-picker":"")}>
      <input id={id} ref={inputRef} type="datetime-local"
        aria-describedby={id+"-help"} value={value}
        disabled={disabled} onChange={e=>onChange(e.target.value)}/>
      {picker&&<button type="button" className="fpa-date-picker"
        aria-label={pickerLabel} title={pickerLabel}
        aria-controls={id} disabled={disabled} onClick={abrirCalendario}>
        <CalendarDays size={20} aria-hidden="true"/>
      </button>}
    </div>
    <small id={id+"-help"} className="fpa-muted">{help}</small>
  </div>;
}

export default function AvisosOficialesMaestro({idioma}:{idioma:Idioma}){
  const t=(s:string)=>s.split("|")[idioma]??s.split("|")[0];
  const loc=LOCALES[idioma]??LOCALES[0];
  const [supabase]=useState(()=>createMasterBrowserClient());
  const [lista,setLista]=useState<Lista|null>(null),[alcance,setAlcance]=useState<Alcance|null>(null);
  const [recepcion,setRecepcion]=useState<Recepcion|null>(null);
  const [catalogo,setCatalogo]=useState<{countries:string[];categories:{id:string;name:string}[]}>({countries:[],categories:[]});
  const [filtro,setFiltro]=useState<Filtro>("all"),[busqueda,setBusqueda]=useState(""),[offset,setOffset]=useState(0);
  const [eliminar,setEliminar]=useState<{id:string;revision:number}|null>(null);
  const [cicloInfo,setCicloInfo]=useState<{mensaje:string;error:boolean}|null>(null);
  const [loading,setLoading]=useState(true),[audLoading,setAudLoading]=useState(true),[err,setErr]=useState(false),[audErr,setAudErr]=useState(false),[writing,setWriting]=useState(false),[locked,setLocked]=useState(false);
  const [form,setForm]=useState<Form>(nuevo),[editing,setEditing]=useState<{id:string;revision:number}|null>(null);
  const [lang,setLang]=useState<Lang>("es"),[viewLang,setViewLang]=useState<Lang>("es"),[advanced,setAdvanced]=useState(false);
  const [preview,setPreview]=useState(true),[confirm,setConfirm]=useState<Confirm|null>(null),[info,setInfo]=useState(""),[infoError,setInfoError]=useState(false);
  const [viewPlan,setViewPlan]=useState<Exclude<Plan,"all">>("monthly"),[viewRole,setViewRole]=useState<"business"|"customer">("business");
  const [viewCountry,setViewCountry]=useState(""),[viewCategory,setViewCategory]=useState(""),[viewing,setViewing]=useState<string|null>(null);
  const account=useRef(""),dead=useRef(false),seq=useRef(0),aseq=useRef(0),writeBusy=useRef(false),editor=useRef<HTMLDivElement|null>(null);
  const retry=useRef<{sig:string;request:string}|null>(null);
  const fref=useRef({filtro,busqueda,offset});fref.current={filtro,busqueda,offset};
  const aref=useRef({plan:form.plan,country:form.country_code||null,category:form.category_id||null});aref.current={plan:form.plan,country:form.country_code||null,category:form.category_id||null};

  const actor=useCallback(async()=>{
    if(dead.current)throw new Error("locked");
    const r=await supabase.auth.getUser();
    if(r.error||!r.data.user||!uuid(r.data.user.id)||dead.current||(account.current&&account.current!==r.data.user.id))throw new Error("unauthorized");
    account.current=r.data.user.id;return account.current;
  },[supabase]);
  const recargar=useCallback(async()=>{
    if(dead.current)return;const call=++seq.current;const q={...fref.current};setLoading(true);setErr(false);setRecepcion(null);
    try{
      const a=await actor();
      const r=await supabase.rpc("fp_master_official_notices_list_v2",{p_status:q.filtro,p_search:q.busqueda.trim(),p_limit:LIMIT,p_offset:q.offset});
      if(call!==seq.current||dead.current)return;
      if(r.error||!esLista(r.data,a,q.offset,q.filtro))throw new Error("invalid");
      if(await actor()!==a||call!==seq.current||dead.current)return;
      setLista(r.data);
      if(q.offset>0&&q.offset>=r.data.total)setOffset(r.data.total>0?Math.floor((r.data.total-1)/LIMIT)*LIMIT:0);
      // Consulta independiente: no altera el contrato ni los comandos previos.
      // Si falla, la gestion de avisos sigue operativa y el estado no se inventa.
      try{
        const ids=r.data.notices.map((n:Notice)=>n.id);
        const estado=await supabase.rpc("fp_master_official_notices_reception_v4",{p_notice_ids:ids});
        if(call!==seq.current||dead.current)return;
        if(estado.error||!esRecepcion(estado.data,a,ids))throw new Error("reception");
        if(await actor()!==a||call!==seq.current||dead.current)return;
        setRecepcion(estado.data);
      }catch{if(call===seq.current&&!dead.current)setRecepcion(null)}
    }catch{if(call===seq.current&&!dead.current){setLista(null);setErr(true)}}
    finally{if(call===seq.current&&!dead.current)setLoading(false)}
  },[actor,supabase]);
  const cargarAlcance=useCallback(async()=>{
    if(dead.current)return;const call=++aseq.current;const q={...aref.current};setAudLoading(true);setAudErr(false);setAlcance(null);
    try{
      const a=await actor();const r=await supabase.rpc("fp_master_official_notices_audience_v1",{p_plan:q.plan,p_country:q.country,p_category:q.category});
      if(call!==aseq.current||dead.current)return;
      if(r.error||!esAlcance(r.data,a,q.plan,q.country,q.category))throw new Error("invalid");
      if(await actor()!==a||call!==aseq.current||dead.current)return;
      setAlcance(r.data);setCatalogo({countries:r.data.countries,categories:r.data.categories});
    }catch{if(call===aseq.current&&!dead.current){setAudErr(true);setAlcance(null)}}
    finally{if(call===aseq.current&&!dead.current)setAudLoading(false)}
  },[actor,supabase]);
  useEffect(()=>{
    dead.current=false;
    const {data:{subscription}}=supabase.auth.onAuthStateChange((e,s)=>{
      if(e==="SIGNED_OUT"||(account.current&&s?.user.id!==account.current)){
        dead.current=true;seq.current++;aseq.current++;setLocked(true);setLista(null);setRecepcion(null);setAlcance(null);setCatalogo({countries:[],categories:[]});setForm(nuevo());setEditing(null);setConfirm(null);setViewing(null);setEliminar(null);setCicloInfo(null);setLoading(false);setAudLoading(false);
      }
    });
    const refresh=()=>{if(document.visibilityState==="visible"&&!writeBusy.current){void recargar();void cargarAlcance()}};
    const timer=window.setInterval(refresh,60000);
    document.addEventListener("visibilitychange",refresh);
    return()=>{dead.current=true;seq.current++;aseq.current++;window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh);subscription.unsubscribe()}
  },[supabase,recargar,cargarAlcance]);
  useEffect(()=>{setLista(null);setEliminar(null);setViewing(null);void recargar()},[filtro,busqueda,offset,recargar]);
  useEffect(()=>{void cargarAlcance()},[form.plan,form.country_code,form.category_id,cargarAlcance]);

  const nota=(s:string,error=false)=>{setInfo(s);setInfoError(error)};
  const editarCampo=<K extends keyof Form,>(k:K,v:Form[K])=>{if(writing||locked)return;setForm(f=>({...f,[k]:v}));setConfirm(null);setPreview(true)};
  const editarTexto=(k:"title"|"message",v:string)=>{if(writing||locked)return;setForm(f=>({...f,translations:{...f.translations,[lang]:{title:f.translations[lang]?.title??"",message:f.translations[lang]?.message??"",[k]:v}}}));setConfirm(null);setPreview(true)};
  const tituloEstado=(s:Estado)=>({draft:t("Borrador|Draft|Rascunho|Brouillon|Bozza"),scheduled:t("Programado|Scheduled|Agendado|Planifié|Programmato"),published:t("Vigente|Active|Vigente|Actif|Attivo"),paused:t("Pausado|Paused|Pausado|En pause|In pausa"),finished:t("Finalizado|Ended|Finalizado|Terminé|Terminato"),archived:t("Archivado|Archived|Arquivado|Archivé|Archiviato")}[s]);
  const tituloTipo=(s:Tipo)=>({information:t("Información|Information|Informação|Information|Informazione"),news:t("Novedad|News|Novidade|Nouveauté|Novità"),important:t("Importante|Important|Importante|Important|Importante"),maintenance:t("Mantenimiento|Maintenance|Manutenção|Maintenance|Manutenzione")}[s]);
  const tituloPlan=(p:Plan)=>({all:t("Todos los planes activos|All active plans|Todos os planos ativos|Tous les forfaits actifs|Tutti i piani attivi"),monthly:t("Mensual|Monthly|Mensal|Mensuel|Mensile"),annual:t("Anual|Annual|Anual|Annuel|Annuale"),lifetime:t("Vitalicio|Lifetime|Vitalício|À vie|A vita")}[p]);
  const tituloAudience=(a:Audiencia)=>({business:t("Todos los negocios activos|All active businesses|Todos os negócios ativos|Toutes les entreprises actives|Tutte le attività attive"),customer:t("Clientes de negocios activos|Customers of active businesses|Clientes de negócios ativos|Clients des entreprises actives|Clienti delle attività attive"),both:t("Negocios activos y sus clientes|Active businesses and customers|Negócios ativos e seus clientes|Entreprises actives et clients|Attività attive e clienti")}[a]);
  const number=(n:number|null|undefined)=>n==null?"—":new Intl.NumberFormat(loc).format(n);
  const fecha=(s:string|null)=>s?new Intl.DateTimeFormat(loc,{dateStyle:"medium",timeStyle:"short",timeZone:"America/Bogota"}).format(new Date(s)):"—";
  const nombrePais=(s:string)=>{try{return new Intl.DisplayNames([loc],{type:"region"}).of(s)??s}catch{return s}};
  const nombreCategoria=(s:string)=>catalogo.categories.find(c=>c.id===s)?.name??s;
  const textNotice=(n:Notice)=>n.translations[LANGS[idioma]]??n.translations.es!;
  const alcanceActual=alcance&&alcance.selection.plan===form.plan&&alcance.selection.country===(form.country_code||null)&&alcance.selection.category===(form.category_id||null)?alcance:null;
  const formText=form.translations[lang]??{title:"",message:""};
  const prevText=form.translations[viewLang]??form.translations.es??{title:"",message:""};
  const prevEligible=(form.audience==="both"||form.audience===viewRole)&&(form.plan==="all"||form.plan===viewPlan)&&(!form.country_code||form.country_code===viewCountry)&&(!form.category_id||form.category_id===viewCategory);
  const limpiar=()=>{if(writing||locked)return;setForm(nuevo());setEditing(null);setLang("es");setViewLang("es");setAdvanced(false);setConfirm(null);setViewCountry("");setViewCategory("");setPreview(true);nota("")};
  function abrir(n:Notice,copia:boolean){
    if(writing||locked)return;
    setForm(desdeAviso(n,copia));setEditing(copia?null:{id:n.id,revision:n.revision});setAdvanced(n.audience!=="business"||n.plan!=="all"||!!n.country_code||!!n.category_id);
    setLang("es");setViewLang("es");setViewCountry(n.country_code??"");setViewCategory(n.category_id??"");setPreview(true);setConfirm(null);
    nota(copia?t("Copia editable; el aviso original se conserva.|Editable copy; original preserved.|Cópia editável; original preservado.|Copie modifiable; original conservé.|Copia modificabile; originale conservato."):t("Borrador cargado.|Draft loaded.|Rascunho carregado.|Brouillon chargé.|Bozza caricata."));
    editor.current?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  function payload(publicar:boolean):Record<string,unknown>|null{
    const textos:Textos={};
    for(const k of LANGS){const v=form.translations[k];if(v&&(v.title.trim()||v.message.trim()||k==="es"))textos[k]={title:v.title.trim(),message:v.message.trim()}}
    if(!contenido(textos)){nota(t("Completa el título y mensaje en español y cada traducción iniciada.|Complete the Spanish title and message and every started translation.|Complete título e mensagem em espanhol e cada tradução iniciada.|Complétez le titre et message espagnols et toute traduction commencée.|Completa titolo e messaggio in spagnolo e ogni traduzione iniziata."),true);return null}
    if(!enlaceSeguro(form.link_url.trim())){nota(t("Utiliza un enlace HTTPS válido.|Use a valid HTTPS link.|Use um link HTTPS válido.|Utilisez un lien HTTPS valide.|Usa un link HTTPS valido."),true);return null}
    const start=utc(form.starts_at),end=utc(form.ends_at);
    if((form.starts_at&&!start)||(form.ends_at&&!end)||(start&&end&&Date.parse(start)>=Date.parse(end))||(publicar&&(!end||Date.parse(end)<=Date.now()))){nota(t("Revisa las fechas; para autorizar necesitas un fin de vigencia futuro.|Check dates; authorization requires a future end.|Revise as datas; autorização exige fim futuro.|Vérifiez les dates; une fin future est requise.|Verifica le date; serve una scadenza futura."),true);return null}
    if(!form.show_banner&&!form.show_inbox){nota(t("Selecciona banner o centro de avisos.|Select banner or notice center.|Selecione banner ou central.|Sélectionnez bannière ou centre.|Seleziona banner o centro."),true);return null}
    return {...form,translations:textos,country_code:form.country_code||null,category_id:form.category_id||null,link_url:form.link_url.trim()||null,starts_at:start,ends_at:end,banner_seconds:form.kind==="important"||form.kind==="maintenance"?null:form.banner_seconds};
  }
  async function comando(action:Comando,id:string|null,rev:number|null,p:Record<string,unknown>):Promise<Respuesta>{
    const a=await actor();
    const sig=JSON.stringify([a,action,id,rev,p]);if(retry.current?.sig!==sig)retry.current={sig,request:crypto.randomUUID()};
    const r=await supabase.rpc("fp_master_official_notices_write_v1",{p_request_id:retry.current.request,p_action:action,p_notice_id:id,p_expected_revision:rev,p_payload:p});
    if(dead.current||await actor()!==a)throw new Error("unauthorized");
    if(r.error||!esRespuesta(r.data,a,id))throw new Error(r.error?.code??"invalid");
    retry.current=null;return r.data;
  }
  async function guardar(revisar:boolean){
    if(writeBusy.current||locked||dead.current||!lista||err)return;
    const p=payload(revisar);if(!p)return;
    if(revisar&&(!alcanceActual||!canalesConfirmados)){nota(t("Actualiza el alcance y los canales antes de autorizar.|Refresh reach and channels before authorization.|Atualize alcance e canais antes de autorizar.|Actualisez la portée et les canaux avant autorisation.|Aggiorna portata e canali prima di autorizzare."),true);return}
    writeBusy.current=true;setWriting(true);setConfirm(null);nota("");
    try{
      const r=await comando("save",editing?.id??null,editing?.revision??null,p);
      if(r.effective_status!=="draft")throw new Error("invalid");
      setEditing({id:r.id,revision:r.revision});
      if(revisar){setConfirm({action:"publish",id:r.id,revision:r.revision,title:(p.translations as Textos).es!.title,details:tituloAudience(form.audience)+" · "+tituloPlan(form.plan)+" · "+(form.country_code?nombrePais(form.country_code):t("Todos los países|All countries|Todos os países|Tous les pays|Tutti i paesi"))+" · "+(form.category_id?nombreCategoria(form.category_id):t("Todas las categorías|All categories|Todas as categorias|Toutes les catégories|Tutte le categorie"))+" · "+number(alcanceActual?.counts.eligible_businesses)+" "+t("negocios elegibles|eligible businesses|negócios elegíveis|entreprises éligibles|attività idonee")});nota(t("Borrador guardado. Confirma para autorizar su vigencia.|Draft saved. Confirm authorization.|Rascunho salvo. Confirme a autorização.|Brouillon enregistré. Confirmez l’autorisation.|Bozza salvata. Conferma autorizzazione."))}
      else nota(t("Borrador guardado correctamente.|Draft saved.|Rascunho salvo.|Brouillon enregistré.|Bozza salvata."));
      await recargar();
    }catch{if(!dead.current){nota(t("No se confirmó el guardado. Actualiza si hay conflicto de versión; puedes reintentar la misma solicitud.|Save not confirmed. Refresh on a revision conflict; you may retry the same request.|Salvamento não confirmado. Atualize em conflito de versão; pode repetir a mesma solicitação.|Enregistrement non confirmé. Actualisez en cas de conflit; vous pouvez réessayer la même demande.|Salvataggio non confermato. Aggiorna in caso di conflitto; puoi riprovare la stessa richiesta."),true)}}
    finally{writeBusy.current=false;if(!dead.current)setWriting(false)}
  }
  async function ejecutar(){
    const c=confirm;if(!c||writeBusy.current||locked||dead.current||!lista||err)return;
    writeBusy.current=true;setWriting(true);nota("");
    try{
      const r=await comando(c.action,c.id,c.revision,{});
      setConfirm(null);if(editing?.id===c.id){setEditing(null);setForm(nuevo());setAdvanced(false);setLang("es");setPreview(true)}
      nota(t("Estado actualizado: |Status updated: |Estado atualizado: |État actualisé : |Stato aggiornato: ")+tituloEstado(r.effective_status)+". "+t("El cambio se aplica en la próxima consulta de banner o campanita; no implica entregas confirmadas.|Applied on the next banner or inbox query; delivery is not confirmed.|Aplicado na próxima consulta do banner ou central; não confirma entregas.|Appliqué à la prochaine consultation de la bannière ou du centre ; aucune livraison confirmée.|Applicato alla prossima consultazione del banner o centro; consegna non confermata."));
      await recargar();
    }catch{if(!dead.current)nota(t("No se confirmó la acción. Puedes reintentar la misma solicitud o actualizar el listado.|Action not confirmed. Retry the same request or refresh the list.|Ação não confirmada. Repita a solicitação ou atualize a lista.|Action non confirmée. Réessayez ou actualisez la liste.|Azione non confermata. Riprova o aggiorna l’elenco."),true)}
    finally{writeBusy.current=false;if(!dead.current)setWriting(false)}
  }
  async function eliminarAviso(n:Notice){
    if(writeBusy.current||locked||dead.current||!lista||err||eliminar?.id!==n.id||
      eliminar.revision!==n.revision||!["draft","archived"].includes(n.effective_status))return;
    writeBusy.current=true;setWriting(true);setCicloInfo(null);
    try {
      const a=await actor();
      const sig=JSON.stringify([a,"purge",n.id,n.revision]);
      if(retry.current?.sig!==sig)retry.current={sig,request:crypto.randomUUID()};
      const r=await supabase.rpc("fp_master_official_notice_purge_v1",{
        p_event:retry.current.request,p_notice:n.id,p_revision:n.revision,p_confirm:true
      });
      if(dead.current||await actor()!==a)throw new Error("unauthorized");
      if(r.error||!obj(r.data)||r.data.ok!==true||r.data.id!==n.id||
        r.data.action!=="purge"||r.data.revision!==n.revision+1||!fechaValida(r.data.event_at))
        throw new Error(r.error?.code??"invalid");
      retry.current=null;setEliminar(null);setViewing(null);
      if(editing?.id===n.id){setEditing(null);setForm(nuevo());setAdvanced(false);setLang("es");setViewLang("es");setConfirm(null)}
      setCicloInfo({mensaje:t("Contenido eliminado. Se conserva la auditoría protegida.|Content deleted. Protected audit retained.|Conteúdo eliminado. Auditoria protegida mantida.|Contenu supprimé. Audit protégé conservé.|Contenuto eliminato. Audit protetto conservato."),error:false});
      await recargar();
    }catch{
      if(!dead.current)setCicloInfo({mensaje:t("Eliminación no confirmada. Actualiza el listado o reintenta la misma solicitud.|Deletion unconfirmed. Refresh the list or retry the same request.|Exclusão não confirmada. Atualize a lista ou tente de novo.|Suppression non confirmée. Actualisez la liste ou réessayez.|Eliminazione non confermata. Aggiorna o riprova."),error:true});
    }finally{writeBusy.current=false;if(!dead.current)setWriting(false)}
  }
  const confirmarAccion=(n:Notice,a:Confirm["action"])=>{setEliminar(null);setConfirm({action:a,id:n.id,revision:n.revision,title:textNotice(n).title});editor.current?.scrollIntoView({behavior:"smooth",block:"start"})};
  const actionLabel=(a:Confirm["action"])=>({publish:t("Autorizar aviso|Authorize notice|Autorizar aviso|Autoriser l’avis|Autorizza avviso"),pause:t("Pausar|Pause|Pausar|Suspendre|Sospendi"),resume:t("Reactivar|Resume|Reativar|Réactiver|Riattiva"),finish:t("Finalizar|End|Finalizar|Terminer|Termina")}[a]);
  const busy=writing||locked||!lista||err;
  const cierreDe=(id:string)=>recepcion?.receipts_by_notice.find(x=>x.notice_id===id);
  const canalEstado=(ready:boolean|undefined)=>ready?t("Conexión preparada|Connection ready|Conexão pronta|Connexion prête|Connessione pronta"):loading?t("Consultando…|Checking…|Consultando…|Vérification…|Verifica…"):t("No confirmado|Unconfirmed|Não confirmado|Non confirmé|Non confermato");
  const pushState=recepcion?.web_push_state;
  const pushLabel=pushState==="registration_ready"
    ?t("Registro activo · envío pausado|Registration active · sending paused|Registro ativo · envio pausado|Inscription active · envoi suspendu|Registrazione attiva · invio sospeso")
    :pushState==="dispatch_enabled"
    ?t("Envío habilitado|Sending enabled|Envio habilitado|Envoi activé|Invio abilitato")
    :pushState==="disabled"
    ?t("Desactivado|Disabled|Desativado|Désactivé|Disattivato")
    :pushState==="review"
    ?t("Revisar servicio|Check service|Revisar serviço|Vérifier le service|Verificare il servizio")
    :loading?t("Consultando…|Checking…|Consultando…|Vérification…|Verifica…")
    :t("No confirmado|Unconfirmed|Não confirmado|Non confirmé|Non confermato");
  const etiquetaBanner=(n:Notice)=>{
    if(!n.show_banner)return "";
    return [
      n.audience!=="customer"?t("Banner de negocios|Business banner|Banner dos negócios|Bannière entreprises|Banner attività")+": "+canalEstado(recepcion?.banner_backend_ready):"",
      n.audience!=="business"?t("Banner de clientes|Customer banner|Banner de clientes|Bannière clients|Banner clienti")+": "+canalEstado(recepcion?.customer_banner_backend_ready):""
    ].filter(Boolean).join(" · ");
  };
  const etiquetaCampanita=(n:Notice)=>{
    if(!n.show_inbox)return "";
    return [
      n.audience!=="customer"?t("Campanita de negocios|Business inbox|Central dos negócios|Centre entreprises|Centro attività")+": "+canalEstado(recepcion?.inbox_backend_ready):"",
      n.audience!=="business"?t("Campanita de clientes|Customer inbox|Central de clientes|Centre clients|Centro clienti")+": "+canalEstado(recepcion?.customer_inbox_backend_ready):""
    ].filter(Boolean).join(" · ");
  };
  const canalNegocioConfirmado=form.audience==="customer"||((!form.show_banner||recepcion?.banner_backend_ready===true)&&(!form.show_inbox||recepcion?.inbox_backend_ready===true));
  const canalClienteConfirmado=form.audience==="business"||((!form.show_banner||recepcion?.customer_banner_backend_ready===true)&&(!form.show_inbox||recepcion?.customer_inbox_backend_ready===true));
  const canalesConfirmados=canalNegocioConfirmado&&canalClienteConfirmado;
  const countries=[...new Set([...catalogo.countries,...(form.country_code?[form.country_code]:[])])].sort();
  const categories=[...catalogo.categories,...(form.category_id&&!catalogo.categories.some(x=>x.id===form.category_id)?[{id:form.category_id,name:form.category_id}]:[])];

  return <section className="fpa" aria-busy={loading||writing}>
    <div className="fpa-top"><div className="fpa-heading"><Megaphone size={28}/><div><h2>{t("Avisos oficiales|Official notices|Avisos oficiais|Avis officiels|Avvisi ufficiali")}</h2><p className="fpa-muted">{t("Comunicados de FidelizaPRO para negocios activos|FidelizaPRO announcements for active businesses|Comunicados FidelizaPRO para negócios ativos|Communiqués FidelizaPRO aux entreprises actives|Comunicazioni FidelizaPRO per attività attive")}</p></div></div><div className="fpa-row"><button type="button" className="fpa-btn" disabled={loading||writing||locked} onClick={()=>{void recargar();void cargarAlcance()}}><RefreshCw size={16}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button><button type="button" className="fpa-btn primary" disabled={writing||locked} onClick={()=>{limpiar();editor.current?.scrollIntoView({behavior:"smooth",block:"start"})}}><Plus size={18}/>{t("Nuevo aviso|New notice|Novo aviso|Nouvel avis|Nuovo avviso")}</button></div></div>
    <div className="fpa-card fpa-protected"><ShieldCheck size={23}/><div><strong>{t("Gestión protegida de avisos|Protected notice management|Gestão protegida de avisos|Gestion protégée des avis|Gestione protetta degli avvisi")}</strong><p>{t("Por defecto: todos los negocios reales con membresía activa, de cualquier país, incluidos los vitalicios. Recepción por propietarios y administradores autorizados.|Default: all real businesses with active memberships, in any country, including lifetime. Authorized owners and administrators receive notices.|Padrão: negócios reais com assinatura ativa, de qualquer país, inclusive vitalícios. Recepção por proprietários e administradores autorizados.|Par défaut : entreprises réelles abonnées, tout pays, y compris à vie. Réception par propriétaires et administrateurs autorisés.|Predefinito: attività reali con abbonamento attivo, ogni paese, inclusi vitalizi. Ricezione da titolari e amministratori autorizzati.")}</p></div></div>
    <article className="fpa-card">
      <div className="fpa-top"><h3>{t("Estado de recepción|Reception status|Estado da recepção|État de réception|Stato di ricezione")}</h3><small className="fpa-muted">{recepcion?fecha(recepcion.as_of):"—"}</small></div>
      <div className="fpa-channel"><span><Megaphone size={18}/>{t("Banner de negocios|Business banner|Banner dos negócios|Bannière entreprises|Banner attività")}</span><span className={"fpa-tag "+(recepcion?.banner_backend_ready?"published":"paused")}>{recepcion?.banner_backend_ready?t("Conexión preparada|Connection ready|Conexão pronta|Connexion prête|Connessione pronta"):loading?t("Consultando…|Checking…|Consultando…|Vérification…|Verifica…"):t("No confirmado|Unconfirmed|Não confirmado|Non confirmé|Non confermato")}</span></div>
      <div className="fpa-channel"><span><Bell size={18}/>{t("Campanita de negocios|Business inbox|Central dos negócios|Centre entreprises|Centro attività")}</span><span className={"fpa-tag "+(recepcion?.inbox_backend_ready?"published":"paused")}>{recepcion?.inbox_backend_ready?t("Conexión preparada|Connection ready|Conexão pronta|Connexion prête|Connessione pronta"):loading?t("Consultando…|Checking…|Consultando…|Vérification…|Verifica…"):t("No confirmado|Unconfirmed|Não confirmado|Non confirmé|Non confermato")}</span></div>
      <div className="fpa-channel"><span><Bell size={18}/>{t("Notificaciones Web Push|Web Push notifications|Notificações Web Push|Notifications Web Push|Notifiche Web Push")}</span><span className={"fpa-tag "+(pushState==="dispatch_enabled"?"published":"paused")}>{pushLabel}</span></div>
      <div className="fpa-channel"><span><Megaphone size={18}/>{t("Banner del cliente final|Customer banner|Banner do cliente final|Bannière client final|Banner cliente finale")}</span><span className={"fpa-tag "+(recepcion?.customer_banner_backend_ready?"published":"paused")}>{canalEstado(recepcion?.customer_banner_backend_ready)}</span></div>
      <div className="fpa-channel"><span><Bell size={18}/>{t("Campanita del cliente final|Customer inbox|Central do cliente final|Centre client final|Centro cliente finale")}</span><span className={"fpa-tag "+(recepcion?.customer_inbox_backend_ready?"published":"paused")}>{canalEstado(recepcion?.customer_inbox_backend_ready)}</span></div>
      <small className="fpa-muted">{t("Conexión preparada indica disponibilidad de las consultas protegidas, no entregas reales. Los registros de negocios y fichas de clientes se cuentan por separado; cerrar un banner no equivale a leerlo. Una ficha puede aparecer en varios negocios. No son impresiones ni personas únicas globales.|Connection ready means protected queries are available, not actual deliveries. Business and customer records are counted separately; dismissing is not reading. A customer may have records in several businesses. These are not impressions or globally unique people.|Conexão pronta indica consultas protegidas disponíveis, não entregas. Registros de negócios e fichas de clientes separados; fechar não é ler. Uma ficha pode existir em vários negócios. Não são impressões nem pessoas únicas globais.|Connexion prête indique la disponibilité des requêtes protégées, pas les livraisons. Les entreprises et fiches clients sont comptées séparément ; fermer ne signifie pas lire. Un client peut être inscrit dans plusieurs entreprises. Ni impressions ni personnes uniques globales.|Connessione pronta indica disponibilità delle query protette, non consegne. Registri delle attività e schede clienti separati; chiudere non significa leggere. Un cliente può avere schede in più attività. Non sono impressioni né persone uniche globali.")}</small>
    </article>
    {(locked||err)&&<div className="fpa-card fpa-warning" role="alert"><AlertTriangle size={19}/>{t("No se pudo consultar la sesión maestra o los avisos. Actualiza o vuelve a iniciar sesión; no se muestran datos sin confirmar.|Could not load master session or notices. Refresh or sign in again; unconfirmed data is hidden.|Não foi possível consultar a sessão mestre ou avisos. Atualize ou entre novamente; dados não confirmados ocultos.|Session maître ou avis indisponibles. Actualisez ou reconnectez-vous ; données non confirmées masquées.|Sessione master o avvisi non disponibili. Aggiorna o accedi di nuovo; dati non confermati nascosti.")}</div>}
    <div className="fpa-stats">{([{s:"published",Icon:CheckCircle2},{s:"scheduled",Icon:CalendarClock},{s:"draft",Icon:FileText},{s:"paused",Icon:Pause},{s:"finished",Icon:Clock}] as const).map(({s,Icon})=><button type="button" className={"fpa-card fpa-stat "+(filtro===s?"selected":"")} key={s} disabled={locked||writing} aria-pressed={filtro===s} onClick={()=>{setFiltro(filtro===s?"all":s);setOffset(0)}}><Icon size={22}/><strong>{number(lista?.summary[s])}</strong><span>{tituloEstado(s)}</span></button>)}</div>
    <article className="fpa-card">
      <div className="fpa-top"><h3>{filtro==="archived"?t("Archivo histórico|Archive|Arquivo histórico|Archives|Archivio storico"):t("Mis avisos|My notices|Meus avisos|Mes avis|I miei avvisi")}</h3><span className="fpa-muted">{number(lista?.total)} {t("resultados|results|resultados|résultats|risultati")}</span></div>
      <div className="fpa-row fpa-lifecycle-tabs" role="group" aria-label={t("Vista de avisos|Notice view|Vista de avisos|Vue des avis|Vista avvisi")}>
        <button type="button" className={"fpa-btn "+(filtro!=="archived"?"primary":"")} aria-pressed={filtro!=="archived"} disabled={writing||locked} onClick={()=>{setFiltro("all");setOffset(0);setBusqueda("");setCicloInfo(null)}}><FileText size={17}/>{t("Mis avisos|My notices|Meus avisos|Mes avis|I miei avvisi")}</button>
        <button type="button" className={"fpa-btn "+(filtro==="archived"?"primary":"")} aria-pressed={filtro==="archived"} disabled={writing||locked} onClick={()=>{setFiltro("archived");setOffset(0);setBusqueda("");setCicloInfo(null)}}><Archive size={17}/>{t("Archivo histórico|Archive|Arquivo histórico|Archives|Archivio storico")} ({number(lista?.summary.archived)})</button>
      </div>
      <div className="fpa-lifecycle-policy"><Archive size={19}/><div><strong>{t("Conservación automática: 30 + 2 días|Automatic retention: 30 + 2 days|Retenção automática: 30 + 2 dias|Conservation automatique : 30 + 2 jours|Conservazione automatica: 30 + 2 giorni")}</strong><p className="fpa-muted">{t("30 días desde la finalización y 2 días desde el archivado. Después se elimina el contenido; la auditoría protegida se conserva.|30 days from ending and 2 days from archiving. Content is then removed; protected audit remains.|30 dias após finalizar e 2 após arquivar. O conteúdo é eliminado; a auditoria protegida permanece.|30 jours après la fin et 2 après archivage. Le contenu est supprimé ; l’audit protégé est conservé.|30 giorni dalla fine e 2 dall’archiviazione. Il contenuto viene eliminato; l’audit protetto resta.")}</p></div></div>
      {cicloInfo&&<p role={cicloInfo.error?"alert":"status"} className={cicloInfo.error?"fpa-error":"fpa-ok"}>{cicloInfo.mensaje}</p>}
      <div className="fpa-filters"><label className="fpa-search"><Search size={17}/><input aria-label={t("Buscar aviso|Search notice|Buscar aviso|Rechercher un avis|Cerca avviso")} value={busqueda} maxLength={80} disabled={locked||writing} placeholder={t("Buscar aviso|Search notice|Buscar aviso|Rechercher un avis|Cerca avviso")} onChange={e=>{setBusqueda(e.target.value);setOffset(0)}}/></label><select aria-label={t("Estado|Status|Estado|État|Stato")} value={filtro} disabled={locked||writing} onChange={e=>{setFiltro(e.target.value as Filtro);setOffset(0)}}>{filtro==="archived"?<option value="archived">{tituloEstado("archived")}</option>:<><option value="all">{t("Todos los estados|All statuses|Todos os estados|Tous les états|Tutti gli stati")}</option>{STATES.filter(s=>s!=="archived").map(s=><option key={s} value={s}>{tituloEstado(s)}</option>)}</>}</select></div>
      {loading&&!lista&&!err&&<p className="fpa-muted" role="status">{t("Consultando avisos protegidos…|Loading protected notices…|Consultando avisos protegidos…|Chargement des avis protégés…|Caricamento avvisi protetti…")}</p>}
      {lista&&lista.notices.length===0&&<p className="fpa-empty">{t("No hay avisos en esta selección.|No notices in this selection.|Não há avisos nesta seleção.|Aucun avis dans cette sélection.|Nessun avviso in questa selezione.")}</p>}
      {lista?.notices.map(n=><div className="fpa-item" key={n.id}><div className="fpa-top"><strong>{textNotice(n).title}</strong><span className={"fpa-tag "+n.effective_status}>{tituloEstado(n.effective_status)}</span></div><p className="fpa-muted">{tituloTipo(n.kind)} · {tituloAudience(n.audience)} · {tituloPlan(n.plan)} · {n.country_code?nombrePais(n.country_code):t("Todos los países|All countries|Todos os países|Tous les pays|Tutti i paesi")}{n.category_id?" · "+nombreCategoria(n.category_id):""}</p><p className="fpa-muted">{fecha(n.starts_at)} → {fecha(n.ends_at)} · {t("Revisión|Revision|Revisão|Révision|Revisione")} {n.revision}</p>
        {n.effective_status==="finished"&&n.archive_due_at&&<p className="fpa-muted fpa-lifecycle-date"><Archive size={16}/>{t("Archivado previsto|Archiving due|Arquivamento previsto|Archivage prévu|Archiviazione prevista")}: <strong>{fecha(n.archive_due_at)}</strong></p>}
        {n.effective_status==="archived"&&n.purge_due_at&&<p className="fpa-muted fpa-lifecycle-date"><Clock size={16}/>{t("Eliminación prevista|Deletion due|Exclusão prevista|Suppression prévue|Eliminazione prevista")}: <strong>{fecha(n.purge_due_at)}</strong></p>}
        <div className="fpa-row">
        {n.effective_status==="draft"?<button className="fpa-btn" type="button" disabled={busy} onClick={()=>abrir(n,false)}><Pencil size={15}/>{t("Editar|Edit|Editar|Modifier|Modifica")}</button>:null}
        <button className="fpa-btn" type="button" disabled={busy} aria-expanded={viewing===n.id} onClick={()=>setViewing(x=>x===n.id?null:n.id)}><Eye size={15}/>{viewing===n.id?t("Ocultar|Hide|Ocultar|Masquer|Nascondi"):t("Ver|View|Ver|Voir|Vedi")}</button>
        <button className="fpa-btn" type="button" disabled={busy} onClick={()=>abrir(n,true)}><Copy size={15}/>{t("Duplicar|Duplicate|Duplicar|Dupliquer|Duplica")}</button>
        {(n.effective_status==="published"||n.effective_status==="scheduled")&&<button className="fpa-btn" type="button" disabled={busy} onClick={()=>confirmarAccion(n,"pause")}><Pause size={15}/>{actionLabel("pause")}</button>}
        {n.effective_status==="paused"&&<button className="fpa-btn" type="button" disabled={busy} onClick={()=>confirmarAccion(n,"resume")}>{actionLabel("resume")}</button>}
        {["published","scheduled","paused"].includes(n.effective_status)&&<button className="fpa-btn" type="button" disabled={busy} onClick={()=>confirmarAccion(n,"finish")}>{actionLabel("finish")}</button>}
        {(n.effective_status==="draft"||n.effective_status==="archived")&&<button className="fpa-btn fpa-danger" type="button" disabled={busy} onClick={()=>{setEliminar({id:n.id,revision:n.revision});setConfirm(null);setCicloInfo(null)}}><Trash2 size={16}/>{t("Eliminar|Delete|Excluir|Supprimer|Elimina")}</button>}
      </div>
      {eliminar?.id===n.id&&eliminar.revision===n.revision&&<div className="fpa-confirm fpa-purge-confirm" role="group" aria-label={t("Confirmar eliminación|Confirm deletion|Confirmar exclusão|Confirmer la suppression|Conferma eliminazione")}>
        <strong>{t("¿Eliminar este aviso definitivamente?|Delete this notice permanently?|Excluir este aviso definitivamente?|Supprimer définitivement cet avis ?|Eliminare definitivamente questo avviso?")}</strong>
        <p className="fpa-muted">{t("El contenido y sus traducciones no podrán recuperarse desde la plataforma. Los registros técnicos de auditoría se mantienen.|Content and translations cannot be restored from the platform. Technical audit records are retained.|O conteúdo e as traduções não poderão ser recuperados na plataforma. A auditoria técnica permanece.|Le contenu et les traductions ne pourront pas être restaurés depuis la plateforme. Les traces d’audit restent.|Il contenuto e le traduzioni non saranno recuperabili dalla piattaforma. I registri di audit restano.")}</p>
        <div className="fpa-row"><button className="fpa-btn fpa-danger-solid" type="button" disabled={busy} onClick={()=>void eliminarAviso(n)}><Trash2 size={16}/>{t("Eliminar definitivamente|Delete permanently|Excluir definitivamente|Supprimer définitivement|Elimina definitivamente")}</button><button className="fpa-btn" type="button" disabled={writing} onClick={()=>setEliminar(null)}>{t("Cancelar|Cancel|Cancelar|Annuler|Annulla")}</button></div>
      </div>}
      {viewing===n.id&&<div className="fpa-detail">
        <strong>{textNotice(n).title}</strong><p>{textNotice(n).message}</p>{n.link_url&&<small className="fpa-muted">{n.link_url}</small>}
        <small className="fpa-muted">{etiquetaBanner(n)}{n.show_banner&&n.show_inbox?" · ":""}{etiquetaCampanita(n)}</small>
        {n.audience!=="customer"&&<section className="fpa-receipt-group" aria-label={t("Registros de negocios|Business records|Registros de negócios|Registres entreprises|Registri attività")}>
          <h4>{t("Negocios|Businesses|Negócios|Entreprises|Attività")}</h4>
          {n.show_banner&&<div className="fpa-receipts"><span>{t("Cierres registrados|Recorded dismissals|Fechamentos registrados|Fermetures enregistrées|Chiusure registrate")}: <strong>{number(cierreDe(n.id)?.dismissals)}</strong></span><span>{t("Negocios con cierre registrado|Businesses with recorded dismissal|Negócios com fechamento registrado|Entreprises avec fermeture enregistrée|Attività con chiusura registrata")}: <strong>{number(cierreDe(n.id)?.businesses_with_dismissal)}</strong></span></div>}
          {n.show_inbox&&<div className="fpa-receipts"><span>{t("Marcados como leídos|Marked as read|Marcados como lidos|Marqués comme lus|Segnati come letti")}: <strong>{number(cierreDe(n.id)?.marked_read)}</strong></span><span>{t("Negocios con lectura registrada|Businesses with recorded read|Negócios com leitura registrada|Entreprises avec lecture enregistrée|Attività con lettura registrata")}: <strong>{number(cierreDe(n.id)?.businesses_with_read)}</strong></span></div>}
        </section>}
        {n.audience!=="business"&&<section className="fpa-receipt-group" aria-label={t("Registros de clientes finales|Customer records|Registros de clientes finais|Registres clients finaux|Registri clienti finali")}>
          <h4>{t("Clientes finales|Customers|Clientes finais|Clients finaux|Clienti finali")}</h4>
          {n.show_banner&&<div className="fpa-receipts"><span>{t("Fichas con cierre registrado|Customer records with dismissal|Fichas com fechamento|Fiches avec fermeture|Schede con chiusura")}: <strong>{number(cierreDe(n.id)?.customer_dismissals)}</strong></span><span>{t("Negocios con esos cierres|Businesses with those dismissals|Negócios com esses fechamentos|Entreprises avec ces fermetures|Attività con tali chiusure")}: <strong>{number(cierreDe(n.id)?.customer_businesses_with_dismissal)}</strong></span></div>}
          {n.show_inbox&&<div className="fpa-receipts"><span>{t("Fichas marcadas como leídas|Customer records marked read|Fichas marcadas como lidas|Fiches marquées comme lues|Schede segnate come lette")}: <strong>{number(cierreDe(n.id)?.customer_marked_read)}</strong></span><span>{t("Negocios con esas lecturas|Businesses with those reads|Negócios com essas leituras|Entreprises avec ces lectures|Attività con tali letture")}: <strong>{number(cierreDe(n.id)?.customer_businesses_with_read)}</strong></span></div>}
        </section>}
      </div>}</div>)}
      {lista&&lista.total>LIMIT&&<div className="fpa-top"><button type="button" className="fpa-btn" disabled={busy||offset===0} onClick={()=>setOffset(x=>Math.max(0,x-LIMIT))}><ChevronLeft size={16}/>{t("Anterior|Previous|Anterior|Précédent|Precedente")}</button><span className="fpa-muted">{number(offset+1)}–{number(Math.min(offset+LIMIT,lista.total))}</span><button type="button" className="fpa-btn" disabled={busy||offset+LIMIT>=lista.total} onClick={()=>setOffset(x=>x+LIMIT)}>{t("Siguiente|Next|Próximo|Suivant|Successivo")}<ChevronRight size={16}/></button></div>}
    </article>
    <div className="fpa-card" ref={editor}><div className="fpa-top"><h3>{editing?t("Editar borrador|Edit draft|Editar rascunho|Modifier le brouillon|Modifica bozza"):t("Crear aviso|Create notice|Criar aviso|Créer un avis|Crea avviso")}</h3><button className="fpa-btn" type="button" disabled={writing||locked} onClick={limpiar}>{t("Limpiar|Clear|Limpar|Effacer|Pulisci")}</button></div>
      <div className="fpa-editor">
        <fieldset disabled={writing||locked} className="fpa-form"><legend className="fpa-sr">{t("Contenido y alcance|Content and reach|Conteúdo e alcance|Contenu et portée|Contenuto e portata")}</legend>
          <label>{t("Idioma del contenido|Content language|Idioma do conteúdo|Langue du contenu|Lingua del contenuto")}<select value={lang} onChange={e=>setLang(e.target.value as Lang)}>{LANGS.map((x,i)=><option key={x} value={x}>{LANG_NAMES[i]}{x==="es"?" *":""}{form.translations[x]?.title&&form.translations[x]?.message?" ✓":""}</option>)}</select></label>
          <small className="fpa-muted">{t("Español obligatorio. Traducciones manuales opcionales; si faltan se usará español identificado.|Spanish required. Optional manual translations; missing languages use labeled Spanish.|Espanhol obrigatório. Traduções manuais opcionais; espanhol identificado quando faltar.|Espagnol obligatoire. Traductions manuelles facultatives ; espagnol signalé si absent.|Spagnolo obbligatorio. Traduzioni manuali facoltative; spagnolo indicato se mancante.")}</small>
          <label>{t("Título|Title|Título|Titre|Titolo")}<input value={formText.title} maxLength={80} onChange={e=>editarTexto("title",e.target.value)}/></label>
          <label>{t("Mensaje|Message|Mensagem|Message|Messaggio")}<textarea rows={4} value={formText.message} maxLength={500} onChange={e=>editarTexto("message",e.target.value)}/><small className="fpa-muted">{formText.message.length}/500</small></label>
          {lang!=="es"&&<button type="button" className="fpa-btn" onClick={()=>{setForm(f=>{const tr={...f.translations};delete tr[lang];return{...f,translations:tr}});setConfirm(null)}}>{t("Quitar traducción|Remove translation|Remover tradução|Retirer la traduction|Rimuovi traduzione")}</button>}
          <label>{t("Tipo de aviso|Notice type|Tipo de aviso|Type d’avis|Tipo di avviso")}<select value={form.kind} onChange={e=>editarCampo("kind",e.target.value as Tipo)}>{KINDS.map(k=><option key={k} value={k}>{tituloTipo(k)}</option>)}</select></label>
          <div className="fpa-scope"><Globe size={21}/><div><strong>{tituloAudience(form.audience)}</strong><p className="fpa-muted">{tituloPlan(form.plan)} · {form.country_code?nombrePais(form.country_code):t("Todos los países|All countries|Todos os países|Tous les pays|Tutti i paesi")} · {form.category_id?nombreCategoria(form.category_id):t("Todas las categorías|All categories|Todas as categorias|Toutes les catégories|Tutte le categorie")}</p><p>{audLoading?t("Calculando alcance…|Calculating reach…|Calculando alcance…|Calcul de la portée…|Calcolo portata…"):number(alcanceActual?.counts.eligible_businesses)+" "+t("negocios elegibles|eligible businesses|negócios elegíveis|entreprises éligibles|attività idonee")}</p><small className="fpa-muted">{t("Es el alcance de negocios, no un conteo de clientes ni de entregas.|Business reach, not a customer or delivery count.|Alcance de negócios, não contagem de clientes ou entregas.|Portée des entreprises, pas un nombre de clients ni de livraisons.|Portata delle attività, non conteggio di clienti o consegne.")}</small>{audErr&&<p className="fpa-muted">{t("Alcance no disponible; actualiza.|Reach unavailable; refresh.|Alcance indisponível; atualize.|Portée indisponible ; actualisez.|Portata non disponibile; aggiorna.")}</p>}</div></div>
          <label className="fpa-check"><input type="checkbox" checked={advanced} onChange={e=>{setAdvanced(e.target.checked);if(!e.target.checked){setForm(f=>({...f,audience:"business",plan:"all",country_code:"",category_id:""}));setConfirm(null)}}}/>{t("Segmentar para un aviso excepcional|Target an exceptional notice|Segmentar aviso excepcional|Cibler un avis exceptionnel|Segmenta un avviso eccezionale")}</label>
          {!canalesConfirmados&&<small className="fpa-muted" role="status">{t("No todos los canales seleccionados están confirmados. Actualiza el estado antes de autorizar; puedes conservar el aviso como borrador.|Not all selected channels are confirmed. Refresh before authorization; you may keep a draft.|Nem todos os canais estão confirmados. Atualize antes de autorizar; pode salvar como rascunho.|Tous les canaux ne sont pas confirmés. Actualisez avant d’autoriser ; conservez un brouillon.|Non tutti i canali sono confermati. Aggiorna prima di autorizzare; puoi salvare una bozza.")}</small>}
          {advanced&&<div className="fpa-grid">
            <label>{t("Destinatarios|Audience|Destinatários|Destinataires|Destinatari")}<select value={form.audience} onChange={e=>editarCampo("audience",e.target.value as Audiencia)}>{AUDIENCES.map(a=><option key={a} value={a}>{tituloAudience(a)}</option>)}</select></label>
            <label>{t("Plan|Plan|Plano|Forfait|Piano")}<select value={form.plan} onChange={e=>editarCampo("plan",e.target.value as Plan)}>{PLANS.map(p=><option key={p} value={p}>{tituloPlan(p)}</option>)}</select></label>
            <label>{t("País|Country|País|Pays|Paese")}<select value={form.country_code} onChange={e=>editarCampo("country_code",e.target.value)}><option value="">{t("Todos|All|Todos|Tous|Tutti")}</option>{countries.map(c=><option key={c} value={c}>{nombrePais(c)}</option>)}</select></label>
            <label>{t("Categoría|Category|Categoria|Catégorie|Categoria")}<select value={form.category_id} onChange={e=>editarCampo("category_id",e.target.value)}><option value="">{t("Todas|All|Todas|Toutes|Tutte")}</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          </div>}
          <div className="fpa-schedule">
            <div className="fpa-schedule-title"><CalendarClock size={18} aria-hidden="true"/><strong>{t("Programación del aviso|Notice schedule|Agendamento do aviso|Planification de l’avis|Programmazione dell’avviso")}</strong></div>
            <div className="fpa-muted">{t("Fecha y hora de Bogotá, Colombia (UTC−5).|Date and time in Bogotá, Colombia (UTC−5).|Data e hora de Bogotá, Colômbia (UTC−5).|Date et heure de Bogotá, Colombie (UTC−5).|Data e ora di Bogotá, Colombia (UTC−5).")}</div>
            <div className="fpa-grid fpa-date-grid">
              <CampoFechaAviso
                label={t("Fecha y hora de inicio (Bogotá)|Start date and time (Bogotá)|Data e hora de início (Bogotá)|Date et heure de début (Bogotá)|Data e ora di inizio (Bogotá)")}
                pickerLabel={t("Abrir calendario de inicio|Open start calendar|Abrir calendário de início|Ouvrir le calendrier de début|Apri calendario di inizio")}
                help={t("Si lo dejas vacío, el aviso comienza al autorizarlo.|If empty, the notice starts when authorized.|Se vazio, o aviso começa ao autorizar.|Si vide, l’avis commence à l’autorisation.|Se vuoto, l’avviso inizia all’autorizzazione.")}
                value={form.starts_at} disabled={writing||locked}
                onChange={value=>editarCampo("starts_at",value)}/>
              <CampoFechaAviso
                label={t("Fecha y hora de fin de vigencia (Bogotá)|End date and time (Bogotá)|Data e hora de fim da vigência (Bogotá)|Date et heure de fin (Bogotá)|Data e ora di fine validità (Bogotá)")}
                pickerLabel={t("Abrir calendario de fin de vigencia|Open end calendar|Abrir calendário de fim da vigência|Ouvrir le calendrier de fin|Apri calendario di fine validità")}
                help={t("Obligatorio para autorizar. El aviso deja de mostrarse al llegar esta fecha y hora.|Required to authorize. The notice expires at this date and time.|Obrigatório para autorizar. O aviso expira nesta data e hora.|Obligatoire pour autoriser. L’avis expire à cette date et heure.|Obbligatorio per autorizzare. L’avviso scade a questa data e ora.")}
                value={form.ends_at} disabled={writing||locked}
                onChange={value=>editarCampo("ends_at",value)}/>
            </div>
          </div>
          <label>{t("Enlace HTTPS opcional|Optional HTTPS link|Link HTTPS opcional|Lien HTTPS facultatif|Link HTTPS facoltativo")}<input type="url" value={form.link_url} maxLength={2048} placeholder="https://" onChange={e=>editarCampo("link_url",e.target.value)}/></label>
          <label className="fpa-check"><input type="checkbox" checked={form.show_banner} onChange={e=>editarCampo("show_banner",e.target.checked)}/>{t("Mostrar banner|Show banner|Mostrar banner|Afficher la bannière|Mostra banner")}</label>
          {form.show_banner&&form.kind!=="important"&&form.kind!=="maintenance"&&<label>{t("Cierre automático del banner|Banner auto-dismiss|Fechamento automático|Fermeture automatique|Chiusura automatica")}<select value={form.banner_seconds??"manual"} onChange={e=>editarCampo("banner_seconds",e.target.value==="manual"?null:Number(e.target.value) as 5|10)}><option value={5}>5 s</option><option value={10}>10 s</option><option value="manual">{t("Manual|Manual|Manual|Manuel|Manuale")}</option></select></label>}
          {form.show_banner&&(form.kind==="important"||form.kind==="maintenance")&&<small className="fpa-muted">{t("Aviso prioritario: cierre manual.|Priority notice: manual dismissal.|Aviso prioritário: fechamento manual.|Avis prioritaire : fermeture manuelle.|Avviso prioritario: chiusura manuale.")}</small>}
          <label className="fpa-check"><input type="checkbox" checked={form.show_inbox} onChange={e=>editarCampo("show_inbox",e.target.checked)}/>{t("Conservar en centro de avisos / campanita|Keep in notice center / bell|Manter na central / sino|Conserver au centre / cloche|Conserva nel centro / campanella")}</label>
        </fieldset>
        <aside className="fpa-preview"><div className="fpa-top"><h3><Eye size={17}/> {t("Vista previa|Preview|Prévia|Aperçu|Anteprima")}</h3><button type="button" className="fpa-btn" onClick={()=>setPreview(true)} disabled={locked}>{t("Restaurar|Restore|Restaurar|Restaurer|Ripristina")}</button></div>
          <label>{t("Idioma de vista previa|Preview language|Idioma da prévia|Langue d’aperçu|Lingua anteprima")}<select value={viewLang} onChange={e=>{setViewLang(e.target.value as Lang);setPreview(true)}}>{LANGS.map((x,i)=><option value={x} key={x}>{LANG_NAMES[i]}</option>)}</select></label>
          <div className="fpa-grid"><label>{t("Perfil|Profile|Perfil|Profil|Profilo")}<select value={viewRole} onChange={e=>{setViewRole(e.target.value as "business"|"customer");setPreview(true)}}><option value="business">{t("Negocio|Business|Negócio|Entreprise|Attività")}</option><option value="customer">{t("Cliente|Customer|Cliente|Client|Cliente")}</option></select></label><label>{t("Plan del negocio|Business plan|Plano do negócio|Forfait entreprise|Piano attività")}<select value={viewPlan} onChange={e=>{setViewPlan(e.target.value as Exclude<Plan,"all">);setPreview(true)}}>{PLANS.filter(p=>p!=="all").map(p=><option key={p} value={p}>{tituloPlan(p)}</option>)}</select></label></div>
          {(form.country_code||form.category_id)&&<div className="fpa-grid"><label>{t("País del perfil|Profile country|País do perfil|Pays du profil|Paese profilo")}<select value={viewCountry} onChange={e=>{setViewCountry(e.target.value);setPreview(true)}}><option value="">{t("Sin confirmar|Unconfirmed|Não confirmado|Non confirmé|Non confermato")}</option>{countries.map(c=><option key={c} value={c}>{nombrePais(c)}</option>)}</select></label><label>{t("Categoría del perfil|Profile category|Categoria do perfil|Catégorie du profil|Categoria profilo")}<select value={viewCategory} onChange={e=>{setViewCategory(e.target.value);setPreview(true)}}><option value="">{t("Sin confirmar|Unconfirmed|Não confirmado|Non confirmé|Non confermato")}</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>}
          <div className="fpa-minihead"><span><ShieldCheck size={20}/> FidelizaPRO</span><Bell size={19}/></div>
          {!form.translations[viewLang]?.title&&viewLang!=="es"&&<span className="fpa-muted">{t("Traducción no disponible; vista previa en español.|Translation unavailable; Spanish preview.|Tradução indisponível; prévia em espanhol.|Traduction indisponible ; aperçu espagnol.|Traduzione assente; anteprima spagnola.")}</span>}
          {prevEligible&&form.show_banner&&preview?<div className={"fpa-banner "+form.kind}><div className="fpa-top"><span>{tituloTipo(form.kind)}</span><button type="button" className="fpa-btn close" aria-label={t("Cerrar banner|Close banner|Fechar banner|Fermer la bannière|Chiudi banner")} onClick={()=>setPreview(false)}><X size={17}/></button></div><strong>{prevText.title||t("Título del aviso|Notice title|Título do aviso|Titre de l’avis|Titolo avviso")}</strong><p>{prevText.message||t("El mensaje se mostrará aquí.|The message will appear here.|A mensagem aparece aqui.|Le message apparaît ici.|Il messaggio appare qui.")}</p>{form.link_url&&enlaceSeguro(form.link_url)&&<span className="fpa-link">{t("Ver más (vista previa)|Learn more (preview)|Saiba mais (prévia)|En savoir plus (aperçu)|Scopri di più (anteprima)")}</span>}</div>:<p className="fpa-muted">{t("Banner oculto, desactivado o fuera del perfil seleccionado.|Banner dismissed, disabled or outside the selected profile.|Banner oculto, desativado ou fora do perfil.|Bannière masquée, désactivée ou hors profil.|Banner nascosto, disattivato o fuori profilo.")}</p>}
          {form.show_inbox&&prevEligible&&<p className="fpa-muted"><Bell size={16}/> {t("Campanita seleccionada; vista previa, sin registrar lecturas.|Inbox selected; preview only, no reads recorded.|Central selecionada; prévia, sem registrar leituras.|Centre sélectionné ; aperçu, aucune lecture enregistrée.|Centro selezionato; anteprima, nessuna lettura registrata.")}</p>}
          {(form.country_code||form.category_id)&&<p className="fpa-muted">{t("Perfil simulado; el alcance real se calcula en Supabase.|Simulated profile; actual reach calculated in Supabase.|Perfil simulado; alcance real calculado no Supabase.|Profil simulé ; portée réelle calculée dans Supabase.|Profilo simulato; portata reale calcolata in Supabase.")}</p>}
        </aside>
      </div>
      {confirm&&<div className="fpa-confirm" role="group" aria-label={actionLabel(confirm.action)}><strong>{actionLabel(confirm.action)}: {confirm.title}</strong>{confirm.details&&<p>{confirm.details}</p>}<p className="fpa-muted">{t("La operación queda auditada. Banner y campanita de los destinatarios seleccionados se actualizan en su próxima consulta si cumplen vigencia, alcance y canal habilitado. No confirma entregas. El envío Web Push depende del estado del servicio.|The action is audited. Banner and inbox update on selected recipients’ next query if eligible. No delivery confirmed. Web Push sending depends on service status.|A operação é auditada. Banner e central atualizam na próxima consulta dos destinatários elegíveis. Não confirma entregas. O envio Web Push depende do estado do serviço.|L’opération est auditée. Bannière et centre sont actualisés à la prochaine requête des destinataires éligibles. Aucune livraison confirmée. L’envoi Web Push dépend de l’état du service.|L’operazione è registrata. Banner e centro si aggiornano alla prossima query dei destinatari idonei. Nessuna consegna confermata. L’invio Web Push dipende dallo stato del servizio.")}</p><div className="fpa-row"><button className="fpa-btn primary" type="button" disabled={busy} onClick={()=>void ejecutar()}>{t("Confirmar|Confirm|Confirmar|Confirmer|Conferma")}</button><button type="button" className="fpa-btn" disabled={writing} onClick={()=>setConfirm(null)}>{t("Cancelar|Cancel|Cancelar|Annuler|Annulla")}</button></div></div>}
      <div className="fpa-row"><button type="button" className="fpa-btn" disabled={busy} onClick={()=>void guardar(false)}>{t("Guardar borrador|Save draft|Salvar rascunho|Enregistrer brouillon|Salva bozza")}</button><button type="button" className="fpa-btn primary" disabled={busy||!alcanceActual||audLoading||!canalesConfirmados} onClick={()=>void guardar(true)}>{t("Revisar y autorizar|Review and authorize|Revisar e autorizar|Vérifier et autoriser|Rivedi e autorizza")}</button></div>
      {info&&<p role={infoError?"alert":"status"} className={infoError?"fpa-error":"fpa-ok"}>{info}</p>}
    </div>
    <footer className="fpa-muted fpa-row"><ShieldCheck size={17}/>{t("Gestión maestra protegida · Vigencia en horario Bogotá · Estado actualizado cada minuto con pantalla visible|Protected master management · Bogotá schedule · Status refreshed every minute while visible|Gestão mestre protegida · Horário Bogotá · Estado atualizado a cada minuto com tela visível|Gestion maître protégée · Heure Bogotá · État actualisé chaque minute écran visible|Gestione master protetta · Orario Bogotá · Stato aggiornato ogni minuto a schermo visibile")}</footer>
    <style>{CSS}</style>
  </section>
}

const CSS=`
.fpa-lifecycle-tabs .fpa-btn{flex:0 1 auto;min-height:44px}.fpa-lifecycle-policy{display:flex;align-items:flex-start;gap:10px;border:1px solid var(--linea,#334155);border-left:3px solid var(--marca,#14B8A6);border-radius:9px;padding:10px 12px}.fpa-lifecycle-policy>svg{color:var(--marca,#14B8A6);flex-shrink:0}.fpa-lifecycle-policy p{margin-top:4px!important}.fpa-lifecycle-date{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.fpa .fpa-tag.archived{background:#E0E7FF;color:#3730A3}.fpa .fpa-btn.fpa-danger{color:var(--texto,#F1F5F9);border-color:#DC2626;background:transparent}.fpa .fpa-btn.fpa-danger>svg{color:#DC2626}.fpa .fpa-btn.fpa-danger-solid{background:#B91C1C;border-color:#B91C1C;color:#fff}.fpa .fpa-purge-confirm{border-color:#DC2626}.fpa .fpa-purge-confirm strong{color:var(--texto,#F1F5F9)}@media(max-width:560px){.fpa-lifecycle-tabs .fpa-btn{flex:1 1 120px}.fpa-purge-confirm .fpa-btn{flex:1 1 auto}}

.fpa{display:grid;gap:15px;color:var(--texto,#F1F5F9);min-width:0}.fpa,.fpa *{box-sizing:border-box}.fpa h2,.fpa h3,.fpa p{margin:0}.fpa h2{font-size:22px}.fpa h3{font-size:16px}.fpa p,.fpa small{line-height:1.5}.fpa-muted{color:var(--muted,#94A3B8);font-size:12px;overflow-wrap:anywhere}.fpa-top,.fpa-row,.fpa-heading{display:flex;gap:9px;align-items:center;flex-wrap:wrap;min-width:0}.fpa-top{justify-content:space-between}.fpa-heading>svg,.fpa-protected>svg,.fpa-scope>svg{color:var(--marca,#14B8A6);flex-shrink:0}.fpa-heading>div{min-width:0}.fpa-card{border:1px solid var(--linea,#334155);background:var(--superficie,#1D2939);border-radius:13px;padding:15px;display:grid;gap:12px;min-width:0}.fpa-protected,.fpa-warning,.fpa-scope{display:flex;gap:10px;align-items:flex-start;border-left:3px solid var(--marca,#14B8A6)}.fpa-protected p,.fpa-scope p{font-size:13px;margin-top:4px}.fpa-warning{border-left-color:#D97706}.fpa-warning svg{flex-shrink:0;color:#D97706}.fpa-btn{font:inherit;font-size:13px;display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--linea,#334155);background:var(--superficie,#1D2939);color:var(--texto,#F1F5F9);padding:9px 12px;min-height:42px;border-radius:8px;cursor:pointer;text-align:center}.fpa-btn.primary{background:#2563EB;color:white;border-color:#2563EB}.fpa-btn:disabled,.fpa-stat:disabled{opacity:.5;cursor:not-allowed}.fpa-btn:focus-visible,.fpa-stat:focus-visible,.fpa input:focus-visible,.fpa select:focus-visible,.fpa textarea:focus-visible{outline:2px solid #2563EB;outline-offset:2px}.fpa-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px}.fpa-stat{text-align:left;color:var(--texto,#F1F5F9);cursor:pointer;align-content:start;gap:7px}.fpa-stat svg{color:var(--marca,#14B8A6)}.fpa-stat strong{font-size:26px}.fpa-stat span{font-size:13px;overflow-wrap:anywhere}.fpa-stat.selected{border-color:#2563EB;box-shadow:inset 0 0 0 1px #2563EB}.fpa-filters,.fpa-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.fpa input:not([type=checkbox]),.fpa select,.fpa textarea{font:inherit;font-size:13px;min-height:42px;max-width:100%;width:100%;padding:9px 10px;min-width:0;background:var(--fondo,#111827);color:var(--texto,#F1F5F9);border:1px solid var(--linea,#334155);border-radius:8px}.fpa textarea{resize:vertical}.fpa-search{display:flex!important;align-items:center;gap:7px}.fpa-item{display:grid;gap:8px;padding:12px;border:1px solid var(--linea,#334155);border-radius:10px;min-width:0;overflow-wrap:anywhere}.fpa-detail{display:grid;gap:6px;padding:10px;border-left:3px solid var(--marca,#14B8A6);white-space:pre-wrap;overflow-wrap:anywhere}.fpa-tag{font-size:12px;font-weight:600;padding:5px 8px;border-radius:7px;background:#E2E8F0;color:#334155}.fpa-tag.published{background:#DCFCE7;color:#166534}.fpa-tag.scheduled{background:#DBEAFE;color:#1E40AF}.fpa-tag.draft,.fpa-tag.paused{background:#FEF3C7;color:#92400E}.fpa-empty{padding:25px 0;text-align:center;color:var(--muted,#94A3B8)}.fpa-editor{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.88fr);gap:14px;align-items:start;min-width:0}.fpa-form{display:grid;gap:12px;min-width:0;border:0;padding:0;margin:0}.fpa label{display:grid;gap:5px;font-size:13px;min-width:0}.fpa-check{display:flex!important;align-items:center;gap:8px!important}.fpa-check input{width:17px;height:17px;flex-shrink:0;accent-color:#2563EB}.fpa-scope{border:1px solid var(--linea,#334155);border-left:3px solid var(--marca,#14B8A6);padding:12px;border-radius:9px}.fpa-scope>div{min-width:0}.fpa-preview{display:grid;gap:12px;border:1px solid var(--linea,#334155);border-radius:12px;padding:12px;background:var(--fondo,#111827);min-width:0}.fpa-preview h3,.fpa-minihead span{display:flex;align-items:center;gap:6px}.fpa-minihead{display:flex;justify-content:space-between;align-items:center;gap:6px;color:var(--marca,#14B8A6);font-weight:700;border-bottom:1px solid var(--linea,#334155);padding-bottom:12px}.fpa-banner{display:grid;gap:6px;background:#0F766E;color:#FFF;padding:12px;border-radius:9px;overflow-wrap:anywhere;white-space:pre-wrap}.fpa-banner.information{background:#1D4ED8}.fpa-banner.important{background:#92400E}.fpa-banner.maintenance{background:#B91C1C}.fpa-banner .close{background:transparent;color:white;border:0;padding:2px;min-height:40px;min-width:40px}.fpa-link{text-decoration:underline;font-size:12px}.fpa-confirm{display:grid;gap:9px;border:1px solid #2563EB;border-radius:10px;padding:13px;overflow-wrap:anywhere}.fpa-error{color:#E11D48;font-size:13px}.fpa-ok{color:var(--marca,#14B8A6);font-size:13px}.fpa-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.fpa footer svg{color:var(--marca,#14B8A6);flex-shrink:0}@media(max-width:1050px){.fpa-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:760px){.fpa-editor{grid-template-columns:1fr}}@media(max-width:560px){.fpa-card{padding:12px}.fpa-grid,.fpa-filters{grid-template-columns:1fr}.fpa-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.fpa-top>.fpa-row{width:100%}.fpa-top>.fpa-row>.fpa-btn{flex:1}}

.fpa-schedule{display:grid;grid-template-columns:minmax(0,1fr);gap:9px;min-width:0;width:100%;max-width:100%;box-sizing:border-box;padding:12px;border:1px solid var(--linea,#334155);border-radius:9px}
.fpa-schedule-title{display:flex;align-items:center;gap:8px;font-size:14px}
.fpa-schedule-title svg{color:var(--marca,#14B8A6);flex-shrink:0}
.fpa-date-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));align-items:start}
.fpa-date-field{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;min-width:0;max-width:100%;align-content:start}
.fpa-date-field>label{font-weight:600;overflow-wrap:anywhere}
.fpa-date-control{position:relative;display:grid;grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%;width:100%}
.fpa .fpa-date-control input[type="datetime-local"]{display:block;box-sizing:border-box;width:100%;inline-size:100%;min-width:0;min-inline-size:0;max-width:100%;max-inline-size:100%;min-height:46px!important;cursor:text}
.fpa-date-control input::-webkit-date-and-time-value{min-width:0;max-width:100%;margin:0;text-align:left}
.fpa-date-control input::-webkit-datetime-edit{min-width:0;padding:0}
.fpa-date-control.has-picker input{padding-right:46px!important}
.fpa-date-control.has-picker input::-webkit-calendar-picker-indicator{display:none}
.fpa-date-picker{position:absolute;top:1px;right:1px;bottom:1px;width:44px;display:grid;place-items:center;border:0;border-left:1px solid var(--linea,#334155);border-radius:0 7px 7px 0;background:transparent;color:var(--marca,#14B8A6);cursor:pointer}
.fpa-date-picker:hover:not(:disabled){background:var(--superficie,#1D2939)}
.fpa-date-picker:focus-visible{outline:2px solid #2563EB;outline-offset:2px}
.fpa-date-picker:disabled{opacity:.5;cursor:not-allowed}

/* FP-24.2.3.10.1.4.6.3.4.5.4.1.1 | Contencion de fechas en celular.
   Una columna, calendario accesible y controles nativos sin desbordamiento. */
@media(max-width:760px){
  .fpa-editor,.fpa-form,.fpa-date-grid{grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%}
  .fpa-schedule{padding:10px;min-width:0}
  .fpa-date-control.has-picker{grid-template-columns:minmax(0,1fr) 44px;gap:6px}
  .fpa .fpa-date-control input[type="datetime-local"]{padding:8px 7px;font-size:13px;overflow:hidden}
  .fpa-date-control.has-picker input{padding-right:7px!important}
  .fpa-date-picker{position:static;align-self:stretch;min-width:0;width:44px;border:1px solid var(--linea,#334155);border-radius:8px;min-height:46px}
  /* Safari movil: evita que el ancho intrinseco de la fecha amplie la caja.
     Sigue siendo datetime-local, con el selector nativo disponible. */
  .fpa-date-control input[type="datetime-local"]{-webkit-appearance:none;appearance:none}
}
@media(max-width:360px){
  .fpa-schedule{padding:8px}
  .fpa-date-control.has-picker{gap:4px}
}

.fpa-channel{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap;border-bottom:1px solid var(--linea,#334155);padding:8px 0;font-size:13px}
.fpa-channel>span:first-child{display:flex;align-items:center;gap:8px}
.fpa-channel svg{color:var(--marca,#14B8A6);flex-shrink:0}
.fpa-receipt-group{display:grid;gap:8px;padding:10px;border:1px solid var(--linea,#334155);border-radius:8px}.fpa-receipt-group h4{margin:0;color:var(--texto,#F1F5F9);font-size:13px}.fpa-receipts{display:flex;flex-wrap:wrap;gap:8px 16px;color:var(--muted,#94A3B8);font-size:12px}
.fpa-receipts strong{color:var(--texto,#F1F5F9)}
`;
