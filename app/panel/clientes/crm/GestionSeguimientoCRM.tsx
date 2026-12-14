"use client";

import { useEffect, useRef, useState } from "react";
import { useIdiomaCRM } from "./IdiomasCRM";
import { createClient } from "@/lib/supabase/client";

const TEXTOS = [
  [
    "No se pudieron consultar los seguimientos.",
    "Could not load follow-ups.",
    "Não foi possível consultar os acompanhamentos.",
    "Impossible de consulter les suivis.",
    "Impossibile consultare i follow-up."
  ],
  [
    "Selecciona una fecha futura.",
    "Select a future date.",
    "Selecione uma data futura.",
    "Sélectionnez une date future.",
    "Seleziona una data futura."
  ],
  [
    "Operación guardada. No se pudo actualizar la lista.",
    "Saved. Could not refresh the list.",
    "Operação salva. Não foi possível atualizar a lista.",
    "Opération enregistrée. Impossible d’actualiser la liste.",
    "Operazione salvata. Impossibile aggiornare la lista."
  ],
  [
    "No se confirmó la operación. Puedes reintentar la misma solicitud sin generar un identificador nuevo.",
    "Operation not confirmed. Retry the same request without generating a new ID.",
    "Operação não confirmada. Tente novamente a mesma solicitação sem gerar outro ID.",
    "Opération non confirmée. Réessayez la même demande sans générer un nouvel identifiant.",
    "Operazione non confermata. Riprova la stessa richiesta senza generare un nuovo ID."
  ],
  [
    "Escribe el motivo.",
    "Enter the reason.",
    "Informe o motivo.",
    "Indiquez le motif.",
    "Inserisci il motivo."
  ],
  [
    "Datos inválidos",
    "Invalid data",
    "Dados inválidos",
    "Données invalides",
    "Dati non validi"
  ],
  [
    "Escribe el motivo del cambio.",
    "Enter the reason for the change.",
    "Informe o motivo da alteração.",
    "Indiquez le motif du changement.",
    "Inserisci il motivo della modifica."
  ],
  [
    "Selecciona una fecha.",
    "Select a date.",
    "Selecione uma data.",
    "Sélectionnez une date.",
    "Seleziona una data."
  ],
  [
    "La operación podría haberse guardado. ¿Dejar de reintentar y consultar nuevamente?",
    "The operation may have been saved. Stop retrying and refresh?",
    "A operação pode ter sido salva. Parar de tentar e consultar novamente?",
    "L’opération a peut-être été enregistrée. Arrêter les tentatives et actualiser ?",
    "L’operazione potrebbe essere stata salvata. Interrompere i tentativi e aggiornare?"
  ],
  [
    "No se pudo actualizar la lista.",
    "Could not refresh the list.",
    "Não foi possível atualizar a lista.",
    "Impossible d’actualiser la liste.",
    "Impossibile aggiornare la lista."
  ],
  [
    "No se pudo cargar la página.",
    "Could not load the page.",
    "Não foi possível carregar a página.",
    "Impossible de charger la page.",
    "Impossibile caricare la pagina."
  ],
  [
    "Sin fecha",
    "No date",
    "Sem data",
    "Sans date",
    "Senza data"
  ],
  [
    "Reprogramar",
    "Reschedule",
    "Reagendar",
    "Reprogrammer",
    "Riprogramma"
  ],
  [
    "Completar",
    "Complete",
    "Concluir",
    "Terminer",
    "Completa"
  ],
  [
    "Cancelar",
    "Cancel",
    "Cancelar",
    "Annuler",
    "Annulla"
  ],
  [
    "Cancelar seguimiento",
    "Cancel follow-up",
    "Cancelar acompanhamento",
    "Annuler le suivi",
    "Annulla follow-up"
  ],
  [
    "Cerrar",
    "Close",
    "Fechar",
    "Fermer",
    "Chiudi"
  ],
  [
    "Seguimientos pendientes",
    "Pending follow-ups",
    "Acompanhamentos pendentes",
    "Suivis en attente",
    "Follow-up in sospeso"
  ],
  [
    "Reintentar solicitud",
    "Retry request",
    "Tentar novamente",
    "Réessayer",
    "Riprova richiesta"
  ],
  [
    "Consultar estado",
    "Check status",
    "Consultar status",
    "Vérifier le statut",
    "Verifica stato"
  ],
  [
    "No hay seguimientos pendientes visibles.",
    "No visible pending follow-ups.",
    "Nenhum acompanhamento pendente visível.",
    "Aucun suivi en attente visible.",
    "Nessun follow-up in sospeso visibile."
  ],
  [
    "Cargar más",
    "Load more",
    "Carregar mais",
    "Charger plus",
    "Carica altro"
  ],
  [
    "Motivo del cambio",
    "Reason for change",
    "Motivo da alteração",
    "Motif du changement",
    "Motivo della modifica"
  ],
  [
    "Nueva fecha",
    "New date",
    "Nova data",
    "Nouvelle date",
    "Nuova data"
  ],
  [
    "Confirmar",
    "Confirm",
    "Confirmar",
    "Confirmer",
    "Conferma"
  ],
  [
    "Volver",
    "Back",
    "Voltar",
    "Retour",
    "Indietro"
  ],
  [
    "Nuevo seguimiento",
    "New follow-up",
    "Novo acompanhamento",
    "Nouveau suivi",
    "Nuovo follow-up"
  ],
  [
    "Motivo",
    "Reason",
    "Motivo",
    "Motif",
    "Motivo"
  ],
  [
    "Notas",
    "Notes",
    "Notas",
    "Notes",
    "Note"
  ],
  [
    "Fecha opcional",
    "Optional date",
    "Data opcional",
    "Date facultative",
    "Data facoltativa"
  ],
  [
    "Guardar seguimiento",
    "Save follow-up",
    "Salvar acompanhamento",
    "Enregistrer le suivi",
    "Salva follow-up"
  ],
  [
    "Procesando...",
    "Processing...",
    "Processando...",
    "Traitement...",
    "Elaborazione..."
  ]
];

type Seguimiento = { id: string; reason: string; notes: string | null; scheduled_at: string | null; status: string };
type Props = { businessId: string; customerId: string; customerName: string; timeZone: string; onClose: () => void; onChanged: () => void };
type Solicitud = { nombre: string; args: Record<string, unknown> };

export default function GestionSeguimientoCRM({ businessId, customerId, customerName, timeZone, onClose, onChanged }: Props) {
  const { idioma, locale } = useIdiomaCRM();
  const indice = Math.max(0, ["ES", "EN", "PT", "FR", "IT"].indexOf(String(idioma).toUpperCase()));
  const texto = (clave: number) => TEXTOS[clave][indice];
  const [supabase] = useState(() => createClient());
  const [items, setItems] = useState<Seguimiento[]>([]);
  const [motivo, setMotivo] = useState("");
  const [notas, setNotas] = useState("");
  const [fecha, setFecha] = useState("");
  const [accion, setAccion] = useState<{ id: string; tipo: string } | null>(null);
  const [justificacion, setJustificacion] = useState("");
  const [nuevaFecha, setNuevaFecha] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [pendiente, setPendiente] = useState<Solicitud | null>(null);
  const [mas, setMas] = useState(false);
  const [offset, setOffset] = useState(0);
  const bloqueo = useRef(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  async function cargar(desde = 0) {
    const { data, error } = await supabase.rpc("crm_consultar_seguimientos", { p_business_id: businessId, p_customer_id: customerId, p_status: "pending", p_limit: 50, p_offset: desde });
    if (error || !data || !Array.isArray(data.items)) throw new Error("Consulta no disponible");
    setItems(prev => desde ? [...prev, ...data.items] : data.items);
    setOffset(desde + data.items.length);
    setMas(Boolean(data.has_more ?? (desde + data.items.length < Number(data.total))));
  }
  useEffect(() => {
    dialogo.current?.showModal();
    setOcupado(true);
    void cargar().catch(() => setError(texto(0))).finally(() => setOcupado(false));
    // El componente se monta nuevamente al cambiar de cliente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, customerId]);
  function convertirFecha(valor: string) {
    if (!valor) return null;
    const d = new Date(valor);
    if (!Number.isFinite(d.getTime()) || d.getTime() <= Date.now()) throw new Error(texto(1));
    return d.toISOString();
  }
  async function ejecutar(solicitud: Solicitud) {
    if (bloqueo.current) return;
    bloqueo.current = true; setOcupado(true); setError(""); setPendiente(solicitud);
    try {
      const { error } = await supabase.rpc(solicitud.nombre, solicitud.args);
      if (error) throw error;
      setPendiente(null); setMotivo(""); setNotas(""); setFecha(""); setAccion(null); setJustificacion(""); setNuevaFecha("");
      onChanged();
      try { await cargar(); } catch { setError(texto(2)); }
    } catch { setError(texto(3)); }
    finally { bloqueo.current = false; setOcupado(false); }
  }
  function registrar() {
    try {
      if (!motivo.trim()) throw new Error(texto(4));
      void ejecutar({ nombre: "crm_registrar_seguimiento", args: { p_business_id: businessId, p_customer_id: customerId, p_request_id: crypto.randomUUID(), p_reason: motivo.trim(), p_notes: notas.trim() || null, p_scheduled_at: convertirFecha(fecha) } });
    } catch (e) { setError(e instanceof Error ? e.message : texto(5)); }
  }
  function gestionar() {
    if (!accion) return;
    try {
      if (!justificacion.trim()) throw new Error(texto(6));
      if (accion.tipo === "reschedule" && !nuevaFecha) throw new Error(texto(7));
      void ejecutar({ nombre: "crm_gestionar_seguimiento", args: { p_business_id: businessId, p_followup_id: accion.id, p_request_id: crypto.randomUUID(), p_action: accion.tipo, p_reason: justificacion.trim(), p_scheduled_at: accion.tipo === "reschedule" ? convertirFecha(nuevaFecha) : null } });
    } catch (e) { setError(e instanceof Error ? e.message : texto(5)); }
  }
  const deshabilitado = ocupado || !!pendiente;
  const zonaLocal = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return <dialog ref={dialogo} className="crm-gestion" onCancel={e => { e.preventDefault(); if (!ocupado && !pendiente) onClose(); }}>
    <header><h2>{customerName}</h2><button disabled={deshabilitado} onClick={onClose}>{texto(16)}</button></header>
    <p>{texto(17)}</p>
    {error && <p role="alert">{error}</p>}
    {pendiente && <div><button disabled={ocupado} onClick={() => void ejecutar(pendiente)}>{texto(18)}</button><button disabled={ocupado} onClick={() => { if (window.confirm(texto(8))) { setPendiente(null); setOcupado(true); void cargar().catch(() => setError(texto(9))).finally(() => setOcupado(false)); onChanged(); } }}>{texto(19)}</button></div>}
    <div className="crm-gestion-lista">{items.map(item => <article key={item.id}><strong>{item.reason}</strong><p>{item.scheduled_at ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date(item.scheduled_at)) : texto(11)}</p>{item.notes && <p>{item.notes}</p>}<div className="crm-gestion-botones">{[["reschedule",texto(12)],["complete",texto(13)],["cancel",texto(14)]].map(([tipo, texto]) => <button key={tipo} disabled={deshabilitado} onClick={() => { setAccion({id:item.id,tipo}); setJustificacion(""); setNuevaFecha(""); }}>{texto}</button>)}</div></article>)}</div>
    {!items.length && !ocupado && <p>{texto(20)}</p>}
    {mas && <button disabled={deshabilitado} onClick={() => {setOcupado(true); void cargar(offset).catch(() => setError(texto(10))).finally(() => setOcupado(false));}}>{texto(21)}</button>}
    {accion ? <form onSubmit={e => {e.preventDefault(); gestionar();}}><h3>{accion.tipo === "reschedule" ? texto(12) : accion.tipo === "complete" ? texto(13) : texto(15)}</h3><label>{texto(22)}<textarea required maxLength={500} value={justificacion} onChange={e=>setJustificacion(e.target.value)} disabled={deshabilitado}/></label>{accion.tipo === "reschedule" && <label>{texto(23)} ({zonaLocal})<input type="datetime-local" required value={nuevaFecha} onChange={e=>setNuevaFecha(e.target.value)} disabled={deshabilitado}/></label>}<button disabled={deshabilitado} type="submit">{texto(24)}</button><button type="button" disabled={deshabilitado} onClick={()=>setAccion(null)}>{texto(25)}</button></form> : <form onSubmit={e=>{e.preventDefault(); registrar();}}><h3>{texto(26)}</h3><label>{texto(27)}<input required maxLength={200} value={motivo} onChange={e=>setMotivo(e.target.value)} disabled={deshabilitado}/></label><label>{texto(28)}<textarea maxLength={2000} value={notas} onChange={e=>setNotas(e.target.value)} disabled={deshabilitado}/></label><label>{texto(29)} ({zonaLocal})<input type="datetime-local" value={fecha} onChange={e=>setFecha(e.target.value)} disabled={deshabilitado}/></label><button type="submit" disabled={deshabilitado}>{texto(30)}</button></form>}
    {ocupado && <p role="status">{texto(31)}</p>}
    <style jsx>{`
      .crm-gestion{width:min(560px,94vw);max-height:90dvh;overflow:auto;background:var(--fp-surface);color:var(--fp-text);border:1px solid var(--fp-border);border-radius:12px;padding:18px;margin:auto} .crm-gestion::backdrop{background:#0009} header{display:flex;justify-content:space-between;align-items:center;gap:12px} h2,h3{font-weight:700} p{overflow-wrap:anywhere} article,form{border:1px solid var(--fp-border);border-radius:8px;padding:12px;margin:10px 0;background:var(--fp-surface-alt)} label{display:grid;gap:5px;margin:10px 0;font-size:13px} input,textarea{width:100%;padding:9px;border:1px solid var(--fp-border);border-radius:6px;background:var(--fp-field);color:var(--fp-text)} button{background:#2563eb;color:white;border-radius:6px;padding:9px 12px;min-height:44px;margin:3px;cursor:pointer} button:disabled{opacity:.5;cursor:not-allowed} .crm-gestion-botones{display:flex;flex-wrap:wrap} [role=alert]{color:var(--fp-text);border-left:4px solid #ef4444;padding:8px} :focus-visible{outline:2px solid #14b8a6;outline-offset:2px}
    `}</style>
  </dialog>;
}
