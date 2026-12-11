"use client";

import { useState, type ReactNode } from "react";
import CabeceraPanel, { type IdiomaPanel } from "./CabeceraPanel";
import MenuLateralPanel from "./MenuLateralPanel";
import AvisosPanel from "./AvisosPanel";
import Link from "next/link";
import { Home, Users, Plus, Gift, Store } from "lucide-react";

export default function EstructuraPanel({ children }: { children: ReactNode }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [idioma, setIdioma] = useState<IdiomaPanel>("ES");
  const [oscuro, setOscuro] = useState(true);
  const [panel, setPanel] = useState<"perfil" | "notificaciones" | null>(null);
  return (
    <div className="fidelizapro-panel" style={{ minHeight: "100dvh", background: oscuro ? "#111827" : "#F3F4F6", color: oscuro ? "#F9FAFB" : "#111827" }}>
      <CabeceraPanel menuAbierto={menuAbierto} alternarMenu={() => { setMenuAbierto(v => !v); setPanel(null); }} idioma={idioma} cambiarIdioma={setIdioma} oscuro={oscuro} alternarTema={() => setOscuro(v => !v)} abrirNotificaciones={() => { setMenuAbierto(false); setPanel(v => v === "notificaciones" ? null : "notificaciones"); }} abrirPerfil={() => { setMenuAbierto(false); setPanel(v => v === "perfil" ? null : "perfil"); }} />
      <div id="fp-avisos"><AvisosPanel /></div>

      {panel && <section aria-label={panel === "perfil" ? "Perfil" : "Notificaciones"} style={{ padding: 16, borderBottom: "1px solid #64748B" }}><strong>{panel === "perfil" ? "Perfil" : "Notificaciones"}</strong><p>Sección pendiente de conexión.</p><button type="button" onClick={() => setPanel(null)}>Cerrar</button></section>}
      <div className="fp-contenido-panel">
        {menuAbierto && <>
          <button className="fp-fondo-menu" type="button" aria-label="Cerrar menú lateral" onClick={() => setMenuAbierto(false)} />
          <div className="fp-contenedor-menu"><MenuLateralPanel oscuro={oscuro} cerrar={() => setMenuAbierto(false)} /></div>
        </>}
        <div className="fp-pagina-panel">{children}</div>
      </div>
      <nav className="fp-barra-movil" aria-label="Navegación inferior" data-tema={oscuro ? "oscuro" : "claro"}>
        <Link href="/panel" onClick={() => { setMenuAbierto(false); setPanel(null); }}><Home size={21}/><span>Inicio</span></Link>
        <button type="button" disabled title="Pendiente de conexión"><Users size={21}/><span>Clientes</span></button>
        <button type="button" className="fp-mas" aria-label={menuAbierto ? "Cerrar menú principal" : "Abrir menú principal"} aria-expanded={menuAbierto} onClick={() => { setMenuAbierto(v => !v); setPanel(null); }}><Plus size={28}/></button>
        <button type="button" disabled title="Pendiente de conexión"><Gift size={21}/><span>Fidelización</span></button>
        <button type="button" disabled title="Pendiente de conexión"><Store size={21}/><span>Mi negocio</span></button>
      </nav>
      <style jsx>{`
        .fp-contenido-panel { display:flex; position:relative; align-items:stretch; min-height:calc(100dvh - 64px); }
        .fp-contenedor-menu { flex-shrink:0; }
        .fp-contenedor-menu :global(.fp-lateral) { height:100%; }
        .fp-pagina-panel { flex:1; min-width:0; }
        .fp-fondo-menu { display:none; }
        .fp-barra-movil { display:none; }
        @media(max-width:767px) {
          .fp-pagina-panel { padding-bottom:calc(76px + env(safe-area-inset-bottom, 0px)); }
          .fp-barra-movil { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); align-items:center; position:fixed; bottom:0; left:0; right:0; z-index:1003; padding:8px 4px calc(8px + env(safe-area-inset-bottom, 0px)); background:#1F2937; color:#F9FAFB; border-top:1px solid #374151; }
          .fp-barra-movil[data-tema=claro] { background:#fff; color:#111827; border-color:#E5E7EB; }
          .fp-barra-movil button,.fp-barra-movil :global(a) { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; min-width:0; min-height:44px; font:inherit; font-size:10px; color:inherit; background:none; border:0; text-decoration:none; padding:2px; }
          .fp-barra-movil button:disabled { opacity:.55; }
          .fp-barra-movil .fp-mas { justify-self:center; width:46px; height:46px; border-radius:50%; background:#14B8A6; color:#fff; cursor:pointer; }
          .fp-barra-movil button:focus-visible,.fp-barra-movil :global(a:focus-visible) { outline:2px solid #14B8A6; outline-offset:2px; }
          .fp-contenedor-menu { padding-bottom:calc(76px + env(safe-area-inset-bottom, 0px)); box-sizing:border-box; }
          .fp-contenedor-menu { position:fixed; top:0; bottom:0; left:0; z-index:1002; overflow:auto; }
          .fp-fondo-menu { display:block; position:fixed; inset:0; z-index:1001; background:rgba(0,0,0,.55); border:0; }
        }
      `}</style>
    </div>
  );
}
