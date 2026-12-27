"use client";

import {useEffect,useMemo,useRef,useState} from "react";
import type {FormEvent} from "react";
import {
  Star,Store,CheckCircle2,Headset,Send,
  RefreshCw,LockKeyhole,Pencil
} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
import {useIdiomaPanel} from "../EstructuraPanel";

const TEXT={
 ES:{
  title:"Valorar FidelizaPRO",
  intro:"Tu opinión nos ayuda a mejorar.",
  question:"¿Cómo ha sido tu experiencia utilizando FidelizaPRO?",
  labels:["Muy insatisfecho","Insatisfecho","Aceptable","Muy satisfecho","Excelente"],
  select:"Selecciona tu valoración",
  business:"Negocio identificado automáticamente",
  choose:"Selecciona tu negocio",
  comment:"Cuéntanos tu experiencia",
  optional:"Opcional. ¿Qué te gusta o qué podríamos mejorar?",
  placeholder:"Escribe aquí tu opinión...",
  consent:"Autorizo a FidelizaPRO a utilizar mi opinión y el nombre de mi negocio como testimonio, previa revisión.",
  privacy:"Si no autorizas su publicación, tu valoración se conservará de forma privada para mejorar la plataforma.",
  send:"Enviar valoración",
  update:"Guardar cambios",
  sending:"Guardando…",
  edit:"Editar mi valoración",
  cancel:"Cancelar",
  thanks:"¡Gracias por tu opinión!",
  saved:"Tu valoración",
  success:"Tu valoración se guardó correctamente.",
  private:"Valoración privada",
  pending:"Testimonio pendiente de revisión",
  approved:"Testimonio revisado; no implica publicación.",
  rejected:"Testimonio no aprobado para publicación",
  help:"¿Necesitas ayuda?",
  helpBody:"Contacta con nuestro equipo de soporte.",
  support:"Centro de ayuda y soporte",
  loading:"Cargando valoración…",
  error:"No pudimos completar la operación. Inténtalo nuevamente.",
  denied:"No tienes acceso autorizado a un negocio con membresía vigente.",
  retry:"Volver a intentar",
  conflict:"La valoración cambió desde otro acceso. Carga la versión actual antes de editarla nuevamente.",
  reload:"Cargar versión actual",
  limit:"Has realizado muchos cambios en poco tiempo. Inténtalo más tarde.",
  noBusiness:"No hay negocios autorizados disponibles.",
  star:"estrellas"
 },
 EN:{
  title:"Rate FidelizaPRO",
  intro:"Your feedback helps us improve.",
  question:"How has your experience using FidelizaPRO been?",
  labels:["Very dissatisfied","Dissatisfied","Acceptable","Very satisfied","Excellent"],
  select:"Choose your rating",
  business:"Business automatically identified",
  choose:"Choose your business",
  comment:"Tell us about your experience",
  optional:"Optional. What do you like or what can we improve?",
  placeholder:"Write your feedback here...",
  consent:"I authorize FidelizaPRO to use my feedback and business name as a testimonial, subject to review.",
  privacy:"If you do not authorize publication, your rating will remain private to help improve the platform.",
  send:"Submit rating",
  update:"Save changes",
  sending:"Saving…",
  edit:"Edit my rating",
  cancel:"Cancel",
  thanks:"Thank you for your feedback!",
  saved:"Your rating",
  success:"Your rating was saved successfully.",
  private:"Private rating",
  pending:"Testimonial awaiting review",
  approved:"Testimonial reviewed; not necessarily published.",
  rejected:"Testimonial not approved for publication",
  help:"Need help?",
  helpBody:"Contact our support team.",
  support:"Help and support center",
  loading:"Loading rating…",
  error:"We couldn't complete the operation. Please try again.",
  denied:"You do not have authorized access to a business with an active membership.",
  retry:"Try again",
  conflict:"The rating changed in another session. Load the current version before editing again.",
  reload:"Load current version",
  limit:"Too many changes in a short time. Please try again later.",
  noBusiness:"No authorized businesses are available.",
  star:"stars"
 },
 PT:{
  title:"Avaliar FidelizaPRO",
  intro:"A sua opinião nos ajuda a melhorar.",
  question:"Como tem sido sua experiência com o FidelizaPRO?",
  labels:["Muito insatisfeito","Insatisfeito","Aceitável","Muito satisfeito","Excelente"],
  select:"Selecione sua avaliação",
  business:"Negócio identificado automaticamente",
  choose:"Selecione seu negócio",
  comment:"Conte-nos sobre sua experiência",
  optional:"Opcional. Do que você gosta ou o que podemos melhorar?",
  placeholder:"Escreva sua opinião aqui...",
  consent:"Autorizo o FidelizaPRO a utilizar minha opinião e o nome do meu negócio como depoimento, após revisão.",
  privacy:"Se você não autorizar a publicação, sua avaliação permanecerá privada para melhorar a plataforma.",
  send:"Enviar avaliação",
  update:"Salvar alterações",
  sending:"Salvando…",
  edit:"Editar minha avaliação",
  cancel:"Cancelar",
  thanks:"Obrigado pela sua opinião!",
  saved:"Sua avaliação",
  success:"Sua avaliação foi salva com sucesso.",
  private:"Avaliação privada",
  pending:"Depoimento aguardando revisão",
  approved:"Depoimento revisado; não implica publicação.",
  rejected:"Depoimento não aprovado para publicação",
  help:"Precisa de ajuda?",
  helpBody:"Entre em contato com nossa equipe de suporte.",
  support:"Central de ajuda e suporte",
  loading:"Carregando avaliação…",
  error:"Não foi possível concluir a operação. Tente novamente.",
  denied:"Você não possui acesso autorizado a um negócio com assinatura vigente.",
  retry:"Tentar novamente",
  conflict:"A avaliação mudou em outra sessão. Carregue a versão atual antes de editar novamente.",
  reload:"Carregar versão atual",
  limit:"Muitas alterações em pouco tempo. Tente mais tarde.",
  noBusiness:"Não há negócios autorizados disponíveis.",
  star:"estrelas"
 },
 FR:{
  title:"Évaluer FidelizaPRO",
  intro:"Votre avis nous aide à nous améliorer.",
  question:"Comment s'est passée votre expérience avec FidelizaPRO ?",
  labels:["Très insatisfait","Insatisfait","Acceptable","Très satisfait","Excellent"],
  select:"Sélectionnez votre note",
  business:"Entreprise identifiée automatiquement",
  choose:"Sélectionnez votre entreprise",
  comment:"Parlez-nous de votre expérience",
  optional:"Facultatif. Qu'appréciez-vous ou que pouvons-nous améliorer ?",
  placeholder:"Écrivez votre avis ici...",
  consent:"J'autorise FidelizaPRO à utiliser mon avis et le nom de mon entreprise comme témoignage, après examen.",
  privacy:"Sans votre autorisation de publication, votre évaluation restera privée afin d'améliorer la plateforme.",
  send:"Envoyer mon évaluation",
  update:"Enregistrer les modifications",
  sending:"Enregistrement…",
  edit:"Modifier mon évaluation",
  cancel:"Annuler",
  thanks:"Merci pour votre avis !",
  saved:"Votre évaluation",
  success:"Votre évaluation a bien été enregistrée.",
  private:"Évaluation privée",
  pending:"Témoignage en attente d'examen",
  approved:"Témoignage examiné ; publication non garantie.",
  rejected:"Témoignage non approuvé pour publication",
  help:"Besoin d'aide ?",
  helpBody:"Contactez notre équipe d'assistance.",
  support:"Centre d'aide et assistance",
  loading:"Chargement de l'évaluation…",
  error:"Impossible de terminer l'opération. Veuillez réessayer.",
  denied:"Vous n'avez pas d'accès autorisé à une entreprise avec un abonnement actif.",
  retry:"Réessayer",
  conflict:"L'évaluation a changé dans une autre session. Chargez la version actuelle avant de la modifier.",
  reload:"Charger la version actuelle",
  limit:"Trop de modifications en peu de temps. Réessayez plus tard.",
  noBusiness:"Aucune entreprise autorisée disponible.",
  star:"étoiles"
 },
 IT:{
  title:"Valuta FidelizaPRO",
  intro:"La tua opinione ci aiuta a migliorare.",
  question:"Com'è stata la tua esperienza con FidelizaPRO?",
  labels:["Molto insoddisfatto","Insoddisfatto","Accettabile","Molto soddisfatto","Eccellente"],
  select:"Scegli la tua valutazione",
  business:"Attività identificata automaticamente",
  choose:"Seleziona la tua attività",
  comment:"Raccontaci la tua esperienza",
  optional:"Facoltativo. Cosa ti piace o cosa possiamo migliorare?",
  placeholder:"Scrivi qui la tua opinione...",
  consent:"Autorizzo FidelizaPRO a utilizzare la mia opinione e il nome della mia attività come testimonianza, previa revisione.",
  privacy:"Se non autorizzi la pubblicazione, la tua valutazione resterà privata per migliorare la piattaforma.",
  send:"Invia valutazione",
  update:"Salva modifiche",
  sending:"Salvataggio…",
  edit:"Modifica valutazione",
  cancel:"Annulla",
  thanks:"Grazie per la tua opinione!",
  saved:"La tua valutazione",
  success:"La valutazione è stata salvata correttamente.",
  private:"Valutazione privata",
  pending:"Testimonianza in attesa di revisione",
  approved:"Testimonianza esaminata; non implica pubblicazione.",
  rejected:"Testimonianza non approvata per la pubblicazione",
  help:"Hai bisogno di aiuto?",
  helpBody:"Contatta il nostro team di assistenza.",
  support:"Centro assistenza",
  loading:"Caricamento valutazione…",
  error:"Impossibile completare l'operazione. Riprova.",
  denied:"Non hai accesso autorizzato a un'attività con abbonamento attivo.",
  retry:"Riprova",
  conflict:"La valutazione è cambiata in un'altra sessione. Carica la versione attuale prima di modificarla.",
  reload:"Carica versione attuale",
  limit:"Troppe modifiche in poco tempo. Riprova più tardi.",
  noBusiness:"Nessuna attività autorizzata disponibile.",
  star:"stelle"
 }
} as const;

type Lang=keyof typeof TEXT;
type T=(typeof TEXT)[Lang];

type Business={
 id:string;
 name:string;
};

type Rating={
 version:number;
 stars:number;
 comment:string;
 consent:boolean;
 review_status:"private"|"pending_review"|"approved"|"rejected";
 updated_at:string;
};

type Supa=ReturnType<typeof createClient>;
type Issue="error"|"denied"|"conflict"|"limit";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const values=[1,2,3,4,5];

const size=(s:string)=>Array.from(s).length;

function obj(v:unknown):Record<string,unknown>|null{
 return v!==null&&typeof v==="object"&&!Array.isArray(v)
  ?v as Record<string,unknown>:null;
}

function parseBusinesses(v:unknown):Business[]{
 const d=obj(v);

 if(!d||!Array.isArray(d.businesses)){
  throw new Error("context");
 }

 const list:Business[]=[];
 const ids=new Set<string>();

 for(const raw of d.businesses){
  const b=obj(raw);

  if(
   !b||
   typeof b.id!=="string"||
   !UUID.test(b.id)||
   ids.has(b.id)||
   typeof b.name!=="string"||
   !b.name.trim()
  ){
   throw new Error("context");
  }

  ids.add(b.id);
  list.push({id:b.id,name:b.name});
 }

 return list;
}

function parseRating(v:unknown):Rating|null{
 const d=obj(v);

 if(!d||!("rating" in d)){
  throw new Error("rating");
 }

 if(d.rating===null){
  return null;
 }

 const r=obj(d.rating);

 if(
  !r||
  typeof r.version!=="number"||
  !Number.isSafeInteger(r.version)||
  r.version<1||
  typeof r.stars!=="number"||
  !Number.isInteger(r.stars)||
  r.stars<1||
  r.stars>5||
  typeof r.comment!=="string"||
  size(r.comment)>500||
  typeof r.consent!=="boolean"||
  typeof r.review_status!=="string"||
  (
   r.consent
   ?!["pending_review","approved","rejected"].includes(r.review_status)
   :r.review_status!=="private"
  )||
  typeof r.updated_at!=="string"||
  !Number.isFinite(Date.parse(r.updated_at))
 ){
  throw new Error("rating");
 }

 return r as Rating;
}

function issue(e:unknown):Issue{
 const code=obj(e)?.code;

 return code==="42501"
  ?"denied"
  :code==="40001"
   ?"conflict"
   :code==="54000"
    ?"limit"
    :"error";
}

function newRequest(){
 const b=window.crypto.getRandomValues(new Uint8Array(16));

 b[6]=(b[6]&15)|64;
 b[8]=(b[8]&63)|128;

 const h=Array.from(
  b,
  n=>n.toString(16).padStart(2,"0")
 ).join("");

 return h.slice(0,8)+"-"+
  h.slice(8,12)+"-"+
  h.slice(12,16)+"-"+
  h.slice(16,20)+"-"+
  h.slice(20);
}

export default function ValorarPage(){

 const idioma=useIdiomaPanel() as Lang;
 const t=TEXT[idioma]??TEXT.ES;

 const supa=useMemo(()=>createClient(),[]);

 const [businesses,setBusinesses]=useState<Business[]|null>(null);
 const [id,setId]=useState("");
 const [revision,setRevision]=useState(0);
 const [error,setError]=useState<Issue|null>(null);
 const [busy,setBusy]=useState(false);

 useEffect(()=>{
  let alive=true;

  void(async()=>{
   try{
    const r=await supa.rpc("fp_rating_context");

    if(r.error)throw r.error;

    const list=parseBusinesses(r.data);

    if(!alive)return;

    const requested=new URLSearchParams(
     window.location.search
    ).get("negocio");

    setBusinesses(list);
    setError(null);

    setId(old=>
     list.some(b=>b.id===old)
      ?old
      :list.some(b=>b.id===requested)
       ?requested!
       :list.length===1
        ?list[0].id
        :""
    );
   }catch(e){
    if(alive){
     setBusinesses(null);
     setId("");
     setError(issue(e));
    }
   }
  })();

  return()=>{alive=false;};

 },[supa,revision]);

 const business=businesses?.find(b=>b.id===id);

 const support="/panel/soporte"+
  (business?"?negocio="+encodeURIComponent(business.id):"")+
  "#solicitar-soporte";

 return(
  <section className="fpr" aria-labelledby="fpr-title">

   <style>{CSS}</style>

   <header>
    <h1 id="fpr-title">{t.title}</h1>
   </header>

   {error?(
    <div className="fpr-card" role="alert">
     <p>{t[error]}</p>

     <button
      type="button"
      onClick={()=>{
       setError(null);
       setRevision(n=>n+1);
      }}
     >
      <RefreshCw size={17}/>
      {t.retry}
     </button>
    </div>
   ):businesses===null?(
    <div className="fpr-card" role="status">
     {t.loading}
    </div>
   ):businesses.length===0?(
    <div className="fpr-card">
     {t.noBusiness}
    </div>
   ):(
    <>
     {businesses.length>1&&(
      <div className="fpr-card">
       <label>
        {t.choose}

        <select
         disabled={busy}
         value={id}
         onChange={e=>setId(e.target.value)}
        >
         <option value="">{t.choose}</option>

         {businesses.map(b=>(
          <option key={b.id} value={b.id}>
           {b.name}
          </option>
         ))}
        </select>
       </label>
      </div>
     )}

     {business?(
      <RatingCard
       key={business.id}
       business={business}
       supa={supa}
       t={t}
       onBusy={setBusy}
      />
     ):(
      <div className="fpr-card">
       {t.choose}
      </div>
     )}
    </>
   )}

   <aside className="fpr-card fpr-help">
    <div className="fpr-row">
     <Headset size={25}/>
     <div>
      <h2>{t.help}</h2>
      <p>{t.helpBody}</p>
     </div>
    </div>

    <a href={support}>
     {t.support}
    </a>
   </aside>

  </section>
 );
}

function RatingCard({
 business,supa,t,onBusy
}:{
 business:Business;
 supa:Supa;
 t:T;
 onBusy:(b:boolean)=>void;
}){

 const [saved,setSaved]=useState<Rating|null>(null);
 const [loaded,setLoaded]=useState(false);
 const [editing,setEditing]=useState(false);
 const [sent,setSent]=useState(false);
 const [stars,setStars]=useState(0);
 const [comment,setComment]=useState("");
 const [consent,setConsent]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<Issue|null>(null);
 const [revision,setRevision]=useState(0);

 const alive=useRef(false);
 const lock=useRef(false);

 const pending=useRef<{
  signature:string;
  id:string;
 }|null>(null);

 const conflict=error==="conflict";

 function fill(r:Rating|null){
  setStars(r?.stars??0);
  setComment(r?.comment??"");
  setConsent(r?.consent??false);
 }

 useEffect(()=>{
  alive.current=true;

  return()=>{
   alive.current=false;
  };
 },[]);

 useEffect(()=>{
  let active=true;

  void(async()=>{
   try{
    const r=await supa.rpc("fp_rating_get",{
     p_business:business.id
    });

    if(r.error)throw r.error;

    const current=parseRating(r.data);

    if(active){
     setSaved(current);
     fill(current);
     setEditing(!current);
     setSent(false);
     setLoaded(true);
     setError(null);
     pending.current=null;
    }

   }catch(e){
    if(active){
     setLoaded(false);
     setError(issue(e));
    }
   }
  })();

  return()=>{active=false;};

 },[supa,business.id,revision]);

 const reload=()=>{
  setLoaded(false);
  setError(null);
  setRevision(n=>n+1);
 };

 async function submit(e:FormEvent<HTMLFormElement>){

  e.preventDefault();

  if(
   lock.current||
   !loaded||
   !editing||
   conflict||
   stars<1||
   stars>5||
   size(comment)>500
  )return;

  lock.current=true;

  setBusy(true);
  onBusy(true);
  setError(null);

  try{
   const version=saved?.version??0;

   const signature=JSON.stringify([
    version,stars,comment,consent
   ]);

   if(pending.current?.signature!==signature){
    pending.current={
     signature,
     id:newRequest()
    };
   }

   const r=await supa.rpc("fp_rating_save",{
    p_business:business.id,
    p_request:pending.current.id,
    p_expected_version:version,
    p_stars:stars,
    p_comment:comment,
    p_consent:consent
   });

   if(r.error)throw r.error;

   const result=parseRating(r.data);

   if(!result){
    throw new Error("rating");
   }

   if(
    result.stars!==stars||
    result.comment!==comment.replace(/^ +| +$/g,"")||
    result.consent!==consent||
    result.version<version||
    result.version>version+1
   ){
    throw {code:"40001"};
   }

   if(!alive.current)return;

   setSaved(result);
   fill(result);
   setEditing(false);
   setSent(true);
   pending.current=null;

  }catch(e){
   if(alive.current){
    setError(issue(e));
   }
  }finally{
   lock.current=false;

   if(alive.current){
    setBusy(false);
    onBusy(false);
   }
  }
 }

 const edit=()=>{
  fill(saved);
  setEditing(true);
  setSent(false);
  setError(null);
  pending.current=null;
 };

 const cancel=()=>{
  if(pending.current){
   reload();
   return;
  }
  fill(saved);
  setEditing(false);
  setError(null);
 };

 const status=
  saved?.review_status==="pending_review"
   ?t.pending
   :saved?.review_status==="approved"
    ?t.approved
    :saved?.review_status==="rejected"
     ?t.rejected
     :t.private;

 return(
  <article className="fpr-card" aria-busy={busy}>

   <div className="fpr-business">
    <Store size={27}/>

    <div>
     <strong>{business.name}</strong>
     <small>{t.business}</small>
    </div>

    <CheckCircle2 size={22} aria-hidden="true"/>
   </div>

   {!loaded?(
    <div
     className="fpr-content"
     role={error?"alert":"status"}
    >
     <p>{error?t[error]:t.loading}</p>

     {error&&(
      <button type="button" onClick={reload}>
       <RefreshCw size={17}/>
       {t.retry}
      </button>
     )}
    </div>
   ):!editing&&saved?(
    <div className="fpr-content fpr-center">

     <div className="fpr-emblem">
      <CheckCircle2 size={36}/>
     </div>

     <h2>{sent?t.thanks:t.saved}</h2>

     <div
      className="fpr-display-stars"
      role="img"
      aria-label={saved.stars+" "+t.star}
     >
      {values.map(n=>(
       <Star
        key={n}
        size={30}
        fill={n<=saved.stars?"#F5B942":"none"}
        color={n<=saved.stars?"#F5B942":"#94A3B8"}
        aria-hidden="true"
       />
      ))}
     </div>

     <strong>
      {saved.stars}/5 — {t.labels[saved.stars-1]}
     </strong>

     {sent&&(
      <p role="status">{t.success}</p>
     )}

     {saved.comment&&(
      <p className="fpr-comment">{saved.comment}</p>
     )}

     <div className="fpr-status">
      <LockKeyhole size={16}/>
      {status}
     </div>

     <button
      type="button"
      className="fpr-primary"
      onClick={edit}
     >
      <Pencil size={17}/>
      {t.edit}
     </button>

    </div>
   ):(
    <form
     onSubmit={submit}
     className="fpr-content"
    >

     <div className="fpr-center">
      <div className="fpr-emblem">
       <Star size={34}/>
      </div>

      <h2>{t.intro}</h2>
      <p>{t.question}</p>
     </div>

     <fieldset
      disabled={busy||conflict}
      className="fpr-stars"
     >
      <legend>{t.select}</legend>

      <div className="fpr-star-row">
       {values.map(n=>(
        <label
         key={n}
         data-selected={stars>=n}
        >
         <input
          type="radio"
          name="fpr-stars"
          value={n}
          checked={stars===n}
          onChange={()=>setStars(n)}
          required
          aria-label={n+" "+t.star}
         />

         <Star
          size={30}
          fill={stars>=n?"#F5B942":"none"}
          aria-hidden="true"
         />

         <span>{n}</span>
        </label>
       ))}
      </div>

      <p
       className="fpr-choice"
       aria-live="polite"
      >
       {stars?t.labels[stars-1]:t.select}
      </p>

     </fieldset>

     <label className="fpr-field">
      <strong>{t.comment}</strong>
      <small>{t.optional}</small>

      <textarea
       rows={4}
       value={comment}
       placeholder={t.placeholder}
       disabled={busy||conflict}
       onChange={e=>
        setComment(
         Array.from(e.target.value)
          .slice(0,500)
          .join("")
        )
       }
      />

      <small className="fpr-count">
       {size(comment)}/500
      </small>

     </label>

     <label className="fpr-consent">

      <input
       type="checkbox"
       checked={consent}
       disabled={busy||conflict}
       onChange={e=>setConsent(e.target.checked)}
      />

      <span>{t.consent}</span>

     </label>

     <small className="fpr-privacy">
      <LockKeyhole size={15}/>
      {t.privacy}
     </small>

     {error&&(
      <div role="alert" className="fpr-error">
       <p>{t[error]}</p>

       {conflict&&(
        <button
         type="button"
         onClick={reload}
        >
         <RefreshCw size={17}/>
         {t.reload}
        </button>
       )}
      </div>
     )}

     <button
      type="submit"
      className="fpr-primary"
      disabled={busy||conflict||stars===0}
     >
      <Send size={18}/>
      {busy?t.sending:saved?t.update:t.send}
     </button>

     {saved&&!conflict&&(
      <button
       type="button"
       disabled={busy}
       onClick={cancel}
      >
       {t.cancel}
      </button>
     )}

    </form>
   )}

  </article>
 );
}

const CSS=[
 ".fpr{max-width:690px;width:100%;margin:0 auto;padding:20px clamp(12px,3vw,24px) 32px;display:grid;gap:16px;color:var(--fp-text,#F8FAFC);overflow-wrap:anywhere;min-width:0}",
 ".fpr *{box-sizing:border-box}",
 ".fpr h1,.fpr h2,.fpr p{margin:0}",
 ".fpr h1{font-size:clamp(23px,4vw,29px);line-height:1.25;font-weight:780}",
 ".fpr h2{font-size:19px;line-height:1.35}",
 ".fpr p{line-height:1.5}",
 ".fpr small{font-size:13px;color:var(--fp-muted,#94A3B8);line-height:1.5}",
 ".fpr-card{display:grid;gap:16px;background:var(--fp-surface,#1E293B);border:1px solid var(--fp-border,#334155);border-radius:16px;padding:clamp(14px,3vw,22px);min-width:0}",
 ".fpr-business,.fpr-row{display:flex;align-items:center;gap:12px;min-width:0}",
 ".fpr-business{padding-bottom:14px;border-bottom:1px solid var(--fp-border,#334155)}",
 ".fpr-business>div,.fpr-row>div{flex:1;min-width:0;display:grid;gap:3px}",
 ".fpr-business>svg,.fpr-row>svg{color:#14B8A6;flex-shrink:0}",
 ".fpr-content,.fpr-center,.fpr-field{display:grid;gap:15px;min-width:0}",
 ".fpr-center{text-align:center;justify-items:center;gap:10px}",
 ".fpr-center p{color:var(--fp-muted,#94A3B8)}",
 ".fpr-emblem{display:grid;place-items:center;width:68px;height:68px;border-radius:50%;background:#14B8A625;border:1px solid #14B8A650;color:#14B8A6}",
 ".fpr-center .fpr-comment{color:inherit}",
 ".fpr-stars{margin:0;padding:0;border:0;min-width:0;text-align:center}",
 ".fpr-stars legend{font-weight:700;margin-bottom:9px}",
 ".fpr-star-row,.fpr-display-stars{display:flex;justify-content:center;gap:clamp(2px,2vw,10px)}",
 ".fpr-star-row label{position:relative;display:grid;place-items:center;gap:3px;min-width:0;width:clamp(44px,13vw,65px);min-height:60px;border:1px solid transparent;border-radius:12px;padding:6px 3px;color:#94A3B8;cursor:pointer}",
 ".fpr-star-row label[data-selected=true]{background:#F5B9421A;border-color:#F5B94280;color:#F5B942}",
 ".fpr-star-row label:focus-within{outline:2px solid #14B8A6;outline-offset:2px}",
 ".fpr-star-row input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}",
 ".fpr-star-row span{font-size:13px}",
 ".fpr-choice{font-weight:650;margin-top:10px!important;color:var(--fp-text,#F8FAFC)}",
 ".fpr-field{gap:5px}",
 ".fpr textarea,.fpr select{display:block;width:100%;min-width:0;background:var(--fp-bg,#111827);color:var(--fp-text,#F8FAFC);border:1px solid var(--fp-border,#334155);border-radius:10px;padding:11px;font:inherit;box-sizing:border-box}",
 ".fpr textarea{resize:vertical;min-height:100px}",
 ".fpr textarea::placeholder{color:var(--fp-muted,#94A3B8)}",
 ".fpr select{margin-top:6px;min-height:44px}",
 ".fpr-count{text-align:right}",
 ".fpr-consent,.fpr-privacy,.fpr-status{display:flex;gap:9px;align-items:flex-start;line-height:1.45}",
 ".fpr-consent input{width:20px;height:20px;margin:1px 0 0;flex-shrink:0;accent-color:#0F766E}",
 ".fpr-privacy svg,.fpr-status svg{flex-shrink:0;margin-top:2px;color:#14B8A6}",
 ".fpr-status{justify-content:center;font-size:13px}",
 ".fpr-comment{white-space:pre-wrap;text-align:left;width:100%;border:1px solid var(--fp-border,#334155);border-radius:10px;padding:12px}",
 ".fpr button,.fpr a{display:inline-flex;align-items:center;justify-content:center;text-align:center;gap:8px;min-height:46px;padding:10px 13px;border:1px solid var(--fp-border,#334155);border-radius:10px;background:transparent;color:inherit;font:inherit;font-weight:650;text-decoration:none;cursor:pointer;width:100%;min-width:0}",
 ".fpr button.fpr-primary{background:#0F766E;border-color:#0F766E;color:white}",
 ".fpr button:disabled{opacity:.55;cursor:not-allowed}",
 ".fpr textarea:focus-visible,.fpr select:focus-visible,.fpr button:focus-visible,.fpr a:focus-visible,.fpr-consent input:focus-visible{outline:2px solid #14B8A6;outline-offset:2px}",
 ".fpr-error{display:grid;gap:8px;padding:10px;border-radius:9px;border:1px solid #EF4444;background:#EF444412;color:inherit}",
 ".fpr-help p{font-size:14px;color:var(--fp-muted,#94A3B8)}",
 ".fpr-help a{border-color:#14B8A6}",
 ".fpr-star-row label:hover{border-color:#F5B94280}",
 "@media(max-width:380px){.fpr{padding-left:10px;padding-right:10px}.fpr-card{padding:12px}.fpr-star-row label svg{width:26px;height:26px}}"
].join("\n");
