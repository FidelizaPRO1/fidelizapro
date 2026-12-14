"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Columna = { id: string; key: string; name: string; color: string; icon: string };
type Capacidad = { max_personalizadas: number; personalizadas_activas: number; puede_crear: boolean };
type Props = { businessId: string; columnas: Columna[]; capacidad: Capacidad; onActualizado: () => void | Promise<void>; onCerrar: () => void };
const ICONOS = ["users","user-check","user-plus","phone","message-circle","mail","calendar-days","calendar-clock","shopping-bag","shopping-cart","gift","star","heart","clock","clipboard-list","check-circle","package","truck","briefcase","tag","target","handshake","file-text","wrench"];

export default function GestionColumnasCRM({businessId,columnas,capacidad,onActualizado,onCerrar}: Props) {
  const [supabase] = useState(() => createClient());
  const [id,setId] = useState("");
  const [nombre,setNombre] = useState("");
  const [color,setColor] = useState("#2563EB");
  const [icono,setIcono] = useState("users");
  const [ocupado,setOcupado] = useState(false);
  const [error,setError] = useState("");
  const [aviso,setAviso] = useState("");
  const [archivar,setArchivar] = useState(false);
  const bloqueo = useRef(false);
  const solicitud = useRef<{firma:string; id:string} | null>(null);
  function seleccionar(c?: Columna) {
    setId(c?.id ?? ""); setNombre(c?.name ?? ""); setColor(c?.color ?? "#2563EB"); setIcono(c?.icon ?? "users"); setArchivar(false); setError(""); setAviso("");
  }
  async function ejecutar(archivo = false) {
    if (bloqueo.current) return;
    if (archivo && (!id || !archivar)) return;
    if (!archivo && (!nombre.trim() || nombre.trim().length > 60 || !/^#[0-9a-f]{6}$/i.test(color) || !ICONOS.includes(icono))) { setError("Revisa el nombre, color e icono."); return; }
    if (!id && !capacidad.puede_crear) { setError("Has alcanzado el límite de columnas personalizadas."); return; }
    bloqueo.current = true; setOcupado(true); setError(""); setAviso("");
    try {
      const base = {p_business_id:businessId};
      const campos = {p_name:nombre.trim(),p_color:color,p_icon:icono};
      let resultado;
      if (archivo) resultado = await supabase.rpc("crm_archivar_columna",{...base,p_column_id:id});
      else if (id) resultado = await supabase.rpc("crm_editar_columna",{...base,p_column_id:id,...campos});
      else {
        const firma = JSON.stringify([businessId,campos]);
        if (solicitud.current?.firma !== firma) solicitud.current = {firma,id:crypto.randomUUID()};
        resultado = await supabase.rpc("crm_crear_columna",{...base,...campos,p_request_id:solicitud.current.id});
      }
      if (resultado.error) { setError(archivo ? "No se pudo archivar. Comprueba que no tenga clientes asignados y que tengas acceso." : "No se pudo guardar. Revisa los datos, el nombre duplicado y los límites de tu plan. Puedes reintentar."); return; }
      solicitud.current = null; seleccionar(); setAviso(archivo ? "Columna archivada." : "Columna guardada.");
      try { await onActualizado(); } catch { setAviso("Operación guardada. Actualiza el tablero para ver los cambios."); }
    } catch { setError("No se pudo confirmar la operación. Reintenta sin cambiar los datos."); }
    finally { bloqueo.current = false; setOcupado(false); }
  }
  return <section className="crm-columnas-gestion" aria-label="Gestionar columnas personalizadas">
    <header><h2>Columnas personalizadas</h2><button type="button" disabled={ocupado} onClick={onCerrar}>Cerrar</button></header>
    <p>{capacidad.personalizadas_activas} de {capacidad.max_personalizadas} columnas personalizadas utilizadas.</p>
    <p>Las cuatro columnas permanentes no se pueden editar ni archivar.</p>
    <div className="crm-cg-lista">
      {columnas.map(c => <button type="button" key={c.id} disabled={ocupado} aria-pressed={id===c.id} onClick={()=>seleccionar(c)}><span style={{background:c.color}} className="crm-cg-color" />{c.name}</button>)}
      <button type="button" disabled={ocupado || !capacidad.puede_crear} onClick={()=>seleccionar()}>+ Nueva columna</button>
    </div>
    <form onSubmit={e=>{e.preventDefault();void ejecutar();}}>
      <h3>{id ? "Editar columna" : "Crear columna"}</h3>
      <fieldset disabled={ocupado || (!id && !capacidad.puede_crear)}>
        <label>Nombre<input required maxLength={60} value={nombre} placeholder="Ej. Clientes interesados" onChange={e=>setNombre(e.target.value)} /></label>
        <label>Color<input type="color" value={color} onChange={e=>setColor(e.target.value)} /></label>
        <label>Icono<select value={icono} onChange={e=>setIcono(e.target.value)}>{ICONOS.map(i=><option key={i} value={i}>{i}</option>)}</select></label>
        <div className="crm-cg-preview" style={{borderTopColor:color}}>{nombre.trim() || "Vista previa"}</div>
        <button className="crm-cg-guardar" type="submit">{ocupado ? "Guardando…" : id ? "Guardar cambios" : "Crear columna"}</button>
      </fieldset>
    </form>
    {id && <div><button type="button" disabled={ocupado} onClick={()=>setArchivar(!archivar)}>Archivar columna</button>{archivar && <div className="crm-cg-alerta"><p>La columna se archivará y liberará un cupo. Su historial se conservará. Debe estar vacía.</p><button type="button" disabled={ocupado} onClick={()=>void ejecutar(true)}>Confirmar archivo</button><button type="button" disabled={ocupado} onClick={()=>setArchivar(false)}>Cancelar</button></div>}</div>}
    {error && <p role="alert" className="crm-cg-error">{error}</p>}{aviso && <p role="status">{aviso}</p>}
    <style jsx>{`
      .crm-columnas-gestion{color:var(--fp-text);background:var(--fp-surface);padding:16px;border:1px solid var(--fp-border);border-radius:12px;max-width:520px;width:100%;max-height:85vh;overflow:auto;box-sizing:border-box;font-size:14px}
      header{display:flex;justify-content:space-between;align-items:center;gap:8px} h2{font-size:18px} h3{font-size:16px} p{margin:10px 0} fieldset{border:0;padding:0;display:grid;gap:12px;min-width:0} label{display:grid;gap:5px} input,select,button{border:1px solid var(--fp-border);background:var(--fp-field);color:var(--fp-text);border-radius:7px;padding:8px;min-height:44px;box-sizing:border-box} input[type=color]{width:100%;padding:4px} button{cursor:pointer} button:disabled{opacity:.5;cursor:not-allowed} button[aria-pressed=true]{border-color:#14b8a6} .crm-cg-lista{display:flex;flex-wrap:wrap;gap:6px} .crm-cg-color{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px} .crm-cg-preview{border:1px solid var(--fp-border);border-top:4px solid;border-radius:8px;padding:12px;overflow-wrap:anywhere} .crm-cg-guardar{background:#2563eb;color:white} .crm-cg-alerta{border:1px solid #d97706;padding:10px;margin-top:8px;border-radius:8px} .crm-cg-alerta button{margin:4px} .crm-cg-error{color:#ef4444} button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #14b8a6;outline-offset:2px}
    `}</style>
  </section>;
}
