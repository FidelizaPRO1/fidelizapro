"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const estados = { available: "Pendiente", redeemed: "Entregada", expired: "Vencida", reversed: "Revertida" } as const;
type Estado = keyof typeof estados;
type Filtro = Estado | "all";
type Props = { negocioId: string; usuarioId: string; zonaHoraria?: string | null; motorActivo?: boolean };
type Recompensa = { earned_reward_id: string; customer_id: string; customer_name: string | null; program_name: string | null; version_number: number | null; reward_name: string; reward_image_path: string | null; earned_at: string; expires_at: string; redeemed_at: string | null; reversed_at: string | null; status: Estado };
type Resultado = { clave: string; filas: Recompensa[]; total: number; conteos: Record<Estado, number>; imagenes: Record<string,string> };
const colores: Record<Estado,string> = { available: "text-amber-400", redeemed: "text-emerald-400", expired: "text-red-400", reversed: "text-gray-400" };
const iconos: Record<Estado,string> = { available: "◷", redeemed: "✓", expired: "×", reversed: "↶" };
const uuidValido = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function objeto(valor: unknown): Record<string, unknown> {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) throw new Error("Respuesta inválida");
  return valor as Record<string, unknown>;
}
function leer(valor: unknown, negocioId: string, pagina: number) {
  const d = objeto(valor);
  if (d.business_id !== negocioId || d.page !== pagina || d.page_size !== 6 || typeof d.total !== "number" || !Number.isSafeInteger(d.total) || d.total < 0 || !Array.isArray(d.rewards) || d.rewards.length > 6) throw new Error("Respuesta inválida");
  const filas = d.rewards.map((v: unknown) => {
    const r = objeto(v);
    if (!uuidValido(r.earned_reward_id) || !uuidValido(r.customer_id) || typeof r.reward_name !== "string" || typeof r.earned_at !== "string" || typeof r.expires_at !== "string" || typeof r.status !== "string" || !Object.prototype.hasOwnProperty.call(estados,r.status)) throw new Error("Recompensa inválida");
    return r as unknown as Recompensa;
  });
  return { filas, total: d.total };
}
export default function RecompensasObtenidas({ negocioId, usuarioId, zonaHoraria, motorActivo = false }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("all");
  const [texto, setTexto] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [revision, setRevision] = useState(0);
  const [detalle, setDetalle] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [error, setError] = useState("");
  const clave = JSON.stringify([negocioId,usuarioId,filtro,busqueda,pagina,revision]);
  useEffect(() => {
    const t = setTimeout(() => { setBusqueda(texto.trim()); setPagina(1); setDetalle(null); }, 350);
    return () => clearTimeout(t);
  }, [texto]);
  useEffect(() => {
    let vigente = true;
    const supabase = createClient();
    setError(""); setResultado(null);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_OUT" || (sesion && sesion.user.id !== usuarioId)) {
        vigente = false; setResultado(null); setError("Sesión modificada. Actualiza la página.");
      }
    });
    async function cargar() {
      try {
        const inicial = await supabase.auth.getUser();
        if (inicial.error || inicial.data.user?.id !== usuarioId) throw new Error("Sesión inválida");
        const consultar = async (estado: Filtro, p: number, b: string) => {
          const { data, error } = await supabase.rpc("consultar_recompensas_obtenidas_negocio", { p_business_id: negocioId, p_estado: estado, p_pagina: p, p_busqueda: b });
          if (error) throw error;
          return leer(data, negocioId, p);
        };
        const [lista, a, e, v, r] = await Promise.all([consultar(filtro,pagina,busqueda), consultar("available",1,""), consultar("redeemed",1,""), consultar("expired",1,""), consultar("reversed",1,"")]);
        if (!vigente) return;
        const imagenes: Record<string,string> = {};
        await Promise.all(lista.filas.map(async fila => {
          const ruta = fila.reward_image_path;
          if (typeof ruta !== "string" || !ruta.startsWith(`${negocioId}/`) || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpg|jpeg|png)$/i.test(ruta)) return;
          const { data } = await supabase.storage.from("reward-images").createSignedUrl(ruta,300);
          if (data?.signedUrl) imagenes[fila.earned_reward_id] = data.signedUrl;
        }));
        const final = await supabase.auth.getUser();
        if (final.error || final.data.user?.id !== usuarioId) throw new Error("Sesión inválida");
        if (vigente) setResultado({ clave, ...lista, conteos: {available:a.total,redeemed:e.total,expired:v.total,reversed:r.total}, imagenes });
      } catch { if (vigente) setError("No se pudieron consultar las recompensas. Intenta nuevamente."); }
    }
    void cargar();
    const timer = setTimeout(() => { if (vigente) setRevision(n => n+1); },240000);
    return () => { vigente = false; subscription.unsubscribe(); clearTimeout(timer); };
  }, [clave, negocioId, usuarioId, filtro, pagina, busqueda]);
  const datos = resultado?.clave === clave ? resultado : null;
  const paginas = Math.max(1,Math.ceil((datos?.total ?? 0)/6));
  function fecha(v: string | null) {
    if (!v) return "—";
    try { return new Intl.DateTimeFormat("es-CO", {dateStyle:"medium",timeStyle:"short",timeZone:zonaHoraria || "UTC"}).format(new Date(v)); } catch { return "Fecha no disponible"; }
  }
  function cambiar(f: Filtro) { setFiltro(f); setPagina(1); setDetalle(null); }
  return <section className="fp-recompensas space-y-4 rounded-2xl border border-gray-700 bg-gray-900 p-4 text-white">
    <style>{`
      .fp-recompensas {
        display: grid;
        gap: 16px;
        background: #111827;
        color: #F9FAFB;
        border: 1px solid #374151;
        border-radius: 16px;
        padding: 20px;
        min-width: 0;
      }
      .fp-recompensas * {
        box-sizing: border-box;
      }
      .fp-recompensas h2 {
        font-size: 23px;
        margin: 0 0 8px;
      }
      .fp-recompensas h3,
      .fp-recompensas p {
        margin: 0;
      }
      .fp-recompensas .grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
      }
      .fp-recompensas button,
      .fp-recompensas input,
      .fp-recompensas select {
        font: inherit;
        color: #F9FAFB;
        background: #1F2937;
        border: 1px solid #4B5563;
        border-radius: 10px;
        padding: 12px;
      }
      .fp-recompensas button {
        cursor: pointer;
      }
      .fp-recompensas button:hover:not(:disabled) {
        border-color: #14B8A6;
        background: #263747;
      }
      .fp-recompensas button:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .fp-recompensas button[aria-pressed="true"] {
        border-color: #14B8A6;
        background: #164E4A;
      }
      .fp-recompensas button:focus-visible,
      .fp-recompensas input:focus-visible,
      .fp-recompensas select:focus-visible,
      .fp-recompensas a:focus-visible {
        outline: 2px solid #14B8A6;
        outline-offset: 3px;
      }
      .fp-recompensas .grid button {
        text-align: left;
        min-width: 0;
      }
      .fp-recompensas .grid strong {
        display: block;
        font-size: 30px;
        margin-top: 10px;
      }
      .fp-recompensas input,
      .fp-recompensas select,
      .fp-recompensas .w-full {
        width: 100%;
      }
      .fp-recompensas input::placeholder {
        color: #9CA3AF;
      }
      .fp-recompensas article {
        display: grid;
        gap: 12px;
        background: #1F2937;
        border: 1px solid #374151;
        border-radius: 12px;
        padding: 16px;
      }
      .fp-recompensas .flex {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .fp-recompensas .flex-wrap {
        flex-wrap: wrap;
      }
      .fp-recompensas .justify-between {
        justify-content: space-between;
      }
      .fp-recompensas .space-y-1,
      .fp-recompensas .space-y-2 {
        display: grid;
        gap: 8px;
      }
      .fp-recompensas .bg-gray-900 {
        background: #111827;
        padding: 12px;
        border-radius: 10px;
      }
      .fp-recompensas .rounded-lg {
        border-radius: 10px;
      }
      .fp-recompensas [class*="bg-amber-950"] {
        background: #422F18;
        padding: 12px;
      }
      .fp-recompensas img {
        width: 64px;
        height: 64px;
        object-fit: contain;
        border-radius: 8px;
      }
      .fp-recompensas .text-3xl {
        font-size: 30px;
      }
      .fp-recompensas .text-sm {
        font-size: 14px;
      }
      .fp-recompensas .text-gray-400 {
        color: #9CA3AF;
      }
      .fp-recompensas .text-amber-400,
      .fp-recompensas .text-amber-300 {
        color: #F5B942;
      }
      .fp-recompensas .text-emerald-400 {
        color: #34D399;
      }
      .fp-recompensas .text-red-400,
      .fp-recompensas .text-red-300 {
        color: #F87171;
      }
      .fp-recompensas .text-teal-300 {
        color: #5EEAD4;
      }
      .fp-recompensas .font-semibold {
        font-weight: 600;
      }
      .fp-recompensas .break-words {
        overflow-wrap: anywhere;
        min-width: 0;
      }
      .fp-recompensas a {
        display: inline-block;
        padding: 12px;
        border: 1px solid #14B8A6;
        border-radius: 10px;
        color: #5EEAD4;
        text-decoration: none;
      }
      @media (max-width: 600px) {
        .fp-recompensas {
          padding: 12px;
        }
        .fp-recompensas .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    `}</style>
    <header><h2 className="text-xl font-bold">Recompensas obtenidas</h2><p className="text-sm text-gray-400">Consulta el historial de recompensas de tu negocio.</p></header>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{(Object.keys(estados) as Estado[]).map(s => <button key={s} type="button" aria-pressed={filtro===s} onClick={()=>cambiar(filtro===s?"all":s)} className={`rounded-xl border bg-gray-800 p-3 text-left ${filtro===s?"border-teal-400":"border-gray-700"}`}><span className={colores[s]}>{iconos[s]} {estados[s]}</span><strong className="block text-2xl">{datos?.conteos[s] ?? "—"}</strong></button>)}</div>
    <input aria-label="Buscar recompensas" maxLength={100} value={texto} onChange={e=>setTexto(e.target.value)} placeholder="Buscar cliente, programa o recompensa..." className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3" />
    <select aria-label="Estado de recompensa" value={filtro} onChange={e=>cambiar(e.target.value as Filtro)} className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3"><option value="all">Todas las recompensas</option>{(Object.keys(estados) as Estado[]).map(s=><option key={s} value={s}>{estados[s]}</option>)}</select>
    {error ? <div role="alert" className="text-red-300">{error} <button type="button" onClick={()=>setRevision(n=>n+1)} className="underline">Reintentar</button></div> : !datos ? <p role="status">Cargando recompensas...</p> : <>
      {datos.filas.length===0 && <p className="text-gray-400">No se encontraron recompensas.</p>}
      {datos.filas.map(r=><article key={r.earned_reward_id} className="space-y-3 rounded-xl border border-gray-700 bg-gray-800 p-4">
        <div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-semibold">{r.customer_name || "Cliente no disponible"}</h3><p className="text-sm text-gray-400">{r.program_name || "Programa no disponible"}</p></div><span className={colores[r.status]}>{iconos[r.status]} {estados[r.status]}</span></div>
        <div className="flex items-center gap-3 rounded-lg bg-amber-950/30 p-3">{datos.imagenes[r.earned_reward_id] ? <img src={datos.imagenes[r.earned_reward_id]} alt="Imagen de recompensa" className="h-16 w-16 rounded-lg object-contain"/> : <span aria-hidden="true" className="text-3xl">🎁</span>}<div className="min-w-0 break-words"><p className="font-semibold text-amber-300">{r.reward_name}</p><p className="text-sm">Obtenida: {fecha(r.earned_at)}</p><p className="text-sm">Vencimiento: {fecha(r.expires_at)}</p></div></div>
        <button type="button" aria-expanded={detalle===r.earned_reward_id} onClick={()=>setDetalle(detalle===r.earned_reward_id?null:r.earned_reward_id)} className="w-full rounded-lg border border-gray-600 p-2">{detalle===r.earned_reward_id?"Ocultar detalles":"Ver detalles"}</button>
        {detalle===r.earned_reward_id && <div className="space-y-1 rounded-lg bg-gray-900 p-3 text-sm"><p>Versión: {r.version_number ?? "—"}</p><p>Estado: {estados[r.status]}</p>{r.status==="redeemed" && <p className="text-emerald-400">✓ Entregada: {fecha(r.redeemed_at)}</p>}{r.status==="available" && <div className="space-y-2">{motorActivo ? <p className="text-teal-300">Consulta la disponibilidad actual y confirma la entrega en el formulario seguro del cliente.</p> : <p className="text-amber-300">Motor deshabilitado. No se permite iniciar un canje integral.</p>}<Link href={`/clientes/${encodeURIComponent(r.customer_id)}/puntos`} className="inline-block rounded-lg border border-teal-500 px-3 py-2 text-teal-300">{motorActivo ? "Abrir gestión de canje del cliente" : "Consultar gestión del cliente"}</Link></div>}{r.status==="reversed" && <p>Reversión: {fecha(r.reversed_at)}</p>}</div>}
      </article>)}
      <div className="flex items-center justify-between gap-2 text-sm"><button type="button" disabled={pagina===1} onClick={()=>{setPagina(p=>p-1);setDetalle(null);}} className="rounded border border-gray-600 p-2 disabled:opacity-40">Anterior</button><span>Página {pagina} de {paginas}</span><button type="button" disabled={pagina>=paginas} onClick={()=>{setPagina(p=>p+1);setDetalle(null);}} className="rounded border border-gray-600 p-2 disabled:opacity-40">Siguiente</button></div>
    </>}
  </section>;
}
