"use client";

import { useState } from "react";

export type PeriodoCRM = { desde: string; hasta: string };
type Props = { timeZone: string; onAplicar: (periodo: PeriodoCRM) => void | Promise<void>; ocupado?: boolean };

function diaLocal(fecha: Date, zona: string) {
  const partes = new Intl.DateTimeFormat("en-CA", {timeZone: zona, year:"numeric", month:"2-digit", day:"2-digit"}).formatToParts(fecha);
  const valor = (tipo: string) => partes.find(p => p.type === tipo)?.value ?? "";
  return `${valor("year")}-${valor("month")}-${valor("day")}`;
}
function sumarDias(dia: string, cantidad: number) {
  const fecha = new Date(`${dia}T00:00:00Z`);
  if (!Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0,10) !== dia) throw new Error("Fecha inválida");
  fecha.setUTCDate(fecha.getUTCDate() + cantidad);
  return fecha.toISOString().slice(0,10);
}
// Encuentra el primer instante del día civil en la zona del negocio,
// incluso cuando el cambio de horario desplaza la medianoche.
function inicioDia(dia: string, zona: string) {
  const centro = Date.parse(`${dia}T00:00:00Z`);
  let a = centro - 36*3600000, b = centro + 36*3600000;
  while (b-a > 1) {
    const m = Math.floor((a+b)/2);
    if (diaLocal(new Date(m), zona) < dia) a=m; else b=m;
  }
  if (diaLocal(new Date(b), zona) !== dia) throw new Error("Día no disponible en la zona horaria");
  return new Date(b);
}
export default function PeriodosCRM({timeZone,onAplicar,ocupado=false}: Props) {
  const [opcion,setOpcion] = useState("30");
  const [desde,setDesde] = useState("");
  const [hasta,setHasta] = useState("");
  const [error,setError] = useState("");
  const [aplicando,setAplicando] = useState(false);
  async function aplicar() {
    if (ocupado || aplicando) return;
    setError(""); setAplicando(true);
    try {
      const ahora = new Date();
      const hoy = diaLocal(ahora,timeZone);
      let inicio: Date, fin: Date;
      if (opcion === "personalizado") {
        if (!desde || !hasta || desde > hasta || hasta > hoy) throw new Error("Selecciona fechas válidas, sin fechas futuras.");
        inicio = inicioDia(desde,timeZone);
        fin = hasta === hoy ? ahora : inicioDia(sumarDias(hasta,1),timeZone);
      } else {
        const dia = opcion === "mes" ? `${hoy.slice(0,7)}-01` : sumarDias(hoy,1-Number(opcion));
        inicio = inicioDia(dia,timeZone); fin = ahora;
      }
      if (fin.getTime() <= inicio.getTime() || fin.getTime()-inicio.getTime()>366*86400000) throw new Error("El intervalo debe ser positivo y no superar 366 días.");
      await onAplicar({desde:inicio.toISOString(),hasta:fin.toISOString()});
    } catch(e) { setError(e instanceof Error ? e.message : "No se pudo aplicar el período."); }
    finally { setAplicando(false); }
  }
  return <form className="crm-periodos" onSubmit={e=>{e.preventDefault();void aplicar();}}>
    <label>Período de compras y visitas<select value={opcion} disabled={ocupado||aplicando} onChange={e=>{setOpcion(e.target.value);setError("");}}>
      <option value="1">Hoy</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="mes">Mes actual</option><option value="personalizado">Personalizado</option>
    </select></label>
    {opcion==="personalizado"&&<><label>Desde<input type="date" required value={desde} disabled={ocupado||aplicando} onChange={e=>setDesde(e.target.value)}/></label><label>Hasta (inclusive)<input type="date" required value={hasta} min={desde||undefined} disabled={ocupado||aplicando} onChange={e=>setHasta(e.target.value)}/></label></>}
    <button type="submit" disabled={ocupado||aplicando}>{aplicando?"Aplicando…":"Aplicar período"}</button>
    <small>Zona horaria: {timeZone}. El período de hoy termina en el momento de la consulta.</small>
    {error&&<p role="alert">{error}</p>}
    <style jsx>{`
      .crm-periodos{display:flex;flex-wrap:wrap;align-items:end;gap:10px;color:var(--fp-text);margin-bottom:12px}label{display:grid;gap:5px;font-size:13px}select,input,button{min-height:44px;border:1px solid var(--fp-border);border-radius:8px;padding:8px 12px;background:var(--fp-field);color:var(--fp-text);font:inherit}button{background:#2563eb;color:white;cursor:pointer}button:disabled{opacity:.5;cursor:not-allowed}small,[role=alert]{flex-basis:100%;font-size:12px;margin:0}small{color:var(--fp-muted)}[role=alert]{color:#ef4444}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #14b8a6}
    `}</style>
  </form>;
}
