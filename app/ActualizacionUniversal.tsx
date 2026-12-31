"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { RefreshCw, X } from "lucide-react";

const VALIDA = (v: unknown): v is string =>
  typeof v === "string" && /^[A-Za-z0-9._-]{1,253}$/.test(v);

const TEXTOS = {
  ES: { titulo:"Nueva versión disponible", mensaje:"FidelizaPRO tiene nuevas mejoras.", actualizar:"Actualizar ahora", cerrar:"Más tarde", confirmar:"Guarda tus cambios antes de actualizar. ¿Deseas continuar?" },
  EN: { titulo:"New version available", mensaje:"FidelizaPRO has new improvements.", actualizar:"Update now", cerrar:"Later", confirmar:"Save your changes before updating. Continue?" },
  PT: { titulo:"Nova versão disponível", mensaje:"FidelizaPRO tem novas melhorias.", actualizar:"Atualizar agora", cerrar:"Mais tarde", confirmar:"Salve suas alterações antes de atualizar. Continuar?" },
  FR: { titulo:"Nouvelle version disponible", mensaje:"FidelizaPRO propose des améliorations.", actualizar:"Actualiser", cerrar:"Plus tard", confirmar:"Enregistrez vos modifications avant de continuer. Actualiser ?" },
  IT: { titulo:"Nuova versione disponibile", mensaje:"FidelizaPRO ha nuovi miglioramenti.", actualizar:"Aggiorna ora", cerrar:"Più tardi", confirmar:"Salva le modifiche prima di aggiornare. Continuare?" },
} as const;

type Idioma = keyof typeof TEXTOS;
const ES_PERSONAL = /^\/negocio\/[^/]+\/cliente\/?$/i;
const AUTO_RUTA = /^(?:\/|\/panel\/?|\/maestro\/?)$/;
const EDITABLE = "input:not([type=hidden]),textarea,select,[contenteditable=true]";
const OCUPADO = "form,dialog[open],[role=dialog][aria-modal=true],[aria-busy=true], [data-fp-bloquear-actualizacion=true]";

function idiomaRuta(ruta: string): Idioma {
  const clave = ruta.startsWith("/maestro") ? "fp-maestro-idioma" :
    ruta.startsWith("/panel") ? "fp-idioma-panel" : "fp-idioma-cliente";
  try {
    const valor = (localStorage.getItem(clave) || document.documentElement.lang || "ES").toUpperCase().split("-")[0];
    return Object.prototype.hasOwnProperty.call(TEXTOS, valor) ? valor as Idioma : "ES";
  } catch { return "ES"; }
}

function urlProtegida(url: URL): boolean {
  if (url.hash) return true;
  if (/(?:^|\/)(?:auth|activar|activacion|registro|register|recuperar|reset|recovery|revision|security|seguridad)(?:\/|$)/i.test(url.pathname)) return true;
  return Array.from(url.searchParams.keys()).some(k =>
    /token|secret|password|code|clave|pin|invite|invitacion|recovery|access|refresh|session|state|otp/i.test(k)
  );
}

function actualizar(version: string, automatico: boolean) {
  if (!VALIDA(version) || document.visibilityState !== "visible") return;
  const url = new URL(window.location.href);
  if (urlProtegida(url)) return;
  if (url.searchParams.get("fpv") === version) {
    // Un solo intento automático por versión en esta URL.
    if (!automatico) window.location.reload();
    return;
  }
  url.searchParams.set("fpv", version);
  // Conserva ruta, parámetros no sensibles y cookies de sesión.
  window.location.replace(url.href);
}

export default function ActualizacionUniversal({ version }: { version: string | null }) {
  const ruta = usePathname() || "/";
  const personal = ES_PERSONAL.test(ruta);
  const [nueva, setNueva] = useState<string | null>(null);
  const [omitida, setOmitida] = useState<string | null>(null);
  const [idioma, setIdioma] = useState<Idioma>("ES");
  const [permitido, setPermitido] = useState(false);
  const primeraCarga = useRef(true);
  const huboEdicion = useRef(false);

  useEffect(() => {
    // El portal personal conserva su actualización ya aprobada. Esta capa
    // actúa como respaldo solamente cuando su interfaz conectada está visible
    // y no tiene su propio aviso. No interviene en PIN o invitaciones.
    function revisarPantalla() {
      const url = new URL(window.location.href);
      const bloqueada = urlProtegida(url);
      const yaTieneAviso = personal && Boolean(document.querySelector(".fpc-update-notice"));
      const conectado = !personal || Boolean(document.querySelector(".fc-main"));
      setPermitido(!bloqueada && conectado && !yaTieneAviso);
      setIdioma(idiomaRuta(ruta));
    }
    revisarPantalla();
    const observador = personal ? new MutationObserver(revisarPantalla) : null;
    observador?.observe(document.body, { childList:true, subtree:true });
    window.addEventListener("focus", revisarPantalla);
    window.addEventListener("popstate", revisarPantalla);
    window.addEventListener("hashchange", revisarPantalla);
    document.addEventListener("visibilitychange", revisarPantalla);
    const idiomaTimer = window.setInterval(revisarPantalla, 5000);
    return () => {
      observador?.disconnect();
      window.clearInterval(idiomaTimer);
      window.removeEventListener("focus", revisarPantalla);
      window.removeEventListener("popstate", revisarPantalla);
      window.removeEventListener("hashchange", revisarPantalla);
      document.removeEventListener("visibilitychange", revisarPantalla);
    };
  }, [ruta, personal]);

  useEffect(() => {
    if (!VALIDA(version)) return;
    let vivo = true;
    let consulta: AbortController | null = null;
    let automatico = primeraCarga.current && AUTO_RUTA.test(ruta);
    primeraCarga.current = false;
    huboEdicion.current = false;
    const cancelarAuto = () => { automatico = false; };
    const editar = () => { automatico = false; huboEdicion.current = true; };

    async function verificar() {
      if (!vivo || consulta || document.visibilityState !== "visible" ||
          !navigator.onLine || urlProtegida(new URL(window.location.href))) return;
      const control = new AbortController();
      consulta = control;
      const timeout = window.setTimeout(() => control.abort(), 10000);
      try {
        const respuesta = await fetch("/api/version?_=" + Date.now(), {
          cache: "no-store", credentials: "same-origin", signal: control.signal,
          headers: { Accept: "application/json" }
        });
        if (!respuesta.ok) return;
        const datos = await respuesta.json();
        if (!vivo || datos?.ok !== true || !VALIDA(datos.version)) return;
        if (datos.version === version) {
          setNueva(null);
          return;
        }
        setNueva(datos.version);
        const url = new URL(window.location.href);
        const seguro = automatico && !huboEdicion.current &&
          document.visibilityState === "visible" && navigator.onLine &&
          !urlProtegida(url) && AUTO_RUTA.test(url.pathname) &&
          Array.from(url.searchParams.keys()).every(k => k === "fpv") &&
          url.searchParams.get("fpv") !== datos.version &&
          !document.activeElement?.matches(EDITABLE) &&
          !document.querySelector(OCUPADO);
        if (seguro) actualizar(datos.version, true);
      } catch {
        // La ausencia de red no cierra sesiones ni impide usar la interfaz.
      } finally {
        window.clearTimeout(timeout);
        if (consulta === control) consulta = null;
        automatico = false;
      }
    }
    const revisar = () => { cancelarAuto(); void verificar(); };
    document.addEventListener("pointerdown", cancelarAuto, true);
    document.addEventListener("keydown", cancelarAuto, true);
    document.addEventListener("input", editar, true);
    document.addEventListener("change", editar, true);
    document.addEventListener("submit", editar, true);
    document.addEventListener("visibilitychange", revisar);
    window.addEventListener("focus", revisar);
    window.addEventListener("pageshow", revisar);
    window.addEventListener("online", revisar);
    const timer = window.setInterval(revisar, 30000);
    void verificar();
    return () => {
      vivo = false;
      consulta?.abort();
      window.clearInterval(timer);
      document.removeEventListener("pointerdown", cancelarAuto, true);
      document.removeEventListener("keydown", cancelarAuto, true);
      document.removeEventListener("input", editar, true);
      document.removeEventListener("change", editar, true);
      document.removeEventListener("submit", editar, true);
      document.removeEventListener("visibilitychange", revisar);
      window.removeEventListener("focus", revisar);
      window.removeEventListener("pageshow", revisar);
      window.removeEventListener("online", revisar);
    };
  }, [ruta, version]);

  if (!nueva || nueva === omitida || !permitido) return null;
  const t = TEXTOS[idioma];
  const aplicar = () => {
    if (urlProtegida(new URL(window.location.href))) return;
    if (huboEdicion.current || document.querySelector(OCUPADO)) {
      if (!window.confirm(t.confirmar)) return;
    }
    actualizar(nueva, false);
  };

  return (
    <aside className="fp-actualizacion-universal" role="region" aria-label={t.titulo}>
      <div className="fp-au-cabecera">
        <span className="fp-au-icono"><RefreshCw size={23} aria-hidden="true"/></span>
        <div className="fp-au-texto" role="status">
          <strong>{t.titulo}</strong><span>{t.mensaje}</span>
        </div>
        <button type="button" className="fp-au-cerrar" aria-label={t.cerrar} title={t.cerrar}
          onClick={() => setOmitida(nueva)}><X size={19}/></button>
      </div>
      <button className="fp-au-accion" type="button" onClick={aplicar}>{t.actualizar}</button>
      <style jsx>{`
        .fp-actualizacion-universal {
          position: fixed; z-index: 60; right: 16px;
          bottom: calc(88px + env(safe-area-inset-bottom, 0px));
          width: min(420px, calc(100vw - 32px)); box-sizing: border-box;
          color: #f8fafc; background: #111827; border: 1px solid #14b8a6;
          box-shadow: 0 8px 30px #0005; border-radius: 14px; padding: 14px;
          display: flex; flex-direction: column; gap: 12px;
          font: 14px/1.4 system-ui, sans-serif;
        }
        .fp-au-cabecera { display: flex; align-items: center; gap: 10px; }
        .fp-au-icono { display: grid; place-items:center; flex-shrink:0;
          width: 42px; height: 42px; border-radius: 10px; color: #14b8a6; background:#14b8a61a; }
        .fp-au-texto { min-width:0; flex:1; display:flex; flex-direction:column; gap:3px; }
        .fp-au-texto strong { font-size: 15px; font-weight: 700; }
        .fp-au-texto span { font-size: 12px; color: #cbd5e1; }
        button { font: inherit; cursor:pointer; border:0; color:inherit; }
        .fp-au-cerrar { background:transparent; min-height:44px; min-width:44px;
          display:grid; place-items:center; border-radius:8px; }
        .fp-au-accion { min-height:44px; border-radius:9px; background:#2563eb;
          color:#fff; font-weight:700; padding: 8px 12px; }
        button:focus-visible { outline:2px solid #14b8a6; outline-offset:2px; }
        @media(min-width:769px) {
          .fp-actualizacion-universal { bottom:24px; right:24px; }
        }
      `}</style>
    </aside>
  );
}
