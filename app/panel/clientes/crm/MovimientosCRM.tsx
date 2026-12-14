"use client";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Columna = { key: string; name: string };
type Cliente = { id: string; full_name: string; columna_personalizada: string | null };
type Props = { businessId: string; columnas: Columna[]; cliente?: Cliente | null; destinoInicial?: string; onActualizado: () => void | Promise<void>; onCerrar: () => void };

export default function MovimientosCRM({businessId,columnas,cliente,destinoInicial,onActualizado,onCerrar}: Props) {
  const [supabase] = useState(() => createClient());
  const [orden,setOrden] = useState(() => columnas.map(c=>c.key));
  const [destino,setDestino] = useState(destinoInicial ?? (cliente?.columna_personalizada ? `custom:${cliente.columna_personalizada}` : "base"));
  const [motivo,setMotivo] = useState("");
  const [confirmado,setConfirmado] = useState(false);
  const [ocupado,setOcupado] = useState(false);
  const [guardado,setGuardado] = useState(false);
  const [error,setError] = useState("");
  const bloqueo = useRef(false);
  const solicitud = useRef<{firma:string;id:string}|null>(null);
  const arrastre = useRef<string|null>(null);
  const opciones = [{key:"base",name:"Quitar asignación personalizada (clasificación automática)"},...columnas.filter(c=>c.key.startsWith("custom:"))];
  function moverOrden(origen:string,objetivo:string) {
    if (bloqueo.current || guardado || origen===objetivo) return;
    setOrden(prev=>{const a=prev.indexOf(origen),b=prev.indexOf(objetivo);if(a<0||b<0)return prev;const next=[...prev];next.splice(a,1);next.splice(b,0,origen);return next;});setConfirmado(false);
  }
  async function guardar() {
    if(bloqueo.current||guardado||!confirmado)return;
    const columnId=destino==="base"?null:destino.slice(7);
    if(cliente&&(!opciones.some(c=>c.key===destino)||columnId===cliente.columna_personalizada||!motivo.trim()||motivo.trim().length>500)){setError("Selecciona un destino diferente y escribe el motivo.");return;}
    if(!cliente&&(orden.length!==columnas.length||new Set(orden).size!==orden.length||orden.some(k=>!columnas.some(c=>c.key===k)))){setError("El orden no es válido. Actualiza el tablero.");return;}
    bloqueo.current=true;setOcupado(true);setError("");
    try {
      let resultado;
      if(cliente){const firma=JSON.stringify([businessId,cliente.id,columnId,motivo.trim()]);if(solicitud.current?.firma!==firma)solicitud.current={firma,id:crypto.randomUUID()};resultado=await supabase.rpc("crm_mover_cliente",{p_business_id:businessId,p_customer_id:cliente.id,p_request_id:solicitud.current.id,p_column_id:columnId,p_reason:motivo.trim()});}
      else resultado=await supabase.rpc("crm_guardar_orden_tablero",{p_business_id:businessId,p_column_order:orden});
      if(resultado.error){setError("No se pudo confirmar el cambio. Revisa el acceso y el destino; puedes reintentar sin cambiar los datos.");return;}
      setGuardado(true);solicitud.current=null;
      try{await onActualizado();}catch{setError("Cambio guardado. Actualiza el tablero para visualizarlo.");}
    }catch{setError("No se pudo confirmar la respuesta. Reintenta sin cambiar los datos.");}finally{bloqueo.current=false;setOcupado(false);}
  }
  return <section className="crm-movimientos" aria-label={cliente?"Mover cliente":"Ordenar columnas"}>
    <header><h2>{cliente?`Mover a ${cliente.full_name}`:"Ordenar columnas"}</h2><button type="button" disabled={ocupado} onClick={onCerrar}>Cerrar</button></header>
    <form onSubmit={e=>{e.preventDefault();void guardar();}}>
      <fieldset disabled={ocupado||guardado}>
      {cliente?<><p>El movimiento no cambia puntos, contactos, compras ni seguimientos.</p><label>Destino<select required value={destino} onChange={e=>{setDestino(e.target.value);setConfirmado(false);}}>{opciones.map(c=><option key={c.key} value={c.key}>{c.name}</option>)}</select></label><label>Motivo<textarea required maxLength={500} value={motivo} onChange={e=>{setMotivo(e.target.value);setConfirmado(false);}} placeholder="Describe el motivo del traslado" /></label></>:<><p>Arrastra las columnas o utiliza las flechas para cambiar su posición.</p><ol>{orden.map((k,i)=><li key={k} draggable={!ocupado&&!guardado} onDragStart={e=>{arrastre.current=k;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",k);}} onDragEnd={()=>{arrastre.current=null;}} onDragOver={e=>{if(arrastre.current)e.preventDefault();}} onDrop={e=>{e.preventDefault();if(arrastre.current)moverOrden(arrastre.current,k);arrastre.current=null;}}><span>{columnas.find(c=>c.key===k)?.name??k}</span><button type="button" aria-label="Subir columna" disabled={i===0} onClick={()=>moverOrden(k,orden[i-1])}>↑</button><button type="button" aria-label="Bajar columna" disabled={i===orden.length-1} onClick={()=>moverOrden(k,orden[i+1])}>↓</button></li>)}</ol><button type="button" onClick={()=>{setOrden(columnas.map(c=>c.key));setConfirmado(false);}}>Restablecer orden actual</button></>}
      <label className="crm-mov-confirm"><input type="checkbox" checked={confirmado} onChange={e=>setConfirmado(e.target.checked)}/> Confirmo el cambio</label>
      <button className="crm-mov-save" type="submit" disabled={!confirmado||ocupado||guardado}>{ocupado?"Guardando…":"Guardar cambio"}</button></fieldset>
    </form>{guardado&&<p role="status">Cambio guardado correctamente.</p>}{error&&<p role="alert">{error}</p>}
    <style jsx>{`
      .crm-movimientos{color:var(--fp-text);max-height:75vh;overflow:auto}header,li{display:flex;align-items:center;gap:8px;justify-content:space-between}h2{font-size:18px;margin:0}fieldset{border:0;padding:0;display:grid;gap:12px;min-width:0}label{display:grid;gap:6px}select,textarea,button{background:var(--fp-field);color:var(--fp-text);border:1px solid var(--fp-border);border-radius:8px;padding:9px;min-height:44px;font:inherit}textarea{resize:vertical;min-height:85px}ol{padding:0;list-style:none;display:grid;gap:8px}li{background:var(--fp-surface-alt);padding:8px;border-radius:8px;cursor:grab}li span{flex:1}.crm-mov-confirm{display:flex;align-items:center;gap:8px}.crm-mov-save{background:#2563eb;color:white}button:disabled{opacity:.5;cursor:not-allowed}[role=alert]{color:#ef4444}button:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #14b8a6}
    `}</style>
  </section>;
}
