
"use client";

import { useEffect, useState } from "react";
import { Users, Gift, RefreshCw, ChevronLeft, ChevronRight, CheckCircle2, Clock3, Link2, Copy, Share2, MessageCircle } from "lucide-react";
import type { IdiomaCliente } from "./InterfazCliente";
import type { createClient } from "../../../lib/supabase/client";

type Props = {
  business: string;
  customer: string;
  source: "device" | "email" | null;
  idioma: IdiomaCliente;
  supabase: ReturnType<typeof createClient>;
};

const literals = {
 ES: ["Mis referidos","Mis beneficios","Total","Pendientes","Confirmados","Revertidos","Disponibles","Solicitados","Canjeados","Vencidos","Revocados","Actualizar","Cargando…","No pudimos consultar tus referidos.","No tienes referidos registrados.","Aún no tienes beneficios de referidos.","Programa de referidos","Activo","En pausa","No hay un programa activo o en pausa.","Compra mínima requerida","Beneficia a","Quien invita","Nuevo cliente","Ambos","Premio","Condiciones","Plazo de reclamación","días","Enlace personal","Invita a alguien a registrarse en este negocio. Los beneficios dependen de las condiciones del programa.","Aún no tienes un enlace activo.","Registro","Confirmación","Reversión","Obtenido","Vence","Solicitud","Canje","Anterior","Siguiente","Página","Los beneficios de referidos son independientes de tus puntos.","Descuento","Producto","Servicio","Otro"],
 EN: ["My referrals","My benefits","Total","Pending","Confirmed","Reversed","Available","Requested","Redeemed","Expired","Revoked","Refresh","Loading…","Couldn't load your referrals.","No referrals yet.","No referral benefits yet.","Referral program","Active","Paused","No active or paused program.","Minimum purchase required","Benefits","Referrer","New customer","Both","Reward","Terms","Claim period","days","Personal link","Invite someone to register with this business. Benefits depend on the program terms.","No active link yet.","Registered","Confirmed","Reversed","Earned","Expires","Requested","Redeemed","Previous","Next","Page","Referral benefits are separate from your points.","Discount","Product","Service","Other"],
 PT: ["Minhas indicações","Meus benefícios","Total","Pendentes","Confirmadas","Revertidas","Disponíveis","Solicitados","Resgatados","Expirados","Revogados","Atualizar","Carregando…","Não foi possível consultar suas indicações.","Nenhuma indicação registrada.","Nenhum benefício de indicação.","Programa de indicações","Ativo","Pausado","Nenhum programa ativo ou pausado.","Compra mínima exigida","Beneficia","Quem indica","Novo cliente","Ambos","Prêmio","Condições","Prazo de resgate","dias","Link pessoal","Convide alguém a se cadastrar neste negócio. Os benefícios dependem das regras do programa.","Nenhum link ativo.","Registro","Confirmação","Reversão","Obtido","Expira","Solicitação","Resgate","Anterior","Próxima","Página","Os benefícios de indicação são separados dos seus pontos.","Desconto","Produto","Serviço","Outro"],
 FR: ["Mes parrainages","Mes avantages","Total","En attente","Confirmés","Annulés","Disponibles","Demandés","Utilisés","Expirés","Révoqués","Actualiser","Chargement…","Impossible de consulter vos parrainages.","Aucun parrainage enregistré.","Aucun avantage de parrainage.","Programme de parrainage","Actif","En pause","Aucun programme actif ou en pause.","Achat minimum requis","Bénéficie à","Parrain","Nouveau client","Les deux","Récompense","Conditions","Délai de réclamation","jours","Lien personnel","Invitez quelqu’un à s’inscrire auprès de ce commerce. Les avantages dépendent des conditions du programme.","Aucun lien actif.","Inscription","Confirmation","Annulation","Obtenu","Expire","Demande","Utilisation","Précédent","Suivant","Page","Les avantages de parrainage sont distincts de vos points.","Remise","Produit","Service","Autre"],
 IT: ["I miei inviti","I miei vantaggi","Totale","In attesa","Confermati","Annullati","Disponibili","Richiesti","Riscattati","Scaduti","Revocati","Aggiorna","Caricamento…","Impossibile caricare gli inviti.","Nessun invito registrato.","Nessun vantaggio degli inviti.","Programma inviti","Attivo","In pausa","Nessun programma attivo o in pausa.","Acquisto minimo richiesto","Beneficia","Chi invita","Nuovo cliente","Entrambi","Premio","Condizioni","Termine di riscatto","giorni","Link personale","Invita qualcuno a registrarsi presso questa attività. I vantaggi dipendono dalle condizioni del programma.","Nessun link attivo.","Registrazione","Conferma","Annullamento","Ottenuto","Scade","Richiesta","Riscatto","Precedente","Successivo","Pagina","I vantaggi degli inviti sono separati dai tuoi punti.","Sconto","Prodotto","Servizio","Altro"]
} as const;

const shareTexts={
 ES:{copy:"Copiar enlace",share:"Compartir enlace",whatsapp:"Compartir por WhatsApp",copied:"Enlace copiado.",manual:"Selecciona y copia el enlace manualmente.",message:"¡Hola! Te invito a registrarte en este negocio con mi enlace personal de FidelizaPRO. Conoce sus beneficios aquí:",ask:"Solicita al negocio que habilite tu enlace personal."},
 EN:{copy:"Copy link",share:"Share link",whatsapp:"Share via WhatsApp",copied:"Link copied.",manual:"Select and copy the link manually.",message:"Hi! I invite you to register with this business using my FidelizaPRO referral link. Discover its benefits here:",ask:"Ask the business to enable your personal link."},
 PT:{copy:"Copiar link",share:"Compartilhar link",whatsapp:"Compartilhar pelo WhatsApp",copied:"Link copiado.",manual:"Selecione e copie o link manualmente.",message:"Olá! Convido você a se cadastrar neste negócio com meu link pessoal FidelizaPRO. Conheça os benefícios aqui:",ask:"Peça ao negócio para habilitar seu link pessoal."},
 FR:{copy:"Copier le lien",share:"Partager le lien",whatsapp:"Partager sur WhatsApp",copied:"Lien copié.",manual:"Sélectionnez et copiez le lien manuellement.",message:"Bonjour ! Je vous invite à vous inscrire auprès de ce commerce avec mon lien personnel FidelizaPRO. Découvrez ses avantages ici :",ask:"Demandez au commerce d’activer votre lien personnel."},
 IT:{copy:"Copia link",share:"Condividi link",whatsapp:"Condividi su WhatsApp",copied:"Link copiato.",manual:"Seleziona e copia il link manualmente.",message:"Ciao! Ti invito a registrarti presso questa attività con il mio link personale FidelizaPRO. Scopri i vantaggi qui:",ask:"Chiedi all’attività di abilitare il tuo link personale."}
} as const;

const provisionTexts={
 ES:{retry:"No pudimos preparar tu enlace. Pulsa Actualizar para intentarlo nuevamente.",disabled:"Tu enlace no está disponible. Consulta con el negocio."},
 EN:{retry:"We could not prepare your link. Select Refresh to try again.",disabled:"Your link is unavailable. Contact the business."},
 PT:{retry:"Não foi possível preparar seu link. Toque em Atualizar para tentar novamente.",disabled:"Seu link está indisponível. Consulte o negócio."},
 FR:{retry:"Impossible de préparer votre lien. Sélectionnez Actualiser pour réessayer.",disabled:"Votre lien est indisponible. Contactez le commerce."},
 IT:{retry:"Impossibile preparare il tuo link. Seleziona Aggiorna per riprovare.",disabled:"Il tuo link non è disponibile. Contatta l’attività."}
} as const;

const locale={ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"};
const refStates=["pending","qualified","reversed"] as const;
const rewardStates=["available","requested","redeemed","expired","revoked"] as const;
const rewardTypes=["discount","product","service","other"] as const;
const beneficiaries=["referrer","new_customer","both"] as const;

type Lista="referidos"|"beneficios";
type RefState=typeof refStates[number];
type RewardState=typeof rewardStates[number];
type RewardType=typeof rewardTypes[number];
type Beneficiary=typeof beneficiaries[number];
type Program={name:string;state:"active"|"paused";min_purchase_amount:string;currency_code:string;beneficiary:Beneficiary;reward_type:RewardType;reward_name:string;reward_terms:string;claim_days:number};
type Referral={id:string;state:RefState;attributed_at:string;qualified_at:string|null;reversed_at:string|null};
type Benefit={id:string;state:RewardState;recipient_kind:"referrer"|"new_customer";reward_type:RewardType;reward_name:string;reward_terms:string;claim_days:number;earned_at:string;expires_at:string;requested_at:string|null;redeemed_at:string|null;program_name:string};
type Counts<T extends string>=Record<T|"total",number>;
type Data={program:Program|null;linkToken:string|null;linkExists:boolean;time_zone:string;page:number;total_pages:number;referrals:Counts<RefState>;rewards:Counts<RewardState>;records:Referral[]|Benefit[]};
type Obj=Record<string,unknown>;

const obj=(x:unknown):Obj=>x&&typeof x==="object"&&!Array.isArray(x)?x as Obj:{};
const string=(x:unknown):x is string=>typeof x==="string"&&x.length>0;
const count=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
const date=(x:unknown):x is string=>string(x)&&Number.isFinite(Date.parse(x));
const nullableDate=(x:unknown):x is string|null=>x===null||date(x);
const member=<T extends string>(values:readonly T[],x:unknown):x is T=>typeof x==="string"&&(values as readonly string[]).includes(x);
const days=(x:unknown):x is number=>typeof x==="number"&&[7,15,30,60,90].includes(x);
const uuid=(x:unknown):x is string=>typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);

function counts<T extends string>(value:unknown,keys:readonly T[]):Counts<T>{
 const d=obj(value);
 if(!count(d.total)||!keys.every(k=>count(d[k]))||keys.reduce((n,k)=>n+Number(d[k]),0)!==d.total)throw new Error("Counts");
 return Object.fromEntries(["total",...keys].map(k=>[k,d[k]])) as Counts<T>;
}

function parse(value:unknown,business:string,customer:string,lista:Lista,pagina:number):Data{
 const d=obj(value);
 if(!uuid(business)||!uuid(customer)||d.business_id!==business||d.customer_id!==customer||d.list!==lista||
 !string(d.time_zone)||d.time_zone.length>100||!date(d.server_time)||d.page_size!==10||
 !count(d.total_records)||!count(d.total_pages)||d.total_pages!==Math.max(1,Math.ceil(d.total_records/10))||
 !count(d.page)||d.page!==Math.min(pagina,d.total_pages)||!Array.isArray(d.records)||
 d.records.length!==Math.min(10,Math.max(0,d.total_records-(d.page-1)*10)))throw new Error("Scope");

 const referrals=counts(d.referrals,refStates),rewards=counts(d.rewards,rewardStates);

 if(d.total_records!==(lista==="referidos"?referrals.total:rewards.total))throw new Error("Total");

 let program:Program|null=null;

 if(d.program!==null){
  const p=obj(d.program);
  if(!string(p.name)||!member(["active","paused"] as const,p.state)||!string(p.min_purchase_amount)||!/^\d+(\.\d{1,4})?$/.test(p.min_purchase_amount)||!string(p.currency_code)||!/^[A-Z]{3}$/.test(p.currency_code)||!member(beneficiaries,p.beneficiary)||!member(rewardTypes,p.reward_type)||!string(p.reward_name)||!string(p.reward_terms)||!days(p.claim_days))throw new Error("Program");

  program={
   name:p.name,
   state:p.state,
   min_purchase_amount:p.min_purchase_amount,
   currency_code:p.currency_code,
   beneficiary:p.beneficiary,
   reward_type:p.reward_type,
   reward_name:p.reward_name,
   reward_terms:p.reward_terms,
   claim_days:p.claim_days
  };
 }

 let linkToken:string|null=null;

 if(d.link!==null){
  const l=obj(d.link);
  if(typeof l.is_active!=="boolean"||!date(l.created_at)||(l.token!==null&&(!uuid(l.token)||!l.is_active||program?.state!=="active")))throw new Error("Link");

  if(l.is_active&&uuid(l.token)&&program?.state==="active")linkToken=l.token;
 }

 const ids=new Set<string>();

 const records=d.records.map(raw=>{
  const r=obj(raw);

  if(!uuid(r.id)||ids.has(r.id))throw new Error("Duplicate");

  ids.add(r.id);

  if(lista==="referidos"){
   if(!member(refStates,r.state)||!date(r.attributed_at)||!nullableDate(r.qualified_at)||!nullableDate(r.reversed_at))throw new Error("Referral");

   return {
    id:r.id,
    state:r.state,
    attributed_at:r.attributed_at,
    qualified_at:r.qualified_at,
    reversed_at:r.reversed_at
   } as Referral;
  }

  if(!member(rewardStates,r.state)||!member(["referrer","new_customer"] as const,r.recipient_kind)||!member(rewardTypes,r.reward_type)||!string(r.reward_name)||!string(r.reward_terms)||!string(r.program_name)||!days(r.claim_days)||!date(r.earned_at)||!date(r.expires_at)||!nullableDate(r.requested_at)||!nullableDate(r.redeemed_at))throw new Error("Benefit");

  return {
   id:r.id,
   state:r.state,
   recipient_kind:r.recipient_kind,
   reward_type:r.reward_type,
   reward_name:r.reward_name,
   reward_terms:r.reward_terms,
   claim_days:r.claim_days,
   earned_at:r.earned_at,
   expires_at:r.expires_at,
   requested_at:r.requested_at,
   redeemed_at:r.redeemed_at,
   program_name:r.program_name
  } as Benefit;
 });

 return {
  program,
  linkToken,
  linkExists:d.link!==null,
  time_zone:d.time_zone,
  page:d.page,
  total_pages:d.total_pages,
  referrals,
  rewards,
  records:records as Referral[]|Benefit[]
 };
}

export default function ReferidosPersonales({business,customer,source,idioma,supabase}:Props){

 const t=literals[idioma];

 const [lista,setLista]=useState<Lista>("referidos");
 const [pagina,setPagina]=useState(1);
 const [revision,setRevision]=useState(0);

 const key=[business,customer,source,lista,pagina,revision].join(":");

 const [state,setState]=useState<{
  key:string;
  data?:Data;
  error?:boolean
 }|null>(null);

 const current=state?.key===key?state:null;
 const d=current?.data;
 const st=shareTexts[idioma];
 const pt=provisionTexts[idioma];

 const url=d?.linkToken
  ?"https://fidelizapro.vercel.app/negocio/"+encodeURIComponent(business)+"/registro?ref="+encodeURIComponent(d.linkToken)
  :null;

 const [notice,setNotice]=useState<{
  key:string;
  kind:"copied"|"manual"
 }|null>(null);

 const noticeKind=notice?.key===key?notice.kind:null;

 async function copyLink(){
  if(!url)return;

  try{
   if(!navigator.clipboard?.writeText)throw new Error("Clipboard");

   await navigator.clipboard.writeText(url);

   setNotice({key,kind:"copied"});

  }catch{
   setNotice({key,kind:"manual"});
  }
 }

 async function shareLink(){
  if(!url)return;

  if(typeof navigator.share==="function"){
   try{
    await navigator.share({
     text:st.message,
     url
    });

    return;

   }catch(error){

    if(error instanceof Error&&error.name==="AbortError")return;
   }
  }

  await copyLink();
 }

 function whatsapp(){
  if(!url)return;

  window.open(
   "https://wa.me/?text="+encodeURIComponent(st.message+"\n"+url),
   "_blank",
   "noopener,noreferrer"
  );
 }

 useEffect(()=>{

  let alive=true;

  const controller=new AbortController();

  async function readData():Promise<Data>{

   let raw:unknown;

   if(source==="device"){

    const query=new URLSearchParams({
     seccion:"referidos",
     lista,
     pagina:String(pagina)
    });

    const res=await fetch(
     "/api/cliente/dispositivo/"+encodeURIComponent(business)+"?"+query.toString(),
     {
      cache:"no-store",
      credentials:"same-origin",
      signal:controller.signal
     }
    );

    const payload=await res.json();

    if(!res.ok||payload?.ok!==true)throw new Error("Referrals");

    raw=payload.referidos;

   }else if(source==="email"){

    const result=await supabase.rpc(
     "fp_cliente_referidos_email",
     {
      p_business_id:business,
      p_lista:lista,
      p_pagina:pagina
     }
    );

    if(result.error)throw result.error;

    raw=result.data;

   }else throw new Error("Session");

   return parse(raw,business,customer,lista,pagina);
  }

  void (async()=>{

   try{

    let data=await readData();

    if(!alive)return;

    // Solo genera un enlace si la ficha está autenticada,
    // el programa está activo y todavía no existe un enlace.
    // Los enlaces deshabilitados no se reactivan.

    if(
     lista==="referidos"&&
     data.program?.state==="active"&&
     !data.linkExists&&
     (source==="device"||source==="email")
    ){

     try{

      const res=await fetch(
       "/api/cliente/dispositivo/"+encodeURIComponent(business)+"/enlace-referidos?modo="+source,
       {
        method:"POST",
        credentials:"same-origin",
        cache:"no-store",
        signal:controller.signal,
        headers:{"Content-Type":"application/json"},
        body:"{}"
       }
      );

      const payload=await res.json();

      if(
       !res.ok||
       payload?.ok!==true||
       !["available","inactive_program","inactive_link"].includes(payload.estado)
      ){
       throw new Error("Provision");
      }

      // Se consulta nuevamente la ficha autenticada.
      // No se crean ciclos de solicitudes repetidas.

      if(!alive)return;

      data=await readData();

     }catch{

      // Si la generación falla, se conserva la consulta anterior.
      // El cliente puede volver a intentarlo al pulsar Actualizar.

      if(!alive)return;
     }
    }

    if(alive)setState({key,data});

   }catch{

    if(alive)setState({key,error:true});
   }

  })();

  return()=>{
   alive=false;
   controller.abort();
  };

 },[business,customer,source,lista,pagina,revision,key,supabase]);

 const fmt=(v:number)=>new Intl.NumberFormat(locale[idioma]).format(v);

 const fecha=(v:string)=>{
  try{
   return new Intl.DateTimeFormat(
    locale[idioma],
    {
     dateStyle:"medium",
     timeZone:d?.time_zone??"UTC"
    }
   ).format(new Date(v));
  }catch{
   return v.slice(0,10);
  }
 };

 const money=(v:string,currency:string)=>{
  const n=Number(v);
  try{
   return Number.isFinite(n)&&Math.abs(n)<Number.MAX_SAFE_INTEGER
    ?new Intl.NumberFormat(locale[idioma],{
     style:"currency",
     currency
    }).format(n)
    :v+" "+currency;
  }catch{
   return v+" "+currency;
  }
 };

 const switchTab=(v:Lista)=>{
  setLista(v);
  setPagina(1);
 };

 const stat=(label:string,n:number)=>
  <div key={label} className="fpr-stat">
   <small>{label}</small>
   <strong>{fmt(n)}</strong>
  </div>;

 const p=d?.program;

 return (

 <section className="fpr">

  <style>{CSS}</style>

  <div className="fpr-head">

   <h2>
    <Users size={23}/>
    {t[0]}
   </h2>

   <button
    className="fpr-button"
    type="button"
    aria-label={t[11]}
    onClick={()=>setRevision(v=>v+1)}
   >
    <RefreshCw size={18}/>
   </button>

  </div>

  <div className="fpr-tabs">

   <button
    type="button"
    className="fpr-button"
    aria-pressed={lista==="referidos"}
    onClick={()=>switchTab("referidos")}
   >
    <Users size={17}/>
    {t[0]}
   </button>

   <button
    type="button"
    className="fpr-button"
    aria-pressed={lista==="beneficios"}
    onClick={()=>switchTab("beneficios")}
   >
    <Gift size={17}/>
    {t[1]}
   </button>

  </div>

  {!current?

   <p role="status">{t[12]}</p>

   :current.error?

   <p role="alert">{t[13]}</p>

   :d&&<>

   <div className="fpr-box fpr-grid">

    {lista==="referidos"
     ?[
      stat(t[2],d.referrals.total),
      ...refStates.map((k,i)=>stat(t[i+3],d.referrals[k]))
     ]
     :[
      stat(t[2],d.rewards.total),
      ...rewardStates.map((k,i)=>stat(t[i+6],d.rewards[k]))
     ]
    }

   </div>

   {lista==="referidos"&&<>

    <article className="fpr-box">

     <h3>
      <Gift size={19}/>
      {t[16]}
     </h3>

     {p?<>

      <div className="fpr-head">

       <strong>{p.name}</strong>

       <span className="fpr-status">
        {p.state==="active"?t[17]:t[18]}
       </span>

      </div>

      <dl>

       <dt>{t[20]}</dt>

       <dd>
        {money(p.min_purchase_amount,p.currency_code)}
       </dd>

       <dt>{t[21]}</dt>

       <dd>
        {t[22+beneficiaries.indexOf(p.beneficiary)]}
       </dd>

       <dt>{t[25]}</dt>

       <dd>
        {p.reward_name} · {t[43+rewardTypes.indexOf(p.reward_type)]}
       </dd>

       <dt>{t[27]}</dt>

       <dd>
        {p.claim_days} {t[28]}
       </dd>

      </dl>

      <details>

       <summary>{t[26]}</summary>
       <p>{p.reward_terms}</p>

      </details>

     </>:<p>{t[19]}</p>}

    </article>

    <article className="fpr-box">

     <h3>
      <Link2 size={19}/>
      {t[29]}
     </h3>

     {url?<>

      <p>{t[30]}</p>

      <input
       className="fpr-link"
       aria-label={t[29]}
       value={url}
       readOnly
       onFocus={e=>e.currentTarget.select()}
      />

      <div className="fpr-share">

       <button
        type="button"
        className="fpr-button"
        onClick={()=>void shareLink()}
       >
        <Share2 size={18}/>
        {st.share}
       </button>

       <button
        type="button"
        className="fpr-button"
        onClick={()=>void copyLink()}
       >
        <Copy size={18}/>
        {st.copy}
       </button>

       <button
        type="button"
        className="fpr-button fpr-whatsapp"
        onClick={whatsapp}
       >
        <MessageCircle size={19}/>
        {st.whatsapp}
       </button>

      </div>

      {noticeKind&&

       <small role="status">
        {st[noticeKind]}
       </small>

      }

     </>:<>

      <p>{t[31]}</p>

      {p?.state==="active"&&(
       d.linkExists
        ?<small>{pt.disabled}</small>
        :<small role="status">{pt.retry}</small>
      )}

     </>}

    </article>

   </>}

   {lista==="beneficios"&&
    <p className="fpr-note">{t[42]}</p>
   }

   {d.records.length===0?

    <p className="fpr-box">
     {lista==="referidos"?t[14]:t[15]}
    </p>

    :lista==="referidos"?

    (d.records as Referral[]).map(r=>

     <article className="fpr-box" key={r.id}>

      <div className="fpr-head">

       <h3>
        {r.state==="qualified"
         ?<CheckCircle2 size={20}/>
         :<Clock3 size={20}/>
        }

        {t[3+refStates.indexOf(r.state)]}
       </h3>

      </div>

      <dl>

       <dt>{t[32]}</dt>

       <dd>{fecha(r.attributed_at)}</dd>

       {r.qualified_at&&<>

        <dt>{t[33]}</dt>
        <dd>{fecha(r.qualified_at)}</dd>

       </>}

       {r.reversed_at&&<>

        <dt>{t[34]}</dt>
        <dd>{fecha(r.reversed_at)}</dd>

       </>}

      </dl>

     </article>

    ):

    (d.records as Benefit[]).map(r=>

     <article className="fpr-box" key={r.id}>

      <div className="fpr-head">

       <h3>
        <Gift size={20}/>
        {r.reward_name}
       </h3>

       <span className="fpr-status">
        {t[6+rewardStates.indexOf(r.state)]}
       </span>

      </div>

      <small>
       {r.program_name} · {t[43+rewardTypes.indexOf(r.reward_type)]}
      </small>

      <dl>

       <dt>{t[35]}</dt>
       <dd>{fecha(r.earned_at)}</dd>

       <dt>{t[36]}</dt>
       <dd>{fecha(r.expires_at)}</dd>

       {r.requested_at&&<>

        <dt>{t[37]}</dt>
        <dd>{fecha(r.requested_at)}</dd>

       </>}

       {r.redeemed_at&&<>

        <dt>{t[38]}</dt>
        <dd>{fecha(r.redeemed_at)}</dd>

       </>}

      </dl>

      <details>

       <summary>{t[26]}</summary>

       <p>{r.reward_terms}</p>

      </details>

     </article>

    )
   }

   {d.total_pages>1&&

    <nav className="fpr-head" aria-label={t[41]}>

     <button
      type="button"
      className="fpr-button"
      aria-label={t[39]}
      disabled={d.page<=1}
      onClick={()=>setPagina(d.page-1)}
     >
      <ChevronLeft size={20}/>
     </button>

     <small>
      {t[41]} {fmt(d.page)} / {fmt(d.total_pages)}
     </small>

     <button
      type="button"
      className="fpr-button"
      aria-label={t[40]}
      disabled={d.page>=d.total_pages}
      onClick={()=>setPagina(d.page+1)}
     >
      <ChevronRight size={20}/>
     </button>

    </nav>

   }

  </>}

 </section>

 );
}

const CSS=`
.fpr{display:grid;gap:12px;color:var(--fc-texto);min-width:0;overflow-wrap:anywhere}
.fpr h2,.fpr h3,.fpr p{margin:0}
.fpr h2,.fpr h3{display:flex;align-items:center;gap:8px;min-width:0}
.fpr h2{font-size:1.1rem}
.fpr h3{font-size:1rem}
.fpr h2 svg,.fpr h3 svg{flex-shrink:0;color:var(--fc-acento)}
.fpr-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.fpr-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fpr-button{color:inherit;border:1px solid var(--fc-line);background:var(--fc-card);border-radius:10px;min-height:44px;display:flex;align-items:center;justify-content:center;gap:7px;padding:8px 12px;cursor:pointer;font:inherit}
.fpr-button[aria-pressed=true]{border-color:var(--fc-acento);background:var(--fc-acento);color:var(--fc-acento-text);font-weight:700}
.fpr-button:disabled{opacity:.4;cursor:default}
.fpr-button:focus-visible,.fpr summary:focus-visible{outline:2px solid var(--fc-acento);outline-offset:3px}
.fpr-box{border:1px solid var(--fc-line);border-radius:15px;padding:14px;background:var(--fc-card);display:grid;gap:12px}
.fpr-link{box-sizing:border-box;min-width:0;width:100%;border:1px solid var(--fc-line);background:var(--fc-card);color:inherit;font:inherit;font-size:.85rem;border-radius:9px;padding:11px}
.fpr-link:focus-visible{outline:2px solid var(--fc-acento);outline-offset:2px}
.fpr-share{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:8px}
.fpr-share .fpr-button svg{flex-shrink:0}
.fpr-share .fpr-whatsapp{background:#08783e;color:#fff;border-color:#08783e;font-weight:700;grid-column:1/-1}
.fpr-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.fpr-stat{display:grid;gap:5px;border:1px solid var(--fc-line);border-radius:10px;padding:10px;min-width:0}
.fpr-stat small,.fpr dt,.fpr-note{opacity:.8}
.fpr-stat strong{font-size:1.25rem;font-variant-numeric:tabular-nums}
.fpr-status{border:1px solid var(--fc-line);padding:5px 9px;border-radius:999px;font-size:.78rem;font-weight:600;max-width:100%}
.fpr dl{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:.9rem}
.fpr dd{margin:0;text-align:right;font-weight:600}
.fpr summary{cursor:pointer;font-weight:600}
.fpr details p{margin-top:8px;white-space:pre-wrap}
.fpr [role=alert]{border:1px solid #b45309;border-radius:10px;padding:12px}
@media(min-width:600px){
 .fpr-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
}
`;
