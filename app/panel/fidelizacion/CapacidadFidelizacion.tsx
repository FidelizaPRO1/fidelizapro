"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = { negocioId: string; usuarioId: string };
type Indicador = { nombre: string; usado: number; limite: number };
type Datos = { indicadores: Indicador[]; bytes: number; maxBytes: number };
function entero(valor: unknown): number {
  if (typeof valor !== "number" && typeof valor !== "string") throw new Error("Dato inválido");
  if (typeof valor === "string" && !/^\d+$/.test(valor)) throw new Error("Dato inválido");
  const n = Number(valor);
  if (!Number.isSafeInteger(n) || n < 0) throw new Error("Dato inválido");
  return n;
}
function fila(valor: unknown): Record<string, unknown> {
  if (!Array.isArray(valor) || valor.length !== 1 || !valor[0] || typeof valor[0] !== "object") throw new Error("Respuesta inválida");
  return valor[0] as Record<string, unknown>;
}
export default function CapacidadFidelizacion({ negocioId, usuarioId }: Props) {
  const [revision, setRevision] = useState(0);
  const [resultado, setResultado] = useState<{ clave: string; datos: Datos | null } | null>(null);
  const clave = `${negocioId}:${usuarioId}:${revision}`;
  useEffect(() => {
    let vigente = true;
    const supabase = createClient();
    const invalidar = () => { vigente = false; setResultado({ clave, datos: null }); };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_OUT" || (sesion && sesion.user.id !== usuarioId)) invalidar();
    });
    async function consultar() {
      try {
        const inicial = await supabase.auth.getUser();
        if (inicial.error || inicial.data.user?.id !== usuarioId) throw new Error("Sesión inválida");
        const [programas, imagenes] = await Promise.all([
          supabase.rpc("consultar_capacidad_programas_fidelizacion", { p_business_id: negocioId }),
          supabase.rpc("consultar_capacidad_imagenes_fidelizacion", { p_business_id: negocioId }),
        ]);
        if (programas.error || imagenes.error) throw new Error("Consulta fallida");
        const p = fila(programas.data), i = fila(imagenes.data);
        const datos: Datos = {
          indicadores: [
            { nombre: "Programas activos", usado: entero(p.programas_activos), limite: entero(p.max_programas_activos) },
            { nombre: "Borradores simultáneos", usado: entero(p.borradores), limite: entero(p.max_borradores) },
            { nombre: "Creaciones del mes", usado: entero(p.creaciones_mes), limite: entero(p.max_creaciones_mensuales) },
            { nombre: "Imágenes almacenadas", usado: entero(i.imagenes_almacenadas), limite: entero(i.max_imagenes) },
          ],
          bytes: entero(i.bytes_utilizados), maxBytes: entero(i.max_bytes_por_imagen),
        };
        if (datos.indicadores.some(x => x.limite === 0) || datos.maxBytes === 0) throw new Error("Límites inválidos");
        const final = await supabase.auth.getUser();
        if (final.error || final.data.user?.id !== usuarioId) throw new Error("Sesión inválida");
        if (vigente) setResultado({ clave, datos });
      } catch {
        if (vigente) setResultado({ clave, datos: null });
      }
    }
    void consultar();
    return () => { vigente = false; subscription.unsubscribe(); };
  }, [negocioId, usuarioId, revision, clave]);
  const actual = resultado?.clave === clave ? resultado : null;
  const datos = actual?.datos;
  return (
    <section className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold">Mi capacidad</h2><p className="text-sm text-slate-400">Consumo y límites de tu membresía vigente.</p></div>
        <button type="button" disabled={!actual} onClick={() => setRevision(n => n + 1)} className="rounded-lg border border-teal-500 px-4 py-2 text-sm text-teal-300 disabled:opacity-50">Actualizar</button>
      </div>
      {!actual ? <p role="status">Consultando capacidad…</p> : !datos ? <p role="alert" className="text-amber-300">No se pudo verificar tu capacidad. Actualiza o vuelve a iniciar sesión.</p> : <>
        <div className="grid gap-3 sm:grid-cols-2">
          {datos.indicadores.map(x => {
            const porcentaje = Math.round(x.usado / x.limite * 100);
            const color = porcentaje >= 80 ? "bg-red-500" : porcentaje >= 60 ? "bg-amber-400" : "bg-teal-500";
            return <article key={x.nombre} className="space-y-3 rounded-xl border border-slate-700 bg-slate-800 p-4">
              <h3 className="font-semibold">{x.nombre}</h3>
              <p className="text-2xl font-bold">{x.usado} <span className="text-sm font-normal text-slate-400">/ {x.limite}</span></p>
              <div role="progressbar" aria-label={x.nombre} aria-valuemin={0} aria-valuemax={x.limite} aria-valuenow={Math.min(x.usado, x.limite)} aria-valuetext={`${x.usado} de ${x.limite}`} className="h-2 overflow-hidden rounded-full bg-slate-700"><div className={`h-full ${color}`} style={{ width: `${Math.min(100, porcentaje)}%` }} /></div>
              <p className="text-sm text-slate-300">{Math.max(0, x.limite - x.usado)} disponibles · {porcentaje}% utilizado</p>
              {x.usado >= x.limite && <p className="text-sm text-red-300">Límite alcanzado</p>}
            </article>;
          })}
        </div>
        <div className="rounded-xl border border-slate-700 p-4 text-sm text-slate-300">
          <p>Almacenamiento utilizado: {(datos.bytes / 1048576).toFixed(2)} MB</p>
          <p>Máximo por imagen: {(datos.maxBytes / 1048576).toFixed(2)} MB</p>
          <p className="mt-2 text-slate-400">Las creaciones se contabilizan por mes según la zona horaria del negocio. Eliminar un borrador no recupera una creación mensual.</p>
        </div>
      </>}
    </section>
  );
}
