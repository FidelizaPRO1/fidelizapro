"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = { businessId: string; customerId: string; customerName: string; timeZone: string; followupId?: string | null; onClose: () => void; onChanged: () => void };
type Evento = { id: string; event_type: string; event_at: string; performed_by: string | null; details: Record<string, unknown> };
const canales = { phone: "Llamada", whatsapp: "WhatsApp", email: "Correo", in_person: "Presencial", other: "Otro" };
const resultados = { contacted: "Contactado", message_sent: "Mensaje enviado", no_answer: "Sin respuesta", interested: "Interesado", not_interested: "No interesado" };
const eventos: Record<string,string> = { followup_created: "Seguimiento creado", followup_event: "Cambio de seguimiento", contact: "Contacto registrado", column_movement: "Movimiento de columna", legacy_operation: "Compra o visita", legacy_reversal: "Reversión de puntos", loyalty_operation: "Operación comercial", loyalty_reversal: "Operación revertida" };
const etiquetas: Record<string,string> = { reason: "Motivo", notes: "Notas", channel: "Canal", result: "Resultado", action: "Acción", previous_status: "Estado anterior", new_status: "Estado nuevo", previous_scheduled_at: "Fecha anterior", new_scheduled_at: "Fecha nueva", previous_column_name: "Columna anterior (nombre actual)", new_column_name: "Columna nueva (nombre actual)", points_change: "Cambio de puntos", balance_after: "Saldo posterior", reversed: "Revertida", original_reason: "Motivo original", operation_type: "Tipo de operación", purchase_amount: "Importe", currency_code: "Moneda", product_quantity: "Cantidad", service_name: "Servicio", monthly_period: "Período" };
const valores: Record<string,string> = { ...canales, ...resultados, complete: "Completar", reschedule: "Reprogramar", cancel: "Cancelar", pending: "Pendiente", completed: "Completado", cancelled: "Cancelado", purchase: "Compra", visit: "Visita", service: "Servicio", monthly_renewal: "Renovación mensual" };
export default function GestionContactosCRM({businessId,customerId,customerName,timeZone,followupId,onClose,onChanged}: Props) {
 const [supabase] = useState(() => createClient());
 const [canal,setCanal] = useState("phone");
 const [resultado,setResultado] = useState("contacted");
 const [notas,setNotas] = useState("");
 const [vincular,setVincular] = useState(false);
 const [items,setItems] = useState<Evento[]>([]);
 const [offset,setOffset] = useState(0);
 const [mas,setMas] = useState(false);
 const [ocupado,setOcupado] = useState(false);
 const [error,setError] = useState("");
 const [aviso,setAviso] = useState("");
 const [solicitud,setSolicitud] = useState<Record<string,unknown>|null>(null);
 const bloqueo = useRef(false);
 const dialogo = useRef<HTMLDialogElement>(null);
 async function cargar(desde=0) {
  const {data,error} = await supabase.rpc("crm_consultar_historial",{p_business_id:businessId,p_customer_id:customerId,p_limit:50,p_offset:desde});
  if(error || !data || !Array.isArray(data.items)) throw new Error("Historial no disponible");
  const nuevos = data.items as Evento[];
  setItems(prev => desde ? Array.from(new Map([...prev,...nuevos].map(e=>[`${e.event_type}:${e.id}`,e])).values()) : nuevos);
  setOffset(desde+nuevos.length); setMas(Boolean(data.has_more));
 }
 async function actualizar(desde=0) {
  if(bloqueo.current) return;
  bloqueo.current=true; setOcupado(true); setError("");
  try { await cargar(desde); } catch {setError("No se pudo consultar el historial.");} finally {bloqueo.current=false;setOcupado(false);}
 }
 useEffect(()=>{dialogo.current?.showModal();void actualizar();
 // El padre debe montar este componente con key del cliente.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[businessId,customerId]);
 async function guardar(args: Record<string,unknown>) {
  if(bloqueo.current) return;
  bloqueo.current=true;setOcupado(true);setError("");setAviso("");setSolicitud(args);
  try {
   const {error}=await supabase.rpc("crm_registrar_contacto",args);
   if(error) throw error;
   setSolicitud(null);setNotas("");setAviso("Contacto guardado.");
   onChanged();
   try {await cargar();} catch {setError("Contacto guardado; no se pudo actualizar el historial.");}
  } catch {setError("No se confirmó el registro. Reintenta la misma solicitud o consulta el historial antes de crear otra.");}
  finally {bloqueo.current=false;setOcupado(false);}
 }
 function fecha(v:string) {try{return new Intl.DateTimeFormat("es-CO",{dateStyle:"medium",timeStyle:"short",timeZone}).format(new Date(v));}catch{return v;}}
 function mostrar(k:string,v:unknown) {if(typeof v==="boolean")return v?"Sí":"No";if(typeof v!=="string"&&typeof v!=="number")return "";if(k.endsWith("scheduled_at"))return fecha(String(v));return valores[String(v)]??String(v);}
 const bloqueado=ocupado||!!solicitud;
 return <dialog ref={dialogo} className="crm-contactos" aria-label="Contactos e historial comercial" onCancel={e=>{e.preventDefault();if(!bloqueado)onClose();}}>
 <header><div><h2>{customerName}</h2><p>Contactos e historial comercial</p></div><button disabled={bloqueado} onClick={onClose}>Cerrar</button></header>
 {error&&<p role="alert" className="crm-contactos-error">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
 {solicitud&&<div><button disabled={ocupado} onClick={()=>void guardar(solicitud)}>Reintentar misma solicitud</button> <button disabled={ocupado} onClick={()=>{if(window.confirm("La solicitud podría estar guardada. ¿Consultar el historial y dejar de reintentar?")){setSolicitud(null);void actualizar();onChanged();}}}>Consultar estado</button></div>}
 <form onSubmit={e=>{e.preventDefault();if(bloqueado)return;void guardar({p_business_id:businessId,p_customer_id:customerId,p_request_id:crypto.randomUUID(),p_channel:canal,p_result:resultado,p_notes:notas.trim()||null,p_followup_id:vincular?followupId??null:null});}}>
 <fieldset disabled={bloqueado}><legend>Registrar contacto</legend>
 <label>Canal<select value={canal} onChange={e=>setCanal(e.target.value)}>{Object.entries(canales).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label>Resultado<select value={resultado} onChange={e=>setResultado(e.target.value)}>{Object.entries(resultados).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label>Notas<textarea value={notas} maxLength={2000} rows={3} onChange={e=>setNotas(e.target.value)} placeholder="Describe el contacto"/></label>
 {followupId&&<label className="crm-contactos-check"><input type="checkbox" checked={vincular} onChange={e=>setVincular(e.target.checked)}/> Asociar al seguimiento seleccionado</label>}
 <p>Registrar un contacto no completa seguimientos ni modifica puntos.</p><button className="crm-contactos-primary" type="submit">Guardar contacto</button></fieldset></form>
 <div className="crm-contactos-heading"><h3>Historial individual</h3><button disabled={bloqueado} onClick={()=>void actualizar()}>Actualizar</button></div>
 {ocupado&&<p role="status">Consultando...</p>}
 {!items.length&&!ocupado&&!error&&<p>No hay eventos registrados.</p>}
 <div className="crm-contactos-list">{items.map(e=><article key={`${e.event_type}:${e.id}`}><strong>{eventos[e.event_type]??"Evento comercial"}</strong><small>{fecha(e.event_at)}</small>{Object.entries(e.details??{}).filter(([k,v])=>k in etiquetas&&v!==null&&v!==undefined).map(([k,v])=><p key={k}><b>{etiquetas[k]}: </b>{mostrar(k,v)}</p>)}{e.performed_by&&<small>Responsable (ID): {e.performed_by}</small>}</article>)}</div>
 {mas&&<button disabled={bloqueado} onClick={()=>void actualizar(offset)}>Cargar más eventos</button>}
 <style jsx global>{` .crm-contactos{width:min(580px,calc(100% - 24px));max-height:90dvh;overflow:auto;margin:auto;padding:18px;border:1px solid var(--fp-border);border-radius:12px;background:var(--fp-surface);color:var(--fp-text);font-size:14px;overflow-wrap:anywhere}.crm-contactos::backdrop{background:#000a}.crm-contactos header,.crm-contactos-heading{display:flex;justify-content:space-between;align-items:center;gap:10px}.crm-contactos h2,.crm-contactos h3{font-weight:700;margin:0}.crm-contactos p{margin:6px 0}.crm-contactos fieldset{display:grid;gap:10px;border:1px solid var(--fp-border);padding:12px;border-radius:8px;margin:14px 0}.crm-contactos label{display:grid;gap:5px}.crm-contactos .crm-contactos-check{display:flex;align-items:center}.crm-contactos select,.crm-contactos textarea,.crm-contactos button{border:1px solid var(--fp-border);border-radius:7px;padding:8px;background:var(--fp-field);color:var(--fp-text);min-height:44px}.crm-contactos button{cursor:pointer}.crm-contactos button:disabled{opacity:.5;cursor:not-allowed}.crm-contactos .crm-contactos-primary{background:#2563eb;color:white}.crm-contactos-list{display:grid;gap:8px;margin:12px 0}.crm-contactos-list article{background:var(--fp-surface-alt);border:1px solid var(--fp-border);border-radius:8px;padding:12px}.crm-contactos-list small{display:block;color:var(--fp-muted);margin-top:5px}.crm-contactos-error{color:#ef4444}.crm-contactos :focus-visible{outline:2px solid #14b8a6;outline-offset:2px}`}</style>
 </dialog>;
}
