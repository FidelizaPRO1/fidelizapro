"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { normalizarTelefono } from "@/lib/telefonia";
import { useIdiomaPanel } from "../../EstructuraPanel";
import { Users, Clock, MessageCircle, CheckCircle, Settings, History, Search,
  RefreshCw, ShieldCheck, AlertCircle, ChevronLeft, ChevronRight, X, Save, Eye } from "lucide-react";

export type ContextoInactivos = {
  businessId:string; userId:string; businessName:string; timeZone:string;
};
type Props = { contexto:ContextoInactivos|null; estado:"ok"|"acceso"|"error" };
type Config = { business_id:string; business_name:string; version:number; inactivity_days:number;
  cooldown_days:number; offer_text:string; templates:string[] };
type Filter = "inactive"|"pending"|"follow"|"critical"|"returned"|"never"|"all";
type ContactFilter = "all"|"allowed"|"blocked"|"opened";
type AttemptStatus = "opening_requested"|"sent_declared"|"not_sent";
type ContactStatus = "pending"|"follow"|"no_authorization"|"no_phone"|"not_applicable";
type Customer = { customer_id:string; full_name:string; last_purchase_at:string|null;
  days_inactive:number|null; is_inactive:boolean; is_reactivated:boolean;
  last_reactivated_at:string|null; authorized:boolean; phone_available:boolean;
  attempt_id:string|null; attempt_status:AttemptStatus|null; last_attempt_at:string|null;
  cooldown_until:string|null; segment:"inactive"|"active"|"never"|"reactivated"; contact_status:ContactStatus };
type Attempt = { id:string; customer_id:string; full_name:string; status:AttemptStatus;
  requested_at:string; resolved_at:string|null; message:string; template_number:number };
type Page<T> = { total:number; page:number; pages:number; page_size:number; items:T[] };
type Overview = Page<Customer> & { business_id:string; summary:{
  total_customers:number; inactive:number; pending:number; follow:number; reactivated:number; never:number; blocked:number } };
type Query = { filter:Filter; contact:ContactFilter; search:string; page:number };
type HQuery = { status:"all"|AttemptStatus; search:string; page:number };
type Prepared = { id:string; customer_id:string; request_id:string; status:AttemptStatus; can_open:boolean;
  customer_name?:string; phone?:string|null; country_code?:string|null; message?:string; template_number?:number };
type Modal =
  | { kind:"permission"; client:Customer; grant:boolean; source:string; note:string; checked:boolean; request:string }
  | { kind:"attempt"; id:string; name:string; status:AttemptStatus; message?:string; url?:string; variant?:number }
  | { kind:"preview"; message:string; variant:number };
type Rpc = "fp_inactive_consultar_panel"|"fp_inactive_consultar_configuracion"|
  "fp_inactive_guardar_configuracion"|"fp_inactive_registrar_permiso"|
  "fp_inactive_preparar_whatsapp"|"fp_inactive_resolver_contacto"|"fp_inactive_historial";

const TEXT = {
  title:["Clientes inactivos","Inactive customers","Clientes inativos","Clients inactifs","Clienti inattivi"],
  subtitle:["Recupera la relación con tus clientes y fomenta su regreso.","Reconnect with your customers and welcome them back.","Reconecte-se com seus clientes e incentive seu retorno.","Renouez avec vos clients et encouragez leur retour.","Riallaccia i rapporti con i clienti e incoraggia il loro ritorno."],
  inactive:["Inactivos","Inactive","Inativos","Inactifs","Inattivi"],
  pending:["Por contactar","To contact","A contatar","À contacter","Da contattare"],
  follow:["En seguimiento","Following up","Em acompanhamento","En suivi","In monitoraggio"],
  returned:["Reactivados","Reactivated","Reativados","Réactivés","Riattivati"],
  critical:["90 días o más","90 days or more","90 dias ou mais","90 jours ou plus","90 giorni o più"],
  never:["Nunca han comprado","Never purchased","Nunca compraram","Jamais acheté","Mai acquistato"],
  all:["Todos","All","Todos","Tous","Tutti"],
  clients:["Clientes","Customers","Clientes","Clients","Clienti"],
  history:["Historial de contactos","Contact history","Histórico de contatos","Historique des contacts","Cronologia contatti"],
  config:["Configuración","Settings","Configuração","Configuration","Impostazioni"],
  refresh:["Actualizar","Refresh","Atualizar","Actualiser","Aggiorna"],
  search:["Buscar","Search","Buscar","Rechercher","Cerca"],
  searchName:["Buscar por nombre","Search by name","Buscar por nome","Rechercher par nom","Cerca per nome"],
  reset:["Restablecer filtros","Reset filters","Redefinir filtros","Réinitialiser les filtres","Reimposta filtri"],
  allowed:["Autorizados","Authorized","Autorizados","Autorisés","Autorizzati"],
  blocked:["Contacto bloqueado","Contact blocked","Contato bloqueado","Contact bloqué","Contatto bloccato"],
  opened:["Apertura solicitada","Opening requested","Abertura solicitada","Ouverture demandée","Apertura richiesta"],
  sent:["Envío declarado","Send declared","Envio declarado","Envoi déclaré","Invio dichiarato"],
  notSent:["No enviado","Not sent","Não enviado","Non envoyé","Non inviato"],
  noAuth:["Sin autorización","Not authorized","Sem autorização","Sans autorisation","Senza autorizzazione"],
  noPhone:["Sin teléfono válido","No valid phone","Sem telefone válido","Sans téléphone valide","Senza telefono valido"],
  active:["Activo","Active","Ativo","Actif","Attivo"],
  lastPurchase:["Última compra","Last purchase","Última compra","Dernier achat","Ultimo acquisto"],
  days:["Días sin compra","Days without purchase","Dias sem compra","Jours sans achat","Giorni senza acquisto"],
  status:["Estado","Status","Estado","Statut","Stato"],
  actions:["Acciones","Actions","Ações","Actions","Azioni"],
  contact:["WhatsApp","WhatsApp","WhatsApp","WhatsApp","WhatsApp"],
  permission:["Autorización de contacto","Contact permission","Autorização de contato","Autorisation de contact","Autorizzazione al contatto"],
  grant:["Registrar autorización","Record permission","Registrar autorização","Enregistrer l’autorisation","Registra autorizzazione"],
  revoke:["Retirar autorización","Withdraw permission","Retirar autorização","Retirer l’autorisation","Revoca autorizzazione"],
  grantText:["Confirmo que el cliente autorizó el contacto comercial por WhatsApp.","I confirm the customer authorized commercial WhatsApp contact.","Confirmo que o cliente autorizou o contato comercial por WhatsApp.","Je confirme que le client a autorisé le contact commercial sur WhatsApp.","Confermo che il cliente ha autorizzato il contatto commerciale su WhatsApp."],
  revokeText:["Confirmo el retiro de la autorización de contacto.","I confirm the withdrawal of contact permission.","Confirmo a retirada da autorização de contato.","Je confirme le retrait de l’autorisation de contact.","Confermo la revoca dell’autorizzazione al contatto."],
  source:["Origen de la autorización","Permission source","Origem da autorização","Origine de l’autorisation","Origine autorizzazione"],
  in_person:["Presencial","In person","Presencial","En personne","Di persona"],
  phone:["Teléfono","Phone","Telefone","Téléphone","Telefono"],
  whatsapp:["WhatsApp","WhatsApp","WhatsApp","WhatsApp","WhatsApp"],
  email:["Correo electrónico","Email","E-mail","E-mail","Email"],
  web:["Web","Web","Web","Web","Web"],
  other:["Otro","Other","Outro","Autre","Altro"],
  note:["Nota de respaldo (opcional)","Evidence note (optional)","Nota de respaldo (opcional)","Note justificative (facultative)","Nota di supporto (facoltativa)"],
  save:["Guardar","Save","Salvar","Enregistrer","Salva"],
  close:["Cerrar","Close","Fechar","Fermer","Chiudi"],
  view:["Ver","View","Ver","Voir","Vedi"],
  detail:["Detalle del contacto","Contact details","Detalhes do contato","Détails du contact","Dettagli del contatto"],
  declared:["Ya envié el mensaje","I sent the message","Enviei a mensagem","J’ai envoyé le message","Ho inviato il messaggio"],
  noDelivery:["WhatsApp abre el chat con el mensaje listo. Debes pulsar Enviar. FidelizaPRO no verifica el envío ni la recepción.","WhatsApp opens a chat with the message ready. Press Send there. FidelizaPRO cannot verify sending or receipt.","O WhatsApp abre a conversa com a mensagem pronta. Toque em Enviar. O FidelizaPRO não verifica envio ou recebimento.","WhatsApp ouvre la discussion avec le message prêt. Appuyez sur Envoyer. FidelizaPRO ne vérifie ni l’envoi ni la réception.","WhatsApp apre la chat con il messaggio pronto. Premi Invia. FidelizaPRO non verifica invio o ricezione."],
  openLink:["Abrir WhatsApp","Open WhatsApp","Abrir WhatsApp","Ouvrir WhatsApp","Apri WhatsApp"],
  attempt:["Fecha de contacto","Contact date","Data do contato","Date du contact","Data del contatto"],
  cooldown:["Próximo contacto desde","Next contact from","Próximo contato a partir de","Prochain contact à partir du","Prossimo contatto dal"],
  empty:["No hay registros para mostrar.","No records to display.","Nenhum registro para mostrar.","Aucun résultat à afficher.","Nessun risultato da mostrare."],
  loading:["Cargando…","Loading…","Carregando…","Chargement…","Caricamento…"],
  records:["Registros","Records","Registros","Résultats","Record"],
  prev:["Anterior","Previous","Anterior","Précédent","Precedente"],
  next:["Siguiente","Next","Próximo","Suivant","Successivo"],
  access:["Acceso no autorizado o negocio no seleccionado.","Access denied or business not selected.","Acesso negado ou negócio não selecionado.","Accès refusé ou entreprise non sélectionnée.","Accesso negato o attività non selezionata."],
  failed:["No se pudo confirmar la operación. Actualiza antes de reintentar si el resultado es incierto.","Could not confirm the operation. Refresh before retrying if uncertain.","Não foi possível confirmar a operação. Atualize antes de tentar novamente se houver dúvida.","Impossible de confirmer l’opération. Actualisez avant de réessayer en cas de doute.","Impossibile confermare l’operazione. Aggiorna prima di riprovare in caso di dubbio."],
  invalid:["Datos no válidos o estado actualizado. Revisa y actualiza.","Invalid data or changed status. Review and refresh.","Dados inválidos ou estado alterado. Revise e atualize.","Données invalides ou état modifié. Vérifiez et actualisez.","Dati non validi o stato cambiato. Controlla e aggiorna."],
  conflict:["La configuración cambió. Recarga los valores guardados antes de editar.","Settings changed. Reload saved values before editing.","A configuração mudou. Recarregue os valores salvos antes de editar.","La configuration a changé. Rechargez les valeurs enregistrées avant de modifier.","Le impostazioni sono cambiate. Ricarica i valori salvati prima di modificare."],
  saved:["Cambios guardados.","Changes saved.","Alterações salvas.","Modifications enregistrées.","Modifiche salvate."],
  invalidPhone:["Teléfono sin formato internacional inequívoco. Corrige el registro antes de contactar.","Phone has no unambiguous international format. Correct it before contacting.","Telefone sem formato internacional inequívoco. Corrija antes de contatar.","Numéro sans format international non ambigu. Corrigez-le avant de contacter.","Numero senza formato internazionale univoco. Correggilo prima del contatto."],
  rule:["Días de inactividad","Inactivity days","Dias de inatividade","Jours d’inactivité","Giorni di inattività"],
  wait:["Días entre contactos","Days between contacts","Dias entre contatos","Jours entre contacts","Giorni tra contatti"],
  offer:["Productos o servicios que ofrece tu negocio","Products or services your business offers","Produtos ou serviços do negócio","Produits ou services de votre entreprise","Prodotti o servizi offerti dalla tua attività"],
  templates:["Mensajes automáticos personalizables","Customizable automatic messages","Mensagens automáticas personalizáveis","Messages automatiques personnalisables","Messaggi automatici personalizzabili"],
  variant:["Mensaje","Message","Mensagem","Message","Messaggio"],
  preview:["Vista previa","Preview","Prévia","Aperçu","Anteprima"],
  sample:["Cliente de ejemplo","Example customer","Cliente de exemplo","Client exemple","Cliente di esempio"],
  restore:["Recargar configuración guardada","Reload saved settings","Recarregar configuração salva","Recharger la configuration enregistrée","Ricarica impostazioni salvate"],
  variables:["Conserva las tres variables en cada uno de los cinco mensajes diferentes.","Keep all three variables in each of the five different messages.","Mantenha as três variáveis em cada uma das cinco mensagens diferentes.","Conservez les trois variables dans chacun des cinq messages distincts.","Mantieni le tre variabili in ciascuno dei cinque messaggi diversi."],
  auto:["Detección automática desde la última compra válida","Automatic detection from the last valid purchase","Detecção automática desde a última compra válida","Détection automatique depuis le dernier achat valide","Rilevamento automatico dall’ultimo acquisto valido"],
  idle:["días transcurridos","elapsed days","dias decorridos","jours écoulés","giorni trascorsi"],
  reminder:["Una nueva compra válida retira al cliente de inactivos. Nunca se contabilizan compras revertidas.","A new valid purchase removes the customer from inactive customers. Reversed purchases are excluded.","Uma nova compra válida retira o cliente dos inativos. Compras estornadas são excluídas.","Un nouvel achat valide retire le client des inactifs. Les achats annulés sont exclus.","Un nuovo acquisto valido rimuove il cliente dagli inattivi. Gli acquisti stornati sono esclusi."],
  backSince:["Reactivado desde","Reactivated since","Reativado desde","Réactivé depuis","Riattivato dal"],
} as const;
type Key=keyof typeof TEXT;
const STATUS:Record<AttemptStatus,Key>={opening_requested:"opened",sent_declared:"sent",not_sent:"notSent"};
const CONTACT:Record<ContactStatus,Key>={pending:"pending",follow:"follow",no_authorization:"noAuth",no_phone:"noPhone",not_applicable:"active"};
const LANGS=["ES","EN","PT","FR","IT"], LOC=["es-CO","en-US","pt-BR","fr-FR","it-IT"];
const INIT:Query={filter:"inactive",contact:"all",search:"",page:1};
const HI:HQuery={status:"all",search:"",page:1};
const FILTERS:Filter[]=["inactive","pending","follow","critical","returned","never","all"];
const SOURCES=["in_person","phone","whatsapp","email","web","other"] as const;

function phoneForWhatsApp(phone:string|null,country:string|null){
  const raw=(phone??"").trim();
  if(!raw)return "";
  let result:string;
  if(raw.startsWith("+")||raw.startsWith("00"))result=normalizarTelefono(raw,country).whatsapp??"";
  else {
    const local=normalizarTelefono(raw,country),international=normalizarTelefono("+"+raw,null);
    if(local.valido&&international.valido&&local.whatsapp!==international.whatsapp)return "";
    result=local.whatsapp??international.whatsapp??"";
  }
  return /^[1-9][0-9]{6,14}$/.test(result)?result:"";
}
function configValid(c:Config|null){
  return !!c&&Number.isInteger(c.inactivity_days)&&c.inactivity_days>=7&&c.inactivity_days<=365
    &&Number.isInteger(c.cooldown_days)&&c.cooldown_days>=7&&c.cooldown_days<=90
    &&c.offer_text.trim().length>0&&c.offer_text.trim().length<=200
    &&c.templates.length===5&&new Set(c.templates.map(x=>x.trim())).size===5
    &&c.templates.every(x=>x.length<=1000&&["{cliente}","{negocio}","{oferta}"].every(v=>x.includes(v))
      &&!/[{}]/.test(x.replace(/\{(?:cliente|negocio|oferta)\}/g,"")));
}
function renderPreview(s:string,customer:string,business:string,offer:string){
  return s.replace(/\{(cliente|negocio|oferta)\}/g,(_,key)=>key==="cliente"?customer:key==="negocio"?business:offer);
}
function checkPage<T>(r:Page<T>,page:number){
  if(!r||r.page!==page||r.page_size!==8||!Number.isSafeInteger(r.total)||r.total<0||
     !Number.isSafeInteger(r.pages)||r.pages<1||!Array.isArray(r.items)||r.items.length>8)throw new Error("RPC");
  return r;
}
function problem(e:unknown):Key{
  const code=e&&typeof e==="object"&&"code" in e?String(e.code):"";
  return code==="42501"?"access":code==="40001"?"conflict":code==="22023"||code==="23514"?"invalid":"failed";
}
function Badge({children,tone="neutral"}:{children:ReactNode;tone?:string}){
  return <span className="fi-badge" data-tone={tone}>{children}</span>;
}
function clone(c:Config):Config{return {...c,templates:[...c.templates]};}

export default function ClientesInactivos({contexto,estado}:Props){
  const idioma=String(useIdiomaPanel()),i=Math.max(0,LANGS.indexOf(idioma)),t=(k:Key)=>TEXT[k][i];
  if(!contexto||estado!=="ok")return <section className="fi"><style>{CSS}</style><h1><Users size={26}/>{t("title")}</h1><div role="alert" className="fi-info">{t(estado==="acceso"?"access":"failed")}</div></section>;
  return <Panel key={contexto.businessId+":"+contexto.userId} contexto={contexto} i={i}/>;
}
function Panel({contexto,i}:{contexto:ContextoInactivos;i:number}){
  const t=(k:Key)=>TEXT[k][i],locale=LOC[i];
  const [supabase]=useState(()=>createClient());
  const [tab,setTab]=useState<"clients"|"config"|"history">("clients");
  const [panel,setPanel]=useState<Overview|null>(null),[history,setHistory]=useState<Page<Attempt>|null>(null);
  const [cfg,setCfg]=useState<Config|null>(null),[draft,setDraft]=useState<Config|null>(null);
  const [q,setQ]=useState<Query>(INIT),[hq,setHQ]=useState<HQuery>(HI);
  const [search,setSearch]=useState(""),[hSearch,setHSearch]=useState("");
  const [busy,setBusy]=useState(true),[error,setError]=useState<Key|null>(null),[notice,setNotice]=useState<Key|null>(null);
  const [modal,setModal]=useState<Modal|null>(null),[theme,setTheme]=useState("dark");
  const lock=useRef(false),root=useRef<HTMLElement|null>(null),dialog=useRef<HTMLDialogElement|null>(null);
  const requests=useRef(new Map<string,string>());
  const dirty=!!cfg&&!!draft&&JSON.stringify(cfg)!==JSON.stringify(draft);
  const hasPanel=panel!==null;

  const api=useCallback(async <T,>(name:Rpc,args:Record<string,unknown>={})=>{
    const {data,error}=await supabase.rpc(name,{...args,p_business_id:contexto.businessId,p_expected_user_id:contexto.userId});
    if(error||data===null||data===undefined)throw error??new Error("RPC");
    return data as T;
  },[supabase,contexto.businessId,contexto.userId]);
  const readConfig=useCallback(async()=>{
    const c=await api<Config>("fp_inactive_consultar_configuracion");
    if(c.business_id!==contexto.businessId||!Number.isSafeInteger(c.version)||c.version<0||!configValid(c))throw new Error("RPC");
    return c;
  },[api,contexto.businessId]);
  const readPanel=useCallback(async(query:Query)=>{
    const r=await api<Overview>("fp_inactive_consultar_panel",{p_search:query.search,p_filter:query.filter,p_contact_filter:query.contact,p_page:query.page});
    checkPage(r,query.page);
    if(r.business_id!==contexto.businessId||!r.summary||!Object.values(r.summary).every(x=>Number.isSafeInteger(x)&&x>=0))throw new Error("RPC");
    return r;
  },[api,contexto.businessId]);
  const readHistory=useCallback(async(query:HQuery)=>checkPage(await api<Page<Attempt>>("fp_inactive_historial",{p_customer_id:null,p_status:query.status,p_search:query.search,p_page:query.page}),query.page),[api]);

  useEffect(()=>{
    let active=true;lock.current=true;setBusy(true);
    Promise.all([readConfig(),readPanel(INIT)]).then(([c,p])=>{
      if(active){setCfg(c);setDraft(clone(c));setPanel(p);setError(null);}
    }).catch(e=>{if(active)setError(problem(e));}).finally(()=>{if(active){lock.current=false;setBusy(false);}});
    return()=>{active=false;};
  },[readConfig,readPanel]);
  useEffect(()=>{
    const anchor=root.current?.parentElement;if(!anchor)return;
    const update=()=>{const c=getComputedStyle(anchor).color.match(/\d+(?:\.\d+)?/g)?.map(Number);
      if(c&&c.length>=3)setTheme(c[0]*.299+c[1]*.587+c[2]*.114>150?"dark":"light");};
    update();const observer=new MutationObserver(update);
    let current:HTMLElement|null=anchor;
    while(current){observer.observe(current,{attributes:true,attributeFilter:["class","style","data-theme","data-tema"]});current=current.parentElement;}
    const media=window.matchMedia("(prefers-color-scheme: dark)");media.addEventListener("change",update);
    return()=>{observer.disconnect();media.removeEventListener("change",update);};
  },[]);
  useEffect(()=>{if(modal&&!dialog.current?.open)dialog.current?.showModal();else if(!modal&&dialog.current?.open)dialog.current.close();},[modal]);

  async function run(fn:()=>Promise<void>){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError(null);setNotice(null);
    try{await fn();}catch(e){const k=problem(e);setError(k);
      if(k==="access"){setPanel(null);setHistory(null);setCfg(null);setDraft(null);setModal(null);}
    }finally{lock.current=false;setBusy(false);}
  }
  async function loadPanel(query:Query){
    let r=await readPanel(query),next=query;
    if(query.page>r.pages){next={...query,page:r.pages};r=await readPanel(next);}
    setQ(next);setPanel(r);
  }
  async function loadHistory(query:HQuery){
    let r=await readHistory(query),next=query;
    if(query.page>r.pages){next={...query,page:r.pages};r=await readHistory(next);}
    setHQ(next);setHistory(r);
  }
  async function refresh(){
    await run(async()=>{const [c,p]=await Promise.all([readConfig(),readPanel({...q,page:1})]);
      setPanel(p);setQ({...q,page:1});if(!dirty){setCfg(c);setDraft(clone(c));}
      if(tab==="history")await loadHistory(hq);
    });
  }
  useEffect(()=>{
    if(modal||!hasPanel)return;
    let active=true;
    const sync=async()=>{
      if(!active||lock.current||document.visibilityState!=="visible")return;
      lock.current=true;setBusy(true);
      try{
        const p=await readPanel(q);
        const h=tab==="history"?await readHistory(hq):null;
        if(active){setPanel(p);if(h)setHistory(h);}
      }catch(e){if(active&&problem(e)==="access"){setError("access");setPanel(null);setHistory(null);setCfg(null);setDraft(null);}}
      finally{lock.current=false;setBusy(false);}
    };
    const timer=window.setInterval(()=>void sync(),60000);
    window.addEventListener("focus",sync);document.addEventListener("visibilitychange",sync);
    return()=>{active=false;window.clearInterval(timer);window.removeEventListener("focus",sync);document.removeEventListener("visibilitychange",sync);};
  },[q,hq,tab,modal,hasPanel,readPanel,readHistory]);

  const selectFilter=(filter:Filter)=>void run(async()=>{await loadPanel({...q,filter,page:1});setTab("clients");});
  const date=(s:string|null|undefined)=>{if(!s)return "—";try{return new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"short",timeZone:contexto.timeZone}).format(new Date(s));}catch{return "—";}};
  const count=(v:number)=>new Intl.NumberFormat(locale).format(v);
  const openPermission=(client:Customer)=>setModal({kind:"permission",client,grant:!client.authorized,source:"in_person",note:"",checked:false,request:crypto.randomUUID()});
  function savePermission(){
    if(modal?.kind!=="permission"||!modal.checked)return;const m=modal;
    void run(async()=>{
      const r=await api<{customer_id:string;authorized:boolean}>("fp_inactive_registrar_permiso",{p_customer_id:m.client.customer_id,p_request_id:m.request,p_authorized:m.grant,p_source:m.source,p_evidence_note:m.note||null});
      if(r.customer_id!==m.client.customer_id||typeof r.authorized!=="boolean")throw new Error("RPC");
      setModal(null);setNotice("saved");await loadPanel(q);
    });
  }
  function contact(client:Customer){
    if(lock.current||client.contact_status!=="pending"||!client.authorized||!client.phone_available)return;
    let popup:Window|null=null;
    try{popup=window.open("","_blank");if(popup)popup.opener=null;}catch{try{popup?.close();}catch{}popup=null;}
    const id=requests.current.get(client.customer_id)??crypto.randomUUID();requests.current.set(client.customer_id,id);
    void run(async()=>{
      try{
        const r=await api<Prepared>("fp_inactive_preparar_whatsapp",{p_customer_id:client.customer_id,p_request_id:id});
        if(!r.id||r.customer_id!==client.customer_id||r.request_id!==id||typeof r.can_open!=="boolean"||!(r.status in STATUS))throw new Error("RPC");
        requests.current.delete(client.customer_id);
        if(!r.can_open){popup?.close();setModal({kind:"attempt",id:r.id,name:client.full_name,status:r.status});await loadPanel(q);return;}
        if(r.status!=="opening_requested"||typeof r.message!=="string"||!r.message)throw new Error("RPC");
        const number=phoneForWhatsApp(r.phone??null,r.country_code??null);
        if(!number){
          popup?.close();
          setModal({kind:"attempt",id:r.id,name:client.full_name,status:r.status,message:r.message,variant:r.template_number});
          await api("fp_inactive_resolver_contacto",{p_contact_id:r.id,p_sent:false});
          setModal(null);setError("invalidPhone");await loadPanel(q);return;
        }
        const url="https://wa.me/"+number+"?text="+encodeURIComponent(r.message);
        let navigated=false;
        try{if(popup&&!popup.closed){popup.location.replace(url);navigated=true;}}catch{try{popup?.close();}catch{}}
        setModal({kind:"attempt",id:r.id,name:r.customer_name??client.full_name,status:r.status,message:r.message,url:navigated?undefined:url,variant:r.template_number});
        await loadPanel(q);
      }catch(e){try{if(popup&&!popup.closed&&popup.location.href==="about:blank")popup.close();}catch{}throw e;}
    });
  }
  function resolveContact(sent:boolean){
    if(modal?.kind!=="attempt"||modal.status!=="opening_requested")return;const m=modal;
    void run(async()=>{
      const r=await api<{id:string;status:AttemptStatus}>("fp_inactive_resolver_contacto",{p_contact_id:m.id,p_sent:sent});
      if(r.id!==m.id||r.status!==(sent?"sent_declared":"not_sent"))throw new Error("RPC");
      setModal({...m,status:r.status,url:undefined});setNotice("saved");await loadPanel(q);
      if(tab==="history")await loadHistory(hq);
    });
  }
  function saveSettings(){
    if(!draft||!cfg||!configValid(draft))return;const d=draft;
    void run(async()=>{const c=await api<Config>("fp_inactive_guardar_configuracion",{
      p_expected_version:cfg.version,p_inactivity_days:d.inactivity_days,p_cooldown_days:d.cooldown_days,p_offer_text:d.offer_text,p_templates:d.templates
    });
      if(c.business_id!==contexto.businessId||!configValid(c)||!Number.isSafeInteger(c.version))throw new Error("RPC");
      setCfg(c);setDraft(clone(c));setNotice("saved");await loadPanel({...q,page:1});
    });
  }
  const edit=(patch:Partial<Config>)=>setDraft(d=>d?{...d,...patch}:d);
  function pager<T>(p:Page<T>|null,change:(page:number)=>void){
    if(!p||p.total===0)return null;
    return <div className="fi-spread"><small>{t("records")}: {p.items.length?(p.page-1)*8+1:0}–{Math.min((p.page-1)*8+p.items.length,p.total)} / {count(p.total)}</small>
      <div className="fi-row"><button disabled={busy||p.page<=1} onClick={()=>change(p.page-1)} aria-label={t("prev")}><ChevronLeft size={17}/></button><button disabled={busy||p.page>=p.pages} onClick={()=>change(p.page+1)} aria-label={t("next")}><ChevronRight size={17}/></button></div></div>;
  }
  return <section ref={root} className="fi" data-theme={theme} aria-busy={busy}>
    <style>{CSS}</style>
    <header className="fi-spread"><div><h1><Users size={28}/>{t("title")}</h1><p className="fi-sub">{t("subtitle")}</p></div><div className="fi-row">
      <button disabled={busy} onClick={()=>void refresh()}><RefreshCw size={16}/>{t("refresh")}</button>
      <button disabled={busy} onClick={()=>setTab("config")}><Settings size={16}/>{t("config")}</button>
    </div></header>
    <div className="fi-info"><Clock size={21}/><div><strong>{t("auto")}{cfg?" · "+cfg.inactivity_days+" "+t("idle"):""}</strong><p>{t("reminder")}</p></div></div>
    <div className="fi-kpis">{([
      ["inactive",Users,"red"],["pending",Clock,"gold"],["follow",MessageCircle,"blue"],["returned",CheckCircle,"teal"]
    ] as const).map(([key,Icon,tone])=><button className="fi-kpi" data-tone={tone} key={key} disabled={busy||!panel} aria-pressed={tab==="clients"&&q.filter===key} onClick={()=>void run(async()=>{setSearch("");await loadPanel({...INIT,filter:key});setTab("clients");})}>
      <span className="fi-icon"><Icon size={20}/></span><span>{t(key)}</span><strong>{panel?count(panel.summary[key==="returned"?"reactivated":key]):"—"}</strong>
    </button>)}</div>
    <nav className="fi-tabs"><button disabled={busy} className={tab==="clients"?"primary":""} onClick={()=>setTab("clients")}><Users size={16}/>{t("clients")}</button>
      <button disabled={busy} className={tab==="config"?"primary":""} onClick={()=>setTab("config")}><Settings size={16}/>{t("config")}</button>
      <button disabled={busy} className={tab==="history"?"primary":""} onClick={()=>void run(async()=>{await loadHistory(hq);setTab("history");})}><History size={16}/>{t("history")}</button></nav>
    {error&&<div className="fi-info fail" role="alert"><AlertCircle size={19}/>{t(error)}</div>}
    {notice&&<div className="fi-info" role="status"><CheckCircle size={19}/>{t(notice)}</div>}
    {busy&&!panel&&<p role="status">{t("loading")}</p>}

    {tab==="clients"&&<article className="fi-card"><div className="fi-spread"><h2><Users size={19}/>{t("clients")}</h2>{panel&&<small>{t("records")}: {count(panel.total)} · {t("blocked")}: {count(panel.summary.blocked)}</small>}</div>
      <form className="fi-filters" onSubmit={e=>{e.preventDefault();void run(()=>loadPanel({...q,search:search.trim(),page:1}));}}>
        <input aria-label={t("searchName")} placeholder={t("searchName")} value={search} maxLength={150} onChange={e=>setSearch(e.target.value)} disabled={busy}/>
        <select aria-label={t("status")} value={q.filter} disabled={busy} onChange={e=>selectFilter(e.target.value as Filter)}>{FILTERS.map(f=><option key={f} value={f}>{t(f)}</option>)}</select>
        <select aria-label={t("permission")} value={q.contact} disabled={busy} onChange={e=>void run(()=>loadPanel({...q,contact:e.target.value as ContactFilter,page:1}))}>{(["all","allowed","blocked","opened"] as const).map(f=><option key={f} value={f}>{t(f)}</option>)}</select>
        <button type="submit" className="primary" disabled={busy}><Search size={16}/>{t("search")}</button>
        <button type="button" disabled={busy} onClick={()=>void run(async()=>{setSearch("");await loadPanel(INIT);})}>{t("reset")}</button>
      </form>
      <div className="fi-tablehead"><span>{t("clients")}</span><span>{t("lastPurchase")}</span><span>{t("days")}</span><span>{t("status")}</span><span>{t("actions")}</span></div>
      {panel?.items.map(c=><div className="fi-client" key={c.customer_id}>
        <div className="fi-person"><span className="fi-avatar">{c.full_name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span><div><strong>{c.full_name}</strong>{c.last_reactivated_at&&c.is_reactivated&&<small>{t("backSince")}: {date(c.last_reactivated_at)}</small>}</div></div>
        <div><small className="fi-mobile">{t("lastPurchase")}</small>{date(c.last_purchase_at)}</div>
        <div><small className="fi-mobile">{t("days")}</small><strong className={c.is_inactive&&c.days_inactive!==null&&c.days_inactive>=90?"fi-critical":""}>{c.days_inactive===null?"—":count(c.days_inactive)}</strong></div>
        <div className="fi-state">
          <Badge tone={c.segment==="reactivated"?"teal":c.segment==="inactive"?"gold":"blue"}>{t(c.segment==="never"?"never":c.segment==="reactivated"?"returned":c.segment==="inactive"?CONTACT[c.contact_status]:"active")}</Badge>
          {c.is_inactive&&c.days_inactive!==null&&c.days_inactive>=90&&<Badge tone="red">{t("critical")}</Badge>}
          {c.attempt_status&&c.is_inactive&&<small>{t(STATUS[c.attempt_status])} · {date(c.last_attempt_at)}</small>}
          {c.cooldown_until&&c.contact_status==="follow"&&<small>{t("cooldown")}: {date(c.cooldown_until)}</small>}
        </div>
        <div className="fi-actions">
          {c.is_inactive&&<button className="teal" disabled={busy||c.contact_status!=="pending"} onClick={()=>contact(c)}><MessageCircle size={16}/>{t("contact")}</button>}
          {c.attempt_id&&c.attempt_status&&<button disabled={busy} onClick={()=>setModal({kind:"attempt",name:c.full_name,id:c.attempt_id!,status:c.attempt_status!})}><Eye size={15}/>{t("view")}</button>}
          <button disabled={busy} onClick={()=>openPermission(c)}><ShieldCheck size={15}/>{t(c.authorized?"revoke":"grant")}</button>
        </div>
      </div>)}
      {panel&&!panel.items.length&&<p className="fi-empty">{t("empty")}</p>}
      {pager(panel,page=>void run(()=>loadPanel({...q,page})))}
    </article>}

    {tab==="config"&&draft&&<article className="fi-card"><h2><Settings size={19}/>{t("config")}</h2>
      <div className="fi-grid"><label>{t("rule")}<input type="number" min={7} max={365} step={1} value={draft.inactivity_days} disabled={busy} onChange={e=>edit({inactivity_days:Number(e.target.value)})}/></label>
      <label>{t("wait")}<input type="number" min={7} max={90} step={1} value={draft.cooldown_days} disabled={busy} onChange={e=>edit({cooldown_days:Number(e.target.value)})}/></label></div>
      <label>{t("offer")}<input value={draft.offer_text} maxLength={200} disabled={busy} onChange={e=>edit({offer_text:e.target.value})}/></label>
      <h2><MessageCircle size={18}/>{t("templates")}</h2><small>{t("variables")} <code>{'{cliente} · {negocio} · {oferta}'}</code></small>
      <div className="fi-templates">{draft.templates.map((s,n)=><div className="fi-template" key={n}><div className="fi-spread"><strong>{t("variant")} {n+1}</strong><small>{s.length}/1000</small></div>
        <textarea aria-label={t("variant")+" "+(n+1)} value={s} maxLength={1000} rows={5} disabled={busy} onChange={e=>edit({templates:draft.templates.map((v,k)=>k===n?e.target.value:v)})}/>
        <button disabled={busy} onClick={()=>setModal({kind:"preview",variant:n+1,message:renderPreview(s,t("sample"),contexto.businessName,draft.offer_text)})}><Eye size={16}/>{t("preview")}</button></div>)}</div>
      <div className="fi-row"><button className="teal" disabled={busy||!dirty||!configValid(draft)} onClick={saveSettings}><Save size={16}/>{t("save")}</button>
      <button disabled={busy} onClick={()=>void run(async()=>{const c=await readConfig();setCfg(c);setDraft(clone(c));})}><RefreshCw size={16}/>{t("restore")}</button></div>
    </article>}

    {tab==="history"&&<article className="fi-card"><h2><History size={19}/>{t("history")}</h2>
      <form className="fi-filters history" onSubmit={e=>{e.preventDefault();void run(()=>loadHistory({...hq,search:hSearch.trim(),page:1}));}}>
        <input aria-label={t("searchName")} placeholder={t("searchName")} maxLength={150} value={hSearch} disabled={busy} onChange={e=>setHSearch(e.target.value)}/>
        <select aria-label={t("status")} disabled={busy} value={hq.status} onChange={e=>void run(()=>loadHistory({...hq,status:e.target.value as HQuery["status"],page:1}))}><option value="all">{t("all")}</option>{(Object.keys(STATUS) as AttemptStatus[]).map(s=><option value={s} key={s}>{t(STATUS[s])}</option>)}</select>
        <button className="primary" type="submit" disabled={busy}><Search size={16}/>{t("search")}</button><button type="button" disabled={busy} onClick={()=>void run(async()=>{setHSearch("");await loadHistory(HI);})}>{t("reset")}</button>
      </form>
      {history?.items.map(a=><div className="fi-history" key={a.id}><div><strong>{a.full_name}</strong><small>{t("attempt")}: {date(a.requested_at)} · {t("variant")} {a.template_number}</small></div><Badge tone={a.status==="sent_declared"?"teal":a.status==="not_sent"?"gold":"blue"}>{t(STATUS[a.status])}</Badge>
        <button disabled={busy} onClick={()=>setModal({kind:"attempt",id:a.id,name:a.full_name,status:a.status,message:a.message,variant:a.template_number})}><Eye size={16}/>{t("view")}</button></div>)}
      {history&&!history.items.length&&<p className="fi-empty">{t("empty")}</p>}
      {pager(history,page=>void run(()=>loadHistory({...hq,page})))}
    </article>}
    <div className="fi-info"><ShieldCheck size={20}/><p>{t("noDelivery")}</p></div>

    <dialog ref={dialog} className="fi-dialog" onCancel={e=>{e.preventDefault();if(!busy)setModal(null);}}>
      {modal&&<><div className="fi-spread"><h2>{t(modal.kind==="permission"?"permission":modal.kind==="preview"?"preview":"detail")}</h2><button disabled={busy} aria-label={t("close")} onClick={()=>setModal(null)}><X size={20}/></button></div>
      {error&&<div className="fi-info fail" role="alert">{t(error)}</div>}
      {modal.kind==="permission"&&<><strong>{modal.client.full_name}</strong><label>{t("source")}<select value={modal.source} disabled={busy} onChange={e=>setModal({...modal,source:e.target.value})}>{SOURCES.map(s=><option value={s} key={s}>{t(s)}</option>)}</select></label>
        <label>{t("note")}<textarea value={modal.note} rows={3} maxLength={250} disabled={busy} onChange={e=>setModal({...modal,note:e.target.value})}/></label>
        <label className="fi-check"><input type="checkbox" checked={modal.checked} disabled={busy} onChange={e=>setModal({...modal,checked:e.target.checked})}/>{t(modal.grant?"grantText":"revokeText")}</label>
        <button className="teal" disabled={busy||!modal.checked} onClick={savePermission}><Save size={16}/>{t("save")}</button></>}
      {modal.kind==="preview"&&<><small>{t("variant")} {modal.variant}</small><p className="fi-message">{modal.message}</p></>}
      {modal.kind==="attempt"&&<><div className="fi-spread"><strong>{modal.name}</strong><Badge>{t(STATUS[modal.status])}</Badge></div>
        {modal.message&&<p className="fi-message">{modal.message}</p>}<small>{t("noDelivery")}</small>
        {modal.status==="opening_requested"&&<>{modal.url&&<a className="fi-link teal" href={modal.url} target="_blank" rel="noopener noreferrer" onClick={e=>{if(busy)e.preventDefault();else setModal({...modal,url:undefined});}}><MessageCircle size={17}/>{t("openLink")}</a>}
          <div className="fi-row"><button className="primary" disabled={busy} onClick={()=>resolveContact(true)}><CheckCircle size={16}/>{t("declared")}</button><button disabled={busy} onClick={()=>resolveContact(false)}>{t("notSent")}</button></div></>}
      </>}
      </>}
    </dialog>
  </section>;
}

const CSS=`
.fi{--surface:#141d2d;--field:#182233;--border:#344154;--ink:#edf3fb;--muted:#b0bdcf;--teal:#5eead4;--blue:#93baff;--gold:#f5b942;--red:#fca5a5;color:var(--fp-text,var(--ink));color-scheme:dark;width:100%;max-width:1440px;margin:auto;padding:22px 16px 96px;display:grid;gap:14px;font:inherit;line-height:1.45}
.fi[data-theme=light]{--surface:#fff;--field:#f4f7fb;--border:#cbd5e1;--ink:#172033;--muted:#475569;--teal:#087f75;--blue:#1d4ed8;--gold:#946400;--red:#b91c1c;color-scheme:light}
.fi,.fi *{box-sizing:border-box}.fi h1,.fi h2,.fi p{margin:0}.fi h1,.fi h2{display:flex;align-items:center;gap:9px}.fi h1{font-size:clamp(24px,3vw,30px)}.fi h1 svg{color:var(--teal);flex:none}.fi h2{font-size:17px;font-weight:700}.fi p,.fi strong{overflow-wrap:anywhere}
.fi small,.fi-sub{display:block;color:var(--muted);font-size:12px}.fi-sub{margin-top:5px!important;font-size:13px}
.fi button,.fi-link{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:42px;min-width:0;padding:8px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit;font-size:13px;font-weight:650;text-align:center;cursor:pointer;text-decoration:none;overflow-wrap:anywhere}
.fi button svg,.fi-link svg{flex:none}.fi button:hover:not(:disabled){border-color:#60a5fa}.fi button:disabled{opacity:.48;cursor:not-allowed}.fi button:focus-visible,.fi a:focus-visible,.fi input:focus-visible,.fi textarea:focus-visible,.fi select:focus-visible{outline:2px solid #60a5fa;outline-offset:2px}
.fi .primary{background:#2563eb;border-color:#2563eb;color:#fff}.fi .teal{background:#14b8a6;border-color:#14b8a6;color:#111827}.fi .teal:hover:not(:disabled){background:#0d9488;color:#fff}
.fi .fi-row,.fi .fi-spread,.fi .fi-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fi .fi-spread{justify-content:space-between;gap:12px}.fi .fi-actions{justify-content:flex-end}
.fi-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.fi .fi-kpi{display:grid;justify-items:start;gap:8px;padding:14px;text-align:left;min-height:112px;--tone:var(--blue)}.fi .fi-kpi strong{font-size:25px;line-height:1.2}.fi .fi-kpi[aria-pressed=true]{border-color:#60a5fa;box-shadow:0 0 0 1px #60a5fa}.fi-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;color:var(--tone);background:color-mix(in srgb,var(--tone) 13%,var(--surface))}
.fi [data-tone=red]{--tone:var(--red)}.fi [data-tone=gold]{--tone:var(--gold)}.fi [data-tone=teal]{--tone:var(--teal)}.fi [data-tone=blue]{--tone:var(--blue)}
.fi-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;border-bottom:1px solid var(--border);padding-bottom:10px}
.fi-card{border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:15px;display:grid;gap:13px;min-width:0}
.fi-filters{display:grid;grid-template-columns:minmax(110px,1fr) minmax(110px,auto) minmax(110px,auto) auto auto;gap:8px}.fi-filters.history{grid-template-columns:minmax(110px,1fr) auto auto auto}
.fi input:not([type=checkbox]),.fi select,.fi textarea{width:100%;min-width:0;border:1px solid var(--border);background:var(--field);color:var(--ink);border-radius:8px;padding:10px;min-height:42px;font:inherit;font-size:14px}.fi textarea{resize:vertical}.fi label{display:grid;gap:5px;font-size:13px;font-weight:600}
.fi input::placeholder{color:var(--muted)}.fi-tablehead,.fi-client{display:grid;grid-template-columns:minmax(120px,1.2fr) minmax(88px,.88fr) minmax(65px,.55fr) minmax(120px,1fr) minmax(175px,1.5fr);gap:10px;align-items:center;border-bottom:1px solid var(--border);padding:10px 4px;font-size:13px}.fi-tablehead{color:var(--muted);font-size:12px;font-weight:650}.fi-tablehead span:last-child{text-align:right}.fi-person{display:flex;align-items:center;gap:8px;min-width:0}.fi-avatar{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#2563eb22;color:var(--blue);font-weight:700;font-size:12px}.fi-state{display:flex;align-items:flex-start;gap:5px;flex-wrap:wrap}.fi-state small{width:100%}.fi-critical{color:var(--red)}
.fi-badge{--tone:var(--muted);display:inline-block;border:1px solid color-mix(in srgb,var(--tone) 35%,var(--border));background:color-mix(in srgb,var(--tone) 10%,var(--surface));color:var(--tone);border-radius:999px;padding:3px 8px;font-size:11px;font-weight:650}.fi-mobile{display:none!important}.fi-empty{text-align:center;color:var(--muted);padding:28px 4px;font-size:13px}.fi-info{display:flex;align-items:flex-start;gap:9px;border:1px solid #14b8a666;background:color-mix(in srgb,#14b8a6 8%,var(--surface));color:var(--ink);padding:12px;border-radius:9px;font-size:13px}.fi-info svg{flex:none;color:var(--teal)}.fi-info.fail{border-color:#ef444477}.fi-info.fail svg{color:var(--red)}.fi-info p{margin-top:3px}
.fi-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.fi-templates{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.fi-template,.fi-message{padding:13px;border:1px solid var(--border);border-radius:9px;background:var(--field);display:grid;gap:9px;min-width:0}.fi-message{white-space:pre-wrap;overflow-wrap:anywhere}.fi-history{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:10px 3px;border-bottom:1px solid var(--border)}
.fi-dialog{width:min(560px,calc(100% - 24px));max-height:85dvh;overflow:auto;padding:18px;border:1px solid var(--border);border-radius:14px;background:var(--surface);color:var(--ink);margin:auto}.fi-dialog[open]{display:grid;gap:13px}.fi-dialog::backdrop{background:#020617b0}.fi .fi-check{display:flex;align-items:flex-start;gap:8px}.fi-check input{width:18px;height:18px;accent-color:#14b8a6;flex:none}
@media(max-width:1000px){.fi-filters,.fi-filters.history{grid-template-columns:repeat(2,minmax(0,1fr))}.fi-filters input{grid-column:1/-1}.fi-tablehead{display:none}.fi-client{grid-template-columns:repeat(2,minmax(0,1fr));padding:12px 8px;align-items:start}.fi-person,.fi-state,.fi-actions{grid-column:1/-1}.fi .fi-actions{justify-content:flex-start}.fi-mobile{display:block!important}}
@media(max-width:600px){.fi{padding:14px 8px 94px}.fi-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.fi .fi-kpi{padding:11px}.fi-tabs button{font-size:12px;flex-direction:column;gap:4px;padding:8px 3px}.fi-card{padding:11px}.fi-templates,.fi-grid{grid-template-columns:1fr}.fi-history{grid-template-columns:minmax(0,1fr) auto}.fi-history>div:first-child{grid-column:1/-1}.fi .fi-actions button{flex:1}.fi-dialog{padding:13px}.fi-spread>div:first-child{min-width:0}}
`;
