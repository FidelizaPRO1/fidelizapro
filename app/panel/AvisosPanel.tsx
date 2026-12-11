"use client";

import { useEffect, useState } from "react";
import { Info, Megaphone, Wrench, AlertTriangle, X } from "lucide-react";

export type AvisoPanel = {
  id: string;
  mensaje: string;
  tipo: "informacion" | "novedad" | "mantenimiento" | "problema";
  duracion: 5 | 10 | null;
};

const estilos = {
  informacion: { fondo: "#1D4ED8", Icono: Info },
  novedad: { fondo: "#0F766E", Icono: Megaphone },
  mantenimiento: { fondo: "#92400E", Icono: Wrench },
  problema: { fondo: "#B91C1C", Icono: AlertTriangle },
};

function AvisoIndividual({ aviso, usuarioId }: { aviso: AvisoPanel; usuarioId: string }) {
  const [visible, setVisible] = useState(false);
  const clave = `fp-aviso-oculto:${encodeURIComponent(usuarioId)}:${encodeURIComponent(aviso.id)}`;
  useEffect(() => {
    try { if (localStorage.getItem(clave) === "1") return; } catch { /* almacenamiento no disponible */ }
    setVisible(true);
  }, [clave]);

  useEffect(() => {
    if (!visible || aviso.duracion === null) return;
    const timer = window.setTimeout(() => {
      setVisible(false);
      try { localStorage.setItem(clave, "1"); } catch { /* cierre local */ }
    }, aviso.duracion * 1000);
    return () => window.clearTimeout(timer);
  }, [visible, aviso.duracion, clave]);

  if (!visible) return null;
  const { fondo, Icono } = estilos[aviso.tipo];
  return (
    <section aria-label="Avisos y novedades" style={{ background: fondo, color: "#FFFFFF", display: "flex", alignItems: "center", gap: 10, padding: "4px 12px", fontSize: 13, lineHeight: 1.5 }}>
      <Icono size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span role="status" style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{aviso.mensaje}</span>
      <button type="button" aria-label="Ocultar aviso" onClick={() => {
        setVisible(false);
        try { localStorage.setItem(clave, "1"); } catch { /* cierre local */ }
      }} style={{ background: "transparent", border: 0, color: "inherit", cursor: "pointer", minWidth: 44, minHeight: 44, display: "grid", placeItems: "center" }}><X size={18} aria-hidden="true" /></button>
    </section>
  );
}

// Recibe únicamente avisos vigentes y autorizados por el servidor cuando se conecte el panel maestro.
// Sin aviso real, no ocupa espacio ni muestra mensajes de ejemplo.
export default function AvisosPanel({ aviso = null, usuarioId = "" }: { aviso?: AvisoPanel | null; usuarioId?: string }) {
  if (!aviso || !usuarioId || !aviso.id || !aviso.mensaje.trim()) return null;
  return <AvisoIndividual key={`${usuarioId}:${aviso.id}`} aviso={aviso} usuarioId={usuarioId} />;
}
