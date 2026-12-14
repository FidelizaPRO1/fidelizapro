"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Seguimiento = { id: string; reason: string; notes: string | null; scheduled_at: string | null; status: string };
type Props = { businessId: string; customerId: string; customerName: string; timeZone: string; onClose: () => void; onChanged: () => void };
type Solicitud = { nombre: string; args: Record<string, unknown> };

export default function GestionSeguimientoCRM({ businessId, customerId, customerName, timeZone, onClose, onChanged }: Props) {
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
    void cargar().catch(() => setError("No se pudieron consultar los seguimientos.")).finally(() => setOcupado(false));
    // El componente se monta nuevamente al cambiar de cliente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, customerId]);
  function convertirFecha(valor: string) {
    if (!valor) return null;
    const d = new Date(valor);
    if (!Number.isFinite(d.getTime()) || d.getTime() <= Date.now()) throw new Error("Selecciona una fecha futura.");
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
      try { await cargar(); } catch { setError("Operación guardada. No se pudo actualizar la lista."); }
    } catch { setError("No se confirmó la operación. Puedes reintentar la misma solicitud sin generar un identificador nuevo."); }
    finally { bloqueo.current = false; setOcupado(false); }
  }
  function registrar() {
    try {
      if (!motivo.trim()) throw new Error("Escribe el motivo.");
      void ejecutar({ nombre: "crm_registrar_seguimiento", args: { p_business_id: businessId, p_customer_id: customerId, p_request_id: crypto.randomUUID(), p_reason: motivo.trim(), p_notes: notas.trim() || null, p_scheduled_at: convertirFecha(fecha) } });
    } catch (e) { setError(e instanceof Error ? e.message : "Datos inválidos"); }
  }
  function gestionar() {
    if (!accion) return;
    try {
      if (!justificacion.trim()) throw new Error("Escribe el motivo del cambio.");
      if (accion.tipo === "reschedule" && !nuevaFecha) throw new Error("Selecciona una fecha.");
      void ejecutar({ nombre: "crm_gestionar_seguimiento", args: { p_business_id: businessId, p_followup_id: accion.id, p_request_id: crypto.randomUUID(), p_action: accion.tipo, p_reason: justificacion.trim(), p_scheduled_at: accion.tipo === "reschedule" ? convertirFecha(nuevaFecha) : null } });
    } catch (e) { setError(e instanceof Error ? e.message : "Datos inválidos"); }
  }
  const deshabilitado = ocupado || !!pendiente;
  const zonaLocal = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return <dialog ref={dialogo} className="crm-gestion" onCancel={e => { e.preventDefault(); if (!ocupado && !pendiente) onClose(); }}>
    <header><h2>{customerName}</h2><button disabled={deshabilitado} onClick={onClose}>Cerrar</button></header>
    <p>Seguimientos pendientes</p>
    {error && <p role="alert">{error}</p>}
    {pendiente && <div><button disabled={ocupado} onClick={() => void ejecutar(pendiente)}>Reintentar solicitud</button><button disabled={ocupado} onClick={() => { if (window.confirm("La operación podría haberse guardado. ¿Dejar de reintentar y consultar nuevamente?")) { setPendiente(null); setOcupado(true); void cargar().catch(() => setError("No se pudo actualizar la lista.")).finally(() => setOcupado(false)); onChanged(); } }}>Consultar estado</button></div>}
    <div className="crm-gestion-lista">{items.map(item => <article key={item.id}><strong>{item.reason}</strong><p>{item.scheduled_at ? new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date(item.scheduled_at)) : "Sin fecha"}</p>{item.notes && <p>{item.notes}</p>}<div className="crm-gestion-botones">{[["reschedule","Reprogramar"],["complete","Completar"],["cancel","Cancelar"]].map(([tipo, texto]) => <button key={tipo} disabled={deshabilitado} onClick={() => { setAccion({id:item.id,tipo}); setJustificacion(""); setNuevaFecha(""); }}>{texto}</button>)}</div></article>)}</div>
    {!items.length && !ocupado && <p>No hay seguimientos pendientes visibles.</p>}
    {mas && <button disabled={deshabilitado} onClick={() => {setOcupado(true); void cargar(offset).catch(() => setError("No se pudo cargar la página.")).finally(() => setOcupado(false));}}>Cargar más</button>}
    {accion ? <form onSubmit={e => {e.preventDefault(); gestionar();}}><h3>{accion.tipo === "reschedule" ? "Reprogramar" : accion.tipo === "complete" ? "Completar" : "Cancelar seguimiento"}</h3><label>Motivo del cambio<textarea required maxLength={500} value={justificacion} onChange={e=>setJustificacion(e.target.value)} disabled={deshabilitado}/></label>{accion.tipo === "reschedule" && <label>Nueva fecha ({zonaLocal})<input type="datetime-local" required value={nuevaFecha} onChange={e=>setNuevaFecha(e.target.value)} disabled={deshabilitado}/></label>}<button disabled={deshabilitado} type="submit">Confirmar</button><button type="button" disabled={deshabilitado} onClick={()=>setAccion(null)}>Volver</button></form> : <form onSubmit={e=>{e.preventDefault(); registrar();}}><h3>Nuevo seguimiento</h3><label>Motivo<input required maxLength={200} value={motivo} onChange={e=>setMotivo(e.target.value)} disabled={deshabilitado}/></label><label>Notas<textarea maxLength={2000} value={notas} onChange={e=>setNotas(e.target.value)} disabled={deshabilitado}/></label><label>Fecha opcional ({zonaLocal})<input type="datetime-local" value={fecha} onChange={e=>setFecha(e.target.value)} disabled={deshabilitado}/></label><button type="submit" disabled={deshabilitado}>Guardar seguimiento</button></form>}
    {ocupado && <p role="status">Procesando...</p>}
    <style jsx>{`
      .crm-gestion{width:min(560px,94vw);max-height:90dvh;overflow:auto;background:var(--fp-surface);color:var(--fp-text);border:1px solid var(--fp-border);border-radius:12px;padding:18px;margin:auto} .crm-gestion::backdrop{background:#0009} header{display:flex;justify-content:space-between;align-items:center;gap:12px} h2,h3{font-weight:700} p{overflow-wrap:anywhere} article,form{border:1px solid var(--fp-border);border-radius:8px;padding:12px;margin:10px 0;background:var(--fp-surface-alt)} label{display:grid;gap:5px;margin:10px 0;font-size:13px} input,textarea{width:100%;padding:9px;border:1px solid var(--fp-border);border-radius:6px;background:var(--fp-field);color:var(--fp-text)} button{background:#2563eb;color:white;border-radius:6px;padding:9px 12px;min-height:44px;margin:3px;cursor:pointer} button:disabled{opacity:.5;cursor:not-allowed} .crm-gestion-botones{display:flex;flex-wrap:wrap} [role=alert]{color:var(--fp-text);border-left:4px solid #ef4444;padding:8px} :focus-visible{outline:2px solid #14b8a6;outline-offset:2px}
    `}</style>
  </dialog>;
}
-
