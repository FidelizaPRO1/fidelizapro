"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createClient } from "@/lib/supabase/client";
import { comprimirImagenRecompensa } from "./ImagenesRecompensa";
import { rutaImagenValida } from "./SolicitudesPrograma";

type Imagen = { ruta_imagen: string; fecha_creacion: string; bytes: number; programas_vinculados: number; recompensas_vinculadas: number; url?: string };
type Props = { negocioId: string; usuarioId: string; onSeleccionar?: (ruta: string) => void; rutaEnEdicion?: string | null; eliminacionHabilitada?: boolean; bloqueado?: boolean };
const boton: CSSProperties = { padding: "10px 14px", border: "1px solid #64748b", borderRadius: 9, background: "transparent", color: "inherit", cursor: "pointer" };
const tarjeta: CSSProperties = { border: "1px solid #64748b", borderRadius: 12, padding: 14, minWidth: 0 };

export default function BibliotecaImagenes({ negocioId, usuarioId, onSeleccionar, rutaEnEdicion, eliminacionHabilitada = false, bloqueado = false }: Props) {
  const [supabase] = useState(() => createClient());
  const [capacidad, setCapacidad] = useState<{ limite: number; usadas: number; maxBytes: number } | null>(null);
  const limite = capacidad?.limite ?? null;
  const [imagenes, setImagenes] = useState<Imagen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [valido, setValido] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState("all");
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const operando = useRef(false);
  const secuencia = useRef(0);
  const invalidada = useRef(false);
  const verificar = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();
    if (invalidada.current || error || data.user?.id !== usuarioId) throw new Error("Sesión no válida. Actualiza la página.");
  }, [supabase, usuarioId]);
  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true); setValido(false); setCapacidad(null);
    try {
      await verificar();
      const [{ data, error }, capacidadRpc] = await Promise.all([
        supabase.rpc("consultar_mis_imagenes_fidelizacion", { p_business_id: negocioId }),
        supabase.rpc("consultar_capacidad_imagenes_fidelizacion", { p_business_id: negocioId }),
      ]);
      const c = Array.isArray(capacidadRpc.data) && capacidadRpc.data.length === 1 ? capacidadRpc.data[0] : null;
      const [max, usadas, maxBytes] = [c?.max_imagenes, c?.imagenes_almacenadas, c?.max_bytes_por_imagen].map(Number);
      if (capacidadRpc.error || !c || ![max, usadas, maxBytes].every(Number.isSafeInteger) || max <= 0 || usadas < 0 || maxBytes <= 0) throw new Error("No se pudo verificar la capacidad de la membresía.");
      if (error || !Array.isArray(data)) throw new Error("No se pudo consultar la biblioteca.");
      const filas = data.map((x): Imagen => {
        if (!rutaImagenValida(x.ruta_imagen, negocioId)) throw new Error("Ruta de imagen inválida.");
        const numeros = [x.bytes, x.programas_vinculados, x.recompensas_vinculadas].map(Number);
        if (numeros.some(n => !Number.isSafeInteger(n) || n < 0)) throw new Error("Datos de imagen inválidos.");
        return { ruta_imagen: x.ruta_imagen, fecha_creacion: x.fecha_creacion, bytes: numeros[0], programas_vinculados: numeros[1], recompensas_vinculadas: numeros[2] };
      });
      const vistas = await Promise.all(filas.map(async x => {
        const { data } = await supabase.storage.from("reward-images").createSignedUrl(x.ruta_imagen, 300);
        return { ...x, url: data?.signedUrl };
      }));
      await verificar();
      if (turno === secuencia.current) { setImagenes(vistas); setCapacidad({ limite: max, usadas, maxBytes }); setValido(true); }
    } catch (e) {
      if (turno === secuencia.current) { setImagenes([]); setError(e instanceof Error ? e.message : "No se pudo cargar la biblioteca."); }
    } finally { if (turno === secuencia.current) setCargando(false); }
  }, [negocioId, supabase, verificar]);
  useEffect(() => {
    void cargar();
    const intervalo = window.setInterval(() => { if (!operando.current) void cargar(); }, 240000);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_OUT" || (sesion?.user.id && sesion.user.id !== usuarioId)) {
        invalidada.current = true; ++secuencia.current; setImagenes([]); setCapacidad(null); setValido(false); setError("La sesión cambió. Actualiza la página.");
      }
    });
    return () => { ++secuencia.current; window.clearInterval(intervalo); subscription.unsubscribe(); };
  }, [cargar, supabase, usuarioId]);
  const protegido = (x: Imagen) => x.programas_vinculados + x.recompensas_vinculadas > 0 || x.ruta_imagen === rutaEnEdicion;
  const disponible = valido && !cargando && !ocupado && !bloqueado;
  const puedeCargar = disponible && capacidad !== null && capacidad.usadas < capacidad.limite;
  async function operar(accion: () => Promise<void>) {
    if (operando.current || !disponible) return;
    operando.current = true; setOcupado(true); setError(""); setMensaje("");
    try { await verificar(); await accion(); }
    catch (e) { setError(e instanceof Error ? e.message : "Operación no confirmada."); }
    finally { await cargar(); operando.current = false; setOcupado(false); }
  }
  async function subir(archivo: File) {
    if (!puedeCargar) return;
    await operar(async () => {
      const blob = await comprimirImagenRecompensa(archivo);
      if (!capacidad || blob.size > capacidad.maxBytes) throw new Error("La imagen supera el límite de la membresía.");
      await verificar();
      const ruta = `${negocioId}/${crypto.randomUUID()}.webp`;
      if (!rutaImagenValida(ruta, negocioId)) throw new Error("Ruta inválida.");
      const { error } = await supabase.storage.from("reward-images").upload(ruta, blob, { contentType: "image/webp", upsert: false });
      if (error) throw new Error("No se confirmó la carga. Revisa la capacidad y actualiza la biblioteca.");
      await verificar(); setMensaje("Imagen cargada correctamente.");
    });
  }
  async function eliminar(ruta: string) {
    const imagen = imagenes.find(x => x.ruta_imagen === ruta);
    if (!eliminacionHabilitada || !imagen || protegido(imagen)) return;
    setConfirmar(null);
    await operar(async () => {
      const respuesta = await fetch("/api/fidelizacion/imagenes/eliminar", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId: negocioId, imagePath: ruta }) });
      const resultado = await respuesta.json();
      if (!respuesta.ok || resultado.success !== true || resultado.status !== "completed") throw new Error("Eliminación no confirmada. Actualiza y reintenta si la imagen sigue disponible.");
      await verificar(); setMensaje("Eliminación confirmada.");
    });
  }
  const visibles = imagenes.filter(x => x.ruta_imagen.split("/")[1].toLowerCase().includes(buscar.toLowerCase()) && (filtro === "all" || (filtro === "used" ? protegido(x) : !protegido(x))));
  return <section aria-label="Mis imágenes" aria-busy={cargando || ocupado} style={{...tarjeta, display: "grid", gap: 14}}>
    <h2 style={{margin: 0}}>Mis imágenes</h2>
    <p style={{margin: 0}}>Administra y reutiliza las imágenes de tus recompensas.</p>
    <div style={tarjeta}>
      <strong>{valido ? capacidad?.usadas ?? "—" : "—"} / {limite ?? "—"} imágenes</strong>
      {limite !== null && limite > 0 && valido && <><progress style={{width: "100%", accentColor: "#14B8A6"}} value={Math.min(capacidad?.usadas ?? 0, limite)} max={limite}/><p>{Math.max(0, limite-(capacidad?.usadas ?? 0))} disponibles</p></>}
      <small>Máximo 1 MB por imagen almacenada · JPG, PNG y WebP</small>
      {limite === null && <p>Capacidad pendiente de verificación.</p>}
    </div>
    <label>Cargar nueva imagen <input type="file" accept="image/jpeg,image/png,image/webp" disabled={!puedeCargar} onChange={e => { const archivo = e.target.files?.[0]; e.target.value = ""; if (archivo) void subir(archivo); }}/></label>
    <input aria-label="Buscar imagen por nombre de archivo" placeholder="Buscar imagen..." value={buscar} onChange={e => setBuscar(e.target.value)} style={boton}/>
    <div style={{display: "flex", flexWrap: "wrap", gap: 8}}>{[["all","Todas"],["used","En uso"],["free","Disponibles"]].map(([v,t]) => <button type="button" key={v} aria-pressed={filtro===v} style={{...boton, borderColor: filtro===v ? "#14B8A6" : "#64748b"}} onClick={() => setFiltro(v)}>{t}</button>)}<button type="button" style={boton} disabled={ocupado || cargando} onClick={() => {setError(""); void cargar();}}>Actualizar</button></div>
    {error && <p role="alert">{error}</p>}{mensaje && <p role="status">{mensaje}</p>}
    {cargando && <p>Cargando imágenes…</p>}
    {valido && visibles.length === 0 && <p>No hay imágenes que coincidan.</p>}
    <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,180px),1fr))", gap: 12}}>{visibles.map(x => <article key={x.ruta_imagen} style={{...tarjeta, display: "grid", gap: 8}}>
      {x.url ? <img src={x.url} alt="Imagen de recompensa" style={{width:"100%", height:120, objectFit:"contain", borderRadius:8}}/> : <p>Vista no disponible</p>}
      <strong style={{overflowWrap:"anywhere"}}>{x.ruta_imagen.split("/")[1]}</strong><small>{(x.bytes/1024).toFixed(1)} KB</small>
      <small>{protegido(x) ? `Protegida · ${x.programas_vinculados+x.recompensas_vinculadas} referencias${x.ruta_imagen===rutaEnEdicion ? " · En edición" : ""}` : "Sin referencias"}</small>
      <button type="button" style={boton} disabled={!disponible || !onSeleccionar} onClick={() => { if (disponible) onSeleccionar?.(x.ruta_imagen); }}>Reutilizar</button>
      <button type="button" style={boton} disabled={!disponible || !eliminacionHabilitada || protegido(x)} onClick={() => setConfirmar(x.ruta_imagen)}>{protegido(x) ? "Protegida" : "Eliminar"}</button>
      {confirmar===x.ruta_imagen && <div role="group" aria-label="Confirmar eliminación"><p>La eliminación será permanente. ¿Deseas continuar?</p><button type="button" style={boton} onClick={() => setConfirmar(null)}>Cancelar</button><button type="button" style={boton} disabled={!disponible || protegido(x) || !eliminacionHabilitada} onClick={() => void eliminar(x.ruta_imagen)}>Confirmar eliminación</button></div>}
    </article>)}</div>
    {!eliminacionHabilitada && <small>Eliminación temporalmente deshabilitada.</small>}
  </section>;
}
