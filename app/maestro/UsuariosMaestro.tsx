"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ShieldCheck, Users, LockKeyhole, UserRound, RefreshCw,
  Search, CheckCircle2, AlertCircle, KeyRound, EyeOff,
} from "lucide-react";
import {
  consultarUsuariosMaestro,
  type AdministradorMaestro, type UsuariosAccesoMaestro,
} from "./AccionesUsuariosMaestro";

import DelegacionesMaestro from "./DelegacionesMaestro";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Vista = "administradores" | "roles" | "accesos";
const LOCALES = ["es-CO", "en-US", "pt-BR", "fr-FR", "it-IT"];

export default function UsuariosMaestro({ idioma, vista }: { idioma: Idioma; vista: Vista }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [datos, setDatos] = useState<UsuariosAccesoMaestro | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "habilitados" | "restringidos">("todos");
  const secuencia = useRef(0);

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true);
    setError(false);
    setDatos(null);
    try {
      const r = await consultarUsuariosMaestro();
      if (turno !== secuencia.current) return;
      if (r.ok) setDatos(r.datos);
      else setError(true);
    } catch {
      if (turno === secuencia.current) setError(true);
    } finally {
      if (turno === secuencia.current) setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    return () => { secuencia.current++; };
  }, [cargar]);

  function habilitado(a: AdministradorMaestro) {
    return a.enabled && a.account_exists && a.role === "master_owner";
  }

  function rol(a: AdministradorMaestro) {
    return a.role === "master_owner"
      ? t("Propietario maestro|Master owner|Proprietário mestre|Propriétaire principal|Titolare principale")
      : t("Rol no habilitado|Role not enabled|Função não habilitada|Rôle non activé|Ruolo non abilitato");
  }

  const fecha = (s: string | null) => s
    ? new Intl.DateTimeFormat(LOCALES[idioma], {
      dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota",
    }).format(new Date(s))
    : t("Sin registro|Not recorded|Sem registro|Non enregistré|Non registrato");

  const lista = datos?.administrators ?? [];
  const nHabilitados = lista.filter(habilitado).length;
  const nMfa = lista.filter(a => habilitado(a) && a.mfa_configured).length;
  const visibles = lista.filter(a => (
    ((filtro === "todos") || (filtro === "habilitados" ? habilitado(a) : !habilitado(a))) &&
    (a.email ?? "").toLocaleLowerCase(LOCALES[idioma]).includes(buscar.trim().toLocaleLowerCase(LOCALES[idioma]))
  ));

  const descripciones: Record<Vista, string> = {
    administradores: t("Registro independiente de administradores de FidelizaPRO.|Independent FidelizaPRO administrator registry.|Registro independente de administradores do FidelizaPRO.|Registre indépendant des administrateurs FidelizaPRO.|Registro indipendente degli amministratori FidelizaPRO."),
    roles: t("Consulta los roles habilitados y su alcance de administración.|View enabled roles and their administrative scope.|Consulte funções habilitadas e seu alcance.|Consultez les rôles activés et leur portée.|Consulta i ruoli abilitati e il loro ambito."),
    accesos: t("Consulta las autorizaciones registradas y el estado de doble autenticación.|View registered authorizations and two-factor authentication status.|Consulte autorizações e autenticação de dois fatores.|Consultez les autorisations et la double authentification.|Consulta autorizzazioni e autenticazione a due fattori."),
  };

  const alcance = [
    t("Administración de negocios y membresías mediante las funciones habilitadas.|Business and membership administration through enabled features.|Administração de empresas e assinaturas pelas funções habilitadas.|Administration des entreprises et abonnements via les fonctions activées.|Gestione di aziende e abbonamenti tramite le funzioni abilitate."),
    t("Catálogos, indicadores agregados y configuración maestra disponible.|Catalogs, aggregate indicators and available master settings.|Catálogos, indicadores agregados e configuração mestre disponível.|Catalogues, indicateurs agrégés et paramètres disponibles.|Cataloghi, indicatori aggregati e configurazione disponibile."),
    t("Administración bajo controles del servidor y doble autenticación.|Administration subject to server controls and two-factor authentication.|Administração com controles do servidor e autenticação de dois fatores.|Administration avec contrôles serveur et double authentification.|Amministrazione con controlli server e doppia autenticazione."),
  ];

  const restricciones = [
    t("Sin acceso directo a contactos, fichas privadas ni exportaciones de clientes desde esta interfaz.|No direct access to contacts, private records or customer exports from this interface.|Sem acesso direto a contatos, fichas privadas ou exportações de clientes nesta interface.|Aucun accès direct aux contacts, dossiers privés ou exports clients dans cette interface.|Nessun accesso diretto a contatti, schede private o esportazioni clienti da questa interfaccia."),
    t("Las cuentas de negocios no se convierten en cuentas maestras por su membresía.|Business accounts do not become master accounts through membership.|Contas de empresas não se tornam contas mestre por assinatura.|Les comptes d'entreprise ne deviennent pas des comptes maîtres avec un abonnement.|Gli account aziendali non diventano account principali tramite abbonamento."),
    t("No se conceden privilegios ni se desactiva al propietario desde esta pantalla.|No privileges are granted or owner deactivated from this screen.|Nenhum privilégio é concedido nem o proprietário desativado nesta tela.|Aucun privilège ni désactivation du propriétaire depuis cet écran.|Nessun privilegio o disattivazione del titolare da questa schermata."),
  ];

  function estado(a: AdministradorMaestro) {
    return habilitado(a)
      ? t("Habilitado en registro|Registry enabled|Habilitado no registro|Activé dans le registre|Abilitato nel registro")
      : t("Restringido|Restricted|Restrito|Restreint|Limitato");
  }

  function cuenta(a: AdministradorMaestro, acceso: boolean) {
    return (
      <article className="fpua-account" key={a.user_id}>
        <div className="fpua-avatar"><UserRound size={23}/></div>
        <div className="fpua-detail">
          <strong>{a.email ?? t("Cuenta no disponible|Account unavailable|Conta indisponível|Compte indisponible|Account non disponibile")}</strong>
          <small>{rol(a)}</small>
          <div className="fpua-tags">
            <span className={"fpua-chip " + (habilitado(a) ? "ok" : "warn")}>{estado(a)}</span>
            {a.is_current && <span className="fpua-chip current">{t("Tu cuenta|Your account|Sua conta|Votre compte|Il tuo account")}</span>}
          </div>
          {acceso ? (
            <>
              <span className={"fpua-inline " + (a.mfa_configured ? "good" : "")}><KeyRound size={15}/>{a.mfa_configured
                ? t("Factor MFA verificado|Verified MFA factor|Fator MFA verificado|Facteur MFA vérifié|Fattore MFA verificato")
                : t("MFA sin factor verificado|No verified MFA factor|Sem fator MFA verificado|Aucun facteur MFA vérifié|Nessun fattore MFA verificato")}</span>
              {a.is_current && <span className="fpua-inline good"><ShieldCheck size={15}/>{t("Sesión actual verificada con AAL2|Current session verified at AAL2|Sessão atual verificada com AAL2|Session actuelle vérifiée AAL2|Sessione attuale verificata AAL2")}</span>}
              <small>{t("Última autenticación de la cuenta (hora Bogotá)|Last account sign-in (Bogotá time)|Última autenticação da conta (Bogotá)|Dernière authentification du compte (Bogotá)|Ultimo accesso account (Bogotá)")}: {fecha(a.last_sign_in_at)}</small>
            </>
          ) : (
            <small>{t("Autenticación obligatoria con doble factor.|Two-factor authentication required.|Autenticação de dois fatores obrigatória.|Double authentification obligatoire.|Autenticazione a due fattori obbligatoria.")}</small>
          )}
        </div>
        <ShieldCheck size={20} className="fpua-symbol"/>
      </article>
    );
  }

  return (
    <div className="fpua">
      <div className="fpua-intro">
        <p>{descripciones[vista]}</p>
        <button type="button" className="fpua-btn" disabled={cargando} onClick={() => void cargar()}><RefreshCw size={17}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button>
      </div>

      {cargando && <p className="fpua-box" role="status">{t("Consultando información protegida...|Loading protected information...|Carregando informações protegidas...|Chargement des informations protégées...|Caricamento delle informazioni protette...")}</p>}
      {error && <div className="fpua-box fpua-alert" role="alert"><AlertCircle size={21}/>{t("No pudimos verificar el acceso. Actualiza la consulta o vuelve a ingresar al Panel Maestro.|Access could not be verified. Refresh or sign in again.|Não foi possível verificar o acesso. Atualize ou entre novamente.|Accès non vérifié. Actualisez ou reconnectez-vous.|Accesso non verificato. Aggiorna o accedi di nuovo.")}</div>}

      {datos && <>
        <div className="fpua-summary">
          <div><Users size={21}/><small>{t("Registrados|Registered|Registrados|Enregistrés|Registrati")}</small><strong>{lista.length}</strong></div>
          <div><ShieldCheck size={21}/><small>{t("Habilitados|Enabled|Habilitados|Activés|Abilitati")}</small><strong>{nHabilitados}</strong></div>
          <div><KeyRound size={21}/><small>{t("MFA configurada|MFA configured|MFA configurada|MFA configurée|MFA configurata")}</small><strong>{nMfa}</strong></div>
        </div>

        {vista === "administradores" && <section className="fpua-box">
          <h2>{t("Administradores maestros|Master administrators|Administradores mestre|Administrateurs principaux|Amministratori principali")}</h2>
          <div className="fpua-filters">
            <label className="fpua-search"><Search size={19}/><input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder={t("Buscar por correo|Search email|Buscar por e-mail|Rechercher par e-mail|Cerca email")} aria-label={t("Buscar por correo|Search email|Buscar por e-mail|Rechercher par e-mail|Cerca email")}/></label>
            <select value={filtro} onChange={e => setFiltro(e.target.value as typeof filtro)} aria-label={t("Filtrar estado|Filter status|Filtrar estado|Filtrer le statut|Filtra stato")}>
              <option value="todos">{t("Todos|All|Todos|Tous|Tutti")}</option>
              <option value="habilitados">{t("Habilitados|Enabled|Habilitados|Activés|Abilitati")}</option>
              <option value="restringidos">{t("Restringidos|Restricted|Restritos|Restreints|Limitati")}</option>
            </select>
          </div>
          {visibles.length === 0 ? <p>{t("No hay resultados.|No results.|Sem resultados.|Aucun résultat.|Nessun risultato.")}</p> : visibles.map(a => cuenta(a, false))}
          <p className="fpua-note">{t("La vinculación de nuevos administradores requiere un flujo protegido de autorización. No se crean cuentas desde este registro.|New administrators require a protected authorization flow. This registry does not create accounts.|Novos administradores exigem autorização protegida. Este registro não cria contas.|Les nouveaux administrateurs exigent une autorisation protégée. Ce registre ne crée pas de comptes.|I nuovi amministratori richiedono autorizzazione protetta. Questo registro non crea account.")}</p>
        </section>}

        {vista === "administradores" && <DelegacionesMaestro idioma={idioma} />}

        {vista === "roles" && <section className="fpua-box">
          <div className="fpua-role-title"><div className="fpua-avatar"><ShieldCheck size={25}/></div><div><h2>{t("Propietario maestro|Master owner|Proprietário mestre|Propriétaire principal|Titolare principale")}</h2><span className="fpua-chip ok">{t("Rol habilitado|Enabled role|Função habilitada|Rôle activé|Ruolo abilitato")}</span></div></div>
          <h3>{t("Alcance autorizado|Authorized scope|Escopo autorizado|Portée autorisée|Ambito autorizzato")}</h3>
          {alcance.map(s => <div className="fpua-line" key={s}><CheckCircle2 size={19}/><span>{s}</span></div>)}
          <h3>{t("Límites y privacidad|Limits and privacy|Limites e privacidade|Limites et confidentialité|Limiti e privacy")}</h3>
          {restricciones.map(s => <div className="fpua-line restricted" key={s}><EyeOff size={19}/><span>{s}</span></div>)}
          <p className="fpua-note">{t("Los roles delegados se incorporarán con permisos específicos antes de habilitar sus accesos. La visualización no modifica los permisos efectivos.|Delegated roles require specific permission controls before access is enabled. Viewing does not change effective permissions.|Funções delegadas exigem permissões específicas antes de habilitar o acesso. A visualização não altera permissões.|Les rôles délégués nécessitent des permissions spécifiques avant activation. L'affichage ne modifie pas les autorisations.|I ruoli delegati richiedono permessi specifici prima dell'accesso. La visualizzazione non modifica i permessi.")}</p>
        </section>}

        {vista === "accesos" && <>
          <section className="fpua-box fpua-verified"><ShieldCheck size={29}/><div><h2>{t("Sesión maestra verificada|Master session verified|Sessão mestre verificada|Session principale vérifiée|Sessione principale verificata")}</h2><p>{t("Doble autenticación confirmada por el servidor en esta consulta.|Two-factor authentication confirmed by the server for this query.|Autenticação de dois fatores confirmada pelo servidor nesta consulta.|Double authentification confirmée par le serveur pour cette requête.|Autenticazione a due fattori confermata dal server per questa richiesta.")}</p></div></section>
          <section className="fpua-box">
            <h2>{t("Autorizaciones registradas|Registered authorizations|Autorizações registradas|Autorisations enregistrées|Autorizzazioni registrate")}</h2>
            {lista.map(a => cuenta(a, true))}
            <p className="fpua-note">{t("La fecha de autenticación corresponde a la cuenta, no a un historial exclusivo del Panel Maestro. No se muestran dispositivos, secretos MFA ni sesiones de otras cuentas.|The sign-in date belongs to the account, not exclusively to this dashboard. Devices, MFA secrets and other accounts’ sessions are not shown.|A data pertence à conta, não apenas ao painel. Dispositivos, segredos MFA e sessões de outras contas não são exibidos.|La date concerne le compte et non exclusivement ce panneau. Appareils, secrets MFA et sessions d’autres comptes ne sont pas affichés.|La data riguarda l’account, non solo il pannello. Dispositivi, segreti MFA e sessioni di altri account non sono mostrati.")}</p>
          </section>
        </>}

        <div className="fpua-privacy"><LockKeyhole size={20}/><p>{t("Información administrativa privada. Las cuentas comerciales y los consumidores permanecen separados.|Private administrative information. Business and consumer accounts remain separate.|Informação administrativa privada. Contas comerciais e consumidores permanecem separados.|Informations administratives privées. Comptes commerciaux et consommateurs restent séparés.|Informazioni amministrative private. Account aziendali e consumatori rimangono separati.")}</p></div>
      </>}
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.fpua{display:grid;gap:16px;min-width:0;color:var(--texto);overflow-wrap:anywhere}
.fpua h2,.fpua h3,.fpua p{margin:0}.fpua h2{font-size:18px}.fpua h3{font-size:15px}
.fpua p,.fpua small{color:var(--muted);line-height:1.5}
.fpua-intro{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.fpua-intro p{flex:1;min-width:min(220px,100%)}
.fpua-btn{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 13px;border:1px solid var(--linea);border-radius:9px;color:var(--texto);background:var(--superficie);min-height:42px;font-size:14px}
.fpua-btn:disabled{opacity:.55;cursor:wait}
.fpua-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.fpua-summary>div{display:grid;gap:8px;background:var(--superficie);border:1px solid var(--linea);border-radius:14px;padding:15px;min-width:0}
.fpua-summary svg,.fpua-symbol{color:var(--marca);flex-shrink:0}
.fpua-summary strong{font-size:28px;font-variant-numeric:tabular-nums}
.fpua-box{display:grid;gap:15px;border:1px solid var(--linea);border-radius:14px;padding:18px;background:var(--superficie);min-width:0}
.fpua-filters{display:flex;flex-wrap:wrap;gap:10px}
.fpua-search{display:flex;align-items:center;gap:8px;flex:1;min-width:160px;color:var(--muted)}
.fpua input,.fpua select{padding:10px;border:1px solid var(--linea);background:var(--fondo);color:var(--texto);border-radius:8px;font:inherit;font-size:14px;min-width:0;max-width:100%}
.fpua input{width:100%}
.fpua-account{display:flex;align-items:flex-start;gap:12px;border-top:1px solid var(--linea);padding-top:14px;min-width:0}
.fpua-avatar{background:var(--fondo);border:1px solid var(--linea);color:var(--marca);display:grid;place-items:center;border-radius:12px;width:45px;height:45px;flex-shrink:0}
.fpua-detail{display:grid;gap:6px;flex:1;min-width:0}
.fpua-detail strong{overflow-wrap:anywhere;font-size:15px}
.fpua-tags,.fpua-inline{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.fpua-inline{font-size:13px;color:var(--muted)}.fpua-inline svg{flex-shrink:0}
.fpua-inline.good{color:var(--marca)}
.fpua-chip{justify-self:start;display:inline-block;font-size:12px;padding:4px 8px;border-radius:18px;border:1px solid var(--linea);color:var(--muted);line-height:1.35}
.fpua-chip.ok{background:#DCFCE7;color:#166534;border-color:#BBF7D0}
.fpua-chip.warn{background:#FEE2E2;color:#991B1B;border-color:#FECACA}
.fpua-chip.current{background:#DBEAFE;color:#1E40AF;border-color:#BFDBFE}
.fpua-role-title{display:flex;align-items:center;gap:12px}.fpua-role-title h2{margin-bottom:6px}
.fpua-line{display:flex;align-items:flex-start;gap:10px;font-size:14px;line-height:1.5}
.fpua-line svg{color:var(--marca);flex-shrink:0;margin-top:2px}
.fpua-line.restricted svg{color:var(--muted)}
.fpua-note{font-size:13px;border-left:3px solid #F5B942;background:var(--fondo);border-radius:8px;padding:11px}
.fpua-verified,.fpua-alert,.fpua-privacy{display:flex;align-items:flex-start;gap:12px;line-height:1.5}
.fpua-verified{border-color:#14B8A6}.fpua-verified svg,.fpua-privacy svg{color:var(--marca);flex-shrink:0}
.fpua-alert{border-color:#EF4444}.fpua-alert svg{color:#EF4444;flex-shrink:0}
.fpua-privacy{font-size:13px;padding:10px}
@media(max-width:560px){.fpua-summary>div{padding:10px}.fpua-summary small{font-size:11px}.fpua-summary strong{font-size:23px}.fpua-box{padding:13px}.fpua-avatar{width:36px;height:36px}.fpua-account{gap:8px}.fpua-symbol{width:17px}.fpua-intro .fpua-btn{width:100%}}
`;
