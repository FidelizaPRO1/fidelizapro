"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, RefreshCw, ShieldCheck } from "lucide-react";
import { createWebPushMotor, type PushContext, type PushState } from "@/lib/web-push/browser";

/** FP-24.2.3.10.1.4.6.3.4.5.4.4.3.3 | UI comun, sin datos de otro perfil. */
type Props = { context: PushContext; dark?: boolean };
type Motor = ReturnType<typeof createWebPushMotor>;
const languages = ["es", "en", "pt", "fr", "it"];
const labels = {
  title: "Notificaciones Web Push|Web Push notifications|Notificações Web Push|Notifications Web Push|Notifiche Web Push",
  subtitle: "Recibe avisos aunque FidelizaPRO esté cerrado, en dispositivos compatibles.|Receive alerts even when FidelizaPRO is closed, on compatible devices.|Receba avisos mesmo com o FidelizaPRO fechado, em dispositivos compatíveis.|Recevez des alertes même lorsque FidelizaPRO est fermé, sur les appareils compatibles.|Ricevi avvisi anche quando FidelizaPRO è chiuso, sui dispositivi compatibili.",
  permission: "Permiso del navegador|Browser permission|Permissão do navegador|Autorisation du navigateur|Permesso del browser",
  allowed: "Permitido|Allowed|Permitido|Autorisé|Consentito",
  denied: "Bloqueado|Blocked|Bloqueado|Bloqué|Bloccato",
  pending: "Sin solicitar|Not requested|Não solicitado|Non demandé|Non richiesto",
  unsupported: "No compatible|Unsupported|Não compatível|Non compatible|Non compatibile",
  unknown: "Sin confirmar|Unconfirmed|Não confirmado|Non confirmé|Non confermato",
  device: "Registro del dispositivo|Device registration|Registro do dispositivo|Inscription de l’appareil|Registrazione del dispositivo",
  registered: "Registrado|Registered|Registrado|Inscrit|Registrato",
  inactive: "No registrado|Not registered|Não registrado|Non inscrit|Non registrato",
  renew: "Requiere renovación|Renewal required|Requer renovação|Renouvellement requis|Rinnovo richiesto",
  dispatch: "Envío externo|External delivery|Envio externo|Envoi externe|Invio esterno",
  enabled: "Habilitado|Enabled|Habilitado|Activé|Abilitato",
  disabled: "Deshabilitado|Disabled|Desabilitado|Désactivé|Disabilitato",
  activate: "Activar notificaciones|Enable notifications|Ativar notificações|Activer les notifications|Attiva notifiche",
  deactivate: "Desactivar para este perfil|Disable for this profile|Desativar para este perfil|Désactiver pour ce profil|Disattiva per questo profilo",
  recover: "Recuperar notificaciones|Recover notifications|Recuperar notificações|Récupérer les notifications|Recupera notifiche",
  recoverHelp: "Existe un canal local sin vinculación confirmada. Puedes recuperarlo; no se trasladará si pertenece a otra sesión vigente.|An existing local channel has no confirmed binding. You can recover it; it will not be transferred if another session is active.|Existe um canal local sem vínculo confirmado. Você pode recuperá-lo; não será transferido se outra sessão estiver ativa.|Un canal local existe sans liaison confirmée. Vous pouvez le récupérer ; il ne sera pas transféré si une autre session est active.|Esiste un canale locale senza associazione confermata. Puoi recuperarlo; non sarà trasferito se un'altra sessione è attiva.",
  recoverConfirm: "¿Vincular las notificaciones de este navegador a tu sesión actual? Solo se completará si el servidor lo autoriza.|Link this browser’s notifications to your current session? This will only complete if the server authorizes it.|Vincular as notificações deste navegador à sua sessão atual? Isso só será concluído se o servidor autorizar.|Associer les notifications de ce navigateur à votre session actuelle ? Uniquement si le serveur l'autorise.|Associare le notifiche del browser alla sessione attuale? Solo se il server lo autorizza.",
  confirm: "Confirmar recuperación|Confirm recovery|Confirmar recuperação|Confirmer la récupération|Conferma recupero",
  cancel: "Cancelar|Cancel|Cancelar|Annuler|Annulla",
  refresh: "Actualizar estado|Refresh status|Atualizar estado|Actualiser le statut|Aggiorna stato",
  loading: "Consultando estado protegido…|Checking protected status…|Consultando estado protegido…|Vérification de l’état protégé…|Verifica dello stato protetto…",
  awaiting: "La activación está preparada; el registro todavía no está habilitado.|Activation is prepared; registration is not enabled yet.|A ativação está preparada; o registro ainda não foi habilitado.|L’activation est prête ; l’inscription n’est pas encore activée.|L’attivazione è pronta; la registrazione non è ancora abilitata.",
  install: "En iPhone o iPad, abre FidelizaPRO en Safari, pulsa Compartir y Añadir a pantalla de inicio. Después abre la app instalada.|On iPhone or iPad, open FidelizaPRO in Safari, tap Share and Add to Home Screen. Then open the installed app.|No iPhone ou iPad, abra FidelizaPRO no Safari, toque em Compartilhar e Adicionar à tela de início. Depois abra o app instalado.|Sur iPhone ou iPad, ouvrez FidelizaPRO dans Safari, touchez Partager puis Sur l’écran d’accueil. Ouvrez ensuite l’app installée.|Su iPhone o iPad, apri FidelizaPRO in Safari, tocca Condividi e Aggiungi alla schermata Home. Poi apri l’app installata.",
  blocked: "Habilita las notificaciones en los ajustes del navegador o del dispositivo y actualiza el estado.|Enable notifications in browser or device settings and refresh the status.|Habilite as notificações nas configurações do navegador ou dispositivo e atualize o estado.|Autorisez les notifications dans les réglages du navigateur ou de l’appareil puis actualisez.|Abilita le notifiche nelle impostazioni del browser o del dispositivo e aggiorna lo stato.",
  conflict: "Existe una suscripción que no se ha confirmado para este perfil. No se modificará ni se eliminará automáticamente.|An existing subscription is not confirmed for this profile. It will not be changed or deleted automatically.|Existe uma assinatura não confirmada para este perfil. Não será alterada nem excluída automaticamente.|Un abonnement existant n’est pas confirmé pour ce profil. Il ne sera ni modifié ni supprimé automatiquement.|Un’iscrizione esistente non è confermata per questo profilo. Non verrà modificata o eliminata automaticamente.",
  retry: "Pulsa Activar para continuar o actualiza el estado.|Tap Enable to continue or refresh the status.|Toque em Ativar para continuar ou atualize o estado.|Touchez Activer pour continuer ou actualisez le statut.|Tocca Attiva per continuare o aggiorna lo stato.",
  error: "No se pudo confirmar el estado. Actualiza e inténtalo nuevamente.|Status could not be confirmed. Refresh and try again.|Não foi possível confirmar o estado. Atualize e tente novamente.|Impossible de confirmer le statut. Actualisez et réessayez.|Impossibile confermare lo stato. Aggiorna e riprova.",
  session: "La sesión no está confirmada. Vuelve a ingresar o actualiza el estado.|Session not confirmed. Sign in again or refresh status.|Sessão não confirmada. Entre novamente ou atualize o estado.|Session non confirmée. Reconnectez-vous ou actualisez le statut.|Sessione non confermata. Accedi di nuovo o aggiorna lo stato.",
  limit: "Se alcanzó el límite de dispositivos de esta cuenta.|This account reached its device limit.|A conta atingiu o limite de dispositivos.|Ce compte a atteint la limite d’appareils.|L’account ha raggiunto il limite di dispositivi.",
  noSupport: "Este navegador o dispositivo no admite Web Push en este momento.|This browser or device does not currently support Web Push.|Este navegador ou dispositivo não oferece suporte a Web Push no momento.|Ce navigateur ou appareil ne prend pas actuellement en charge Web Push.|Questo browser o dispositivo non supporta attualmente Web Push.",
  cleanup: "El registro local necesita revisión. Actualiza el estado; no se eliminarán datos de otros perfiles.|Local registration needs review. Refresh status; other profiles will not be deleted.|O registro local precisa de revisão. Atualize o estado; outros perfis não serão excluídos.|L’inscription locale doit être vérifiée. Actualisez ; les autres profils ne seront pas supprimés.|La registrazione locale richiede una verifica. Aggiorna; gli altri profili non verranno eliminati.",
  sound: "El sonido externo depende de los ajustes del dispositivo. El sonido interno conserva su propio control.|External sound depends on device settings. In-app sound keeps its own control.|O som externo depende das configurações do dispositivo. O som interno mantém seu controle.|Le son externe dépend des réglages de l’appareil. Le son interne conserve son propre contrôle.|Il suono esterno dipende dalle impostazioni del dispositivo. Il suono interno mantiene il proprio controllo.",
};

function keyOf(c: PushContext) {
  return [c.profile,c.businessId,c.customerId,c.mode,c.mode==="auth"?c.userId:"device",c.language].join(":");
}
function label(key: keyof typeof labels, lang: string) {
  return labels[key].split("|")[Math.max(0,languages.indexOf(lang))];
}
function message(state: PushState | null): keyof typeof labels | null {
  if (!state) return null;
  switch(state.reason) {
    case "registration_disabled": return "awaiting";
    case "recovery_available": return "recoverHelp";
    case "install_required": return "install";
    case "permission_denied": return "blocked";
    case "subscription_conflict": case "subscription_unavailable": case "worker_conflict": case "key_changed": return "conflict";
    case "continue_activation": case "permission_dismissed": return "retry";
    case "session_required": case "context_changed": return "session";
    case "limit_reached": return "limit";
    case "unsupported": return "noSupport";
    case "local_cleanup_pending": return "cleanup";
    case "ready": case "active": case "inactive": return null;
    default: return "error";
  }
}

export default function PermisosWebPush(p: Props) {
  return <PermisosScope key={keyOf(p.context)} {...p}/>;
}

function PermisosScope({context,dark}:Props) {
  const [state,setState]=useState<PushState|null>(null);
  const [loading,setLoading]=useState(true);
  const [mutating,setMutating]=useState(false);
  const [confirming,setConfirming]=useState(false);
  const motorRef=useRef<Motor|null>(null);
  const latest=useRef(context); latest.current=context;
  const alive=useRef(false);
  const busy=useRef(false);
  const identity=keyOf(context);
  const t=(k:keyof typeof labels)=>label(k,context.language);

  useEffect(()=>{
    alive.current=true;busy.current=false;
    const abort=new AbortController();
    const initial=latest.current;
    const isCurrent=()=>alive.current&&!abort.signal.aborted&&keyOf(latest.current)===identity&&latest.current.isCurrent();
    const captured: PushContext=initial.mode==="auth"
      ? {...initial,signal:abort.signal,isCurrent,getSession:async()=>{
          const now=latest.current;
          if(!isCurrent()||now.mode!=="auth")return null;
          return now.getSession();
        }}
      : {...initial,signal:abort.signal,isCurrent};
    const motor=createWebPushMotor(captured);
    motorRef.current=motor;
    async function refresh() {
      if(busy.current||!isCurrent()||document.visibilityState==="hidden")return;
      busy.current=true;setLoading(true);
      try {
        const value=await motor.inspect();
        if(isCurrent()){setState(value);if(!value.canRecover)setConfirming(false);}
      } finally {
        if(motorRef.current===motor)busy.current=false;
        if(isCurrent())setLoading(false);
      }
    }
    void refresh();
    const timer=window.setInterval(()=>void refresh(),45000);
    const onWake=()=>void refresh();
    const onMessage=(event:MessageEvent)=>{
      if(event.data?.type==="FP_WEB_PUSH_SUBSCRIPTION_CHANGED"&&event.data?.version===1)void refresh();
    };
    document.addEventListener("visibilitychange",onWake);
    window.addEventListener("focus",onWake);
    window.addEventListener("online",onWake);
    navigator.serviceWorker?.addEventListener("message",onMessage);
    return ()=>{
      alive.current=false;abort.abort();motor.invalidate();motorRef.current=null;
      window.clearInterval(timer);document.removeEventListener("visibilitychange",onWake);
      window.removeEventListener("focus",onWake);window.removeEventListener("online",onWake);
      navigator.serviceWorker?.removeEventListener("message",onMessage);
    };
  },[identity]);

  function run(action:"inspect"|"activate"|"deactivate"|"recover") {
    const motor=motorRef.current;
    if(!motor||busy.current||!latest.current.isCurrent())return;
    busy.current=true;setMutating(true);setConfirming(false);
    // Se invoca activate en el propio clic: sin await previo.
    const operation=motor[action]();
    void (async()=>{
      try{
        const value=await operation;
        if(!alive.current||motorRef.current!==motor||!latest.current.isCurrent())return;
        setState(value);
        if(action!=="inspect"&&(value.reason==="active"||value.reason==="inactive")){
          const fresh=await motor.inspect();
          if(alive.current&&motorRef.current===motor&&latest.current.isCurrent())setState(fresh);
        }
      } finally {
        if(alive.current&&motorRef.current===motor){busy.current=false;setLoading(false);setMutating(false);}
      }
    })();
  }

  const notice=message(state);
  const permission=state?.permission==="granted"?"allowed":state?.permission==="denied"?"denied":state?.permission==="default"?"pending":state?.permission==="unsupported"?"unsupported":"unknown";
  const device=state?.registrationEnabled===null||!state?"unknown":state.registered?(state.active?"registered":"renew"):"inactive";
  const dispatch=state?.dispatchEnabled===true?"enabled":state?.dispatchEnabled===false?"disabled":"unknown";
  return <section className="fp-push-card" data-theme={dark===undefined?"inherit":dark?"dark":"light"} aria-label={t("title")} aria-busy={loading||mutating}>
    <div className="fp-push-head"><BellRing size={21} aria-hidden="true"/><div><h3>{t("title")}</h3><p>{t("subtitle")}</p></div></div>
    <dl className="fp-push-status">
      <div><dt>{t("permission")}</dt><dd data-positive={permission==="allowed"}>{t(permission)}</dd></div>
      <div><dt>{t("device")}</dt><dd data-positive={device==="registered"}>{t(device)}</dd></div>
      <div><dt>{t("dispatch")}</dt><dd data-positive={dispatch==="enabled"}>{t(dispatch)}</dd></div>
    </dl>
    <div className="fp-push-note" role="status" aria-live="polite">
      {loading||mutating?t("loading"):notice?t(notice):null}
      {state?.registrationEnabled===false&&notice!=="awaiting"&&<p>{t("awaiting")}</p>}
    </div>
    <div className="fp-push-actions">
      {!state?.active&&!state?.canRecover&&<button type="button" className="fp-push-primary" disabled={loading||mutating||!state?.canActivate} onClick={()=>run("activate")}><BellRing size={16}/>{t("activate")}</button>}
      {state?.canRecover&&!confirming&&<button type="button" className="fp-push-primary" disabled={loading||mutating} onClick={()=>setConfirming(true)}><BellRing size={16}/>{t("recover")}</button>}
      {state?.canDeactivate&&<button type="button" disabled={loading||mutating} onClick={()=>run("deactivate")}>{t("deactivate")}</button>}
      <button type="button" disabled={loading||mutating} onClick={()=>run("inspect")}><RefreshCw size={16}/>{t("refresh")}</button>
    </div>
    {confirming&&state?.canRecover&&<div className="fp-push-confirm" role="group" aria-label={t("recover")}>
      <p>{t("recoverConfirm")}</p>
      <div className="fp-push-actions">
        <button type="button" className="fp-push-primary" disabled={loading||mutating} onClick={()=>run("recover")}>{t("confirm")}</button>
        <button type="button" onClick={()=>setConfirming(false)}>{t("cancel")}</button>
      </div>
    </div>}
    <p className="fp-push-foot"><ShieldCheck size={16} aria-hidden="true"/>{t("sound")}</p>
    <style>{CSS}</style>
  </section>;
}
const CSS=`
.fp-push-card{--push-bg:var(--superficie,#1d2939);--push-text:var(--texto,#f9fafb);--push-muted:var(--muted,#9caec2);--push-border:var(--linea,#344155);display:grid;gap:12px;min-width:0;border:1px solid var(--push-border);border-radius:13px;padding:14px;background:var(--push-bg);color:var(--push-text);text-align:left;box-sizing:border-box}
.fp-push-card[data-theme="dark"]{--push-bg:#1d2939;--push-text:#f9fafb;--push-muted:#a7b6c8;--push-border:#344155}
.fp-push-card[data-theme="light"]{--push-bg:#fff;--push-text:#172033;--push-muted:#526174;--push-border:#d7dfe9}
.fp-push-head{display:flex;gap:10px;align-items:flex-start}.fp-push-head>svg{flex-shrink:0;color:#14b8a6}.fp-push-head h3{font-size:15px;margin:0 0 4px;color:var(--push-text);font-weight:700}.fp-push-card p{font-size:12px;line-height:1.45;margin:0;color:var(--push-muted)}
.fp-push-status{margin:0;display:grid;gap:0}.fp-push-status>div{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--push-border)}.fp-push-status dt{font-size:12px;color:var(--push-text)}.fp-push-status dd{margin:0;text-align:right;font-size:11px;font-weight:650;border-radius:6px;padding:4px 7px;background:#64748b22;color:var(--push-text);overflow-wrap:anywhere}.fp-push-status dd[data-positive="true"]{background:#dcfce7;color:#166534}
.fp-push-note{font-size:12px;color:var(--push-muted);line-height:1.5}.fp-push-note:empty{display:none}.fp-push-note p{margin-top:5px}
.fp-push-confirm{display:grid;gap:9px;padding:10px;border:1px solid var(--push-border);border-radius:8px}.fp-push-actions{display:flex;flex-wrap:wrap;gap:8px}.fp-push-card .fp-push-actions button{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--push-border);border-radius:8px;padding:9px 11px;min-height:42px;background:var(--push-bg);color:var(--push-text);font-size:12px;font-weight:600;cursor:pointer;white-space:normal}.fp-push-card .fp-push-actions button.fp-push-primary{background:#2563eb;border-color:#2563eb;color:#fff}.fp-push-card .fp-push-actions button:disabled{opacity:.5;cursor:not-allowed}.fp-push-card button:focus-visible{outline:2px solid #14b8a6;outline-offset:2px}.fp-push-foot{display:flex;align-items:flex-start;gap:6px}.fp-push-foot svg{flex-shrink:0;color:#14b8a6}
@media(max-width:480px){.fp-push-card{padding:12px}.fp-push-actions button{flex:1 1 auto}.fp-push-status dt,.fp-push-status dd{max-width:58%}}
`;
