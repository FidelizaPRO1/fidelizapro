"use client";
// FidelizaPRO | NEG-39.4 | app/panel/soporte/page.tsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Headset, Search, MessageSquare, Mail, Paperclip, RefreshCw, ChevronDown, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useIdiomaPanel } from "../EstructuraPanel";
import { obtenerLocale } from "../IdiomasPanel";

const TEXT = {
  "ES": {
    "title": "Centro de ayuda y soporte",
    "intro": "Encuentra una solución o solicita asistencia sin salir de FidelizaPRO.",
    "faqs": "Soluciones frecuentes",
    "search": "Buscar una solución",
    "noFaq": "No encontramos soluciones para esa búsqueda.",
    "select": "Selecciona tu negocio",
    "noBiz": "No hay negocios disponibles para esta cuenta.",
    "load": "Cargando…",
    "err": "No pudimos completar la consulta. Intenta nuevamente.",
    "refresh": "Actualizar",
    "requests": "Mis solicitudes",
    "new": "Crear solicitud",
    "category": "Tipo de consulta",
    "subject": "Asunto",
    "body": "Describe el problema",
    "attach": "Adjuntar captura (opcional)",
    "attachHelp": "JPEG, PNG o WebP, máximo 1 MB.",
    "privacy": "No adjuntes contraseñas, PIN, información de pago ni datos innecesarios de clientes.",
    "send": "Enviar solicitud",
    "sending": "Enviando…",
    "created": "Solicitud registrada",
    "status": "Estado",
    "date": "Fecha",
    "noTickets": "Aún no tienes solicitudes.",
    "prev": "Anterior",
    "next": "Siguiente",
    "history": "Conversación",
    "reply": "Escribe tu respuesta",
    "sendReply": "Enviar respuesta",
    "close": "Volver a mis solicitudes",
    "download": "Descargar captura privada",
    "supportChannel": "Otros canales de soporte",
    "email": "Soporte por correo",
    "whatsapp": "Soporte por WhatsApp",
    "contactPending": "Canal oficial pendiente de configuración.",
    "externalHelp": "Selecciona el motivo. El mensaje se prepara automáticamente y tú decides si enviarlo.",
    "paymentHelp": "Ayuda de facturación en Hotmart",
    "plan": "Membresía",
    "business": "Negocio",
    "ticket": "Solicitud",
    "noPlan": "No disponible",
    "monthly": "Plan mensual",
    "annual": "Plan anual",
    "lifetime": "Licencia vitalicia",
    "received": "Recibida",
    "in_review": "En revisión",
    "waiting": "En espera de respuesta",
    "resolved": "Resuelta",
    "closed": "Cerrada",
    "technical": "Problema técnico",
    "membership": "Membresía",
    "customers": "Clientes y puntos",
    "promotions": "Promociones y recompensas",
    "other": "Otra consulta",
    "you": "Tú / negocio",
    "team": "Equipo FidelizaPRO",
    "unread": "Respuestas nuevas",
    "invalid": "La captura no cumple el formato o tamaño permitido.",
    "limit": "Se alcanzó el límite temporal o de solicitudes abiertas. Consulta las existentes o inténtalo después.",
    "formError": "Completa el asunto y la descripción (mín. 10 caracteres).",
    "hello": "Hola, equipo de FidelizaPRO. Espero que estén muy bien.",
    "msgSubject": "Consulta de soporte FidelizaPRO",
    "thanks": "Muchas gracias por su colaboración.",
    "technicalMsg": "Tengo un inconveniente técnico y quisiera recibir ayuda.",
    "membershipMsg": "Me gustaría aclarar una duda sobre mi membresía.",
    "customersMsg": "Necesito ayuda con clientes, puntos o registros de fidelización.",
    "promotionsMsg": "Quisiera revisar una consulta sobre promociones o recompensas.",
    "otherMsg": "Me gustaría recibir orientación o seguimiento de una solicitud."
  },
  "EN": {
    "title": "Help and support center",
    "intro": "Find a solution or request help without leaving FidelizaPRO.",
    "faqs": "Frequently asked questions",
    "search": "Search for a solution",
    "noFaq": "No matching solutions were found.",
    "select": "Select your business",
    "noBiz": "No businesses are available for this account.",
    "load": "Loading…",
    "err": "We could not complete the request. Please try again.",
    "refresh": "Refresh",
    "requests": "My requests",
    "new": "Create request",
    "category": "Request type",
    "subject": "Subject",
    "body": "Describe the issue",
    "attach": "Attach screenshot (optional)",
    "attachHelp": "JPEG, PNG or WebP, up to 1 MB.",
    "privacy": "Do not attach passwords, PINs, payment details or unnecessary customer data.",
    "send": "Send request",
    "sending": "Sending…",
    "created": "Request registered",
    "status": "Status",
    "date": "Date",
    "noTickets": "You do not have any requests yet.",
    "prev": "Previous",
    "next": "Next",
    "history": "Conversation",
    "reply": "Write your reply",
    "sendReply": "Send reply",
    "close": "Back to my requests",
    "download": "Download private screenshot",
    "supportChannel": "Other support channels",
    "email": "Email support",
    "whatsapp": "WhatsApp support",
    "contactPending": "Official channel not configured yet.",
    "externalHelp": "Select the reason. The message is prepared automatically and you decide whether to send it.",
    "paymentHelp": "Hotmart billing help",
    "plan": "Membership",
    "business": "Business",
    "ticket": "Request",
    "noPlan": "Unavailable",
    "monthly": "Monthly plan",
    "annual": "Annual plan",
    "lifetime": "Lifetime license",
    "received": "Received",
    "in_review": "In review",
    "waiting": "Waiting for reply",
    "resolved": "Resolved",
    "closed": "Closed",
    "technical": "Technical issue",
    "membership": "Membership",
    "customers": "Customers and points",
    "promotions": "Promotions and rewards",
    "other": "Other question",
    "you": "You / business",
    "team": "FidelizaPRO team",
    "unread": "New replies",
    "invalid": "The screenshot does not meet the format or size requirements.",
    "limit": "The temporary or open-request limit was reached. Check existing requests or try again later.",
    "formError": "Complete the subject and description (min. 10 characters).",
    "hello": "Hello FidelizaPRO team. Hope you are doing well.",
    "msgSubject": "FidelizaPRO support request",
    "thanks": "Thank you for your help.",
    "technicalMsg": "I have a technical issue and would appreciate your help.",
    "membershipMsg": "I would like to ask about my membership.",
    "customersMsg": "I need help with customers, points or loyalty records.",
    "promotionsMsg": "I have a question about promotions or rewards.",
    "otherMsg": "I would like guidance or a follow-up on a request."
  },
  "PT": {
    "title": "Central de ajuda e suporte",
    "intro": "Encontre uma solução ou solicite ajuda sem sair do FidelizaPRO.",
    "faqs": "Perguntas frequentes",
    "search": "Buscar uma solução",
    "noFaq": "Nenhuma solução correspondente.",
    "select": "Selecione seu negócio",
    "noBiz": "Nenhum negócio disponível nesta conta.",
    "load": "Carregando…",
    "err": "Não foi possível concluir a consulta. Tente novamente.",
    "refresh": "Atualizar",
    "requests": "Minhas solicitações",
    "new": "Criar solicitação",
    "category": "Tipo de consulta",
    "subject": "Assunto",
    "body": "Descreva o problema",
    "attach": "Anexar captura (opcional)",
    "attachHelp": "JPEG, PNG ou WebP, até 1 MB.",
    "privacy": "Não anexe senhas, PINs, dados de pagamento ou dados desnecessários de clientes.",
    "send": "Enviar solicitação",
    "sending": "Enviando…",
    "created": "Solicitação registrada",
    "status": "Estado",
    "date": "Data",
    "noTickets": "Você ainda não tem solicitações.",
    "prev": "Anterior",
    "next": "Próxima",
    "history": "Conversa",
    "reply": "Escreva sua resposta",
    "sendReply": "Enviar resposta",
    "close": "Voltar às solicitações",
    "download": "Baixar captura privada",
    "supportChannel": "Outros canais de suporte",
    "email": "Suporte por e-mail",
    "whatsapp": "Suporte por WhatsApp",
    "contactPending": "Canal oficial ainda não configurado.",
    "externalHelp": "Selecione o motivo. A mensagem é preparada automaticamente e você decide se quer enviá-la.",
    "paymentHelp": "Ajuda de cobrança na Hotmart",
    "plan": "Assinatura",
    "business": "Negócio",
    "ticket": "Solicitação",
    "noPlan": "Indisponível",
    "monthly": "Plano mensal",
    "annual": "Plano anual",
    "lifetime": "Licença vitalícia",
    "received": "Recebida",
    "in_review": "Em análise",
    "waiting": "Aguardando resposta",
    "resolved": "Resolvida",
    "closed": "Encerrada",
    "technical": "Problema técnico",
    "membership": "Assinatura",
    "customers": "Clientes e pontos",
    "promotions": "Promoções e recompensas",
    "other": "Outra consulta",
    "you": "Você / negócio",
    "team": "Equipe FidelizaPRO",
    "unread": "Novas respostas",
    "invalid": "A captura não atende ao formato ou tamanho permitido.",
    "limit": "Limite temporário ou de solicitações abertas atingido. Consulte as existentes ou tente mais tarde.",
    "formError": "Preencha assunto e descrição (mín. 10 caracteres).",
    "hello": "Olá, equipe FidelizaPRO. Espero que estejam bem.",
    "msgSubject": "Consulta de suporte FidelizaPRO",
    "thanks": "Muito obrigado pela ajuda.",
    "technicalMsg": "Tenho um problema técnico e gostaria de ajuda.",
    "membershipMsg": "Gostaria de esclarecer uma dúvida sobre minha assinatura.",
    "customersMsg": "Preciso de ajuda com clientes, pontos ou registros de fidelidade.",
    "promotionsMsg": "Tenho uma dúvida sobre promoções ou recompensas.",
    "otherMsg": "Gostaria de orientação ou acompanhamento de uma solicitação."
  },
  "FR": {
    "title": "Centre d’aide et d’assistance",
    "intro": "Trouvez une solution ou demandez de l’aide sans quitter FidelizaPRO.",
    "faqs": "Questions fréquentes",
    "search": "Rechercher une solution",
    "noFaq": "Aucune solution correspondante.",
    "select": "Sélectionnez votre commerce",
    "noBiz": "Aucun commerce disponible pour ce compte.",
    "load": "Chargement…",
    "err": "Impossible de terminer la demande. Réessayez.",
    "refresh": "Actualiser",
    "requests": "Mes demandes",
    "new": "Créer une demande",
    "category": "Type de demande",
    "subject": "Objet",
    "body": "Décrivez le problème",
    "attach": "Joindre une capture (facultatif)",
    "attachHelp": "JPEG, PNG ou WebP, 1 Mo maximum.",
    "privacy": "Ne joignez pas de mots de passe, PIN, données de paiement ou données clients inutiles.",
    "send": "Envoyer la demande",
    "sending": "Envoi…",
    "created": "Demande enregistrée",
    "status": "Statut",
    "date": "Date",
    "noTickets": "Vous n’avez pas encore de demandes.",
    "prev": "Précédent",
    "next": "Suivant",
    "history": "Conversation",
    "reply": "Écrivez votre réponse",
    "sendReply": "Envoyer la réponse",
    "close": "Retour à mes demandes",
    "download": "Télécharger la capture privée",
    "supportChannel": "Autres canaux d’assistance",
    "email": "Assistance par e-mail",
    "whatsapp": "Assistance par WhatsApp",
    "contactPending": "Canal officiel pas encore configuré.",
    "externalHelp": "Choisissez le motif. Le message est préparé automatiquement et vous décidez de l’envoyer.",
    "paymentHelp": "Aide à la facturation Hotmart",
    "plan": "Abonnement",
    "business": "Commerce",
    "ticket": "Demande",
    "noPlan": "Indisponible",
    "monthly": "Offre mensuelle",
    "annual": "Offre annuelle",
    "lifetime": "Licence à vie",
    "received": "Reçue",
    "in_review": "En cours d’examen",
    "waiting": "En attente de réponse",
    "resolved": "Résolue",
    "closed": "Clôturée",
    "technical": "Problème technique",
    "membership": "Abonnement",
    "customers": "Clients et points",
    "promotions": "Promotions et récompenses",
    "other": "Autre question",
    "you": "Vous / commerce",
    "team": "Équipe FidelizaPRO",
    "unread": "Nouvelles réponses",
    "invalid": "Le format ou la taille de la capture est incorrect.",
    "limit": "Limite temporaire ou de demandes ouvertes atteinte. Consultez vos demandes ou réessayez plus tard.",
    "formError": "Renseignez l’objet et la description (10 caractères min.).",
    "hello": "Bonjour, équipe FidelizaPRO. J’espère que vous allez bien.",
    "msgSubject": "Demande d’assistance FidelizaPRO",
    "thanks": "Merci beaucoup pour votre aide.",
    "technicalMsg": "Je rencontre un problème technique et souhaiterais de l’aide.",
    "membershipMsg": "Je voudrais poser une question sur mon abonnement.",
    "customersMsg": "J’ai besoin d’aide concernant les clients, points ou la fidélité.",
    "promotionsMsg": "J’ai une question concernant les promotions ou récompenses.",
    "otherMsg": "Je souhaite obtenir des conseils ou suivre une demande."
  },
  "IT": {
    "title": "Centro assistenza e supporto",
    "intro": "Trova una soluzione o chiedi aiuto senza uscire da FidelizaPRO.",
    "faqs": "Domande frequenti",
    "search": "Cerca una soluzione",
    "noFaq": "Nessuna soluzione corrispondente.",
    "select": "Seleziona la tua attività",
    "noBiz": "Nessuna attività disponibile per questo account.",
    "load": "Caricamento…",
    "err": "Impossibile completare la richiesta. Riprova.",
    "refresh": "Aggiorna",
    "requests": "Le mie richieste",
    "new": "Crea richiesta",
    "category": "Tipo di richiesta",
    "subject": "Oggetto",
    "body": "Descrivi il problema",
    "attach": "Allega schermata (facoltativo)",
    "attachHelp": "JPEG, PNG o WebP, massimo 1 MB.",
    "privacy": "Non allegare password, PIN, dati di pagamento o dati clienti non necessari.",
    "send": "Invia richiesta",
    "sending": "Invio…",
    "created": "Richiesta registrata",
    "status": "Stato",
    "date": "Data",
    "noTickets": "Non hai ancora richieste.",
    "prev": "Precedente",
    "next": "Successiva",
    "history": "Conversazione",
    "reply": "Scrivi la tua risposta",
    "sendReply": "Invia risposta",
    "close": "Torna alle richieste",
    "download": "Scarica schermata privata",
    "supportChannel": "Altri canali di assistenza",
    "email": "Assistenza via email",
    "whatsapp": "Assistenza via WhatsApp",
    "contactPending": "Canale ufficiale non ancora configurato.",
    "externalHelp": "Seleziona il motivo. Il messaggio è preparato automaticamente e decidi tu se inviarlo.",
    "paymentHelp": "Assistenza fatturazione Hotmart",
    "plan": "Abbonamento",
    "business": "Attività",
    "ticket": "Richiesta",
    "noPlan": "Non disponibile",
    "monthly": "Piano mensile",
    "annual": "Piano annuale",
    "lifetime": "Licenza a vita",
    "received": "Ricevuta",
    "in_review": "In revisione",
    "waiting": "In attesa di risposta",
    "resolved": "Risolta",
    "closed": "Chiusa",
    "technical": "Problema tecnico",
    "membership": "Abbonamento",
    "customers": "Clienti e punti",
    "promotions": "Promozioni e premi",
    "other": "Altra domanda",
    "you": "Tu / attività",
    "team": "Team FidelizaPRO",
    "unread": "Nuove risposte",
    "invalid": "Formato o dimensioni della schermata non validi.",
    "limit": "Limite temporaneo o di richieste aperte raggiunto. Controlla quelle esistenti o riprova più tardi.",
    "formError": "Compila oggetto e descrizione (min. 10 caratteri).",
    "hello": "Ciao team FidelizaPRO. Spero stiate bene.",
    "msgSubject": "Richiesta assistenza FidelizaPRO",
    "thanks": "Grazie mille per l’aiuto.",
    "technicalMsg": "Ho un problema tecnico e vorrei assistenza.",
    "membershipMsg": "Vorrei chiarire un dubbio sul mio abbonamento.",
    "customersMsg": "Ho bisogno di aiuto con clienti, punti o registrazioni fedeltà.",
    "promotionsMsg": "Ho una domanda su promozioni o premi.",
    "otherMsg": "Vorrei assistenza o seguire una richiesta."
  }
} as const;
type Lang=keyof typeof TEXT;
type T=(typeof TEXT)[Lang];
type Business={id:string;name:string;plan:string};
type Faq=Partial<Record<Lang,{question:string;answer:string}>>;
type Context={businesses:Business[];faq:Faq[];contact:{email?:string|null;whatsapp?:string|null}};
const CATEGORIES=["technical","membership","customers","promotions","other"] as const;
const MSG={technical:"technicalMsg",membership:"membershipMsg",customers:"customersMsg",promotions:"promotionsMsg",other:"otherMsg"} as const;
type Category=(typeof CATEGORIES)[number];
type Status="received"|"in_review"|"waiting"|"resolved"|"closed";
type Ticket={id:string;number:string;subject:string;category:Category;status:Status;created_at:string;updated_at:string;unread_business?:boolean};
type Detail={ticket:Ticket;messages:{id:string;author_kind:"business"|"support";body:string;created_at:string}[];attachment:boolean};
type Supa=ReturnType<typeof createClient>;
const MIME=["image/jpeg","image/png","image/webp"];
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const safeEmail=(v:unknown):v is string=>typeof v==="string"&&v.length<=254&&/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/.test(v);
const safePhone=(v:unknown):v is string=>typeof v==="string"&&/^[1-9][0-9]{7,14}$/.test(v);
const toBase64=(file:File)=>new Promise<string>((resolve,reject)=>{
  const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{
    if(typeof reader.result!=="string"||!reader.result.includes(","))return reject(new Error("file"));
    resolve(reader.result.slice(reader.result.indexOf(",")+1));
  };reader.readAsDataURL(file);
});
const clearText=(s:string)=>s.replace(/[\r\n*~_\x60]/g," ").slice(0,180);
const errorText=(e:unknown,t:T)=>{
 const c=(e as {code?:string}|null)?.code;
 return c==="54000"?t.limit:c==="22023"||c==="22P02"?t.formError:t.err;
};

// NEG-39.4: destinos internos de Academia y del Centro de ayuda.
type SupportAnchor = "" | "preguntas-frecuentes" | "solicitar-soporte";
function normalizeFaq(value:string){
 return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase().trim();
}
export default function SoportePage(){
 const idioma=useIdiomaPanel() as Lang,t=TEXT[idioma]??TEXT.ES;
 const supa=useMemo(()=>createClient(),[]);
 const [context,setContext]=useState<Context|null>(null),[id,setId]=useState(""),[error,setError]=useState(false);
 const [revision,setRevision]=useState(0),[search,setSearch]=useState("");
 const [destination,setDestination]=useState<{anchor:SupportAnchor;version:number}>({anchor:"",version:0});
 const lastNavigation=useRef(-1);
 useEffect(()=>{
  const read=()=>{
   const hash=window.location.hash.slice(1);
   const anchor:SupportAnchor=hash==="preguntas-frecuentes"||hash==="solicitar-soporte"?hash:"";
   setDestination(old=>({anchor,version:old.version+1}));
   if(anchor==="preguntas-frecuentes")setSearch("");
  };
  read();
  window.addEventListener("hashchange",read);
  return()=>window.removeEventListener("hashchange",read);
 },[]);
 useEffect(()=>{
  if(!context||!destination.anchor||lastNavigation.current===destination.version)return;
  const target=document.getElementById(destination.anchor);
  if(!target)return;
  lastNavigation.current=destination.version;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:"start",behavior:"auto"});
 },[context,destination]);
 useEffect(()=>{
  let active=true;
  void (async()=>{
   try{
    const {data,error}=await supa.rpc("fp_support_context");
    if(error||!data||!Array.isArray(data.businesses)||!Array.isArray(data.faq))throw error??new Error("context");
    if(!active)return;
    const ctx=data as Context;
    ctx.businesses=ctx.businesses.filter(b=>UUID.test(b.id)&&typeof b.name==="string");
    const requested=new URLSearchParams(window.location.search).get("negocio");
    setContext(ctx);setError(false);
    setId(old=>ctx.businesses.some(b=>b.id===old)?old:ctx.businesses.some(b=>b.id===requested)?requested!:ctx.businesses.length===1?ctx.businesses[0].id:"");
   }catch{if(active){setError(true);setContext(null);}}
  })();
  return()=>{active=false;};
 },[supa,revision]);
 const business=context?.businesses.find(b=>b.id===id);
 const faqs=(context?.faq??[]).map(f=>f[idioma]??f.ES).filter((f):f is {question:string;answer:string}=>!!f&&typeof f.question==="string"&&typeof f.answer==="string")
  .filter(f=>normalizeFaq(f.question+" "+f.answer).includes(normalizeFaq(search)));
 return <section className="fps" aria-labelledby="fps-title"><style>{CSS}</style>
   <header className="fps-top"><div><h1 id="fps-title"><Headset size={28}/>{t.title}</h1><p>{t.intro}</p></div><button type="button" onClick={()=>setRevision(x=>x+1)}><RefreshCw size={17}/>{t.refresh}</button></header>
   {!context?<div className="fps-card" role={error?"alert":"status"}>{error?t.err:t.load}</div>:<>
     <section id="preguntas-frecuentes" tabIndex={-1} className="fps-card fps-anchor"><h2>{t.faqs}</h2><label className="fps-search"><Search size={19}/><input aria-label={t.search} value={search} onChange={e=>setSearch(e.target.value)} placeholder={t.search}/></label>
       {faqs.length?faqs.map((f,i)=><details key={i+f.question} className="fps-faq"><summary>{f.question}<ChevronDown size={17}/></summary><p>{f.answer}</p></details>):<p>{t.noFaq}</p>}
     </section>
     <section id="solicitar-soporte" tabIndex={-1} aria-label={t.requests} className="fps-support-target fps-anchor">
     {context.businesses.length>1&&<section className="fps-card"><label>{t.select}<select value={id} onChange={e=>setId(e.target.value)}><option value="">{t.select}</option>{context.businesses.map(b=><option value={b.id} key={b.id}>{b.name}</option>)}</select></label></section>}
     {business?<BusinessSupport key={business.id} business={business} supa={supa} t={t} idioma={idioma} revision={revision} contact={context.contact??{}} openRequest={destination.anchor==="solicitar-soporte"} navigationVersion={destination.version}/>:<div className="fps-card">{context.businesses.length?t.select:t.noBiz}</div>}
     </section>
   </>}
 </section>;
}
function BusinessSupport({business,supa,t,idioma,revision,contact,openRequest,navigationVersion}:{business:Business;supa:Supa;t:T;idioma:Lang;revision:number;contact:Context["contact"];openRequest:boolean;navigationVersion:number}){
 const [tickets,setTickets]=useState<Ticket[]>([]),[total,setTotal]=useState(0),[offset,setOffset]=useState(0),[unread,setUnread]=useState(0),[loading,setLoading]=useState(true),[listError,setListError]=useState(false);
 const [showForm,setShowForm]=useState(openRequest),[category,setCategory]=useState<Category>("technical"),[subject,setSubject]=useState(""),[body,setBody]=useState(""),[file,setFile]=useState<File|null>(null);
 const [detail,setDetail]=useState<Detail|null>(null),[reply,setReply]=useState(""),[notice,setNotice]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[channelCategory,setChannelCategory]=useState<Category>("technical");
 const request=useRef<string|null>(null),lock=useRef(false),seq=useRef(0),alive=useRef(true);
 useEffect(()=>{
  if(openRequest&&!lock.current){setShowForm(true);setDetail(null);}
 },[openRequest,navigationVersion]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;seq.current++;};},[]);
 const loadList=useCallback(async()=>{
  const n=++seq.current;
  try{
   const {data,error}=await supa.rpc("fp_support_list",{p_business:business.id,p_offset:offset});
   if(error||!Array.isArray(data?.tickets))throw error??new Error("list");
   if(!alive.current||seq.current!==n)return;
   setTickets(data.tickets);setTotal(Number(data.total)||0);setUnread(Number(data.unread)||0);setListError(false);
  }catch{if(alive.current&&seq.current===n)setListError(true);}
  finally{if(alive.current&&seq.current===n)setLoading(false);}
 },[supa,business.id,offset]);
 useEffect(()=>{
  void loadList();
  const refresh=()=>{if(document.visibilityState==="visible")void loadList();};
  const timer=window.setInterval(refresh,45000);
  document.addEventListener("visibilitychange",refresh);
  return()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh);seq.current++;};
 },[loadList,revision]);
 const date=(s:string)=>{try{return new Intl.DateTimeFormat(obtenerLocale(idioma),{dateStyle:"medium",timeStyle:"short"}).format(new Date(s));}catch{return "—";}};
 const start=()=>{if(lock.current)return false;lock.current=true;setBusy(true);setError("");setNotice("");return true;};
 const end=()=>{lock.current=false;if(alive.current)setBusy(false);};
 const read=async(id:string)=>{
  const {data,error}=await supa.rpc("fp_support_detail",{p_business:business.id,p_ticket:id});
  if(error||!data?.ticket||!Array.isArray(data.messages))throw error??new Error("detail");
  if(alive.current)setDetail(data as Detail);
 };
 const openTicket=async(id:string)=>{if(!start())return;try{await read(id);setReply("");await loadList();}catch(e){if(alive.current)setError(errorText(e,t));}finally{end();}};
 async function submit(e:FormEvent){
  e.preventDefault();if(!start())return;
  try{
   if(subject.trim().length<3||body.trim().length<10){setError(t.formError);return;}
   if(file&&(!MIME.includes(file.type)||file.size>1048576||file.size<12)){setError(t.invalid);return;}
   // Una misma solicitud conserva el identificador hasta la confirmacion real del servidor.
   const token=request.current??crypto.randomUUID();request.current=token;
   const encoded=file?await toBase64(file):null;
   const {data,error}=await supa.rpc("fp_support_create",{p_business:business.id,p_request:token,p_category:category,p_subject:subject.trim(),p_body:body.trim(),p_mime:file?.type??null,p_base64:encoded});
   if(error||!data?.id||typeof data.number!=="string")throw error??new Error("create");
   if(!alive.current)return;
   request.current=null;setSubject("");setBody("");setFile(null);setShowForm(false);setNotice(t.created+" · #"+data.number);
   setChannelCategory(category);setOffset(0);
   if(offset===0)await loadList();
  }catch(e){if(alive.current)setError(errorText(e,t));}finally{end();}
 }
 async function sendReply(e:FormEvent){
  e.preventDefault();if(!detail||!reply.trim()||!start())return;
  try{
   const {data,error}=await supa.rpc("fp_support_reply",{p_business:business.id,p_ticket:detail.ticket.id,p_body:reply.trim()});
   if(error||data!==true)throw error??new Error("reply");
   if(!alive.current)return;
   setReply("");await read(detail.ticket.id);await loadList();
  }catch(e){if(alive.current)setError(errorText(e,t));}finally{end();}
 }
 async function download(){
  if(!detail||!start())return;
  try{
   const {data,error}=await supa.rpc("fp_support_attachment",{p_business:business.id,p_ticket:detail.ticket.id});
   if(error||!data||!MIME.includes(data.mime)||typeof data.base64!=="string"||data.base64.length>1500000)throw error??new Error("attachment");
   if(!alive.current)return;
   const binary=atob(data.base64),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
   const url=URL.createObjectURL(new Blob([bytes],{type:data.mime}));
   const a=document.createElement("a");a.href=url;a.download="FidelizaPRO-"+detail.ticket.number+"."+ (data.mime==="image/jpeg"?"jpg":data.mime==="image/png"?"png":"webp");
   document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),10000);
  }catch(e){if(alive.current)setError(errorText(e,t));}finally{end();}
 }
 const plan=business.plan==="monthly"?t.monthly:business.plan==="annual"?t.annual:business.plan==="lifetime"?t.lifetime:t.noPlan;
 // No incluye telefonos de clientes, correo del usuario, PIN ni descripcion privada.
 const message=[t.hello,"",t[MSG[channelCategory]],"", "*"+t.business+":* "+clearText(business.name),"*"+t.plan+":* "+plan,"*"+t.category+":* "+t[channelCategory],...(detail?["*"+t.ticket+":* #"+detail.ticket.number]:[]),"",t.thanks].join("\n");
 const email=safeEmail(contact.email)? "mailto:"+contact.email+"?subject="+encodeURIComponent(t.msgSubject)+"&body="+encodeURIComponent(message.replace(/\*/g,"")):null;
 const whatsapp=safePhone(contact.whatsapp)?"https://wa.me/"+contact.whatsapp+"?text="+encodeURIComponent(message):null;
 const editAllowed=detail&&detail.ticket.status!=="resolved"&&detail.ticket.status!=="closed";
 return <>
   <section className="fps-card"><div className="fps-top"><h2><MessageSquare size={23}/>{t.requests}</h2><button className="fps-primary" type="button" disabled={busy} onClick={()=>{setShowForm(v=>!v);setDetail(null);setError("");setNotice("");}}>{showForm?t.close:t.new}</button></div>
   <div className="fps-business"><strong>{business.name}</strong><small>{plan}</small>{unread>0&&<span className="fps-badge">{t.unread}: {unread}</span>}</div>
   {error&&<div role="alert" className="fps-error">{error}</div>}{notice&&<div role="status" className="fps-ok">{notice}</div>}
   {showForm?<form onSubmit={submit} className="fps-form">
    <label>{t.category}<select value={category} onChange={e=>setCategory(e.target.value as Category)} disabled={busy}>{CATEGORIES.map(c=><option key={c} value={c}>{t[c]}</option>)}</select></label>
    <label>{t.subject}<input value={subject} onChange={e=>setSubject(e.target.value)} required minLength={3} maxLength={120} disabled={busy}/></label>
    <label>{t.body}<textarea value={body} onChange={e=>setBody(e.target.value)} rows={5} minLength={10} maxLength={3000} disabled={busy} required/></label><small className="fps-count">{body.length}/3000</small>
    <label><span><Paperclip size={16}/> {t.attach}</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const f=e.target.files?.[0]??null;if(f&&(!MIME.includes(f.type)||f.size>1048576||f.size<12)){setError(t.invalid);e.target.value="";setFile(null);}else{setError("");setFile(f);}}}/></label>
    {file&&<small>{file.name}</small>}<small>{t.attachHelp}</small><small>{t.privacy}</small>
    <button type="submit" className="fps-primary" disabled={busy}>{busy?t.sending:t.send}</button>
   </form>:detail?<div className="fps-form">
     <div className="fps-top"><button type="button" disabled={busy} onClick={()=>{setDetail(null);setReply("");setError("");}}>{t.close}</button><button type="button" disabled={busy} onClick={()=>void (async()=>{if(!start())return;try{await read(detail.ticket.id);await loadList();}catch(e){if(alive.current)setError(errorText(e,t));}finally{end();}})()}><RefreshCw size={16}/>{t.refresh}</button></div>
     <div className="fps-top"><strong>#{detail.ticket.number} · {detail.ticket.subject}</strong><span className="fps-status" data-status={detail.ticket.status}>{t[detail.ticket.status]}</span></div>
     <small>{t.date}: {date(detail.ticket.created_at)}</small>
     <h3>{t.history}</h3>
     {detail.messages.map(m=><article key={m.id} className="fps-message" data-author={m.author_kind}><strong>{m.author_kind==="support"?t.team:t.you}</strong><small>{date(m.created_at)}</small><p>{m.body}</p></article>)}
     {detail.attachment&&<button type="button" disabled={busy} onClick={download}><Paperclip size={17}/>{t.download}</button>}
     {editAllowed&&<form className="fps-form" onSubmit={sendReply}><label>{t.reply}<textarea rows={3} value={reply} onChange={e=>setReply(e.target.value)} maxLength={3000} disabled={busy} required/></label><button className="fps-primary" disabled={busy||!reply.trim()} type="submit">{t.sendReply}</button></form>}
   </div>:<>
     {loading?<p role="status">{t.load}</p>:listError?<p role="alert">{t.err}</p>:tickets.length===0?<p>{t.noTickets}</p>:tickets.map(x=><button key={x.id} type="button" className="fps-ticket" disabled={busy} onClick={()=>void openTicket(x.id)}><div><strong>#{x.number} · {x.subject}</strong><small>{date(x.updated_at)} · {t[x.category]}{x.unread_business?" · "+t.unread:""}</small></div><span className="fps-status" data-status={x.status}>{t[x.status]}</span></button>)}
     {total>30&&<div className="fps-top"><button type="button" disabled={busy||offset===0} onClick={()=>{setLoading(true);setOffset(n=>Math.max(0,n-30));}}>{t.prev}</button><small>{Math.floor(offset/30)+1}/{Math.ceil(total/30)}</small><button type="button" disabled={busy||offset+30>=total} onClick={()=>{setLoading(true);setOffset(n=>n+30);}}>{t.next}</button></div>}
   </>}
   </section>
   <section className="fps-card"><h2>{t.supportChannel}</h2><p>{t.externalHelp}</p>
    <label>{t.category}<select value={channelCategory} onChange={e=>setChannelCategory(e.target.value as Category)}>{CATEGORIES.map(c=><option key={c} value={c}>{t[c]}</option>)}</select></label>
    {email?<a className="fps-link" href={email}><Mail size={21} color="#2563EB"/>{t.email}<ExternalLink size={15}/></a>:<div className="fps-channel"><Mail size={21}/><div><strong>{t.email}</strong><small>{t.contactPending}</small></div></div>}
    {whatsapp?<a className="fps-link fps-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageSquare size={21}/>{t.whatsapp}<ExternalLink size={15}/></a>:<div className="fps-channel"><MessageSquare size={21}/><div><strong>{t.whatsapp}</strong><small>{t.contactPending}</small></div></div>}
    {(business.plan==="monthly"||business.plan==="annual")&&<a className="fps-link" href="https://help.hotmart.com/es/" target="_blank" rel="noopener noreferrer">{t.paymentHelp}<ExternalLink size={15}/></a>}
   </section>
 </>;
}
const CSS=`
.fps-anchor{scroll-margin-top:110px}.fps-anchor:focus{outline:none}.fps-support-target{display:grid;gap:16px;min-width:0}

.fps{color:var(--fp-text,#F8FAFC);max-width:1000px;margin:0 auto;padding:20px clamp(12px,3vw,24px) 36px;display:grid;gap:16px;overflow-wrap:anywhere}.fps *{box-sizing:border-box}.fps h1,.fps h2,.fps h3,.fps p{margin:0}.fps h1{font-size:clamp(22px,4vw,29px)}.fps h2{font-size:19px}.fps h3{font-size:16px}.fps h1,.fps h2,.fps label span{display:flex;align-items:center;gap:8px}.fps h1 svg,.fps h2 svg{color:#14B8A6;flex-shrink:0}.fps p,.fps small{line-height:1.5;font-size:13px}.fps small{opacity:.8}.fps-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.fps-card{min-width:0;background:var(--fp-surface,#1E293B);border:1px solid var(--fp-border,#334155);border-radius:16px;padding:16px;display:grid;gap:12px}.fps input,.fps select,.fps textarea{width:100%;min-width:0;background:var(--fp-background,#111827);color:var(--fp-text,#F8FAFC);border:1px solid var(--fp-border,#334155);border-radius:10px;padding:11px 12px;font:inherit;font-size:14px}.fps textarea{resize:vertical}.fps label{display:grid;gap:6px;font-size:13px;font-weight:650}.fps .fps-search{display:flex;align-items:center;gap:8px}.fps-search input{flex:1}.fps button,.fps-link{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid var(--fp-border,#334155);background:var(--fp-surface,#1E293B);color:inherit;border-radius:10px;padding:11px 13px;min-height:44px;cursor:pointer;text-decoration:none;font:inherit;font-size:13px;font-weight:650}.fps button:disabled{opacity:.55;cursor:default}.fps button.fps-primary{background:#0F766E;border-color:#0F766E;color:#fff}.fps button svg,.fps-link svg{flex-shrink:0}.fps :is(a,button,input,select,textarea,summary):focus-visible{outline:3px solid #14B8A6;outline-offset:2px}.fps-faq{border:1px solid var(--fp-border,#334155);border-radius:10px;padding:11px}.fps-faq summary{display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;font-size:14px;font-weight:650;list-style:none}.fps-faq summary::-webkit-details-marker{display:none}.fps-faq summary svg{flex-shrink:0}.fps-faq[open] summary svg{transform:rotate(180deg)}.fps-faq p{margin-top:8px}.fps-business{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.fps-badge,.fps-ok{background:#D1FAE5;color:#065F46;border-radius:9px;padding:8px;font-size:13px}.fps-error{background:#FEE2E2;color:#991B1B;padding:10px;border-radius:9px}.fps-form{display:grid;gap:10px}.fps-count{text-align:right}.fps button.fps-ticket{text-align:left;justify-content:space-between;align-items:start;gap:10px}.fps-ticket small,.fps-channel small,.fps-message small{display:block}.fps-status{font-size:12px;border-radius:999px;padding:5px 8px;background:#DBEAFE;color:#1E40AF;text-align:center}.fps-status[data-status="waiting"]{background:#FEF3C7;color:#92400E}.fps-status[data-status="resolved"]{background:#D1FAE5;color:#065F46}.fps-status[data-status="closed"]{background:#E2E8F0;color:#334155}.fps-message{border:1px solid var(--fp-border,#334155);border-radius:12px;padding:12px;display:grid;gap:5px;white-space:pre-wrap}.fps-message[data-author="support"]{border-left:3px solid #14B8A6}.fps-link{justify-content:flex-start}.fps-link svg:last-child{margin-left:auto}.fps-whatsapp{background:#15803D;color:white}.fps-channel{display:flex;align-items:center;gap:10px;border:1px solid var(--fp-border,#334155);border-radius:10px;padding:12px}.fps-channel svg{flex-shrink:0}@media(max-width:480px){.fps-card{padding:13px}.fps button.fps-ticket{flex-wrap:wrap}}
`;
