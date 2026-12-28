"use client";

// FidelizaPRO | NEG-38.4.3.3.2.3
// app/panel/clientes/solicitudes/page.tsx
// Bandeja protegida por los permisos efectivos y el contexto operativo.
// No se crea una ficha ni se emite una invitacion hasta confirmar la identidad.
import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import {ArrowLeft,CheckCircle2,Copy,Gift,MessageCircle,RefreshCw,ShieldCheck,UserRoundPlus,X} from "lucide-react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
import {useIdiomaPanel,useContextoCuentaPanel} from "../../EstructuraPanel";
import {traducir} from "../../IdiomasPanel";
import {contextoSolicitudesCliente,listarSolicitudesCliente,resolverSolicitudCliente} from "../AccionesFichaCliente";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PHONE=/^\+[1-9][0-9]{6,14}$/;
const TOKEN=/^[0-9a-f]{64}$/;
const PAGE=25;
const PORTAL="https://fidelizapro.vercel.app";
type Scope={businessId:string;userId:string};
type Item={id:string;nombre:string;telefono:string;correo:string|null;birth_date:string|null;creado_at:string;expira_at:string;tiene_referido:boolean};
type Listado={total:number;items:Item[]};
type Invite={businessId:string;customerId:string;nombre:string;telefono:string;token:string;vence:string};
type Idioma="ES"|"EN"|"PT"|"FR"|"IT";
type Decision={item:Item;accion:"approve"|"reject"};
type Aviso="error"|"access"|"rejected"|"existing"|"limit"|"expired"|"uncertain"|"approved"|"copied"|"copyError";
const locales={ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"} as const;
const text={
 ES:{title:"Solicitudes de registro",intro:"Verifica y aprueba las solicitudes recibidas desde el registro público.",back:"Mis clientes",pending:"Pendientes",refresh:"Actualizar",loading:"Consultando solicitudes…",empty:"No tienes solicitudes pendientes.",name:"Cliente",phone:"Celular",email:"Correo",birth:"Cumpleaños",none:"No registrado",received:"Recibida",expires:"Vence",referral:"Solicitud por referido",approve:"Aprobar alta",reject:"Rechazar",approveTitle:"Confirmar alta",rejectTitle:"Rechazar solicitud",verify:"Confirmo que verifiqué la identidad del titular y que este número le pertenece.",approveInfo:"Se creará una ficha nueva con su QR personal y, si informó su cumpleaños, se incorporará al módulo correspondiente. No se asignan puntos por aprobar.",rejectInfo:"La solicitud dejará de estar pendiente. No se creará una ficha.",cancel:"Cancelar",confirm:"Confirmar",working:"Procesando…",prev:"Anterior",next:"Siguiente",page:"Página",invite:"Cliente registrado",private:"Comparte este enlace privado únicamente con el titular verificado. Es de un solo uso y vence en 24 horas. Al cerrar esta sección no se volverá a mostrar el enlace; puedes gestionar la invitación desde Mis clientes.",copy:"Copiar enlace",whatsapp:"Enviar por WhatsApp",close:"Ocultar enlace",expiry:"Vencimiento",error:"No se pudieron cargar las solicitudes. Actualiza para reintentar.",access:"No hay un único negocio autorizado para esta cuenta.",rejected:"Solicitud rechazada.",existing:"Existe una ficha con datos coincidentes. Revisa Mis clientes; no se modificó su acceso.",limit:"Se alcanzó el límite de clientes de la membresía.",expired:"La solicitud ya no está pendiente o venció. Actualiza la bandeja.",uncertain:"No se pudo confirmar el resultado. Revisa Mis clientes y actualiza la bandeja antes de intentar otra operación.",approved:"El alta ya fue aprobada. Gestiona su acceso en Mis clientes.",copied:"Enlace copiado.",copyError:"No se pudo copiar. Selecciona el enlace y cópialo manualmente.",confirmShare:"Abre WhatsApp y revisa el destinatario antes de enviar.",
 message:(n:string,url:string)=>"Hola "+n+". Tu tarjeta digital de fidelización está lista. Abre este enlace privado para activarla y crear tu PIN personal:\n\n"+url+"\n\nEl enlace es de un solo uso. ¡Te esperamos!"},
 EN:{title:"Registration requests",intro:"Verify and approve requests received through public registration.",back:"My customers",pending:"Pending",refresh:"Refresh",loading:"Loading requests…",empty:"No pending requests.",name:"Customer",phone:"Mobile",email:"Email",birth:"Birthday",none:"Not provided",received:"Received",expires:"Expires",referral:"Referral request",approve:"Approve registration",reject:"Reject",approveTitle:"Confirm registration",rejectTitle:"Reject request",verify:"I confirm I verified the holder's identity and that this phone number belongs to them.",approveInfo:"A new customer record and personal QR will be created. If a birthday was provided, it will be added to the birthday module. Approval does not award points.",rejectInfo:"The request will no longer be pending. No customer record will be created.",cancel:"Cancel",confirm:"Confirm",working:"Processing…",prev:"Previous",next:"Next",page:"Page",invite:"Customer registered",private:"Share this private link only with the verified holder. It is single-use and expires in 24 hours. Closing this section hides the link; manage the invitation in My customers.",copy:"Copy link",whatsapp:"Send via WhatsApp",close:"Hide link",expiry:"Expires",error:"Could not load requests. Refresh to retry.",access:"There is no single authorized business for this account.",rejected:"Request rejected.",existing:"A record has matching details. Check My customers; its access was not changed.",limit:"The membership customer limit has been reached.",expired:"The request is no longer pending or has expired. Refresh the inbox.",uncertain:"The result could not be confirmed. Check My customers and refresh before attempting another operation.",approved:"Registration was already approved. Manage access in My customers.",copied:"Link copied.",copyError:"Could not copy. Select the link and copy it manually.",confirmShare:"Open WhatsApp and check the recipient before sending.",message:(n:string,url:string)=>"Hello "+n+". Your digital loyalty card is ready. Open this private link to activate it and create your personal PIN:\n\n"+url+"\n\nThis link is single-use. See you soon!"},
 PT:{title:"Solicitações de cadastro",intro:"Verifique e aprove as solicitações do cadastro público.",back:"Meus clientes",pending:"Pendentes",refresh:"Atualizar",loading:"Consultando solicitações…",empty:"Não há solicitações pendentes.",name:"Cliente",phone:"Celular",email:"E-mail",birth:"Aniversário",none:"Não informado",received:"Recebida",expires:"Expira",referral:"Solicitação por indicação",approve:"Aprovar cadastro",reject:"Rejeitar",approveTitle:"Confirmar cadastro",rejectTitle:"Rejeitar solicitação",verify:"Confirmo que verifiquei a identidade do titular e que este número pertence a ele.",approveInfo:"Será criado um novo cadastro com QR pessoal. Se informou o aniversário, ele será incluído no módulo correspondente. A aprovação não concede pontos.",rejectInfo:"A solicitação deixará de estar pendente. Nenhum cadastro será criado.",cancel:"Cancelar",confirm:"Confirmar",working:"Processando…",prev:"Anterior",next:"Próximo",page:"Página",invite:"Cliente cadastrado",private:"Compartilhe este link privado somente com o titular verificado. É de uso único e vence em 24 horas. Ao fechar, o link será ocultado; gerencie o convite em Meus clientes.",copy:"Copiar link",whatsapp:"Enviar por WhatsApp",close:"Ocultar link",expiry:"Vencimento",error:"Não foi possível carregar. Atualize para tentar novamente.",access:"Não há um único negócio autorizado para esta conta.",rejected:"Solicitação rejeitada.",existing:"Existe um cadastro com dados coincidentes. Consulte Meus clientes; o acesso não foi alterado.",limit:"O limite de clientes da assinatura foi atingido.",expired:"A solicitação não está mais pendente ou venceu. Atualize.",uncertain:"Não foi possível confirmar o resultado. Consulte Meus clientes e atualize antes de tentar outra operação.",approved:"Cadastro já aprovado. Gerencie o acesso em Meus clientes.",copied:"Link copiado.",copyError:"Não foi possível copiar. Selecione o link e copie manualmente.",confirmShare:"Abra o WhatsApp e confira o destinatário antes de enviar.",message:(n:string,url:string)=>"Olá "+n+". Seu cartão digital de fidelidade está pronto. Abra este link privado para ativá-lo e criar seu PIN pessoal:\n\n"+url+"\n\nO link é de uso único. Até logo!"},
 FR:{title:"Demandes d’inscription",intro:"Vérifiez et approuvez les demandes reçues via l’inscription publique.",back:"Mes clients",pending:"En attente",refresh:"Actualiser",loading:"Consultation des demandes…",empty:"Aucune demande en attente.",name:"Client",phone:"Portable",email:"E-mail",birth:"Anniversaire",none:"Non renseigné",received:"Reçue",expires:"Expire",referral:"Demande par parrainage",approve:"Approuver",reject:"Refuser",approveTitle:"Confirmer l’inscription",rejectTitle:"Refuser la demande",verify:"Je confirme avoir vérifié l’identité du titulaire et que ce numéro lui appartient.",approveInfo:"Une nouvelle fiche et un QR personnel seront créés. L’anniversaire, si fourni, sera ajouté au module correspondant. L’approbation n’attribue aucun point.",rejectInfo:"La demande ne sera plus en attente. Aucune fiche ne sera créée.",cancel:"Annuler",confirm:"Confirmer",working:"Traitement…",prev:"Précédent",next:"Suivant",page:"Page",invite:"Client inscrit",private:"Partagez ce lien privé uniquement avec le titulaire vérifié. Il est à usage unique et expire dans 24 heures. La fermeture masque le lien ; gérez l’invitation dans Mes clients.",copy:"Copier le lien",whatsapp:"Envoyer par WhatsApp",close:"Masquer le lien",expiry:"Expiration",error:"Impossible de charger les demandes. Actualisez pour réessayer.",access:"Aucun commerce unique autorisé pour ce compte.",rejected:"Demande refusée.",existing:"Une fiche correspond aux coordonnées. Consultez Mes clients ; son accès n’a pas changé.",limit:"La limite de clients de l’abonnement est atteinte.",expired:"La demande a expiré ou n’est plus en attente. Actualisez.",uncertain:"Résultat non confirmé. Vérifiez Mes clients et actualisez avant de réessayer.",approved:"Inscription déjà approuvée. Gérez l’accès dans Mes clients.",copied:"Lien copié.",copyError:"Copie impossible. Sélectionnez et copiez le lien manuellement.",confirmShare:"Ouvrez WhatsApp et vérifiez le destinataire avant l’envoi.",message:(n:string,url:string)=>"Bonjour "+n+". Votre carte de fidélité numérique est prête. Ouvrez ce lien privé pour l’activer et créer votre PIN personnel :\n\n"+url+"\n\nLe lien est à usage unique. À bientôt !"},
 IT:{title:"Richieste di iscrizione",intro:"Verifica e approva le richieste ricevute dall’iscrizione pubblica.",back:"I miei clienti",pending:"In attesa",refresh:"Aggiorna",loading:"Caricamento delle richieste…",empty:"Nessuna richiesta in attesa.",name:"Cliente",phone:"Cellulare",email:"E-mail",birth:"Compleanno",none:"Non indicato",received:"Ricevuta",expires:"Scade",referral:"Richiesta da invito",approve:"Approva iscrizione",reject:"Rifiuta",approveTitle:"Conferma iscrizione",rejectTitle:"Rifiuta richiesta",verify:"Confermo di aver verificato l’identità del titolare e che questo numero gli appartiene.",approveInfo:"Verrà creata una scheda con QR personale. Il compleanno, se indicato, sarà aggiunto al modulo corrispondente. L’approvazione non assegna punti.",rejectInfo:"La richiesta non sarà più in attesa. Non verrà creata alcuna scheda.",cancel:"Annulla",confirm:"Conferma",working:"Elaborazione…",prev:"Precedente",next:"Successiva",page:"Pagina",invite:"Cliente registrato",private:"Condividi questo link privato solo con il titolare verificato. È monouso e scade in 24 ore. Chiudendo questa sezione il link verrà nascosto; gestisci l’invito in I miei clienti.",copy:"Copia link",whatsapp:"Invia tramite WhatsApp",close:"Nascondi link",expiry:"Scadenza",error:"Impossibile caricare le richieste. Aggiorna per riprovare.",access:"Nessuna attività unica autorizzata per questo account.",rejected:"Richiesta rifiutata.",existing:"Una scheda ha dati corrispondenti. Controlla I miei clienti; l’accesso non è stato modificato.",limit:"È stato raggiunto il limite clienti dell’abbonamento.",expired:"La richiesta è scaduta o non è più in attesa. Aggiorna.",uncertain:"Impossibile confermare il risultato. Controlla I miei clienti e aggiorna prima di riprovare.",approved:"Iscrizione già approvata. Gestisci l’accesso in I miei clienti.",copied:"Link copiato.",copyError:"Impossibile copiare. Seleziona il link e copialo manualmente.",confirmShare:"Apri WhatsApp e verifica il destinatario prima di inviare.",message:(n:string,url:string)=>"Ciao "+n+". La tua carta fedeltà digitale è pronta. Apri questo link privato per attivarla e creare il tuo PIN personale:\n\n"+url+"\n\nIl link è monouso. A presto!"}
} as const;

const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const uuid=(v:unknown):v is string=>typeof v==="string"&&UUID.test(v);
const instant=(v:unknown):v is string=>typeof v==="string"&&Number.isFinite(Date.parse(v));
function fecha(v:unknown):v is string{
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<"1900-01-01")return false;
 const [y,m,d]=v.split("-").map(Number),n=new Date(Date.UTC(y,m-1,d));
 return n.getUTCFullYear()===y&&n.getUTCMonth()===m-1&&n.getUTCDate()===d;
}
function parseList(v:unknown,businessId:string):Listado{
 const r=obj(v);
 if(r.business_id!==businessId||!Number.isSafeInteger(r.total)||Number(r.total)<0||!Array.isArray(r.items)||r.items.length>PAGE)throw Error("respuesta");
 const items:Item[]=r.items.map(x=>{
  const a=obj(x);
  if(!uuid(a.id)||typeof a.nombre!=="string"||!a.nombre.trim()||a.nombre.length>150||typeof a.telefono!=="string"||!PHONE.test(a.telefono)
   ||(a.correo!==null&&typeof a.correo!=="string")||(a.birth_date!==null&&!fecha(a.birth_date))
   ||!instant(a.creado_at)||!instant(a.expira_at)||typeof a.tiene_referido!=="boolean")throw Error("solicitud");
  return {id:a.id,nombre:a.nombre,telefono:a.telefono,correo:a.correo as string|null,birth_date:a.birth_date as string|null,creado_at:a.creado_at,expira_at:a.expira_at,tiene_referido:a.tiene_referido};
 });
 if(new Set(items.map(x=>x.id)).size!==items.length)throw Error("duplicado");
 return {total:Number(r.total),items};
}
function parseInvite(v:unknown,s:Scope,item:Item):Invite{
 const r=obj(v),i=obj(r.invitacion);
 if(r.ok!==true||r.estado!=="approved"||!uuid(r.customer_id)||i.business_id!==s.businessId||i.mode!=="initial"
  ||typeof i.token!=="string"||!TOKEN.test(i.token)||!instant(i.expires_at)||Date.parse(i.expires_at)<=Date.now())throw Error("invitacion");
 return {businessId:s.businessId,customerId:r.customer_id,nombre:item.nombre,telefono:item.telefono,token:i.token,vence:i.expires_at};
}
export default function SolicitudesAutorregistro(){
 const idioma=useIdiomaPanel() as Idioma;
 const t=text[idioma]??text.ES,locale=locales[idioma]??locales.ES;
 const supabase=useMemo(()=>createClient(),[]);
 const [list,setList]=useState<Listado|null>(null),[loading,setLoading]=useState(true),[offset,setOffset]=useState(0);
 const [aviso,setAviso]=useState<Aviso|null>(null),[decision,setDecision]=useState<Decision|null>(null),[verified,setVerified]=useState(false);
 const [busy,setBusy]=useState(false),[invite,setInvite]=useState<Invite|null>(null);
 const scope=useRef<Scope|null>(null),generation=useRef(0),seq=useRef(0),alive=useRef(false),lock=useRef(false);
 const actor=useRef<string|null>(null),noticeRef=useRef<HTMLDivElement>(null);
 const cuenta=useContextoCuentaPanel();
 const negocio=cuenta?.estado==="unico"&&cuenta.negocios.length===1?cuenta.negocio:null;
 const coincide=!!negocio&&!!cuenta&&(!scope.current||(scope.current.businessId===negocio.id&&scope.current.userId===cuenta.usuario.id));
 const permiso=(p:"clientes"|"registro"|"accesos_clientes")=>coincide&&!!negocio&&(
  negocio.enforcement===true?negocio.permisos?.[p]===true:
  negocio.enforcement===false&&(negocio.modo==="propietario"||negocio.modo==="legado"));
 const verRegistro=permiso("registro"),verClientes=permiso("clientes");
 const puedeAprobar=verRegistro&&verClientes&&permiso("accesos_clientes");
 const back=verClientes?"/panel/clientes":"/panel";
 const backText=verClientes?t.back:traducir(idioma,"inicio");
 const avisoPermiso={ES:"Para aprobar y emitir el acceso privado necesitas también permisos de clientes y accesos de clientes.",EN:"Approval and issuing private access also require customer and customer-access permissions.",PT:"A aprovação e emissão do acesso privado também exigem permissões de clientes e acessos.",FR:"L’approbation et l’émission de l’accès privé nécessitent aussi les droits clients et accès clients.",IT:"Per approvare ed emettere l’accesso privato servono anche i permessi clienti e accessi clienti."}[idioma];

 const invalidate=useCallback(()=>{
  generation.current++;seq.current++;scope.current=null;actor.current=null;
  setList(null);setInvite(null);setDecision(null);setVerified(false);setLoading(false);setAviso("access");
 },[]);
 const load=useCallback(async(pos:number,preserveNotice=false)=>{
  const g=generation.current,request=++seq.current;
  const current=()=>alive.current&&g===generation.current&&request===seq.current;
  setLoading(true);setList(null);setDecision(null);setVerified(false);
  if(!preserveNotice)setAviso(null);
  try{
   const ctx=await contextoSolicitudesCliente();
   if(!current())return;
   if(!ctx.success){invalidate();return;}
   const {usuarioId,negocioId}=ctx.ambito;
   if(actor.current&&actor.current!==usuarioId){invalidate();return;}
   if(scope.current&&scope.current.businessId!==negocioId){invalidate();return;}
   actor.current=usuarioId;
   const s={businessId:negocioId,userId:usuarioId};scope.current=s;
   const fetchPage=async(p:number)=>{
    const {data,error}=await listarSolicitudesCliente({usuarioId:s.userId,negocioId:s.businessId},p);
    if(error)throw Error("consulta");
    return parseList(data,s.businessId);
   };
   let result=await fetchPage(pos);
   if(!current())return;
   if(pos>0&&pos>=result.total){pos=Math.max(0,Math.floor((result.total-1)/PAGE)*PAGE);result=await fetchPage(pos);}
   if(current()){setList(result);setOffset(pos);}
  }catch{if(current()){setList(null);setInvite(null);setAviso("error");}}
  finally{if(current())setLoading(false);}
 },[invalidate]);
 useEffect(()=>{
  alive.current=true;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   if(event==="SIGNED_OUT"||(actor.current&&session?.user?.id&&session.user.id!==actor.current))invalidate();
  });
  void load(0);
  return()=>{alive.current=false;generation.current++;seq.current++;scope.current=null;actor.current=null;subscription.unsubscribe();};
 },[supabase,load,invalidate]);
 useEffect(()=>{if(!invite)return;const timer=window.setTimeout(()=>{setInvite(null);setAviso("expired");},Math.max(0,Date.parse(invite.vence)-Date.now()));return()=>window.clearTimeout(timer);},[invite]);
 useEffect(()=>{if(invite||aviso)noticeRef.current?.focus();},[invite,aviso]);

 async function resolve(){
  const s=scope.current,d=decision,g=generation.current;
  if(!s||!d||!verRegistro||busy||lock.current||loading||invite||(d.accion==="approve"&&(!verified||!puedeAprobar)))return;
  lock.current=true;setBusy(true);setAviso(null);
  const current=()=>alive.current&&g===generation.current;
  try{
   const {data,error}=await resolverSolicitudCliente(
    {usuarioId:s.userId,negocioId:s.businessId},d.item.id,d.accion,d.accion==="approve"&&verified);
   if(!current())return;
   if(error)throw Error("resultado");
   const r=obj(data);
   if(d.accion==="approve"&&r.ok===true&&r.estado==="approved"){
    const emitida=parseInvite(r,s,d.item);
    setInvite(emitida);
    setList(prev=>prev?{total:Math.max(0,prev.total-1),items:prev.items.filter(x=>x.id!==d.item.id)}:null);
    setDecision(null);setVerified(false);
    // Conserva el enlace de un uso en memoria hasta que el administrador lo
    // copie, comparta o cierre; un fallo de recarga no debe ocultarlo.
    return;
   }else if(d.accion==="reject"&&r.ok===true&&r.estado==="rejected"){setAviso("rejected");}
   else if(r.ok===true&&r.estado==="already_approved"){setAviso("approved");}
   else if(r.ok===false&&r.code==="existing_customer"){setAviso("existing");}
   else if(r.ok===false&&r.code==="plan_limit"){setAviso("limit");}
   else if(r.ok===false&&(r.code==="expired"||r.code==="not_pending")){setAviso("expired");}
   else throw Error("resultado");
   setDecision(null);setVerified(false);await load(offset,true);
  }catch{
   if(current()){setDecision(null);setVerified(false);setList(null);setInvite(null);setAviso("uncertain");}
  }finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 // No conservar datos o enlaces si se retira la autorizacion.
 useEffect(()=>{
  if(cuenta&&scope.current&&!verRegistro)invalidate();
  else if(cuenta&&!puedeAprobar){setInvite(null);if(decision?.accion==="approve"){setDecision(null);setVerified(false);}}
 },[cuenta,verRegistro,puedeAprobar,decision,invalidate]);
 const enlace=invite?PORTAL+"/negocio/"+encodeURIComponent(invite.businessId)+"/cliente#device="+invite.token:"";
 async function copiar(){
  const i=invite,g=generation.current;
  if(!puedeAprobar||!i||Date.parse(i.vence)<=Date.now())return;
  try{await navigator.clipboard.writeText(enlace);if(alive.current&&generation.current===g)setAviso("copied");}
  catch{if(alive.current&&generation.current===g)setAviso("copyError");}
 }
 function whatsapp(){
  if(!puedeAprobar||!invite||Date.parse(invite.vence)<=Date.now())return;
  window.open("https://wa.me/"+invite.telefono.slice(1)+"?text="+encodeURIComponent(t.message(invite.nombre,enlace)),"_blank","noopener,noreferrer");
 }
 const fmtInstant=(v:string)=>new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short"}).format(new Date(v));
 const fmtBirth=(v:string)=>new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(v+"T00:00:00Z"));
 const format=(v:number)=>new Intl.NumberFormat(locale).format(v);
 if(!verRegistro)return <main className="ar-admin">
  <Link className="ar-admin-btn" href={back}><ArrowLeft size={18}/>{backText}</Link>
  <h1>{t.title}</h1><p role="status">{!cuenta?t.loading:t.access}</p>
  <button type="button" onClick={()=>void load(0)} disabled={loading||busy}>{t.refresh}</button>
  <style>{css}</style>
 </main>;
 return <main className="ar-admin">
  <Link className="ar-admin-btn" href={back}><ArrowLeft size={18} aria-hidden="true"/>{backText}</Link>
  <h1>{t.title}</h1><p className="ar-muted">{t.intro}</p>{!puedeAprobar&&<p className="ar-muted">{avisoPermiso}</p>}
  <section className="ar-summary">
   <div><span>{t.pending}</span><strong>{list?format(list.total):"—"}</strong></div>
   <button type="button" onClick={()=>void load(offset)} disabled={loading||busy||!!invite}><RefreshCw size={17} aria-hidden="true"/>{t.refresh}</button>
  </section>
  {invite&&puedeAprobar&&<section className="ar-invite" ref={noticeRef} tabIndex={-1}>
   <h2><CheckCircle2 size={23} aria-hidden="true"/>{t.invite}</h2><strong>{invite.nombre}</strong><p>{t.private}</p>
   <label>{t.expiry}: {fmtInstant(invite.vence)}<input aria-label={t.copy} readOnly value={enlace} onFocus={e=>e.currentTarget.select()} /></label>
   <div className="ar-buttons">
    <button type="button" onClick={()=>void copiar()}><Copy size={18} aria-hidden="true"/>{t.copy}</button>
    <button type="button" className="ar-wa" onClick={whatsapp}><MessageCircle size={19} aria-hidden="true"/>{t.whatsapp}</button>
    <button type="button" onClick={()=>{setInvite(null);setAviso(null);void load(offset);}}><X size={16} aria-hidden="true"/>{t.close}</button>
   </div><small>{t.confirmShare}</small>
  </section>}
  {aviso&&<div className="ar-notice" role={aviso==="copied"||aviso==="rejected"||aviso==="approved"?"status":"alert"} tabIndex={-1} ref={invite?undefined:noticeRef}>
    {t[aviso]} {["existing","approved","uncertain"].includes(aviso)&&<Link href={back}>{backText}</Link>}
  </div>}
  {loading?<p role="status">{t.loading}</p>:list&&list.items.length===0?<p>{t.empty}</p>:list&&<>
   <div className="ar-grid">
    {list.items.map(item=><article className="ar-card" key={item.id}>
     <h2><UserRoundPlus size={22} aria-hidden="true"/>{item.nombre}</h2>
     <dl><div><dt>{t.phone}</dt><dd>{item.telefono}</dd></div><div><dt>{t.email}</dt><dd>{item.correo||t.none}</dd></div>
     <div><dt><Gift size={15} aria-hidden="true"/> {t.birth}</dt><dd>{item.birth_date?fmtBirth(item.birth_date):t.none}</dd></div>
     <div><dt>{t.received}</dt><dd>{fmtInstant(item.creado_at)}</dd></div><div><dt>{t.expires}</dt><dd>{fmtInstant(item.expira_at)}</dd></div></dl>
     {item.tiene_referido&&<p className="ar-ref">{t.referral}</p>}
     {decision?.item.id===item.id?<div className="ar-confirm">
      <h3>{decision.accion==="approve"?t.approveTitle:t.rejectTitle}</h3>
      <p>{decision.accion==="approve"?t.approveInfo:t.rejectInfo}</p>
      {decision.accion==="approve"&&<label><input type="checkbox" checked={verified} disabled={busy} onChange={e=>setVerified(e.target.checked)}/>{t.verify}</label>}
      <div className="ar-buttons"><button type="button" disabled={busy} onClick={()=>{setDecision(null);setVerified(false);}}>{t.cancel}</button>
       <button className={decision.accion==="approve"?"ar-positive":"ar-negative"} type="button" disabled={busy||!!invite||(decision.accion==="approve"&&(!verified||!puedeAprobar))} onClick={()=>void resolve()}>{busy?t.working:t.confirm}</button></div>
     </div>:<div className="ar-buttons">
       <button type="button" className="ar-positive" disabled={!puedeAprobar||busy||!!decision||!!invite} onClick={()=>{setVerified(false);setDecision({item,accion:"approve"});}}><ShieldCheck size={18} aria-hidden="true"/>{t.approve}</button>
       <button type="button" className="ar-negative" disabled={busy||!!decision||!!invite} onClick={()=>{setVerified(false);setDecision({item,accion:"reject"});}}>{t.reject}</button>
     </div>}
    </article>)}
   </div>
   {list.total>PAGE&&<nav className="ar-pager"><button type="button" disabled={offset===0||busy||!!decision||!!invite} onClick={()=>void load(Math.max(0,offset-PAGE))}>{t.prev}</button><span>{t.page} {format(Math.floor(offset/PAGE)+1)} / {format(Math.max(1,Math.ceil(list.total/PAGE)))}</span><button type="button" disabled={offset+PAGE>=list.total||busy||!!decision||!!invite} onClick={()=>void load(offset+PAGE)}>{t.next}</button></nav>}
  </>}
  <style>{css}</style>
 </main>;
}
const css=`
.ar-admin{display:grid;gap:16px;min-width:0;color:var(--fp-text,#f8fafc)}.ar-admin h1,.ar-admin h2,.ar-admin h3,.ar-admin p{margin:0;overflow-wrap:anywhere}.ar-admin h1{font-size:27px}.ar-admin h2{font-size:18px;display:flex;align-items:center;gap:8px}.ar-admin h3{font-size:16px}.ar-admin .ar-muted,.ar-admin small,.ar-admin dt{color:var(--fp-muted,#94a3b8);line-height:1.5}
.ar-admin button,.ar-admin .ar-admin-btn{min-height:44px;padding:9px 13px;border:1px solid var(--fp-border,#64748b);border-radius:10px;background:var(--fp-surface,#1b2535);color:var(--fp-text,#f8fafc);display:inline-flex;gap:7px;align-items:center;justify-content:center;font:inherit;cursor:pointer;text-decoration:none;text-align:center;overflow-wrap:anywhere}.ar-admin .ar-admin-btn{justify-self:start}.ar-admin button:disabled{opacity:.5;cursor:not-allowed}.ar-admin button:focus-visible,.ar-admin a:focus-visible,.ar-admin input:focus-visible{outline:2px solid #14b8a6;outline-offset:3px}.ar-admin .ar-summary,.ar-admin .ar-card,.ar-admin .ar-invite{padding:16px;border:1px solid var(--fp-border,#64748b);border-radius:14px;background:var(--fp-surface,#1b2535);min-width:0}.ar-admin .ar-summary{display:flex;justify-content:space-between;align-items:center;gap:12px}.ar-admin .ar-summary div{display:grid;gap:5px}.ar-admin .ar-summary strong{font-size:30px}.ar-admin .ar-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,315px),1fr));gap:13px}.ar-admin .ar-card,.ar-admin .ar-invite,.ar-admin .ar-confirm{display:grid;gap:12px;align-content:start}.ar-admin .ar-card dl{display:grid;gap:7px;margin:0}.ar-admin .ar-card dl>div{display:grid;grid-template-columns:minmax(82px,1fr) minmax(0,1.6fr);gap:10px;align-items:start}.ar-admin .ar-card dd{margin:0;overflow-wrap:anywhere}.ar-admin .ar-card dt svg{vertical-align:middle}.ar-admin .ar-ref{color:var(--fp-text,#f8fafc);border-left:3px solid #f5b942;padding-left:9px}.ar-admin .ar-confirm{padding:12px;border:1px solid var(--fp-border,#64748b);border-radius:10px}.ar-admin .ar-confirm label{display:flex;align-items:flex-start;gap:10px;line-height:1.5}.ar-admin .ar-confirm input[type=checkbox]{width:19px;height:19px;flex-shrink:0;accent-color:#0f766e}.ar-admin .ar-buttons,.ar-admin .ar-pager{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.ar-admin .ar-pager{justify-content:space-between}.ar-admin button.ar-positive{background:#0f766e;color:#fff;border-color:#0f766e}.ar-admin button.ar-negative{border-color:#dc2626}.ar-admin button.ar-wa{background:#166534;border-color:#166534;color:#fff}.ar-admin .ar-invite{border-color:#14b8a6}.ar-admin .ar-invite h2 svg{color:#14b8a6;flex-shrink:0}.ar-admin .ar-invite input{margin-top:6px;box-sizing:border-box;width:100%;min-height:44px;font:inherit;color:var(--fp-text,#f8fafc);background:var(--fp-field,#111827);border:1px solid var(--fp-border,#64748b);border-radius:8px;padding:9px}.ar-admin .ar-notice{padding:12px;border:1px solid #14b8a6;border-radius:10px;line-height:1.5}.ar-admin .ar-notice a{color:inherit;text-decoration:underline}
`;
