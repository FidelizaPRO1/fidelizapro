"use client";
// FidelizaPRO | NEG-39.3 | app/panel/academia/page.tsx
// Lectura exclusivamente por RPC. Sin publicar borradores ni aceptar HTML externo.
import {useEffect,useMemo,useRef,useState} from "react";
import { GraduationCap, Search, PlayCircle, CircleHelp, Headset, RefreshCw, ExternalLink, X, ArrowLeft, BookOpen, Globe, Info, ChevronRight } from "lucide-react";
import {createClient} from "@/lib/supabase/client";
import {useIdiomaPanel} from "../EstructuraPanel";

const TEXT = {
  "ES": {
    "title": "Academia FidelizaPRO",
    "intro": "Aprende a utilizar cada herramienta de tu negocio, paso a paso.",
    "what": "¿Qué es FidelizaPRO?",
    "whatBody": "Es una plataforma de fidelización digital que ayuda a tu negocio a gestionar clientes, recompensas y relaciones comerciales desde un solo lugar.",
    "purpose": "¿Para qué sirve?",
    "purposeBody": "Facilita incentivar la recompra, conocer el historial de tus clientes, organizar promociones y comunicar beneficios.",
    "how": "¿Cómo funciona?",
    "howBody": "Configura tu negocio, registra clientes, crea programas y registra las compras o visitas según sus condiciones. El cliente consulta sus beneficios en su tarjeta digital.",
    "search": "¿Qué quieres aprender hoy?",
    "all": "Todos",
    "catalog": "Tutoriales por categoría",
    "empty": "Estamos preparando los tutoriales",
    "emptyDetail": "Los videos aparecerán aquí cuando se publiquen oficialmente. Mientras tanto puedes consultar las preguntas frecuentes y solicitar asistencia.",
    "noResults": "No encontramos tutoriales para esta búsqueda.",
    "clear": "Limpiar búsqueda",
    "loading": "Cargando Academia…",
    "error": "No pudimos cargar los tutoriales. Inténtalo nuevamente.",
    "denied": "Necesitas acceso autorizado a un negocio con membresía vigente.",
    "refresh": "Actualizar",
    "watch": "Ver tutorial",
    "close": "Cerrar video",
    "spanish": "Video disponible en español",
    "external": "Ver en YouTube",
    "externalHint": "Si no puedes reproducirlo aquí, utiliza el enlace alternativo.",
    "help": "¿Necesitas ayuda adicional?",
    "helpBody": "Busca una solución o solicita asistencia en el Centro de ayuda.",
    "faq": "Preguntas frecuentes",
    "support": "Soporte y sugerencias",
    "back": "Volver al inicio",
    "player": "Reproductor de tutorial",
    "noThumbnail": "Video tutorial"
  },
  "EN": {
    "title": "FidelizaPRO Academy",
    "intro": "Learn how to use every tool for your business, step by step.",
    "what": "What is FidelizaPRO?",
    "whatBody": "A digital loyalty platform that helps your business manage customers, rewards and commercial relationships in one place.",
    "purpose": "What is it for?",
    "purposeBody": "Encourage repeat purchases, understand customer history, organize promotions and communicate benefits.",
    "how": "How does it work?",
    "howBody": "Set up your business, register customers, create programs and record purchases or visits according to their rules. Customers view their benefits on their digital card.",
    "search": "What would you like to learn today?",
    "all": "All",
    "catalog": "Tutorials by category",
    "empty": "We are preparing the tutorials",
    "emptyDetail": "Videos will appear here once officially published. In the meantime, browse frequently asked questions or request assistance.",
    "noResults": "No tutorials matched your search.",
    "clear": "Clear search",
    "loading": "Loading Academy…",
    "error": "We could not load tutorials. Please try again.",
    "denied": "You need authorized access to a business with an active membership.",
    "refresh": "Refresh",
    "watch": "Watch tutorial",
    "close": "Close video",
    "spanish": "Video available in Spanish",
    "external": "Watch on YouTube",
    "externalHint": "If playback is unavailable here, use the alternative link.",
    "help": "Need additional help?",
    "helpBody": "Find a solution or request assistance in the help center.",
    "faq": "Frequently asked questions",
    "support": "Support and suggestions",
    "back": "Back to home",
    "player": "Tutorial player",
    "noThumbnail": "Video tutorial"
  },
  "PT": {
    "title": "Academia FidelizaPRO",
    "intro": "Aprenda a usar cada ferramenta do seu negócio, passo a passo.",
    "what": "O que é FidelizaPRO?",
    "whatBody": "Uma plataforma de fidelização digital que ajuda seu negócio a gerenciar clientes, recompensas e relações comerciais em um só lugar.",
    "purpose": "Para que serve?",
    "purposeBody": "Incentiva novas compras, facilita a consulta ao histórico dos clientes, a organização de promoções e a comunicação de benefícios.",
    "how": "Como funciona?",
    "howBody": "Configure seu negócio, cadastre clientes, crie programas e registre compras ou visitas conforme as regras. O cliente consulta os benefícios no cartão digital.",
    "search": "O que você quer aprender hoje?",
    "all": "Todos",
    "catalog": "Tutoriais por categoria",
    "empty": "Estamos preparando os tutoriais",
    "emptyDetail": "Os vídeos aparecerão aqui quando forem publicados oficialmente. Enquanto isso, consulte as perguntas frequentes ou solicite assistência.",
    "noResults": "Não encontramos tutoriais para essa busca.",
    "clear": "Limpar busca",
    "loading": "Carregando Academia…",
    "error": "Não foi possível carregar os tutoriais. Tente novamente.",
    "denied": "Você precisa de acesso autorizado a um negócio com assinatura vigente.",
    "refresh": "Atualizar",
    "watch": "Ver tutorial",
    "close": "Fechar vídeo",
    "spanish": "Vídeo disponível em espanhol",
    "external": "Ver no YouTube",
    "externalHint": "Se não conseguir reproduzir aqui, use o link alternativo.",
    "help": "Precisa de ajuda adicional?",
    "helpBody": "Encontre uma solução ou solicite assistência na central de ajuda.",
    "faq": "Perguntas frequentes",
    "support": "Suporte e sugestões",
    "back": "Voltar ao início",
    "player": "Reprodutor de tutorial",
    "noThumbnail": "Vídeo tutorial"
  },
  "FR": {
    "title": "Académie FidelizaPRO",
    "intro": "Apprenez à utiliser chaque outil de votre commerce, étape par étape.",
    "what": "Qu’est-ce que FidelizaPRO ?",
    "whatBody": "Une plateforme de fidélisation numérique qui aide votre commerce à gérer clients, récompenses et relations commerciales au même endroit.",
    "purpose": "À quoi sert-elle ?",
    "purposeBody": "Encouragez les achats répétés, consultez l’historique des clients, organisez les promotions et communiquez les avantages.",
    "how": "Comment fonctionne-t-elle ?",
    "howBody": "Configurez votre commerce, inscrivez les clients, créez des programmes et enregistrez les achats ou visites selon leurs règles. Les clients consultent leurs avantages sur leur carte numérique.",
    "search": "Que souhaitez-vous apprendre aujourd’hui ?",
    "all": "Tout",
    "catalog": "Tutoriels par catégorie",
    "empty": "Nous préparons les tutoriels",
    "emptyDetail": "Les vidéos apparaîtront ici après leur publication officielle. En attendant, consultez les questions fréquentes ou demandez de l’aide.",
    "noResults": "Aucun tutoriel ne correspond à votre recherche.",
    "clear": "Effacer la recherche",
    "loading": "Chargement de l’académie…",
    "error": "Impossible de charger les tutoriels. Réessayez.",
    "denied": "Vous devez avoir un accès autorisé à un commerce avec un abonnement actif.",
    "refresh": "Actualiser",
    "watch": "Voir le tutoriel",
    "close": "Fermer la vidéo",
    "spanish": "Vidéo disponible en espagnol",
    "external": "Voir sur YouTube",
    "externalHint": "Si la lecture est indisponible ici, utilisez le lien alternatif.",
    "help": "Besoin d’aide supplémentaire ?",
    "helpBody": "Trouvez une solution ou sollicitez une assistance dans le centre d’aide.",
    "faq": "Questions fréquentes",
    "support": "Assistance et suggestions",
    "back": "Retour à l’accueil",
    "player": "Lecteur du tutoriel",
    "noThumbnail": "Tutoriel vidéo"
  },
  "IT": {
    "title": "Accademia FidelizaPRO",
    "intro": "Impara a usare ogni strumento della tua attività, passo dopo passo.",
    "what": "Che cos’è FidelizaPRO?",
    "whatBody": "Una piattaforma di fidelizzazione digitale che aiuta la tua attività a gestire clienti, premi e relazioni commerciali in un unico posto.",
    "purpose": "A cosa serve?",
    "purposeBody": "Incentiva gli acquisti ripetuti, consulta la cronologia dei clienti, organizza le promozioni e comunica i vantaggi.",
    "how": "Come funziona?",
    "howBody": "Configura la tua attività, registra clienti, crea programmi e registra acquisti o visite secondo le regole. I clienti consultano i vantaggi sulla carta digitale.",
    "search": "Cosa vuoi imparare oggi?",
    "all": "Tutti",
    "catalog": "Tutorial per categoria",
    "empty": "Stiamo preparando i tutorial",
    "emptyDetail": "I video appariranno qui dopo la pubblicazione ufficiale. Nel frattempo consulta le domande frequenti o richiedi assistenza.",
    "noResults": "Nessun tutorial corrisponde alla ricerca.",
    "clear": "Cancella ricerca",
    "loading": "Caricamento Accademia…",
    "error": "Non siamo riusciti a caricare i tutorial. Riprova.",
    "denied": "Serve un accesso autorizzato a un’attività con abbonamento attivo.",
    "refresh": "Aggiorna",
    "watch": "Guarda il tutorial",
    "close": "Chiudi video",
    "spanish": "Video disponibile in spagnolo",
    "external": "Guarda su YouTube",
    "externalHint": "Se la riproduzione qui non è disponibile, usa il link alternativo.",
    "help": "Hai bisogno di ulteriore aiuto?",
    "helpBody": "Trova una soluzione o richiedi assistenza nel centro di assistenza.",
    "faq": "Domande frequenti",
    "support": "Assistenza e suggerimenti",
    "back": "Torna alla home",
    "player": "Riproduttore tutorial",
    "noThumbnail": "Video tutorial"
  }
} as const;
type Lang=keyof typeof TEXT;
type Lesson={key:string;title:string;description:string;language:Lang;youtube_video_id:string;position:number};
type Category={key:string;title:string;position:number;lessons:Lesson[]};
type Catalog={requested_language:Lang;categories:Category[]};
type Result={lang:Lang;revision:number;data:Catalog|null;error:"denied"|"error"|null};
const VIDEO=/^[A-Za-z0-9_-]{11}$/;
const KEY=/^[a-z][a-z0-9-]{1,79}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asObj=(v:unknown):Record<string,unknown>|null=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:null;
const str=(v:unknown,min:number,max:number):v is string=>typeof v==="string"&&v.trim().length>=min&&v.length<=max;
const pos=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=1&&v<=10000;
const isLang=(v:unknown):v is Lang=>typeof v==="string"&&Object.prototype.hasOwnProperty.call(TEXT,v);
function parseAcademyCatalog(raw:unknown,lang:Lang):Catalog|null{
 const d=asObj(raw);
 if(!d||d.requested_language!==lang||!Array.isArray(d.categories))return null;
 const categories:Category[]=[];
 const cats=new Set<string>(),allLessons=new Set<string>();
 for(const value of d.categories){
  const c=asObj(value);
  if(!c||typeof c.key!=="string"||!KEY.test(c.key)||cats.has(c.key)||!str(c.title,1,200)||!pos(c.position)||!Array.isArray(c.lessons))return null;
  cats.add(c.key);
  const lessons:Lesson[]=[];
  for(const entry of c.lessons){
   const l=asObj(entry);
   if(!l||typeof l.key!=="string"||!KEY.test(l.key)||allLessons.has(l.key)||!str(l.title,3,150)||!str(l.description,1,1500)||
      !isLang(l.language)||(l.language!==lang&&l.language!=="ES")||typeof l.youtube_video_id!=="string"||!VIDEO.test(l.youtube_video_id)||!pos(l.position))return null;
   allLessons.add(l.key);
   lessons.push({key:l.key,title:l.title,description:l.description,language:l.language,youtube_video_id:l.youtube_video_id,position:l.position});
  }
  if(lessons.length)categories.push({key:c.key,title:c.title,position:c.position,lessons:lessons.sort((a,b)=>a.position-b.position||a.key.localeCompare(b.key))});
 }
 return {requested_language:lang,categories:categories.sort((a,b)=>a.position-b.position||a.key.localeCompare(b.key))};
}
const normalize=(s:string)=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLocaleLowerCase().trim();

function Thumbnail({id,label}:{id:string;label:string}){
 const [failed,setFailed]=useState(false);
 return <div className="fpa-thumb">
  {!failed&&<img src={"https://i.ytimg.com/vi/"+id+"/mqdefault.jpg"} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>}
  <span aria-hidden="true"><PlayCircle size={28}/></span><span className="fpa-sr">{label}</span>
 </div>;
}

export default function AcademiaPage(){
 const idioma=useIdiomaPanel(),lang:Lang=isLang(idioma)?idioma:"ES",t=TEXT[lang];
 const supa=useMemo(()=>createClient(),[]);
 const [result,setResult]=useState<Result|null>(null),[revision,setRevision]=useState(0);
 const [category,setCategory]=useState(""),[query,setQuery]=useState(""),[selected,setSelected]=useState<string|null>(null);
 const [business,setBusiness]=useState("");
 const playerRef=useRef<HTMLElement|null>(null);
 useEffect(()=>{
   const q=new URLSearchParams(window.location.search);
   const c=q.get("categoria"),b=q.get("negocio");
   if(c&&KEY.test(c))setCategory(c);
   if(b&&UUID.test(b))setBusiness(b);
 },[]);
 useEffect(()=>{
  let alive=true;
  setSelected(null);
  void (async()=>{
   try{
    const {data,error}=await supa.rpc("fp_academy_catalog",{p_language:lang});
    if(!alive)return;
    if(error){setResult({lang,revision,data:null,error:error.code==="42501"?"denied":"error"});return;}
    const catalog=parseAcademyCatalog(data,lang);
    setResult({lang,revision,data:catalog,error:catalog?null:"error"});
   }catch{if(alive)setResult({lang,revision,data:null,error:"error"});}
  })();
  return()=>{alive=false;};
 },[supa,lang,revision]);
 const visible=result?.lang===lang&&result.revision===revision?result:null;
 const cats=visible?.data?.categories??[];
 const effectiveCategory=cats.some(c=>c.key===category)?category:"";
 const needle=normalize(query);
 const filtered=cats.filter(c=>!effectiveCategory||c.key===effectiveCategory).map(c=>({
  ...c,lessons:c.lessons.filter(l=>!needle||normalize(c.title+" "+l.title+" "+l.description).includes(needle))
 })).filter(c=>c.lessons.length);
 const lesson=selected?cats.flatMap(c=>c.lessons).find(l=>l.key===selected):undefined;
 useEffect(()=>{if(lesson)playerRef.current?.scrollIntoView({behavior:"smooth",block:"start"});},[lesson]);
 const supportHref="/panel/soporte"+(business?"?negocio="+encodeURIComponent(business):"");
 const clear=()=>{setQuery("");setCategory("");setSelected(null);};
 return <section className="fpa" aria-labelledby="fpa-title">
  <style>{CSS}</style>
  <header className="fpa-top">
   <div className="fpa-brand"><GraduationCap size={28} aria-hidden="true"/><h1 id="fpa-title">{t.title}</h1></div>
   <button className="fpa-button" type="button" onClick={()=>setRevision(v=>v+1)} disabled={!visible}><RefreshCw size={17} aria-hidden="true"/>{t.refresh}</button>
  </header>
  <section className="fpa-hero">
   <div className="fpa-hero-icon"><GraduationCap size={34} aria-hidden="true"/></div>
   <div><h2>{t.what}</h2><p>{t.whatBody}</p><p className="fpa-intro">{t.intro}</p></div>
   <div className="fpa-basics">
    <article><h3>{t.purpose}</h3><p>{t.purposeBody}</p></article>
    <article><h3>{t.how}</h3><p>{t.howBody}</p></article>
   </div>
  </section>
  {!visible?<div className="fpa-card" role="status">{t.loading}</div>:visible.error?
    <div className="fpa-card fpa-error" role="alert"><Info size={21}/><p>{visible.error==="denied"?t.denied:t.error}</p><button className="fpa-button" type="button" onClick={()=>setRevision(v=>v+1)}>{t.refresh}</button></div>:
    cats.length===0?<section className="fpa-card fpa-empty" role="status"><BookOpen size={35} aria-hidden="true"/><h2>{t.empty}</h2><p>{t.emptyDetail}</p></section>:<>
    <section className="fpa-searchbox" aria-labelledby="fpa-catalog-title">
     <h2 id="fpa-catalog-title">{t.catalog}</h2>
     <label className="fpa-search"><Search size={20} aria-hidden="true"/><input value={query} onChange={e=>{setQuery(e.target.value);setSelected(null);}} placeholder={t.search} aria-label={t.search} type="search" maxLength={160}/>{query&&<button className="fpa-clear" type="button" aria-label={t.clear} onClick={()=>setQuery("")}><X size={18}/></button>}</label>
     <div className="fpa-tabs" role="group" aria-label={t.catalog}>
      <button className="fpa-chip" type="button" aria-pressed={!effectiveCategory} onClick={()=>{setCategory("");setSelected(null);}}>{t.all}</button>
      {cats.map(c=><button type="button" className="fpa-chip" key={c.key} aria-pressed={effectiveCategory===c.key} onClick={()=>{setCategory(c.key);setSelected(null);}}>{c.title}</button>)}
     </div>
    </section>
    {lesson&&<section ref={playerRef} className="fpa-card fpa-player" aria-labelledby="fpa-player-title">
     <div className="fpa-player-head"><div><h2 id="fpa-player-title">{lesson.title}</h2>{lesson.language!==lang&&<span className="fpa-language"><Globe size={14}/>{t.spanish}</span>}</div><button className="fpa-button" type="button" onClick={()=>setSelected(null)} aria-label={t.close}><X size={18}/><span>{t.close}</span></button></div>
     <div className="fpa-video"><iframe key={lesson.youtube_video_id} src={"https://www.youtube-nocookie.com/embed/"+lesson.youtube_video_id+"?autoplay=1&playsinline=1&rel=0"} title={t.player+": "+lesson.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>
     <p>{lesson.description}</p>
     <div className="fpa-video-alt"><small>{t.externalHint}</small><a className="fpa-button" href={"https://www.youtube.com/watch?v="+lesson.youtube_video_id} target="_blank" rel="noopener noreferrer">{t.external}<ExternalLink size={15} aria-hidden="true"/></a></div>
    </section>}
    {!filtered.length?<section className="fpa-card fpa-empty"><Search size={31}/><p>{t.noResults}</p><button type="button" className="fpa-button" onClick={clear}>{t.clear}</button></section>:
     filtered.map(c=><section className="fpa-category" key={c.key} aria-label={c.title}>
      <h2><BookOpen size={20} aria-hidden="true"/>{c.title}</h2>
      <div className="fpa-lessons">{c.lessons.map(l=><article className="fpa-card fpa-lesson" key={l.key}>
       <button className="fpa-lesson-trigger" type="button" onClick={()=>setSelected(l.key)} aria-label={t.watch+": "+l.title} aria-pressed={selected===l.key}>
        <Thumbnail key={l.youtube_video_id} id={l.youtube_video_id} label={t.noThumbnail}/>
        <div className="fpa-lesson-info"><h3>{l.title}</h3><p>{l.description}</p>{l.language!==lang&&<span className="fpa-language"><Globe size={14}/>{t.spanish}</span>}<span className="fpa-watch">{t.watch}<ChevronRight size={15} aria-hidden="true"/></span></div>
       </button>
      </article>)}</div>
     </section>)}
  </>}
  <aside className="fpa-card fpa-help">
   <div className="fpa-help-title"><Headset size={29} aria-hidden="true"/><div><h2>{t.help}</h2><p>{t.helpBody}</p></div></div>
   <div className="fpa-help-links"><a className="fpa-button" href={supportHref+"#preguntas-frecuentes"}><CircleHelp size={19} aria-hidden="true"/>{t.faq}<ChevronRight size={16} aria-hidden="true"/></a><a className="fpa-primary" href={supportHref+"#solicitar-soporte"}><Headset size={19} aria-hidden="true"/>{t.support}<ChevronRight size={16} aria-hidden="true"/></a></div>
  </aside>
  <a className="fpa-back" href="/panel"><ArrowLeft size={17} aria-hidden="true"/>{t.back}</a>
 </section>;
}
const CSS=`
.fpa{width:100%;max-width:1100px;margin:0 auto;padding:20px clamp(12px,3vw,24px) 32px;color:var(--fp-text,#F8FAFC);display:grid;gap:19px;min-width:0;overflow-wrap:anywhere}.fpa *{box-sizing:border-box}.fpa h1,.fpa h2,.fpa h3,.fpa p{margin:0}.fpa h1{font-size:clamp(22px,4vw,30px);line-height:1.25;font-weight:780}.fpa h2{font-size:19px;line-height:1.35}.fpa h3{font-size:15px;line-height:1.4}.fpa p{font-size:14px;line-height:1.6}.fpa small{font-size:12px;line-height:1.45;opacity:.8}.fpa-top,.fpa-brand{display:flex;gap:10px;align-items:center;min-width:0}.fpa-top{justify-content:space-between;flex-wrap:wrap}.fpa-brand svg,.fpa-category h2 svg,.fpa-help-title svg{color:#14B8A6;flex-shrink:0}
.fpa-hero{background:#15343E;color:#F8FAFC;display:grid;grid-template-columns:56px minmax(0,1fr);gap:15px;border:1px solid #286B6C;border-radius:19px;padding:clamp(18px,3vw,28px)}.fpa-hero-icon{display:grid;place-items:center;background:#0F766E;color:#CCFBF1;border-radius:15px;width:56px;height:56px}.fpa-hero h2{font-size:clamp(22px,4vw,29px);margin-bottom:7px}.fpa-hero p{color:#D5E6E9}.fpa-intro{margin-top:8px!important}.fpa-basics{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:15px;border-top:1px solid #407379;padding-top:15px}.fpa-basics article{display:grid;gap:5px}.fpa-basics h3{color:#5EEAD4}
.fpa-card{background:var(--fp-surface,#1E293B);border:1px solid var(--fp-border,#334155);border-radius:16px;padding:16px;min-width:0}.fpa-empty{display:grid;justify-items:center;text-align:center;gap:12px;padding:28px 18px}.fpa-empty svg{color:#14B8A6}.fpa-empty p{max-width:550px;opacity:.88}.fpa-error{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.fpa-error p{flex:1}.fpa-error svg{color:#F59E0B}
.fpa-searchbox{display:grid;gap:12px}.fpa-search{display:flex;align-items:center;gap:9px;border:1px solid var(--fp-border,#334155);background:var(--fp-surface,#1E293B);border-radius:12px;padding:0 12px;min-height:46px}.fpa-search>svg{color:#14B8A6;flex-shrink:0}.fpa-search input{width:100%;min-width:0;background:transparent;color:inherit;border:0;outline:none;font:inherit;padding:10px 0;appearance:none}.fpa-search input::-webkit-search-cancel-button{display:none}.fpa-search:focus-within{outline:2px solid #14B8A6;outline-offset:1px}.fpa-clear{background:none;border:0;color:inherit;display:grid;place-items:center;cursor:pointer;width:34px;height:34px}
.fpa-tabs{display:flex;flex-wrap:wrap;gap:8px}.fpa-chip{min-height:38px;border-radius:999px;padding:7px 13px;background:var(--fp-surface,#1E293B);border:1px solid var(--fp-border,#334155);color:inherit;font:inherit;font-size:13px;cursor:pointer}.fpa-chip[aria-pressed=true]{background:#0F766E;color:white;border-color:#0F766E}.fpa-category{display:grid;gap:12px}.fpa-category h2{display:flex;gap:8px;align-items:center}.fpa-lessons{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,295px),1fr));gap:12px}.fpa-lesson{padding:0;overflow:hidden}.fpa-lesson-trigger{width:100%;text-align:left;display:grid;grid-template-columns:104px minmax(0,1fr);align-items:start;gap:12px;padding:13px;background:transparent;color:inherit;border:0;cursor:pointer;font:inherit}.fpa-lesson-trigger[aria-pressed=true]{box-shadow:inset 0 0 0 2px #14B8A6;border-radius:15px}.fpa-thumb{position:relative;aspect-ratio:16/9;border-radius:9px;overflow:hidden;background:#111827;display:grid;place-items:center}.fpa-thumb img{width:100%;height:100%;position:absolute;inset:0;object-fit:cover}.fpa-thumb>span:not(.fpa-sr){z-index:1;color:#fff;display:grid;place-items:center;background:#0D9488D9;border-radius:999px;width:37px;height:37px}.fpa-lesson-info{display:grid;gap:6px;min-width:0}.fpa-lesson-info p{font-size:13px;opacity:.85;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.fpa-watch{display:flex;align-items:center;gap:4px;color:var(--fp-text,#F8FAFC);font-weight:700;font-size:12px}.fpa-watch svg{color:#14B8A6}.fpa-language{display:inline-flex;align-items:center;gap:4px;font-size:11px;border-radius:6px;padding:3px 6px;background:#FEF3C7;color:#92400E;justify-self:start;width:fit-content;max-width:100%}
.fpa-player{display:grid;gap:13px;border-top:3px solid #14B8A6;scroll-margin-top:100px}.fpa-player-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap}.fpa-player-head>div{flex:1;min-width:170px;display:grid;gap:6px}.fpa-video{position:relative;width:100%;aspect-ratio:16/9;min-height:200px;background:#080D16;border-radius:10px;overflow:hidden}.fpa-video iframe{display:block;position:absolute;inset:0;width:100%;height:100%;border:0}.fpa-video-alt{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.fpa-video-alt small{flex:1;min-width:170px}
.fpa-button,.fpa-primary{display:inline-flex;gap:8px;align-items:center;justify-content:center;text-decoration:none;background:var(--fp-surface,#1E293B);color:inherit;border:1px solid var(--fp-border,#334155);border-radius:10px;padding:10px 13px;min-height:44px;font:inherit;font-size:13px;font-weight:680;cursor:pointer;box-sizing:border-box}.fpa-button:disabled{opacity:.6;cursor:wait}.fpa-primary{background:#0F766E;color:white;border-color:#0F766E}.fpa-button svg,.fpa-primary svg{flex-shrink:0}.fpa :is(button,a):focus-visible{outline:3px solid #14B8A6;outline-offset:2px}.fpa-help{display:grid;gap:14px}.fpa-help-title{display:flex;gap:12px;align-items:flex-start}.fpa-help-title p{margin-top:4px;opacity:.85}.fpa-help-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}.fpa-help-links a{justify-content:flex-start}.fpa-help-links a svg:last-child{margin-left:auto}.fpa-back{display:inline-flex;gap:7px;align-items:center;color:inherit;text-decoration:none;font-weight:650;font-size:13px;justify-self:start;padding:8px 2px}.fpa-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media(max-width:440px){.fpa-hero{grid-template-columns:44px minmax(0,1fr);gap:11px;padding:15px}.fpa-hero-icon{height:44px;width:44px}.fpa-hero-icon svg{width:26px}.fpa-card{padding:13px}.fpa-lesson{padding:0}.fpa-lesson-trigger{grid-template-columns:88px minmax(0,1fr);padding:11px;gap:10px}.fpa-player-head>div{min-width:130px}.fpa-player-head button span{display:none}}
`;
