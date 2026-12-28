"use client";
// FidelizaPRO | NEG-38.4.2.3 | app/equipo/aceptar/page.tsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ShieldCheck, LockKeyhole, Mail, CheckCircle2, UserPlus, Sun, Moon, ArrowRight, RefreshCw, Building2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CLAVE_IDIOMA, CLAVE_TEMA, IDIOMAS, esIdiomaPanel, type IdiomaPanel } from "../../panel/IdiomasPanel";

type View = "loading"|"missing"|"auth_required"|"email_unconfirmed"|"unavailable"|"preview"|"activated"|"owner_review"|"rollout_pending"|"error";
type Invite = {id:string;business_name:string;role:"admin"|"employee";version:number;expires_at:string;permissions:string[];ready:boolean};
type Api = {ok:boolean;state:string;email?:string;invitation?:Invite};
type Message = "sent"|"auth_error"|"changed"|"email_error"|"service_error"|null;
type Lines = readonly [string,string,string,string,string];

const text:Record<string,Lines>={
  title:["Invitación de equipo","Team invitation","Convite de equipe","Invitation d'équipe","Invito al team"],
  subtitle:["Accede de forma segura al equipo de tu negocio.","Securely join your business team.","Acesse com segurança a equipe do seu negócio.","Rejoignez votre équipe en toute sécurité.","Accedi in sicurezza al team della tua attività."],
  loading:["Verificando acceso…","Checking access…","Verificando acesso…","Vérification de l'accès…","Verifica dell'accesso…"],
  email:["Correo electrónico","Email address","E-mail","Adresse e-mail","Indirizzo email"],
  sameEmail:["Usa el mismo correo al que el negocio te invitó.","Use the email address invited by the business.","Use o e-mail convidado pelo negócio.","Utilisez l'adresse invitée par l'entreprise.","Usa l'email invitata dall'attività."],
  send:["Enviar enlace seguro","Send secure link","Enviar link seguro","Envoyer un lien sécurisé","Invia link sicuro"],
  sending:["Procesando…","Processing…","Processando…","Traitement…","Elaborazione…"],
  password:["Contraseña","Password","Senha","Mot de passe","Password"],
  withPassword:["Tengo una contraseña","I have a password","Tenho uma senha","J'ai un mot de passe","Ho una password"],
  enter:["Iniciar sesión","Sign in","Entrar","Se connecter","Accedi"],
  sent:["Revisa tu correo y abre el enlace en este mismo navegador. Si recibiste un código, escríbelo abajo.","Check your email and open the link in this same browser. If you received a code, enter it below.","Verifique seu e-mail e abra o link neste navegador. Se recebeu um código, digite-o abaixo.","Consultez vos e-mails et ouvrez le lien dans ce navigateur. Si vous avez reçu un code, saisissez-le ci-dessous.","Controlla l'email e apri il link in questo browser. Se hai ricevuto un codice, inseriscilo qui sotto."],
  otp:["Código del correo","Email code","Código do e-mail","Code reçu par e-mail","Codice email"],
  verify:["Verificar código","Verify code","Verificar código","Vérifier le code","Verifica codice"],
  retry:["Volver a consultar","Check again","Consultar novamente","Vérifier à nouveau","Controlla di nuovo"],
  resend:["Reenviar enlace","Resend link","Reenviar link","Renvoyer le lien","Invia di nuovo"],
  wrong:["Cambiar de cuenta","Switch account","Trocar de conta","Changer de compte","Cambia account"],
  switchConfirm:["¿Cerrar la sesión actual en este navegador para utilizar otro correo?","Sign out in this browser to use another email?","Encerrar a sessão neste navegador para usar outro e-mail?","Se déconnecter dans ce navigateur pour utiliser une autre adresse ?","Uscire in questo browser per usare un'altra email?"],
  missing:["No hay una invitación pendiente en este navegador.","There is no pending invitation in this browser.","Não há convite pendente neste navegador.","Aucune invitation en attente dans ce navigateur.","Nessun invito in attesa in questo browser."],
  reopen:["Si recibiste una invitación, vuelve a abrir su enlace privado. Si ya perteneces al equipo, puedes ingresar con tu correo.","If you received an invitation, reopen its private link. If you are already a team member, sign in with your email.","Se recebeu um convite, abra novamente seu link privado. Se já faz parte da equipe, entre com seu e-mail.","Si vous avez reçu une invitation, rouvrez son lien privé. Si vous êtes déjà membre, connectez-vous avec votre adresse e-mail.","Se hai ricevuto un invito, riapri il link privato. Se fai già parte del team, accedi con la tua email."],
  unconfirmed:["Tu correo todavía no está verificado. Ingresa con el enlace de confirmación recibido por correo.","Your email is not verified yet. Sign in using the confirmation link sent by email.","Seu e-mail ainda não foi verificado. Entre pelo link de confirmação recebido.","Votre adresse n'est pas encore vérifiée. Connectez-vous avec le lien de confirmation reçu.","La tua email non è ancora verificata. Accedi dal link di conferma ricevuto."],
  unavailable:["No encontramos una invitación válida para esta cuenta. Puede estar vencida, utilizada o corresponder a otro correo.","No valid invitation was found for this account. It may be expired, used or assigned to another email.","Nenhum convite válido para esta conta. Pode estar expirado, usado ou destinado a outro e-mail.","Aucune invitation valable pour ce compte. Elle peut avoir expiré, déjà été utilisée ou concerner une autre adresse.","Nessun invito valido per questo account. Potrebbe essere scaduto, utilizzato o associato a un'altra email."],
  signed:["Cuenta verificada","Verified account","Conta verificada","Compte vérifié","Account verificato"],
  business:["Negocio","Business","Negócio","Entreprise","Attività"],
  role:["Rol autorizado","Authorized role","Função autorizada","Rôle autorisé","Ruolo autorizzato"],
  admin:["Administrador","Administrator","Administrador","Administrateur","Amministratore"],
  employee:["Colaborador","Employee","Colaborador","Collaborateur","Collaboratore"],
  permissions:["Permisos asignados","Assigned permissions","Permissões atribuídas","Droits attribués","Permessi assegnati"],
  noPermissions:["No hay permisos asignados.","No permissions assigned.","Nenhuma permissão atribuída.","Aucun droit attribué.","Nessun permesso assegnato."],
  expires:["Válida hasta","Valid until","Válido até","Valable jusqu'au","Valido fino al"],
  accept:["Aceptar invitación","Accept invitation","Aceitar convite","Accepter l'invitation","Accetta invito"],
  restricted:["Solo podrás utilizar las funciones autorizadas por el propietario.","You can only use functions authorized by the owner.","Você só poderá usar funções autorizadas pelo proprietário.","Vous ne pourrez utiliser que les fonctions autorisées par le propriétaire.","Potrai usare solo le funzioni autorizzate dal proprietario."],
  rollout:["La activación todavía no está habilitada. Tu invitación no se ha utilizado.","Activation is not enabled yet. Your invitation has not been used.","A ativação ainda não está habilitada. Seu convite não foi utilizado.","L'activation n'est pas encore activée. Votre invitation n'a pas été utilisée.","L'attivazione non è ancora abilitata. Il tuo invito non è stato utilizzato."],
  success:["¡Bienvenido al equipo!","Welcome to the team!","Bem-vindo à equipe!","Bienvenue dans l'équipe !","Benvenuto nel team!"],
  successDesc:["Tu acceso se vinculó correctamente. Ya puedes ingresar con los permisos asignados.","Your access has been linked. You can now enter with your assigned permissions.","Seu acesso foi vinculado. Agora você pode entrar com as permissões atribuídas.","Votre accès est associé. Vous pouvez entrer avec les droits attribués.","Il tuo accesso è stato associato. Puoi entrare con i permessi assegnati."],
  review:["Identidad verificada","Identity verified","Identidade verificada","Identité vérifiée","Identità verificata"],
  reviewDesc:["El negocio debe revisar tu activación. No necesitas volver a aceptar esta invitación.","The business needs to review your activation. You do not need to accept the invitation again.","O negócio precisa revisar sua ativação. Não é necessário aceitar o convite novamente.","L'entreprise doit vérifier votre activation. Vous n'avez pas à accepter l'invitation à nouveau.","L'attività deve verificare la tua attivazione. Non devi accettare di nuovo l'invito."],
  panel:["Ingresar a FidelizaPRO","Enter FidelizaPRO","Entrar no FidelizaPRO","Accéder à FidelizaPRO","Accedi a FidelizaPRO"],
  auth_error:["No se pudo iniciar sesión. Revisa tus datos y vuelve a intentarlo.","Unable to sign in. Check your details and try again.","Não foi possível entrar. Verifique seus dados e tente novamente.","Connexion impossible. Vérifiez vos informations et réessayez.","Accesso non riuscito. Controlla i dati e riprova."],
  email_error:["No se pudo enviar el correo. Espera un momento e inténtalo nuevamente.","Unable to send the email. Wait a moment and try again.","Não foi possível enviar o e-mail. Aguarde e tente novamente.","Impossible d'envoyer l'e-mail. Patientez et réessayez.","Impossibile inviare l'email. Attendi e riprova."],
  changed:["La invitación cambió. Revisa los permisos actualizados antes de aceptar.","The invitation changed. Review the updated permissions before accepting.","O convite mudou. Confira as permissões atualizadas antes de aceitar.","L'invitation a changé. Vérifiez les droits actualisés avant d'accepter.","L'invito è cambiato. Controlla i permessi aggiornati prima di accettare."],
  service_error:["No se pudo verificar la conexión. Vuelve a consultar; si ya aceptaste, puedes intentar ingresar al panel.","Unable to verify the connection. Check again; if you already accepted, try entering the panel.","Não foi possível verificar a conexão. Consulte novamente; se já aceitou, tente entrar no painel.","Connexion non vérifiée. Réessayez ; si vous avez déjà accepté, essayez d'accéder au panneau.","Impossibile verificare la connessione. Riprova; se hai già accettato, prova ad accedere al pannello."],
  theme:["Cambiar tema","Change theme","Alterar tema","Changer de thème","Cambia tema"],
  language:["Idioma","Language","Idioma","Langue","Lingua"]
};
const permission:Record<string,Lines>={
  clientes:["Clientes","Customers","Clientes","Clients","Clienti"],
  registro:["Registrar clientes","Register customers","Cadastrar clientes","Inscrire les clients","Registrare clienti"],
  compras:["Compras y visitas","Purchases and visits","Compras e visitas","Achats et visites","Acquisti e visite"],
  canjes:["Canjear recompensas","Redeem rewards","Resgatar recompensas","Échanger les récompenses","Riscattare premi"],
  reversion:["Revertir operaciones","Reverse transactions","Reverter operações","Annuler les opérations","Stornare operazioni"],
  programas:["Programas de fidelización","Loyalty programs","Programas de fidelidade","Programmes de fidélité","Programmi fedeltà"],
  agenda:["Agenda comercial","Business calendar","Agenda comercial","Agenda commerciale","Agenda commerciale"],
  estadisticas:["Estadísticas","Analytics","Estatísticas","Statistiques","Statistiche"],
  exportar:["Exportación de datos","Export data","Exportar dados","Exporter les données","Esportare dati"],
  negocio:["Configuración comercial","Business settings","Configuração comercial","Paramètres commerciaux","Impostazioni aziendali"],
  crm:["CRM","CRM","CRM","CRM","CRM"],
  contactos:["Contactos","Contacts","Contatos","Contacts","Contatti"],
  cumpleanos:["Cumpleaños","Birthdays","Aniversários","Anniversaires","Compleanni"],
  inactivos:["Clientes inactivos","Inactive customers","Clientes inativos","Clients inactifs","Clienti inattivi"],
  referidos:["Referidos","Referrals","Indicações","Parrainages","Referral"],
  accesos_clientes:["Accesos de clientes","Customer access","Acessos de clientes","Accès clients","Accessi clienti"],
  historial:["Historial","History","Histórico","Historique","Cronologia"]
};
const API="/api/equipo/invitacion";
const TOKEN=/^#token=([a-f0-9]{64})$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

const CSS=[
".fte{--bg:#111827;--card:#1e293b;--field:#111827;--line:#475569;--text:#f8fafc;--muted:#cbd5e1;--blue:#2563eb;--teal:#14b8a6;min-height:100dvh;background:var(--bg);color:var(--text);display:grid;place-items:center;padding:24px 13px;font-family:inherit}",
".fte[data-theme=light]{--bg:#f1f5f9;--card:#fff;--field:#f8fafc;--line:#cbd5e1;--text:#111827;--muted:#475569;--teal:#0f766e}",
".fte *{box-sizing:border-box}.fte-shell{width:min(100%,480px);display:grid;gap:16px;padding:clamp(15px,4vw,25px);background:var(--card);border:1px solid var(--line);border-top:3px solid #14b8a6;border-radius:22px;box-shadow:0 16px 44px #0002;overflow-wrap:anywhere}",
".fte-header{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}.fte-logo{color:var(--teal);font-size:24px;font-weight:850;letter-spacing:-.9px}.fte-tools{display:flex;gap:6px;align-items:center}.fte-tools select,.fte-tools button{width:auto!important;min-width:44px;padding:7px!important}",
".fte-hero{display:grid;gap:9px;text-align:center;justify-items:center}.fte-icon{width:66px;height:66px;display:grid;place-items:center;background:#14b8a620;border:1px solid #14b8a6;border-radius:20px;color:var(--teal)}.fte h1,.fte h2,.fte p{margin:0}.fte h1{font-size:clamp(22px,5vw,28px);line-height:1.2}.fte h2{font-size:19px}.fte p{line-height:1.5}.fte small{color:var(--muted);font-size:13px;line-height:1.45}",
".fte button,.fte input,.fte select,.fte-link{font:inherit;color:var(--text);background:var(--field);border:1px solid var(--line);border-radius:11px;min-height:46px;padding:10px 12px;max-width:100%;width:100%}.fte button,.fte-link{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:700;cursor:pointer;text-decoration:none;text-align:center}.fte button:disabled{opacity:.55;cursor:not-allowed}.fte button:focus-visible,.fte input:focus-visible,.fte select:focus-visible,.fte-link:focus-visible{outline:2px solid #14b8a6;outline-offset:2px}.fte .fte-primary{color:white;background:#2563eb;border-color:#2563eb}.fte .fte-accept{color:#fff;background:#0f766e;border-color:#14b8a6}",
".fte-form,.fte-group{display:grid;gap:10px}.fte-form label{display:grid;gap:6px;font-size:14px;font-weight:650}.fte-otp{text-align:center;letter-spacing:.25em;font-size:20px!important;font-variant-numeric:tabular-nums}.fte-info{display:grid;gap:10px;border:1px solid var(--line);border-radius:14px;padding:14px;min-width:0}.fte-row{display:flex;gap:10px;align-items:center;min-width:0}.fte-row svg{color:var(--teal);flex-shrink:0}.fte-row>div{flex:1;min-width:0}.fte-role{display:inline-flex;align-items:center;padding:4px 9px;border-radius:30px;border:1px solid #d7a52c;color:var(--text);font-size:13px;font-weight:700}.fte-perms{display:grid;gap:8px;list-style:none;margin:0;padding:0}.fte-perms li{display:flex;gap:8px;align-items:flex-start;line-height:1.35;font-size:14px}.fte-perms svg{color:var(--teal);flex-shrink:0}",
".fte-note{border:1px solid #d7a52c;border-radius:12px;padding:11px;background:#f5b94215;display:flex;gap:8px;align-items:flex-start;font-size:14px}.fte-note svg{flex-shrink:0;color:#d7a52c}.fte-error{border-color:#ef4444}.fte-footer{text-align:center;display:flex;align-items:center;justify-content:center;gap:6px;color:var(--muted);font-size:12px}.fte-footer svg{color:var(--teal)}"
].join("\n");

async function request(body?:Record<string,unknown>):Promise<Api>{
  const r=await fetch(API,{
    method:body?"POST":"GET",credentials:"same-origin",cache:"no-store",
    referrerPolicy:"no-referrer",
    ...(body?{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})
  });
  const v:unknown=await r.json();
  if(!v||typeof v!=="object"||Array.isArray(v))throw new Error("response");
  const data=v as Api;
  if(typeof data.ok!=="boolean"||typeof data.state!=="string")throw new Error("response");
  return data;
}

function validInvitation(v:Invite|undefined):v is Invite{
  return !!v&&typeof v.id==="string"&&UUID.test(v.id)
    &&typeof v.business_name==="string"&&v.business_name.trim().length>0
    &&(v.role==="admin"||v.role==="employee")
    &&Number.isInteger(v.version)&&v.version>=1&&v.version<=2147483647
    &&typeof v.expires_at==="string"&&Number.isFinite(Date.parse(v.expires_at))
    &&typeof v.ready==="boolean"&&Array.isArray(v.permissions)
    &&v.permissions.length<=100&&v.permissions.every(p=>typeof p==="string");
}

export default function AceptarEquipoPage(){
  const supabase=useMemo(()=>createClient(),[]);
  const [idioma,setIdioma]=useState<IdiomaPanel>("ES");
  const [dark,setDark]=useState(true);
  const [view,setView]=useState<View>("loading");
  const [invite,setInvite]=useState<Invite|null>(null);
  const [account,setAccount]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [otp,setOtp]=useState("");
  const [method,setMethod]=useState<"magic"|"password">("magic");
  const [message,setMessage]=useState<Message>(null);
  const [sent,setSent]=useState(false);
  const [cooldown,setCooldown]=useState(0);
  const [busy,setBusy]=useState(false);
  const [sessionPresent,setSessionPresent]=useState(false);
  const [hasPending,setHasPending]=useState(false);
  const alive=useRef(false);
  const initialized=useRef(false);
  const lock=useRef(false);
  const terminal=useRef(false);
  const loadSerial=useRef(0);
  const mailSentTo=useRef("");

  const lang=Math.max(0,["ES","EN","PT","FR","IT"].indexOf(idioma));
  const t=(key:string)=>text[key]?.[lang]??text[key]?.[0]??key;
  const perm=(key:string)=>permission[key]?.[lang]??key;
  const date=(value:string)=>{
    try{return new Intl.DateTimeFormat(["es-CO","en-US","pt-BR","fr-FR","it-IT"][lang],{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));}
    catch{return "—";}
  };
  useEffect(()=>{
    try{
      const l=localStorage.getItem(CLAVE_IDIOMA);
      if(esIdiomaPanel(l))setIdioma(l);
      const th=localStorage.getItem(CLAVE_TEMA);
      if(th==="claro"||th==="oscuro")setDark(th==="oscuro");
    }catch{}
  },[]);
  const changeLanguage=(v:IdiomaPanel)=>{setIdioma(v);try{localStorage.setItem(CLAVE_IDIOMA,v);}catch{}};
  const changeTheme=()=>{setDark(v=>{try{localStorage.setItem(CLAVE_TEMA,v?"claro":"oscuro");}catch{}return !v;});};

  // La sesion local solo ayuda a mostrar la pantalla correcta;
  // el servidor valida de nuevo la identidad y los permisos.
  const refresh=useCallback(async()=>{
    if(terminal.current)return;
    const serial=++loadSerial.current;
    try{
      const auth=await supabase.auth.getSession();
      if(!alive.current||serial!==loadSerial.current||terminal.current)return;
      setSessionPresent(!!auth.data.session);
      const r=await request();
      if(!alive.current||serial!==loadSerial.current||terminal.current)return;
      setInvite(null);setAccount(typeof r.email==="string"?r.email:"");
      if(!r.ok)throw new Error("request");
      if(r.state==="preview"&&validInvitation(r.invitation)){
        setHasPending(true);setInvite(r.invitation);setView("preview");setSent(false);return;
      }
      if(["missing","auth_required","email_unconfirmed","unavailable"].includes(r.state)){
        setHasPending(r.state!=="missing");
        setView(r.state as View);return;
      }
      throw new Error("state");
    }catch{
      if(alive.current&&serial===loadSerial.current&&!terminal.current){setView("error");setMessage("service_error");}
    }
  },[supabase]);

  // El token solo se lee del fragmento inicial. No se guarda en localStorage.
  const prepare=useCallback(async()=>{
    const hash=window.location.hash;
    if(hash.startsWith("#token=")){
      const match=TOKEN.exec(hash);
      if(!match){
        try{await request({action:"clear"});}catch{}
        if(alive.current){
          window.history.replaceState(window.history.state,"",window.location.pathname+window.location.search);
          setHasPending(false);setView("missing");
        }
        return;
      }
      const result=await request({action:"prepare",token:match[1]});
      if(!result.ok||result.state!=="prepared")throw new Error("prepare");
      if(!alive.current)return;
      // El servidor conserva el token en una cookie HttpOnly temporal.
      window.history.replaceState(window.history.state,"",window.location.pathname+window.location.search);
    }
    await refresh();
  },[refresh]);

  useEffect(()=>{
    alive.current=true;initialized.current=false;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const init=async()=>{
      try{await prepare();}
      catch{if(alive.current){setView("error");setMessage("service_error");}}
      finally{if(alive.current)initialized.current=true;}
    };
    void init();
    const queue=()=>{
      if(!initialized.current||lock.current||terminal.current||window.location.hash.startsWith("#token="))return;
      if(timer!==undefined)clearTimeout(timer);
      timer=setTimeout(()=>{if(alive.current&&!lock.current&&!terminal.current)void refresh();},150);
    };
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event)=>{
      if(event==="SIGNED_IN"||event==="SIGNED_OUT"||event==="USER_UPDATED")queue();
    });
    const onVisible=()=>{if(document.visibilityState==="visible")queue();};
    const onNewLink=()=>{if(window.location.hash.startsWith("#token="))window.location.reload();};
    document.addEventListener("visibilitychange",onVisible);
    window.addEventListener("focus",queue);
    window.addEventListener("hashchange",onNewLink);
    return()=>{
      alive.current=false;initialized.current=false;loadSerial.current++;
      if(timer!==undefined)clearTimeout(timer);
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange",onVisible);
      window.removeEventListener("focus",queue);
      window.removeEventListener("hashchange",onNewLink);
    };
  },[supabase,prepare,refresh]);

  const cooling=cooldown>0;
  useEffect(()=>{
    if(!cooling)return;
    const timer=setInterval(()=>setCooldown(v=>Math.max(0,v-1)),1000);
    return()=>clearInterval(timer);
  },[cooling]);

  const run=async(fn:()=>Promise<void>,failure:Message="service_error")=>{
    if(lock.current)return;
    lock.current=true;loadSerial.current++;setBusy(true);setMessage(null);
    try{await fn();}
    catch{if(alive.current)setMessage(failure);}
    finally{lock.current=false;if(alive.current)setBusy(false);}
  };
  const authEmail=email.trim().toLowerCase();
  const send=()=>void run(async()=>{
    if(!authEmail||cooldown>0)return;
    const result=await supabase.auth.signInWithOtp({
      email:authEmail,
      options:{
        emailRedirectTo:window.location.origin+"/equipo/aceptar",
        shouldCreateUser:hasPending
      }
    });
    if(result.error){setMessage("email_error");setCooldown(15);return;}
    mailSentTo.current=authEmail;setSent(true);setOtp("");setCooldown(60);setMessage("sent");
  },"email_error");
  const signIn=()=>void run(async()=>{
    const result=await supabase.auth.signInWithPassword({email:authEmail,password});
    setPassword("");
    if(result.error||!result.data.session){setMessage("auth_error");return;}
    setSent(false);await refresh();
  },"auth_error");
  const verify=()=>void run(async()=>{
    if(!mailSentTo.current||!/^\d{6,10}$/.test(otp))return;
    const result=await supabase.auth.verifyOtp({email:mailSentTo.current,token:otp,type:"email"});
    setOtp("");
    if(result.error||!result.data.session){setMessage("auth_error");return;}
    setSent(false);await refresh();
  },"auth_error");
  const changeAccount=()=>{
    if(!window.confirm(t("switchConfirm")))return;
    void run(async()=>{
      const r=await supabase.auth.signOut({scope:"local"});
      if(r.error)throw new Error("auth");
      setEmail("");setPassword("");setOtp("");setSent(false);setCooldown(0);mailSentTo.current="";setInvite(null);setAccount("");
      await refresh();
    },"auth_error");
  };
  const retry=()=>void run(async()=>{await prepare();});
  const accept=()=>void run(async()=>{
    if(view!=="preview"||!invite?.ready)return;
    const r=await request({action:"accept",invitation_id:invite.id,version:invite.version});
    if(r.ok&&(r.state==="activated"||r.state==="owner_review")){
      terminal.current=true;setInvite(null);setHasPending(false);
      setView(r.state);return;
    }
    if(r.ok&&r.state==="rollout_pending"){setView("rollout_pending");return;}
    if(r.state==="changed"){await refresh();setMessage("changed");return;}
    if(["missing","auth_required","email_unconfirmed","unavailable"].includes(r.state)){
      await refresh();return;
    }
    setMessage("service_error");
  });

  const formVisible=view==="auth_required"||(view==="missing"&&!sessionPresent);
  const finished=view==="activated"||view==="owner_review";
  const icon=finished?<CheckCircle2 size={33}/>:view==="preview"?<Building2 size={32}/>:<UserPlus size={31}/>;

  return <main className="fte" data-theme={dark?"dark":"light"}>
    <style>{CSS}</style>
    <section className="fte-shell" aria-busy={busy||view==="loading"}>
      <header className="fte-header">
        <span className="fte-logo">FidelizaPRO</span>
        <div className="fte-tools">
          <select aria-label={t("language")} value={idioma} onChange={e=>changeLanguage(e.target.value as IdiomaPanel)}>
            {IDIOMAS.map(l=><option value={l.codigo} key={l.codigo}>{l.codigo}</option>)}
          </select>
          <button type="button" aria-label={t("theme")} onClick={changeTheme}>{dark?<Sun size={21}/>:<Moon size={21}/>}</button>
        </div>
      </header>
      <div className="fte-hero">
        <span className="fte-icon">{icon}</span>
        <h1>{view==="activated"?t("success"):view==="owner_review"?t("review"):t("title")}</h1>
        <small>{view==="activated"?t("successDesc"):view==="owner_review"?t("reviewDesc"):t("subtitle")}</small>
      </div>
      {view==="loading"&&<p role="status">{t("loading")}</p>}
      {view==="missing"&&<div className="fte-info"><strong>{t("missing")}</strong><small>{t("reopen")}</small></div>}
      {message&&<div role="status" className={"fte-note "+(message==="sent"?"":"fte-error")}><AlertCircle size={19}/><span>{t(message)}</span></div>}
      {formVisible&&<>
        <form className="fte-form" onSubmit={e=>{e.preventDefault();if(method==="password")signIn();else send();}}>
          {hasPending&&<small>{t("sameEmail")}</small>}
          <label>{t("email")}<input type="email" autoComplete="email" maxLength={254} required value={email} disabled={busy} onChange={e=>{setEmail(e.target.value);setSent(false);setOtp("");mailSentTo.current="";}}/></label>
          {method==="password"&&<label>{t("password")}<input type="password" autoComplete="current-password" required value={password} disabled={busy} onChange={e=>setPassword(e.target.value)}/></label>}
          <button className="fte-primary" type="submit" disabled={busy||(method==="magic"&&cooldown>0)}>
            {method==="magic"?<Mail size={19}/>:<LockKeyhole size={19}/>}
            {busy?t("sending"):method==="password"?t("enter"):cooldown>0?t("resend")+" ("+cooldown+"s)":sent?t("resend"):t("send")}
          </button>
        </form>
        {method==="magic"&&sent&&<form className="fte-form" onSubmit={e=>{e.preventDefault();verify();}}>
          <label>{t("otp")}<input className="fte-otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} value={otp} required disabled={busy} onChange={e=>setOtp(e.target.value.replace(/[^0-9]/g,""))}/></label>
          <button type="submit" disabled={busy||!/^[0-9]{6,10}$/.test(otp)}>{t("verify")}</button>
        </form>}
        <button type="button" disabled={busy} onClick={()=>{setMethod(method==="magic"?"password":"magic");setPassword("");setMessage(null);}}>{method==="magic"?t("withPassword"):t("send")}</button>
        <button type="button" disabled={busy} onClick={retry}><RefreshCw size={18}/>{t("retry")}</button>
      </>}
      {(view==="unavailable"||view==="email_unconfirmed")&&<>
        <div className="fte-note"><AlertCircle size={19}/><span>{t(view==="unavailable"?"unavailable":"unconfirmed")}</span></div>
        {account&&<div className="fte-info"><small>{t("email")}</small><strong>{account}</strong></div>}
        <button className="fte-primary" type="button" onClick={changeAccount} disabled={busy}>{t("wrong")}</button>
        <button type="button" onClick={retry} disabled={busy}><RefreshCw size={18}/>{t("retry")}</button>
        {view==="unavailable"&&<a className="fte-link" href="/panel">{t("panel")}</a>}
      </>}
      {(view==="preview"||view==="rollout_pending")&&invite&&<>
        <div className="fte-info">
          <div className="fte-row"><ShieldCheck size={23}/><div><small>{t("signed")}</small><p>{account}</p></div></div>
          <div className="fte-row"><Building2 size={25}/><div><small>{t("business")}</small><h2>{invite.business_name}</h2></div></div>
          <div><small>{t("role")}</small><p><span className="fte-role">{t(invite.role)}</span></p></div>
          <small>{t("expires")}: {date(invite.expires_at)}</small>
        </div>
        <div className="fte-info"><h2>{t("permissions")}</h2>
          {invite.permissions.length?<ul className="fte-perms">{invite.permissions.map(p=><li key={p}><CheckCircle2 size={18}/><span>{perm(p)}</span></li>)}</ul>:<small>{t("noPermissions")}</small>}
          <small>{t("restricted")}</small>
        </div>
        {(!invite.ready||view==="rollout_pending")&&<div className="fte-note"><LockKeyhole size={19}/><span>{t("rollout")}</span></div>}
        <button className="fte-accept" type="button" disabled={busy||!invite.ready||view!=="preview"} onClick={accept}><CheckCircle2 size={20}/>{busy?t("sending"):t("accept")}</button>
        <button type="button" disabled={busy} onClick={retry}><RefreshCw size={18}/>{t("retry")}</button>
        <button type="button" disabled={busy} onClick={changeAccount}>{t("wrong")}</button>
      </>}
      {view==="activated"&&<a className="fte-link fte-primary" href="/panel">{t("panel")}<ArrowRight size={19}/></a>}
      {view==="missing"&&sessionPresent&&<>
        <a className="fte-link fte-primary" href="/panel">{t("panel")}<ArrowRight size={19}/></a>
        <button type="button" disabled={busy} onClick={changeAccount}>{t("wrong")}</button>
      </>}
      {message==="service_error"&&(view==="preview"||view==="rollout_pending")&&<a className="fte-link" href="/panel">{t("panel")}</a>}
      {view==="error"&&<>
        <button className="fte-primary" type="button" disabled={busy} onClick={retry}><RefreshCw size={18}/>{t("retry")}</button>
        <a className="fte-link" href="/panel">{t("panel")}</a>
      </>}
      <footer className="fte-footer"><LockKeyhole size={15}/> FidelizaPRO · {t("restricted")}</footer>
    </section>
  </main>;
}
