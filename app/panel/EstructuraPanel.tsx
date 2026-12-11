"use client";

import { useState, type ReactNode } from "react";
import CabeceraPanel, { type IdiomaPanel } from "./CabeceraPanel";

export default function EstructuraPanel({ children }: { children: ReactNode }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [idioma, setIdioma] = useState<IdiomaPanel>("ES");
  const [oscuro, setOscuro] = useState(true);
  const [panel, setPanel] = useState<"perfil" | "notificaciones" | null>(null);
  return (
    <div className="fidelizapro-panel" style={{ minHeight: "100dvh", background: oscuro ? "#111827" : "#F3F4F6", color: oscuro ? "#F9FAFB" : "#111827" }}>
      <CabeceraPanel menuAbierto={menuAbierto} alternarMenu={() => { setMenuAbierto(v => !v); setPanel(null); }} idioma={idioma} cambiarIdioma={setIdioma} oscuro={oscuro} alternarTema={() => setOscuro(v => !v)} abrirNotificaciones={() => { setMenuAbierto(false); setPanel(v => v === "notificaciones" ? null : "notificaciones"); }} abrirPerfil={() => { setMenuAbierto(false); setPanel(v => v === "perfil" ? null : "perfil"); }} />
      <div id="fp-avisos" />
      {menuAbierto && <section aria-label="Menú principal" style={{ padding: 16, borderBottom: "1px solid #64748B" }}><strong>Menú principal</strong><p>La navegación se incorporará en el siguiente paso.</p><button type="button" onClick={() => setMenuAbierto(false)}>Cerrar</button></section>}
      {panel && <section aria-label={panel === "perfil" ? "Perfil" : "Notificaciones"} style={{ padding: 16, borderBottom: "1px solid #64748B" }}><strong>{panel === "perfil" ? "Perfil" : "Notificaciones"}</strong><p>Sección pendiente de conexión.</p><button type="button" onClick={() => setPanel(null)}>Cerrar</button></section>}
      {children}
    </div>
  );
}
