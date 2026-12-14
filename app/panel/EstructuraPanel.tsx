"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import CabeceraPanel from "./CabeceraPanel";
import MenuLateralPanel from "./MenuLateralPanel";
import AvisosPanel from "./AvisosPanel";
import { CLAVE_IDIOMA, CLAVE_TEMA, esIdiomaPanel, traducir, type IdiomaPanel } from "./IdiomasPanel";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, Plus, Gift, Store, ArrowLeft } from "lucide-react";

const VOLVER_INICIO: Record<string, string> = {
  ES: "Volver al inicio", EN: "Back to home", PT: "Voltar ao início",
  FR: "Retour à l’accueil", IT: "Torna alla home",
};

const ContextoIdioma = createContext<IdiomaPanel>("ES");
export function useIdiomaPanel() { return useContext(ContextoIdioma); }

export default function EstructuraPanel({ children }: { children: ReactNode }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [idioma, setIdioma] = useState<IdiomaPanel>("ES");
  const [oscuro, setOscuro] = useState(true);
  const [panel, setPanel] = useState<"perfil" | "notificaciones" | null>(null);
  const ruta = usePathname() || "/panel";
  const t = (clave: string) => traducir(idioma, clave);
  const activo = (base: string) => ruta === base || (base !== "/panel" && ruta.startsWith(base + "/"));
  useEffect(() => {
    try {
      const guardado = localStorage.getItem(CLAVE_IDIOMA);
      if (esIdiomaPanel(guardado)) setIdioma(guardado);
      const tema = localStorage.getItem(CLAVE_TEMA);
      if (tema === "claro" || tema === "oscuro") setOscuro(tema === "oscuro");
    } catch { /* preferencias locales no disponibles */ }
  }, []);
  function cambiarIdioma(nuevo: IdiomaPanel) {
    setIdioma(nuevo);
    try { localStorage.setItem(CLAVE_IDIOMA, nuevo); } catch { /* preferencia de sesión */ }
  }
  function alternarTema() {
    const nuevo = !oscuro;
    setOscuro(nuevo);
    try { localStorage.setItem(CLAVE_TEMA, nuevo ? "oscuro" : "claro"); } catch { /* preferencia de sesión */ }
  }
  const [destinoMenu, setDestinoMenu] = useState<string | null>(null);
  const temporizadorMenu = useRef<number | null>(null);
  function cancelarCierreMenu() {
    if (temporizadorMenu.current !== null) {
      window.clearTimeout(temporizadorMenu.current);
      temporizadorMenu.current = null;
    }
    setDestinoMenu(null);
  }
  function cerrarMenu() { cancelarCierreMenu(); setMenuAbierto(false); }
  function navegarMenu(destino: string) {
    cancelarCierreMenu();
    setPanel(null);
    if (menuAbierto && window.matchMedia("(max-width: 767px)").matches) {
      setDestinoMenu(destino);
    }
  }
  useEffect(() => {
    if (!menuAbierto || destinoMenu === null || ruta.replace(/\/+$/, "") !== destinoMenu) return;
    temporizadorMenu.current = window.setTimeout(() => {
      temporizadorMenu.current = null;
      setDestinoMenu(null);
      if (window.matchMedia("(max-width: 767px)").matches) setMenuAbierto(false);
    }, 200);
    return () => {
      if (temporizadorMenu.current !== null) window.clearTimeout(temporizadorMenu.current);
      temporizadorMenu.current = null;
    };
  }, [menuAbierto, destinoMenu, ruta]);
  function alternarMenu() { cancelarCierreMenu(); setMenuAbierto(v => !v); setPanel(null); }
  return (
    <ContextoIdioma.Provider value={idioma}>
    <div className="fidelizapro-panel" data-tema={oscuro ? "oscuro" : "claro"} lang={idioma.toLowerCase()} style={{ minHeight: "100dvh", background: oscuro ? "#111827" : "#F3F4F6", color: oscuro ? "#F9FAFB" : "#111827" }}>
      <CabeceraPanel menuAbierto={menuAbierto} alternarMenu={alternarMenu} idioma={idioma} cambiarIdioma={cambiarIdioma} oscuro={oscuro} alternarTema={alternarTema} abrirNotificaciones={() => { cerrarMenu(); setPanel(v => v === "notificaciones" ? null : "notificaciones"); }} abrirPerfil={() => { cerrarMenu(); setPanel(v => v === "perfil" ? null : "perfil"); }} />
      <div id="fp-avisos"><AvisosPanel /></div>
      {panel && <section aria-label={t(panel)} style={{ padding: 16, borderBottom: "1px solid #64748B" }}><strong>{t(panel)}</strong><p>{t("seccionPendiente")}</p><button type="button" onClick={() => setPanel(null)}>{t("cerrar")}</button></section>}
      <div className="fp-contenido-panel">
        {menuAbierto && <>
          <button className="fp-fondo-menu" type="button" aria-label={t("cerrarMenu")} onClick={cerrarMenu} />
          <div className="fp-contenedor-menu"><MenuLateralPanel idioma={idioma} oscuro={oscuro} cerrar={cerrarMenu} navegar={navegarMenu} /></div>
        </>}
        <div className="fp-pagina-panel">
          {ruta !== "/panel" && ruta !== "/panel/" && (
            <div style={{ padding: "12px 16px 0" }}>
              <Link href="/panel" onClick={() => navegarMenu("/panel")}
                style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, padding: "8px 14px", boxSizing: "border-box", border: "1px solid var(--fp-border)", borderRadius: 10, background: "var(--fp-surface)", color: oscuro ? "#60A5FA" : "#2563EB", fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
                <ArrowLeft size={18} aria-hidden="true" />
                {VOLVER_INICIO[idioma] ?? VOLVER_INICIO.ES}
              </Link>
            </div>
          )}
          {children}
        </div>
      </div>
      <nav className="fp-barra-movil" aria-label={t("navegacionInferior")} data-tema={oscuro ? "oscuro" : "claro"}>
        <Link href="/panel" className={activo("/panel") ? "fp-activo" : ""} aria-current={activo("/panel") ? "page" : undefined} onClick={() => navegarMenu("/panel")}><Home size={21}/><span>{t("inicio")}</span></Link>
        <Link href="/panel/clientes" className={activo("/panel/clientes") ? "fp-activo" : ""} aria-current={activo("/panel/clientes") ? "page" : undefined} onClick={() => navegarMenu("/panel/clientes")}><Users size={21}/><span>{t("clientes")}</span></Link>
        <button type="button" className="fp-mas" aria-label={t(menuAbierto ? "cerrarMenu" : "abrirMenu")} aria-expanded={menuAbierto} onClick={alternarMenu}><Plus size={28}/></button>
        <Link href="/panel/fidelizacion" className={activo("/panel/fidelizacion") ? "fp-activo" : ""} aria-current={activo("/panel/fidelizacion") ? "page" : undefined} onClick={() => navegarMenu("/panel/fidelizacion")}><Gift size={21}/><span>{t("fidelizacion")}</span></Link>
        <Link href="/panel/mi-negocio" className={activo("/panel/mi-negocio") ? "fp-activo" : ""} aria-current={activo("/panel/mi-negocio") ? "page" : undefined} onClick={() => navegarMenu("/panel/mi-negocio")}><Store size={21}/><span>{t("miNegocio")}</span></Link>
      </nav>
      <style jsx>{`
        .fidelizapro-panel {
          --fp-surface: #0F172A;
          --fp-surface-alt: #1E293B;
          --fp-field: #111827;
          --fp-border: #334155;
          --fp-text: #F8FAFC;
          --fp-muted: #94A3B8;
          --fp-background: #111827;
          color-scheme: dark;
        }
        .fidelizapro-panel[data-tema=claro] {
          --fp-surface: #FFFFFF;
          --fp-surface-alt: #F1F5F9;
          --fp-field: #FFFFFF;
          --fp-border: #CBD5E1;
          --fp-text: #111827;
          --fp-muted: #475569;
          --fp-background: #F3F4F6;
          color-scheme: light;
        }
        .fp-contenido-panel { display:flex; position:relative; align-items:stretch; min-height:calc(100dvh - 64px); }
        .fp-contenedor-menu { flex-shrink:0; }
        .fp-contenedor-menu :global(.fp-lateral) { height:100%; }
        .fp-pagina-panel { flex:1; min-width:0; }
        .fp-fondo-menu,.fp-barra-movil { display:none; }
        @media(max-width:767px) {
          .fp-pagina-panel { padding-bottom:calc(76px + env(safe-area-inset-bottom, 0px)); }
          .fp-barra-movil { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); align-items:center; position:fixed; bottom:0; left:0; right:0; z-index:1003; padding:8px 4px calc(8px + env(safe-area-inset-bottom, 0px)); background:#1F2937; color:#F9FAFB; border-top:1px solid #374151; }
          .fp-barra-movil[data-tema=claro] { background:#fff; color:#111827; border-color:#E5E7EB; }
          .fp-barra-movil button,.fp-barra-movil :global(a) { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; min-width:0; min-height:44px; font:inherit; font-size:10px; color:inherit; background:none; border:0; text-decoration:none; padding:2px; border-radius:8px; overflow-wrap:anywhere; text-align:center; }
          .fp-barra-movil button:disabled { opacity:.55; }
          .fp-barra-movil .fp-activo,.fp-barra-movil :global(.fp-activo) { background:#2563EB; color:white; opacity:1; }
          .fp-barra-movil .fp-mas { justify-self:center; width:46px; height:46px; border-radius:50%; background:#14B8A6; color:#fff; cursor:pointer; }
          .fp-barra-movil button:focus-visible,.fp-barra-movil :global(a:focus-visible) { outline:2px solid #14B8A6; outline-offset:2px; }
          .fp-contenedor-menu { position:fixed; top:0; bottom:calc(76px + env(safe-area-inset-bottom, 0px)); left:0; z-index:1002; overflow:hidden; box-sizing:border-box; }
          .fp-fondo-menu { display:block; position:fixed; inset:0; z-index:1001; background:rgba(0,0,0,.55); border:0; }
        }
      `}</style>
    </div>
    </ContextoIdioma.Provider>
  );
}
