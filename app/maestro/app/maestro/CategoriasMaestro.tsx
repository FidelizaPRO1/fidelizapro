"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Search, Pencil, RefreshCw, CheckCircle2, History, Tag, X } from "lucide-react";
import {
  consultarCategoriasMaestro, guardarCategoriaMaestro,
  type CategoriaMaestra, type CambioCategoria,
} from "./AccionesCategoriasMaestro";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Filtro = "todas" | "activas" | "inactivas";
type Formulario = { id: string | null; nombre: string; activa: boolean; anterior: CategoriaMaestra | null };
const nuevo = (): Formulario => ({ id: null, nombre: "", activa: true, anterior: null });
const LOCALES = ["es-CO", "en-US", "pt-BR", "fr-FR", "it-IT"];

export default function CategoriasMaestro({ idioma }: { idioma: Idioma }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [categorias, setCategorias] = useState<CategoriaMaestra[]>([]);
  const [historial, setHistorial] = useState<CambioCategoria[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [form, setForm] = useState<Formulario | null>(null);
  const [confirmado, setConfirmado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; clave: string } | null>(null);
  const [mostrarHistorial, setMostrarHistorial] = useState(false);
  const bloqueo = useRef(false);
  const secuencia = useRef(0);
  const formularioRef = useRef<HTMLFormElement>(null);

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true);
    try {
      const r = await consultarCategoriasMaestro();
      if (turno !== secuencia.current) return;
      if (r.ok) {
        setCategorias(r.categorias);
        setHistorial(r.historial);
      } else {
        setMensaje({ ok: false, clave: r.error });
      }
    } catch {
      if (turno === secuencia.current) setMensaje({ ok: false, clave: "no_disponible" });
    } finally {
      if (turno === secuencia.current) setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    return () => { secuencia.current++; };
  }, [cargar]);

  useEffect(() => {
    if (form) formularioRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    // Solo desplazar cuando se abre/cambia la ficha, no al escribir.
  }, [form?.id, Boolean(form)]);

  const activas = categorias.filter(c => c.active).length;
  const visibles = categorias.filter(c =>
    (filtro === "todas" || (filtro === "activas" ? c.active : !c.active)) &&
    c.name.toLocaleLowerCase(LOCALES[idioma]).includes(busqueda.trim().toLocaleLowerCase(LOCALES[idioma]))
  );

  function errorTexto(clave: string) {
    switch (clave) {
      case "guardado": return t("Categoría guardada correctamente.|Category saved successfully.|Categoria salva com sucesso.|Catégorie enregistrée.|Categoria salvata.");
      case "denegado": return t("Acceso no autorizado.|Access denied.|Acesso negado.|Accès refusé.|Accesso negato.");
      case "invalido": return t("Revisa el nombre y los datos.|Check the name and details.|Revise o nome e os dados.|Vérifiez le nom et les données.|Controlla nome e dati.");
      case "duplicado": return t("Ya existe una categoría con ese nombre.|A category with that name exists.|Já existe uma categoria com esse nome.|Ce nom existe déjà.|Esiste già una categoria con questo nome.");
      case "en_uso": return t("No puedes desactivar una categoría utilizada por negocios.|A category in use cannot be deactivated.|Uma categoria em uso não pode ser desativada.|Une catégorie utilisée ne peut pas être désactivée.|Una categoria in uso non può essere disattivata.");
      case "desactualizado": return t("Los datos cambiaron. Cierra la ficha, actualiza y vuelve a editar.|Data changed. Close, refresh and edit again.|Os dados mudaram. Feche, atualize e edite.|Les données ont changé. Fermez, actualisez et modifiez.|I dati sono cambiati. Chiudi, aggiorna e modifica.");
      case "ocupado": return t("Hay otra operación en curso. Intenta nuevamente.|Another operation is in progress. Try again.|Outra operação em andamento. Tente novamente.|Une autre opération est en cours. Réessayez.|Operazione in corso. Riprova.");
      default: return t("No pudimos completar la operación. Actualiza y revisa antes de reintentar.|Operation unavailable. Refresh before retrying.|Operação indisponível. Atualize antes de tentar.|Opération indisponible. Actualisez avant de réessayer.|Operazione non disponibile. Aggiorna prima di riprovare.");
    }
  }

  function abrir(c?: CategoriaMaestra) {
    setMensaje(null);
    setConfirmado(false);
    setForm(c ? { id: c.id, nombre: c.name, activa: c.active, anterior: c } : nuevo());
  }

  const cambiaADesactivada = Boolean(form?.anterior?.active && !form.activa);
  const usada = Boolean(form?.anterior && form.anterior.business_count > 0);

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form || bloqueo.current || (cambiaADesactivada && (!confirmado || usada))) return;
    bloqueo.current = true;
    setGuardando(true);
    setMensaje(null);
    try {
      const r = await guardarCategoriaMaestro({
        id: form.id,
        nombre: form.nombre,
        activa: form.activa,
        nombreAnterior: form.anterior?.name ?? null,
        activaAnterior: form.anterior?.active ?? null,
      });
      if (!r.ok) {
        setMensaje({ ok: false, clave: r.error });
        return;
      }
      setForm(null);
      setConfirmado(false);
      setMensaje({ ok: true, clave: "guardado" });
      await cargar();
    } catch {
      setMensaje({ ok: false, clave: "no_disponible" });
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  const fecha = (s: string) => new Intl.DateTimeFormat(LOCALES[idioma], {
    dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota",
  }).format(new Date(s));

  const estado = (activo: boolean) => activo
    ? t("Activa|Active|Ativa|Active|Attiva")
    : t("Inactiva|Inactive|Inativa|Inactive|Inattiva");

  return (
    <div className="fpcat">
      <div className="fpcat-intro">
        <p>{t("Administra el catálogo comercial disponible para los negocios.|Manage the business category catalog.|Gerencie o catálogo de categorias comerciais.|Gérez le catalogue des catégories commerciales.|Gestisci il catalogo delle categorie commerciali.")}</p>
        <div className="fpcat-actions">
          <button type="button" className="fpcat-btn" onClick={() => { setMensaje(null); void cargar(); }} disabled={cargando || guardando}>
            <RefreshCw size={17} />{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}
          </button>
          <button type="button" className="fpcat-btn primary" onClick={() => abrir()} disabled={guardando || cargando}>
            <Plus size={19}/>{t("Nueva categoría|New category|Nova categoria|Nouvelle catégorie|Nuova categoria")}
          </button>
        </div>
      </div>

      <div className="fpcat-stats">
        <div><Tag size={20}/><small>{t("Total|Total|Total|Total|Totale")}</small><strong>{categorias.length}</strong></div>
        <div><CheckCircle2 size={20}/><small>{t("Activas|Active|Ativas|Actives|Attive")}</small><strong>{activas}</strong></div>
        <div><Tag size={20}/><small>{t("Inactivas|Inactive|Inativas|Inactives|Inattive")}</small><strong>{categorias.length - activas}</strong></div>
      </div>

      {mensaje && <div className={"fpcat-msg " + (mensaje.ok ? "ok" : "error")} role={mensaje.ok ? "status" : "alert"}>{errorTexto(mensaje.clave)}</div>}

      {form && (
        <form ref={formularioRef} className="fpcat-box fpcat-form" onSubmit={guardar}>
          <div className="fpcat-row">
            <h2>{form.id ? t("Editar categoría|Edit category|Editar categoria|Modifier la catégorie|Modifica categoria") : t("Nueva categoría|New category|Nova categoria|Nouvelle catégorie|Nuova categoria")}</h2>
            <button type="button" className="fpcat-icon" aria-label={t("Cerrar|Close|Fechar|Fermer|Chiudi")} disabled={guardando} onClick={() => setForm(null)}><X size={20}/></button>
          </div>
          <label>{t("Nombre de la categoría|Category name|Nome da categoria|Nom de la catégorie|Nome della categoria")}
            <input required minLength={2} maxLength={100} value={form.nombre} disabled={guardando} autoComplete="off" onChange={e => setForm({ ...form, nombre: e.target.value })}/>
          </label>
          <label>{t("Disponibilidad|Availability|Disponibilidade|Disponibilité|Disponibilità")}
            <select value={form.activa ? "true" : "false"} disabled={guardando} onChange={e => { setConfirmado(false); setForm({ ...form, activa: e.target.value === "true" }); }}>
              <option value="true">{estado(true)}</option>
              <option value="false" disabled={usada && Boolean(form.anterior?.active)}>{estado(false)}</option>
            </select>
          </label>
          {usada && <p className="fpcat-note">{t("Esta categoría está en uso. Puedes editar su nombre, pero no desactivarla mientras esté asignada.|This category is in use. You can rename it, but not deactivate it while assigned.|Esta categoria está em uso. Você pode renomeá-la, mas não desativá-la enquanto estiver atribuída.|Cette catégorie est utilisée. Vous pouvez la renommer, mais pas la désactiver tant qu'elle est attribuée.|Categoria in uso: puoi rinominarla, ma non disattivarla finché è assegnata.")}</p>}
          {cambiaADesactivada && <label className="fpcat-check"><input type="checkbox" checked={confirmado} disabled={guardando} onChange={e => setConfirmado(e.target.checked)}/>{t("Confirmo que deseo desactivar esta categoría.|I confirm deactivation.|Confirmo a desativação.|Je confirme la désactivation.|Confermo la disattivazione.")}</label>}
          <div className="fpcat-actions">
            <button type="button" className="fpcat-btn" disabled={guardando} onClick={() => setForm(null)}>{t("Cancelar|Cancel|Cancelar|Annuler|Annulla")}</button>
            <button type="submit" className="fpcat-btn primary" disabled={guardando || (cambiaADesactivada && (!confirmado || usada))}>{guardando ? t("Guardando...|Saving...|Salvando...|Enregistrement...|Salvataggio...") : t("Guardar categoría|Save category|Salvar categoria|Enregistrer|Salva categoria")}</button>
          </div>
        </form>
      )}

      <section className="fpcat-box">
        <div className="fpcat-filters">
          <label className="fpcat-search"><Search size={19}/><input aria-label={t("Buscar categoría|Search category|Buscar categoria|Rechercher|Cerca categoria")} placeholder={t("Buscar categoría|Search category|Buscar categoria|Rechercher|Cerca categoria")} value={busqueda} onChange={e => setBusqueda(e.target.value)}/></label>
          <select aria-label={t("Filtrar estado|Filter status|Filtrar estado|Filtrer|Filtra stato")} value={filtro} onChange={e => setFiltro(e.target.value as Filtro)}>
            <option value="todas">{t("Todas|All|Todas|Toutes|Tutte")}</option>
            <option value="activas">{t("Activas|Active|Ativas|Actives|Attive")}</option>
            <option value="inactivas">{t("Inactivas|Inactive|Inativas|Inactives|Inattive")}</option>
          </select>
        </div>
        {cargando && <p role="status">{t("Consultando categorías...|Loading categories...|Carregando categorias...|Chargement...|Caricamento...")}</p>}
        {!cargando && visibles.length === 0 && <p>{t("No hay categorías para mostrar.|No categories to display.|Nenhuma categoria para exibir.|Aucune catégorie à afficher.|Nessuna categoria da mostrare.")}</p>}
        <div className="fpcat-list">
          {visibles.map(c => (
            <article key={c.id} className="fpcat-item">
              <div className="fpcat-tag"><Tag size={22}/></div>
              <div className="fpcat-details">
                <strong>{c.name}</strong>
                <small>{c.business_count} {t("negocios asociados|associated businesses|empresas associadas|entreprises associées|aziende associate")}</small>
                <span className={"fpcat-chip " + (c.active ? "active" : "")}>{estado(c.active)}</span>
              </div>
              <button className="fpcat-btn" type="button" disabled={guardando || cargando} onClick={() => abrir(c)}><Pencil size={16}/>{t("Editar|Edit|Editar|Modifier|Modifica")}</button>
            </article>
          ))}
        </div>
      </section>

      <section className="fpcat-box">
        <button className="fpcat-history-toggle" type="button" aria-expanded={mostrarHistorial} onClick={() => setMostrarHistorial(v => !v)}><History size={20}/><strong>{t("Historial de cambios|Change history|Histórico de alterações|Historique des changements|Cronologia modifiche")}</strong><span>{mostrarHistorial ? "−" : "+"}</span></button>
        {mostrarHistorial && (
          <div className="fpcat-history">
            <small>{t("Últimas 50 operaciones registradas (hora de Bogotá).|Last 50 logged actions (Bogotá time).|Últimas 50 operações registradas (Bogotá).|50 dernières actions (Bogotá).|Ultime 50 operazioni (Bogotá).")}</small>
            {historial.length === 0 && <p>{t("Todavía no hay cambios registrados.|No changes recorded yet.|Nenhuma mudança registrada.|Aucun changement enregistré.|Nessuna modifica registrata.")}</p>}
            {historial.map(h => <div className="fpcat-log" key={h.id}>
              <strong>{h.after_data.name}</strong><small>{fecha(h.created_at)}</small>
              <span>{h.before_data ? h.before_data.name + " (" + estado(h.before_data.active) + ") → " : ""}{h.after_data.name} ({estado(h.after_data.active)})</span>
              <small>{t("Responsable|Responsible|Responsável|Responsable|Responsabile")}: {h.actor_user_id}</small>
            </div>)}
          </div>
        )}
      </section>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.fpcat{display:grid;gap:16px;min-width:0;color:var(--texto);overflow-wrap:anywhere}
.fpcat h2,.fpcat p{margin:0}.fpcat h2{font-size:18px}
.fpcat p,.fpcat small{color:var(--muted);line-height:1.45}
.fpcat-intro{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}
.fpcat-intro p{flex:1;min-width:min(250px,100%)}
.fpcat-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
.fpcat-btn{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 12px;min-height:42px;border-radius:9px;border:1px solid var(--linea);color:var(--texto);background:var(--superficie);font-size:13px;font-weight:650}
.fpcat-btn.primary{background:#14B8A6;color:#111827;border-color:#14B8A6}
.fpcat-btn:disabled{opacity:.5;cursor:not-allowed}
.fpcat-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.fpcat-stats>div{display:grid;gap:7px;padding:14px;background:var(--superficie);border:1px solid var(--linea);border-radius:14px;min-width:0}
.fpcat-stats svg{color:var(--marca)}.fpcat-stats strong{font-size:26px;font-variant-numeric:tabular-nums}
.fpcat-box{display:grid;gap:14px;padding:16px;border:1px solid var(--linea);background:var(--superficie);border-radius:14px;min-width:0}
.fpcat-row,.fpcat-filters{display:flex;align-items:center;justify-content:space-between;gap:10px}
.fpcat-filters{flex-wrap:wrap}
.fpcat-search{flex:1;min-width:160px;display:flex;align-items:center;gap:7px;color:var(--muted)}
.fpcat input:not([type=checkbox]),.fpcat select{width:100%;min-width:0;padding:11px;border:1px solid var(--linea);border-radius:8px;background:var(--fondo);color:var(--texto);font:inherit;font-size:14px}
.fpcat-filters select{width:auto;max-width:100%}
.fpcat-form label{display:grid;gap:7px;font-size:14px;font-weight:600}
.fpcat-form .fpcat-check{display:flex;align-items:center;gap:8px}
.fpcat-check input{accent-color:#14B8A6}
.fpcat-icon{border:0;background:none;color:var(--texto);display:flex;padding:8px}
.fpcat-note{font-size:13px;padding:10px;border-left:3px solid #F5B942;background:var(--fondo);border-radius:8px}
.fpcat-list{display:grid;gap:8px}
.fpcat-item{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--linea);min-width:0}
.fpcat-tag{display:grid;place-items:center;width:42px;height:42px;flex-shrink:0;border:1px solid var(--linea);border-radius:10px;color:var(--marca)}
.fpcat-details{display:grid;gap:5px;flex:1;min-width:0}
.fpcat-details strong{font-size:15px}
.fpcat-chip{font-size:12px;justify-self:start;border:1px solid var(--linea);border-radius:20px;padding:4px 8px;color:var(--muted)}
.fpcat-chip.active{background:#DCFCE7;color:#166534;border-color:#BBF7D0}
.fpcat-msg{border:1px solid var(--linea);padding:12px;border-radius:10px;background:var(--superficie);font-size:14px;line-height:1.5}
.fpcat-msg.ok{border-color:#14B8A6}.fpcat-msg.error{border-color:#EF4444}
.fpcat-history-toggle{display:flex;align-items:center;gap:10px;background:none;border:0;color:var(--texto);text-align:left;padding:0}
.fpcat-history-toggle svg{color:var(--marca)}.fpcat-history-toggle strong{flex:1}
.fpcat-history{display:grid;gap:12px}.fpcat-log{display:grid;gap:4px;padding-top:10px;border-top:1px solid var(--linea);font-size:13px}
@media(max-width:560px){.fpcat-stats>div{padding:10px}.fpcat-stats strong{font-size:22px}.fpcat-stats small{font-size:11px}.fpcat-box{padding:12px}.fpcat-intro .fpcat-actions{width:100%}.fpcat-actions>.fpcat-btn{flex:1}.fpcat-item{gap:8px}.fpcat-item .fpcat-btn{padding:8px}.fpcat-tag{width:34px;height:34px}.fpcat-tag svg{width:18px}}
`;
