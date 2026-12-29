"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck, UserPlus, Pencil, XCircle, History, RefreshCw, LockKeyhole } from "lucide-react";
import {
  consultarDelegacionesMaestro, guardarDelegacionMaestro, revocarDelegacionMaestro,
  type BorradorDelegacion, type EventoDelegacion,
} from "./AccionesDelegacionesMaestro";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Permiso = BorradorDelegacion["requested_permissions"][number];
type Formulario = { id: string | null; revision: number | null; nombre: string; correo: string; permisos: Permiso[] };
const vacio = (): Formulario => ({ id: null, revision: null, nombre: "", correo: "", permisos: [] });
const LOCALES = ["es-CO", "en-US", "pt-BR", "fr-FR", "it-IT"];

export default function DelegacionesMaestro({ idioma }: { idioma: Idioma }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [form, setForm] = useState<Formulario>(vacio);
  const [borradores, setBorradores] = useState<BorradorDelegacion[]>([]);
  const [historial, setHistorial] = useState<EventoDelegacion[]>([]);
  const [mostrarHistorial, setMostrarHistorial] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [disponible, setDisponible] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; clave: string } | null>(null);
  const [revocar, setRevocar] = useState<{ id: string; revision: number } | null>(null);
  const bloqueado = useRef(false);
  const turno = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  const opciones: { id: Permiso; titulo: string; detalle: string }[] = [
    { id: "business_support", titulo: t("Gestión administrativa de negocios|Business administration|Administração de empresas|Administration des entreprises|Amministrazione aziende"), detalle: t("Sin acceso a contactos ni cambios de membresía, salvo autorización específica futura.|No contacts or membership changes without specific future authorization.|Sem contatos ou alterações de assinatura sem autorização específica.|Sans contacts ni modification d'abonnement sans autorisation spécifique.|Senza contatti o modifiche agli abbonamenti senza autorizzazione specifica.") },
    { id: "support", titulo: t("Atención y soporte|Customer support|Atendimento e suporte|Assistance|Assistenza"), detalle: t("Solicitudes de soporte asignadas.|Assigned support requests.|Solicitações atribuídas.|Demandes attribuées.|Richieste assegnate.") },
    { id: "academy", titulo: t("Academia y preguntas frecuentes|Academy and FAQ|Academia e perguntas frequentes|Académie et FAQ|Accademia e FAQ"), detalle: t("Gestión de contenidos de ayuda.|Help content management.|Gestão de conteúdos de ajuda.|Gestion du contenu d'aide.|Gestione dei contenuti di aiuto.") },
    { id: "communications", titulo: t("Comunicaciones|Communications|Comunicações|Communications|Comunicazioni"), detalle: t("Avisos oficiales, sujetos a autorización de envío.|Official notices, subject to sending authorization.|Avisos oficiais, sujeitos a autorização de envio.|Avis officiels soumis à autorisation d'envoi.|Avvisi ufficiali soggetti ad autorizzazione di invio.") },
    { id: "aggregate_statistics", titulo: t("Estadísticas generales|Aggregate statistics|Estatísticas gerais|Statistiques agrégées|Statistiche aggregate"), detalle: t("Solo indicadores agregados sin datos privados de clientes.|Aggregate indicators only, without private customer data.|Apenas indicadores agregados sem dados privados de clientes.|Indicateurs agrégés uniquement, sans données privées.|Solo indicatori aggregati senza dati privati.") },
  ];

  const etiqueta = (p: Permiso) => opciones.find(o => o.id === p)?.titulo ?? p;
  const cargar = useCallback(async () => {
    const id = ++turno.current;
    setCargando(true);
    setDisponible(false);
    try {
      const r = await consultarDelegacionesMaestro();
      if (id !== turno.current) return;
      if (r.ok) {
        setBorradores(r.borradores);
        setHistorial(r.historial);
        setDisponible(true);
      } else {
        setBorradores([]);
        setHistorial([]);
        setMensaje({ ok: false, clave: r.error });
      }
    } catch {
      if (id === turno.current) {
        setBorradores([]); setHistorial([]);
        setMensaje({ ok: false, clave: "no_disponible" });
      }
    } finally {
      if (id === turno.current) setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    return () => { turno.current++; };
  }, [cargar]);

  function textoMensaje(clave: string) {
    switch (clave) {
      case "guardado": return t("Borrador guardado. No se ha enviado invitación ni concedido acceso.|Draft saved. No invitation or access granted.|Rascunho salvo. Nenhum convite ou acesso concedido.|Brouillon enregistré. Aucune invitation ni accès accordé.|Bozza salvata. Nessun invito o accesso concesso.");
      case "revocado": return t("Solicitud revocada correctamente.|Request revoked.|Solicitação revogada.|Demande révoquée.|Richiesta revocata.");
      case "duplicado": return t("Ya existe un borrador para este correo.|A draft exists for this email.|Já existe um rascunho para este e-mail.|Un brouillon existe pour cet e-mail.|Esiste già una bozza per questa email.");
      case "desactualizado": return t("La solicitud cambió. Actualiza la lista antes de continuar.|The request changed. Refresh before continuing.|A solicitação mudou. Atualize antes de continuar.|La demande a changé. Actualisez avant de continuer.|La richiesta è cambiata. Aggiorna prima di continuare.");
      case "invalido": return t("Revisa el nombre, el correo independiente y los permisos.|Check name, independent email and permissions.|Verifique nome, e-mail independente e permissões.|Vérifiez le nom, l'e-mail indépendant et les permissions.|Controlla nome, email indipendente e permessi.");
      case "denegado": return t("Acceso maestro no autorizado.|Master access denied.|Acesso mestre negado.|Accès principal refusé.|Accesso principale negato.");
      default: return t("No se pudo completar la consulta u operación. Actualiza antes de reintentar.|Operation unavailable. Refresh before retrying.|Operação indisponível. Atualize antes de tentar.|Opération indisponible. Actualisez avant de réessayer.|Operazione non disponibile. Aggiorna prima di riprovare.");
    }
  }

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!disponible || bloqueado.current || form.permisos.length === 0) return;
    bloqueado.current = true; setOcupado(true); setMensaje(null);
    try {
      const r = await guardarDelegacionMaestro(form);
      if (!r.ok) { setMensaje({ ok: false, clave: r.error }); return; }
      setForm(vacio()); setRevocar(null);
      setMensaje({ ok: true, clave: "guardado" });
      await cargar();
    } catch {
      setMensaje({ ok: false, clave: "no_disponible" });
    } finally {
      bloqueado.current = false; setOcupado(false);
    }
  }

  async function confirmarRevocacion() {
    if (!disponible || !revocar || bloqueado.current) return;
    bloqueado.current = true; setOcupado(true); setMensaje(null);
    try {
      const r = await revocarDelegacionMaestro(revocar.id, revocar.revision);
      if (!r.ok) { setMensaje({ ok: false, clave: r.error }); return; }
      if (form.id === revocar.id) setForm(vacio());
      setRevocar(null); setMensaje({ ok: true, clave: "revocado" });
      await cargar();
    } catch {
      setMensaje({ ok: false, clave: "no_disponible" });
    } finally {
      bloqueado.current = false; setOcupado(false);
    }
  }

  function editar(b: BorradorDelegacion) {
    setRevocar(null); setMensaje(null);
    setForm({ id: b.id, revision: b.revision, nombre: b.candidate_name, correo: b.candidate_email, permisos: [...b.requested_permissions] });
    formRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const fecha = (s: string) => new Intl.DateTimeFormat(LOCALES[idioma], {
    dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota",
  }).format(new Date(s));
  const activos = borradores.filter(b => b.status === "draft");

  return (
    <section className="fpdel">
      <div className="fpdel-header"><div><h2><UserPlus size={23}/>{t("Autorizar administrador adicional|Authorize an additional administrator|Autorizar administrador adicional|Autoriser un administrateur supplémentaire|Autorizza un amministratore aggiuntivo")}</h2><p>{t("Prepara una autorización privada con permisos limitados.|Prepare a private authorization with limited permissions.|Prepare uma autorização privada com permissões limitadas.|Préparez une autorisation privée avec des droits limités.|Prepara un'autorizzazione privata con permessi limitati.")}</p></div>
        <button type="button" className="fpdel-btn" disabled={cargando || ocupado} onClick={() => { setMensaje(null); void cargar(); }}><RefreshCw size={16}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button></div>
      <div className="fpdel-note"><LockKeyhole size={22}/><p>{t("Por seguridad, el envío y la activación permanecen deshabilitados hasta conectar los permisos efectivos, la aceptación y el servicio de correo. Un borrador no concede acceso.|For security, delivery and activation are disabled until effective permissions, acceptance and email are connected. A draft grants no access.|Por segurança, envio e ativação estão desativados até conectar permissões efetivas, aceitação e e-mail. Um rascunho não concede acesso.|Par sécurité, l'envoi et l'activation restent désactivés avant la connexion des droits, de l'acceptation et du courrier. Un brouillon ne donne aucun accès.|Per sicurezza, invio e attivazione sono disabilitati fino al collegamento dei permessi, dell'accettazione e dell'email. Una bozza non concede accesso.")}</p></div>
      {mensaje && <div className={"fpdel-msg " + (mensaje.ok ? "ok" : "error")} role={mensaje.ok ? "status" : "alert"}>{textoMensaje(mensaje.clave)}</div>}
      {cargando && <p role="status">{t("Consultando autorizaciones...|Loading authorizations...|Consultando autorizações...|Chargement des autorisations...|Caricamento autorizzazioni...")}</p>}
      {disponible && <>
        <form ref={formRef} className="fpdel-box fpdel-form" onSubmit={guardar}>
          <h3>{form.id ? t("Editar borrador|Edit draft|Editar rascunho|Modifier le brouillon|Modifica bozza") : t("Nueva solicitud|New request|Nova solicitação|Nouvelle demande|Nuova richiesta")}</h3>
          <label>{t("Nombre completo|Full name|Nome completo|Nom complet|Nome completo")}
            <input required minLength={2} maxLength={120} value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} disabled={ocupado}/></label>
          <label>{t("Correo administrativo independiente|Independent administrative email|E-mail administrativo independente|E-mail administratif indépendant|Email amministrativa indipendente")}
            <input type="email" required maxLength={254} value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} disabled={ocupado} autoComplete="off"/></label>
          <fieldset disabled={ocupado}>
            <legend>{t("Permisos solicitados|Requested permissions|Permissões solicitadas|Permissions demandées|Permessi richiesti")}</legend>
            <div className="fpdel-permissions">
              {opciones.map(p => <label key={p.id} className="fpdel-check"><input type="checkbox" checked={form.permisos.includes(p.id)} onChange={e => setForm({ ...form, permisos: e.target.checked ? [...form.permisos, p.id] : form.permisos.filter(x => x !== p.id) })}/><span><strong>{p.titulo}</strong><small>{p.detalle}</small></span></label>)}
            </div>
          </fieldset>
          <div className="fpdel-actions">
            <button type="button" className="fpdel-btn" disabled={ocupado} onClick={() => setForm(vacio())}>{t("Limpiar|Clear|Limpar|Effacer|Cancella")}</button>
            <button type="submit" className="fpdel-btn primary" disabled={ocupado || !form.permisos.length}><ShieldCheck size={18}/>{ocupado ? t("Guardando...|Saving...|Salvando...|Enregistrement...|Salvataggio...") : t("Guardar borrador|Save draft|Salvar rascunho|Enregistrer le brouillon|Salva bozza")}</button>
          </div>
        </form>
        <div className="fpdel-box">
          <h3>{t("Solicitudes preparadas|Prepared requests|Solicitações preparadas|Demandes préparées|Richieste preparate")} ({activos.length})</h3>
          {!activos.length && <p>{t("No hay solicitudes de autorización pendientes.|No pending authorization requests.|Nenhuma solicitação pendente.|Aucune demande en attente.|Nessuna richiesta in attesa.")}</p>}
          {activos.map(b => <article className="fpdel-item" key={b.id}>
            <strong>{b.candidate_name}</strong><small>{b.candidate_email}</small>
            <span className="fpdel-draft">{t("Borrador · sin acceso|Draft · no access|Rascunho · sem acesso|Brouillon · sans accès|Bozza · senza accesso")}</span>
            <p>{b.requested_permissions.map(etiqueta).join(" · ")}</p>
            <div className="fpdel-actions">
              <button className="fpdel-btn" type="button" disabled={ocupado} onClick={() => editar(b)}><Pencil size={15}/>{t("Editar|Edit|Editar|Modifier|Modifica")}</button>
              <button className="fpdel-btn danger" type="button" disabled={ocupado} onClick={() => setRevocar({ id: b.id, revision: b.revision })}><XCircle size={15}/>{t("Revocar borrador|Revoke draft|Revogar rascunho|Révoquer le brouillon|Revoca bozza")}</button>
            </div>
            {revocar?.id === b.id && <div className="fpdel-confirm"><p>{t("¿Confirmas la revocación de esta solicitud? No se eliminará el historial.|Confirm revocation? History will be retained.|Confirma a revogação? O histórico será mantido.|Confirmez la révocation ? L'historique sera conservé.|Confermi la revoca? La cronologia sarà conservata.")}</p><div className="fpdel-actions"><button type="button" className="fpdel-btn" disabled={ocupado} onClick={() => setRevocar(null)}>{t("Cancelar|Cancel|Cancelar|Annuler|Annulla")}</button><button type="button" className="fpdel-btn danger" disabled={ocupado} onClick={() => void confirmarRevocacion()}>{t("Confirmar|Confirm|Confirmar|Confirmer|Conferma")}</button></div></div>}
          </article>)}
        </div>
        <div className="fpdel-box">
          <button type="button" className="fpdel-history-toggle" aria-expanded={mostrarHistorial} onClick={() => setMostrarHistorial(v => !v)}><History size={20}/><strong>{t("Historial privado|Private history|Histórico privado|Historique privé|Cronologia privata")}</strong><span>{mostrarHistorial ? "−" : "+"}</span></button>
          {mostrarHistorial && <div className="fpdel-history">
            <small>{t("Últimas 50 modificaciones (hora Bogotá).|Last 50 changes (Bogotá time).|Últimas 50 alterações (Bogotá).|50 dernières modifications (Bogotá).|Ultime 50 modifiche (Bogotá).")}</small>
            {!historial.length && <p>{t("Todavía no hay cambios registrados.|No changes recorded yet.|Nenhuma alteração registrada.|Aucune modification enregistrée.|Nessuna modifica registrata.")}</p>}
            {historial.map(h => <article key={h.id} className="fpdel-item"><strong>{h.nombre}</strong><small>{fecha(h.created_at)} · {h.action === "create" ? t("Creación|Creation|Criação|Création|Creazione") : h.action === "update" ? t("Edición|Edit|Edição|Modification|Modifica") : t("Revocación|Revocation|Revogação|Révocation|Revoca")}</small><small>{t("Responsable|Responsible|Responsável|Responsable|Responsabile")}: {h.actor_user_id}</small><p>{h.permisos.map(etiqueta).join(" · ")}</p></article>)}
          </div>}
        </div>
      </>}
      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
.fpdel{display:grid;gap:14px;min-width:0;color:var(--texto);overflow-wrap:anywhere}
.fpdel h2,.fpdel h3,.fpdel p{margin:0}.fpdel h2{display:flex;align-items:flex-start;gap:9px;font-size:18px}.fpdel h2 svg{color:var(--marca);flex-shrink:0}
.fpdel h3{font-size:16px}.fpdel p,.fpdel small{color:var(--muted);line-height:1.5}
.fpdel-header{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}
.fpdel-header>div{flex:1;min-width:min(230px,100%);display:grid;gap:8px}
.fpdel-box{display:grid;gap:14px;background:var(--superficie);border:1px solid var(--linea);padding:16px;border-radius:14px;min-width:0}
.fpdel-note{display:flex;align-items:flex-start;gap:10px;border:1px solid var(--linea);border-left:3px solid #F5B942;padding:12px;border-radius:10px;background:var(--superficie);font-size:13px}
.fpdel-note svg{color:#F5B942;flex-shrink:0}
.fpdel-form>label{display:grid;gap:7px;font-size:14px;font-weight:600}
.fpdel-form input:not([type=checkbox]){padding:11px;border:1px solid var(--linea);border-radius:8px;background:var(--fondo);color:var(--texto);font:inherit;width:100%;min-width:0;max-width:100%;box-sizing:border-box}
.fpdel-form fieldset{margin:0;padding:12px;min-width:0;width:100%;max-width:100%;box-sizing:border-box;border:1px solid var(--linea);border-radius:10px;display:block}
.fpdel-form legend{font-size:14px;font-weight:650;padding:0 5px}
.fpdel-permissions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0;width:100%}
.fpdel .fpdel-check{display:grid;grid-template-columns:20px minmax(0,1fr);gap:10px;align-items:start;width:100%;min-width:0;max-width:100%;padding:12px;box-sizing:border-box;border:1px solid var(--linea);border-radius:10px;background:var(--fondo);cursor:pointer}
.fpdel .fpdel-check>input[type="checkbox"]{appearance:auto;-webkit-appearance:checkbox;width:18px;min-width:18px;max-width:18px;height:18px;min-height:18px;max-height:18px;padding:0;margin:2px 0 0;border:0;border-radius:3px;box-sizing:border-box;accent-color:#14B8A6;justify-self:start;align-self:start;cursor:pointer}
.fpdel .fpdel-check>input[type="checkbox"]:focus-visible{outline:2px solid var(--marca);outline-offset:3px}
.fpdel .fpdel-check:has(>input:checked){border-color:var(--marca);background:#14B8A60D}
.fpdel .fpdel-check>span{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;width:100%;min-width:0;font-size:14px;white-space:normal;word-break:normal;overflow-wrap:break-word}
.fpdel .fpdel-check strong,.fpdel .fpdel-check small{display:block;min-width:0;white-space:normal;line-height:1.45;overflow-wrap:break-word}
.fpdel .fpdel-check input:disabled{cursor:not-allowed}
@media(max-width:950px){.fpdel-permissions{grid-template-columns:minmax(0,1fr)}}
.fpdel-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
.fpdel-btn{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 12px;min-height:42px;font-size:13px;font-weight:650;border:1px solid var(--linea);border-radius:9px;background:var(--superficie);color:var(--texto)}
.fpdel-btn.primary{background:#14B8A6;color:#111827;border-color:#14B8A6}
.fpdel-btn.danger{background:#FEE2E2;color:#991B1B;border-color:#FECACA}
.fpdel-btn:disabled{opacity:.5;cursor:not-allowed}
.fpdel-item{display:grid;gap:6px;border-top:1px solid var(--linea);padding:12px 0 0;font-size:14px;min-width:0}
.fpdel-draft{justify-self:start;color:#92400E;background:#FEF3C7;border:1px solid #FDE68A;border-radius:20px;padding:4px 8px;font-size:12px}
.fpdel-confirm{display:grid;gap:10px;background:var(--fondo);border:1px solid var(--linea);border-radius:9px;padding:10px}
.fpdel-msg{border-radius:10px;border:1px solid var(--linea);padding:11px;background:var(--superficie);font-size:14px}
.fpdel-msg.ok{border-color:#14B8A6}.fpdel-msg.error{border-color:#EF4444}
.fpdel-history-toggle{display:flex;align-items:center;gap:10px;background:none;border:0;padding:0;color:var(--texto);text-align:left}.fpdel-history-toggle svg{color:var(--marca)}.fpdel-history-toggle strong{flex:1}
.fpdel-history{display:grid;gap:12px}
@media(max-width:560px){.fpdel-box{padding:12px}.fpdel-actions .fpdel-btn{flex:1}.fpdel-header>.fpdel-btn{width:100%}}
`;
