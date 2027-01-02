"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellRing, ShieldCheck, CircleAlert, Check, CheckCheck, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";
import PermisosWebPush from "@/components/PermisosWebPush";
import type { PushLanguage } from "@/lib/web-push/browser";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Evento = {
  event_id: string;
  event_type: string;
  event_at: string;
  source: "auth" | "recovery" | "delegation";
  severity: "info" | "warning";
  read_at: string | null;
};
type Vista = { owner_id: string; events: Evento[]; unread: number; auth_source_available: boolean };
type Filtro = "all" | "unread" | "warning";

function esEvento(x: unknown): x is Evento {
  if (!x || typeof x !== "object") return false;
  const e = x as Partial<Evento>;
  return typeof e.event_id === "string" && typeof e.event_type === "string" &&
    typeof e.event_at === "string" && Number.isFinite(Date.parse(e.event_at)) &&
    (e.source === "auth" || e.source === "recovery" || e.source === "delegation") &&
    (e.severity === "info" || e.severity === "warning") &&
    (e.read_at === null || typeof e.read_at === "string");
}

function sonidoSuave(ctx: AudioContext | null) {
  if (!ctx || ctx.state !== "running") return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const inicio = ctx.currentTime;
    osc.type = "sine"; osc.frequency.value = 720;
    gain.gain.setValueAtTime(0.0001, inicio);
    gain.gain.exponentialRampToValueAtTime(0.07, inicio + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.25);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(inicio); osc.stop(inicio + 0.26);
  } catch { /* El sonido es opcional; nunca bloquea una alerta. */ }
}

export function useAlertasSeguridadMaestro() {
  const [supabase] = useState(() => createMasterBrowserClient());
  const [vista, setVista] = useState<Vista | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [marcando, setMarcando] = useState(false);
  const [sonido, setSonido] = useState(false);
  const [sonidoError, setSonidoError] = useState(false);
  const montado = useRef(false);
  const actual = useRef<Vista | null>(null);
  const pendiente = useRef<Promise<void> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const sonidoRef = useRef(false);
  const marcaBloqueo = useRef(false);
  const version = useRef(0);

  const recargar = useCallback(async () => {
    if (pendiente.current) return pendiente.current;
    const v = version.current;
    const trabajo = (async () => {
      try {
        const r = await supabase.rpc("fp_master_security_alerts_v1");
        if (!montado.current || v !== version.current) return;
        if (r.error || !r.data || typeof r.data.owner_id !== "string" || !Array.isArray(r.data.events))
          throw new Error("consulta");
        const eventos: Evento[] = r.data.events.filter(esEvento);
        if (eventos.length !== r.data.events.length) throw new Error("formato");
        const siguiente: Vista = { owner_id: r.data.owner_id, events: eventos,
          unread: eventos.filter(e=>!e.read_at).length,
          auth_source_available: r.data.auth_source_available === true };
        const anterior = actual.current;
        if (anterior?.owner_id === siguiente.owner_id) {
          const conocidos = new Set(anterior.events.map(e=>e.event_id));
          if (sonidoRef.current && siguiente.events.some(e=>!e.read_at && !conocidos.has(e.event_id)))
            sonidoSuave(audio.current);
        }
        // La primera carga es silenciosa: no reproducir todo el historial acumulado.
        actual.current = siguiente; setVista(siguiente); setError(false);
      } catch {
        if (montado.current && v === version.current) {
          actual.current = null; setVista(null); setError(true);
        }
      } finally {
        if (montado.current && v === version.current) setCargando(false);
      }
    })();
    pendiente.current = trabajo;
    try { await trabajo; } finally { if (pendiente.current === trabajo) pendiente.current = null; }
  }, [supabase]);

  useEffect(() => {
    montado.current = true;
    void recargar();
    const refrescar = () => { if (document.visibilityState === "visible") void recargar(); };
    const timer = window.setInterval(refrescar, 30000);
    document.addEventListener("visibilitychange", refrescar);
    window.addEventListener("focus", refrescar);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_OUT" || (sesion?.user?.id && actual.current && sesion.user.id !== actual.current.owner_id)) {
        version.current++; actual.current = null;
        setVista(null); setError(true); setCargando(false);
      }
    });
    return () => {
      montado.current = false; version.current++; pendiente.current = null;
      window.clearInterval(timer); document.removeEventListener("visibilitychange", refrescar);
      window.removeEventListener("focus", refrescar); subscription.unsubscribe();
      sonidoRef.current = false;
      if (audio.current) { void audio.current.close().catch(()=>{}); audio.current = null; }
    };
  }, [recargar, supabase]);

  const marcar = useCallback(async (ids: string[]) => {
    if (marcaBloqueo.current || !ids.length || !actual.current) return false;
    const propietario = actual.current.owner_id;
    const visibles = new Set(actual.current.events.filter(e=>!e.read_at).map(e=>e.event_id));
    const lista = [...new Set(ids)].filter(id=>visibles.has(id)).slice(0,100);
    if (!lista.length) return false;
    marcaBloqueo.current = true; setMarcando(true);
    try {
      if (pendiente.current) await pendiente.current;
      if (actual.current?.owner_id !== propietario) return false;
      const r = await supabase.rpc("fp_master_security_alerts_read_v1", { p_event_ids: lista });
      if (r.error) throw new Error("lectura");
      await recargar();
      return actual.current?.owner_id === propietario && !actual.current.events.some(e=>lista.includes(e.event_id)&&!e.read_at);
    } catch { return false; }
    finally { marcaBloqueo.current = false; if (montado.current) setMarcando(false); }
  }, [recargar,supabase]);

  async function alternarSonido() {
    if (sonidoRef.current && audio.current?.state === "running") {
      sonidoRef.current = false; setSonido(false); setSonidoError(false); return;
    }
    try {
      // El navegador exige una interacción del usuario para habilitar audio.
      const Ctx = window.AudioContext || (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!Ctx) throw new Error("audio");
      if (!audio.current || audio.current.state === "closed") audio.current = new Ctx();
      await audio.current.resume();
      if (audio.current.state !== "running") throw new Error("audio");
      sonidoRef.current = true; setSonido(true); setSonidoError(false);
      sonidoSuave(audio.current);
    } catch { sonidoRef.current = false; setSonido(false); setSonidoError(true); }
  }

  return { pushOwnerId:vista?.owner_id??null,
    pushCurrent:(id:string)=>montado.current&&actual.current?.owner_id===id,
    pushSession:async()=>{
      const {data,error}=await supabase.auth.getSession();
      return !error&&data.session?{accessToken:data.session.access_token,userId:data.session.user.id}:null;
    },
    eventos: vista?.events ?? [], noLeidas: vista?.unread ?? 0, fuenteAuth: vista?.auth_source_available ?? false,
    disponible: !!vista, cargando, error, marcando, sonido, sonidoError, alternarSonido, recargar, marcar };
}
type Control = ReturnType<typeof useAlertasSeguridadMaestro>;

const TITULOS: Record<string,string> = {
  login: "Actividad de inicio de sesión|Sign-in activity|Atividade de login|Activité de connexion|Attività di accesso",
  logout: "Cierre de sesión|Sign-out|Saída|Déconnexion|Disconnessione",
  user_recovery_requested: "Solicitud de recuperación de contraseña|Password recovery requested|Recuperação de senha solicitada|Récupération de mot de passe demandée|Recupero password richiesto",
  user_updated_password: "Contraseña actualizada|Password updated|Senha atualizada|Mot de passe mis à jour|Password aggiornata",
  user_modified: "Cuenta de acceso modificada|Account updated|Conta atualizada|Compte modifié|Account aggiornato",
  factor_in_progress: "Configuración de autenticador iniciada|Authenticator setup started|Configuração de autenticador iniciada|Configuration d'authentificateur démarrée|Configurazione autenticatore avviata",
  factor_unenrolled: "Autenticador retirado|Authenticator removed|Autenticador removido|Authentificateur retiré|Autenticatore rimosso",
  factor_deleted: "Autenticador eliminado|Authenticator deleted|Autenticador excluído|Authentificateur supprimé|Autenticatore eliminato",
  factor_updated: "Configuración de autenticador modificada|Authenticator settings updated|Autenticador atualizado|Authentificateur modifié|Autenticatore aggiornato",
  verification_attempted: "Verificación de autenticador registrada|Authenticator verification logged|Verificação de autenticador registrada|Vérification d'authentificateur enregistrée|Verifica autenticatore registrata",
  mfa_code_login: "Acceso con MFA registrado|MFA sign-in logged|Acesso MFA registrado|Connexion MFA enregistrée|Accesso MFA registrato",
  identity_unlinked: "Identidad de acceso desvinculada|Sign-in identity unlinked|Identidade desvinculada|Identité dissociée|Identità scollegata",
  generate_recovery_codes: "Códigos de recuperación generados|Recovery codes generated|Códigos de recuperação gerados|Codes de récupération générés|Codici di recupero generati",
  recovery_codes_deleted: "Códigos de recuperación eliminados|Recovery codes deleted|Códigos de recuperação excluídos|Codes de récupération supprimés|Codici di recupero eliminati",
  token_revoked: "Token de sesión revocado|Session token revoked|Token de sessão revogado|Jeton de session révoqué|Token di sessione revocato",
  recovery_pending: "Correo de respaldo pendiente|Backup email pending|E-mail de backup pendente|E-mail de secours en attente|Email di riserva in sospeso",
  recovery_cancelled: "Cambio de correo de respaldo cancelado|Backup email change cancelled|Alteração do e-mail cancelada|Modification de l'e-mail annulée|Modifica email annullata",
  recovery_challenge: "Verificación de correo solicitada|Email verification requested|Verificação de e-mail solicitada|Vérification e-mail demandée|Verifica email richiesta",
  recovery_verified: "Correo de respaldo verificado|Backup email verified|E-mail de backup verificado|E-mail de secours vérifié|Email di riserva verificata",
  recovery_removed: "Correo de respaldo retirado|Backup email removed|E-mail de backup removido|E-mail de secours retiré|Email di riserva rimossa",
  recovery_failed_delivery: "No se pudo enviar el código de correo|Email code delivery failed|Falha no envio do código|Échec d'envoi du code|Invio del codice non riuscito",
  delegation_create: "Borrador de autorización creado|Authorization draft created|Rascunho de autorização criado|Brouillon d'autorisation créé|Bozza di autorizzazione creata",
  delegation_update: "Borrador de autorización actualizado|Authorization draft updated|Rascunho atualizado|Brouillon d'autorisation modifié|Bozza di autorizzazione aggiornata",
  delegation_revoke: "Solicitud de autorización revocada|Authorization request revoked|Solicitação revogada|Demande d'autorisation révoquée|Richiesta di autorizzazione revocata",
};

export default function AlertasSeguridadMaestro({ idioma, control }: { idioma: Idioma; control: Control }) {
  const t = (s:string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [filtro,setFiltro] = useState<Filtro>("all");
  const [mensaje,setMensaje] = useState(false);
  const visibles = control.eventos.filter(e=>filtro==="all"||(filtro==="unread"&&!e.read_at)||(filtro==="warning"&&e.severity==="warning"));
  const advertencias = control.eventos.filter(e=>e.severity==="warning"&&!e.read_at).length;
  function fecha(s:string) {
    try { return new Intl.DateTimeFormat(["es-CO","en-US","pt-BR","fr-FR","it-IT"][idioma], { dateStyle:"medium",timeStyle:"short" }).format(new Date(s)); }
    catch { return s; }
  }
  async function leer(ids:string[]) { setMensaje(false); if (!(await control.marcar(ids))) setMensaje(true); }

  return <div className="fpal">
    <div className="fpal-card fpal-intro"><ShieldCheck size={28}/><div>
      <h2>{t("Seguridad de tu cuenta maestra|Master account security|Segurança da conta mestre|Sécurité du compte principal|Sicurezza dell'account principale")}</h2>
      <p>{t("Actividad de autenticación, correo de respaldo y autorizaciones. Solo eventos de tu cuenta administrativa.|Authentication, backup email and authorization activity. Only your administrative account events.|Atividade de autenticação, e-mail de backup e autorizações. Apenas eventos da sua conta administrativa.|Activité d'authentification, e-mail de secours et autorisations. Uniquement votre compte administratif.|Attività di autenticazione, email di riserva e autorizzazioni. Solo eventi del tuo account amministrativo.")}</p>
    </div></div>
    {control.pushOwnerId&&<PermisosWebPush context={{
      profile:"master",businessId:null,customerId:null,mode:"auth",
      userId:control.pushOwnerId,language:(["es","en","pt","fr","it"] as const)[idioma] as PushLanguage,
      isCurrent:()=>!!control.pushOwnerId&&control.pushCurrent(control.pushOwnerId),
      getSession:control.pushSession,
    }}/>}
    {control.disponible && <div className="fpal-stats">
      <div className="fpal-card"><BellRing size={21}/><strong>{control.noLeidas}</strong><span>{t("Sin leer|Unread|Não lidas|Non lues|Non lette")}</span></div>
      <div className="fpal-card"><CircleAlert size={21}/><strong>{advertencias}</strong><span>{t("Cambios sensibles sin leer|Unread sensitive changes|Alterações sensíveis não lidas|Changements sensibles non lus|Modifiche sensibili non lette")}</span></div>
      <div className="fpal-card"><CheckCheck size={21}/><strong>{control.eventos.length-control.noLeidas}</strong><span>{t("Leídas|Read|Lidas|Lues|Lette")}</span></div>
    </div>}
    <div className="fpal-card">
      <div className="fpal-toolbar">
        <button type="button" className="fpal-btn" onClick={()=>void control.alternarSonido()}>{control.sonido?<Volume2 size={18}/>:<VolumeX size={18}/>}
          {control.sonido?t("Silenciar|Mute|Silenciar|Couper le son|Silenzia"):t("Activar sonido|Enable sound|Ativar som|Activer le son|Attiva audio")}
        </button>
        <button type="button" className="fpal-btn" onClick={()=>void control.recargar()}><RefreshCw size={17}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button>
        <button type="button" className="fpal-btn primary" disabled={!control.disponible||!control.noLeidas||control.marcando}
          onClick={()=>void leer(control.eventos.filter(e=>!e.read_at).map(e=>e.event_id))}><CheckCheck size={18}/>{t("Marcar todas como leídas|Mark all as read|Marcar todas como lidas|Tout marquer comme lu|Segna tutte come lette")}</button>
      </div>
      <p>{t("Sonido opcional mientras la aplicación está abierta; actívalo al ingresar. Avisos nuevos se consultan cada 30 segundos con la pantalla visible.|Optional sound while the app is open; enable it when entering. New events are checked every 30 seconds while visible.|Som opcional com o aplicativo aberto; ative ao entrar. Novos eventos são consultados a cada 30 segundos com a tela visível.|Son facultatif quand l'application est ouverte; activez-le à l'entrée. Nouveaux événements vérifiés toutes les 30 secondes si visible.|Audio facoltativo mentre l'app è aperta; attivalo all'accesso. Nuovi eventi controllati ogni 30 secondi se visibile.")}</p>
      {control.sonidoError && <p role="alert">{t("El navegador no permitió activar el sonido.|The browser could not enable sound.|O navegador não permitiu ativar o som.|Le navigateur a refusé le son.|Il browser non ha attivato l'audio.")}</p>}
      {control.cargando && <p role="status">{t("Consultando alertas...|Checking alerts...|Consultando alertas...|Consultation des alertes...|Controllo avvisi...")}</p>}
      {(control.error||mensaje) && <div className="fpal-error" role="alert">{t("No se pudo completar la consulta o lectura. Revisa tu sesión y actualiza.|Unable to retrieve or mark alerts. Check your session and refresh.|Não foi possível consultar ou marcar alertas. Verifique a sessão.|Consultation ou lecture impossible. Vérifiez votre session.|Impossibile consultare o segnare gli avvisi. Verifica la sessione.")}</div>}
      {control.disponible && <>
        <div className="fpal-filters" role="group" aria-label={t("Filtros|Filters|Filtros|Filtres|Filtri")}>
          {(["all","unread","warning"] as Filtro[]).map(f=><button type="button" key={f} aria-pressed={filtro===f} className={"fpal-btn "+(filtro===f?"selected":"")} onClick={()=>setFiltro(f)}>
            {f==="all"?t("Todas|All|Todas|Toutes|Tutti"):f==="unread"?t("Sin leer|Unread|Não lidas|Non lues|Non lette"):t("Sensibles|Sensitive|Sensíveis|Sensibles|Sensibili")}
          </button>)}
        </div>
        {visibles.length===0 && <div className="fpal-empty"><Bell size={28}/><p>{t("No hay eventos en esta vista.|No events in this view.|Nenhum evento nesta vista.|Aucun événement dans cette vue.|Nessun evento in questa vista.")}</p></div>}
        {visibles.map(e=><div key={e.event_id} className={"fpal-event "+(!e.read_at?"unread":"")}>
          <span className={"fpal-icon "+(e.severity==="warning"?"warn":"")}>{e.severity==="warning"?<CircleAlert size={21}/>:<ShieldCheck size={21}/>}</span>
          <div className="fpal-details">
            <strong>{t(TITULOS[e.event_type] || "Actividad de seguridad|Security activity|Atividade de segurança|Activité de sécurité|Attività di sicurezza")}</strong>
            <div className="fpal-meta"><span>{fecha(e.event_at)}</span><span>{e.source==="auth"?"Auth":e.source==="recovery"?t("Recuperación|Recovery|Recuperação|Récupération|Recupero"):t("Autorizaciones|Authorizations|Autorizações|Autorisations|Autorizzazioni")}</span></div>
            {e.severity==="warning"&&<span className="fpal-tag">{t("Cambio sensible|Sensitive change|Alteração sensível|Changement sensible|Modifica sensibile")}</span>}
          </div>
          {e.read_at ? <span className="fpal-read" title={t("Leída|Read|Lida|Lue|Letta")}><CheckCheck size={20}/></span> :
          <button type="button" className="fpal-btn read" disabled={control.marcando}
            aria-label={t("Marcar como leída|Mark as read|Marcar como lida|Marquer comme lue|Segna come letta")} onClick={()=>void leer([e.event_id])}><Check size={18}/></button>}
        </div>)}
        <p>{t("Hasta los 100 eventos más recientes de los últimos 30 días. Un evento de verificación o inicio de sesión no implica necesariamente un intento fallido.|Up to the latest 100 events from 30 days. A verification or sign-in event does not necessarily mean a failed attempt.|Até 100 eventos recentes de 30 dias. Verificação ou login não implica necessariamente falha.|Jusqu'aux 100 derniers événements des 30 jours. Une connexion ou vérification ne signifie pas nécessairement un échec.|Fino agli ultimi 100 eventi di 30 giorni. Una verifica o un accesso non indica necessariamente un tentativo fallito.")}</p>
      </>}
    </div>
    <div className="fpal-card fpal-intro"><CircleAlert size={23}/><div><h2>{t("Alcance de las alertas|Alert coverage|Cobertura dos alertas|Portée des alertes|Copertura avvisi")}</h2>
      <p>{control.disponible&&!control.fuenteAuth?t("La fuente de auditoría Auth no está disponible en la base de datos. Las alertas internas siguen activas.|The Auth audit source is unavailable in the database. Internal alerts remain active.|A auditoria Auth não está disponível no banco. Alertas internos continuam ativos.|La source d'audit Auth est indisponible. Les alertes internes restent actives.|La fonte di audit Auth non è disponibile. Gli avvisi interni restano attivi."):t("Los eventos de autenticación dependen de que Supabase los guarde en PostgreSQL y los asocie a tu cuenta. Los avisos externos por correo y push se habilitarán en el cierre de integraciones.|Auth events depend on Supabase saving them in PostgreSQL and linking them to your account. External email and push alerts will be enabled at integration close.|Eventos Auth dependem do registro no PostgreSQL associado à conta. Alertas externos por e-mail e push serão habilitados no fechamento das integrações.|Les événements Auth dépendent de leur stockage PostgreSQL et de leur association au compte. Les alertes e-mail et push seront activées à la clôture des intégrations.|Gli eventi Auth dipendono dal salvataggio PostgreSQL associato all'account. Avvisi email e push saranno attivati alla chiusura delle integrazioni.")}</p>
    </div></div>
    <style>{CSS}</style>
  </div>;
}
const CSS = `
.fpal{display:grid;gap:14px;color:var(--texto);min-width:0;overflow-wrap:anywhere}
.fpal h2,.fpal p{margin:0}.fpal h2{font-size:18px}.fpal p,.fpal-meta{color:var(--muted);font-size:13px;line-height:1.5}
.fpal-card{background:var(--superficie);border:1px solid var(--linea);border-radius:14px;padding:16px;display:grid;gap:13px;min-width:0}
.fpal-intro{display:flex;align-items:flex-start;gap:12px}.fpal-intro>svg{color:var(--marca);flex-shrink:0}.fpal-intro>div{display:grid;gap:6px;min-width:0}
.fpal-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.fpal-stats .fpal-card{gap:7px}.fpal-stats svg{color:var(--marca)}.fpal-stats .fpal-card:nth-child(2) svg{color:#D79D29}.fpal-stats strong{font-size:26px;font-variant-numeric:tabular-nums}.fpal-stats span{font-size:12px;color:var(--muted)}
.fpal-toolbar,.fpal-filters{display:flex;flex-wrap:wrap;gap:8px}.fpal-btn{display:flex;align-items:center;justify-content:center;gap:7px;min-height:42px;border:1px solid var(--linea);background:var(--superficie);color:var(--texto);padding:9px 12px;border-radius:9px;font-size:13px;font-weight:650;cursor:pointer}.fpal-btn.primary{background:#14B8A6;color:#111827;border-color:#14B8A6}.fpal-btn.selected{background:#2563EB;color:white;border-color:#2563EB}.fpal-btn:disabled{opacity:.5;cursor:not-allowed}.fpal-btn.read{min-width:42px;padding:8px}
.fpal-event{display:flex;align-items:flex-start;gap:10px;border:1px solid var(--linea);border-radius:11px;padding:12px;min-width:0}.fpal-event.unread{border-left:3px solid #14B8A6}.fpal-icon{display:grid;place-items:center;border-radius:10px;width:36px;height:36px;background:#14B8A620;color:var(--marca);flex-shrink:0}.fpal-icon.warn{background:#F5B94225;color:#D79D29}.fpal-details{display:grid;gap:5px;flex:1;min-width:0}.fpal-details strong{font-size:14px}.fpal-meta{display:flex;gap:8px;flex-wrap:wrap}.fpal-tag{width:max-content;max-width:100%;font-size:11px;border-radius:20px;background:#FEF3C7;color:#92400E;padding:4px 8px}.fpal-read{color:var(--marca);padding:7px}.fpal-empty{display:grid;justify-items:center;gap:8px;padding:24px;color:var(--muted)}.fpal-error{padding:11px;border:1px solid #EF4444;border-radius:10px;font-size:13px}
@media(max-width:560px){.fpal-card{padding:12px}.fpal-stats{gap:6px}.fpal-stats .fpal-card{padding:9px}.fpal-stats strong{font-size:22px}.fpal-toolbar>.fpal-btn{flex:1}.fpal-event{gap:8px;padding:9px}}
`;
