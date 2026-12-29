"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Download } from "lucide-react";

type Idioma = 0 | 1 | 2 | 3 | 4;

const TEXTOS = [
  {
    titulo: "Nueva versión disponible",
    mensaje: "Guarda los cambios pendientes antes de actualizar.",
    boton: "Actualizar ahora",
    cargando: "Actualizando...",
  },
  {
    titulo: "New version available",
    mensaje: "Save pending changes before updating.",
    boton: "Update now",
    cargando: "Updating...",
  },
  {
    titulo: "Nova versão disponível",
    mensaje: "Salve as alterações antes de atualizar.",
    boton: "Atualizar agora",
    cargando: "Atualizando...",
  },
  {
    titulo: "Nouvelle version disponible",
    mensaje: "Enregistrez vos modifications avant la mise à jour.",
    boton: "Actualiser",
    cargando: "Actualisation...",
  },
  {
    titulo: "Nuova versione disponibile",
    mensaje: "Salva le modifiche prima di aggiornare.",
    boton: "Aggiorna ora",
    cargando: "Aggiornamento...",
  },
];

function versionValida(
  valor: unknown
): valor is string {
  return (
    typeof valor === "string" &&
    /^[A-Za-z0-9._-]{1,253}$/.test(valor)
  );
}

export default function AvisoActualizacionMaestro({
  version,
}: {
  version: string | null;
}) {
  const [nuevaVersion, setNuevaVersion] =
    useState<string | null>(null);

  const [idioma, setIdioma] =
    useState<Idioma>(0);

  const [claro, setClaro] =
    useState(false);

  const [actualizando, setActualizando] =
    useState(false);

  useEffect(() => {
    function preferencias() {
      try {
        const lang = localStorage.getItem(
          "fp-maestro-idioma"
        );

        const tema = localStorage.getItem(
          "fp-maestro-tema"
        );

        if (
          lang !== null &&
          ["0", "1", "2", "3", "4"].includes(lang)
        ) {
          setIdioma(Number(lang) as Idioma);
        }

        setClaro(tema === "claro");
      } catch {}
    }

    preferencias();

    window.addEventListener(
      "storage", preferencias
    );

    window.addEventListener(
      "focus", preferencias
    );

    document.addEventListener(
      "change", preferencias
    );

    document.addEventListener(
      "click", preferencias
    );

    return () => {
      window.removeEventListener(
        "storage", preferencias
      );

      window.removeEventListener(
        "focus", preferencias
      );

      document.removeEventListener(
        "change", preferencias
      );

      document.removeEventListener(
        "click", preferencias
      );
    };
  }, []);

  useEffect(() => {
    if (!versionValida(version)) return;

    let vigente = true;
    let consultando = false;

    const controller = new AbortController();

    async function verificar() {
      if (
        !vigente ||
        consultando ||
        document.visibilityState === "hidden" ||
        !navigator.onLine
      ) {
        return;
      }

      consultando = true;

      try {
        const respuesta = await fetch(
          "/api/version?_=" + Date.now(),
          {
            cache: "no-store",
            credentials: "same-origin",
            signal: controller.signal,
          }
        );

        if (!respuesta.ok) return;

        const datos = await respuesta.json();

        if (
          !vigente ||
          datos?.ok !== true ||
          !versionValida(datos.version)
        ) {
          return;
        }

        if (datos.version === version) {
          setNuevaVersion(null);
          return;
        }

        setNuevaVersion(datos.version);
      } catch {
        // Un fallo de internet no interrumpe
        // el funcionamiento del Panel Maestro.
      } finally {
        consultando = false;
      }
    }

    function revisar() {
      void verificar();
    }

    document.addEventListener(
      "visibilitychange", revisar
    );

    window.addEventListener(
      "focus", revisar
    );

    window.addEventListener(
      "pageshow", revisar
    );

    window.addEventListener(
      "online", revisar
    );

    void verificar();

    const intervalo = window.setInterval(
      revisar,
      60000
    );

    return () => {
      vigente = false;

      controller.abort();

      window.clearInterval(intervalo);

      document.removeEventListener(
        "visibilitychange", revisar
      );

      window.removeEventListener(
        "focus", revisar
      );

      window.removeEventListener(
        "pageshow", revisar
      );

      window.removeEventListener(
        "online", revisar
      );
    };
  }, [version]);

  function actualizar() {
    if (
      actualizando ||
      !versionValida(nuevaVersion)
    ) {
      return;
    }

    if (document.visibilityState === "hidden") {
      return;
    }

    const url = new URL(window.location.href);

    if (
      url.pathname !== "/maestro" &&
      url.pathname !== "/maestro/"
    ) {
      return;
    }

    setActualizando(true);

    if (
      url.searchParams.get("fpv") === nuevaVersion
    ) {
      window.location.reload();
      return;
    }

    url.searchParams.set(
      "fpv",
      nuevaVersion
    );

    window.location.replace(url.href);
  }

  if (!nuevaVersion) return null;

  const texto = TEXTOS[idioma];

  return (
    <>
      <aside
        className={
          "fpma-actualizacion " +
          (claro ? "claro" : "")
        }
        role="status"
        aria-live="polite"
      >
        <div className="fpma-update-info">

          <RefreshCw
            size={24}
            className="fpma-update-icono"
          />

          <div>
            <strong>{texto.titulo}</strong>
            <p>{texto.mensaje}</p>
          </div>

        </div>

        <button
          type="button"
          onClick={actualizar}
          disabled={actualizando}
        >
          <Download size={17} />

          {actualizando
            ? texto.cargando
            : texto.boton}
        </button>
      </aside>

      <style>{`
        .fpma-actualizacion{
          position:fixed;
          z-index:60;
          bottom:24px;
          right:24px;
          width:min(460px,calc(100vw - 24px));
          box-sizing:border-box;
          display:grid;
          gap:12px;
          padding:15px;
          background:#111827;
          color:#F8FAFC;
          border:1px solid #14B8A6;
          border-radius:14px;
          box-shadow:0 8px 30px #00000045;
          font-family:Arial,sans-serif;
        }

        .fpma-actualizacion.claro{
          background:#FFFFFF;
          color:#172033;
          border-color:#0F766E;
          box-shadow:0 8px 30px #00000020;
        }

        .fpma-update-info{
          display:flex;
          align-items:flex-start;
          gap:11px;
        }

        .fpma-update-icono{
          flex-shrink:0;
          color:#14B8A6;
        }

        .fpma-actualizacion strong{
          display:block;
          font-size:15px;
          line-height:1.4;
        }

        .fpma-actualizacion p{
          font-size:12px;
          line-height:1.5;
          margin:4px 0 0;
          color:#CBD5E1;
        }

        .fpma-actualizacion.claro p{
          color:#475569;
        }

        .fpma-actualizacion button{
          display:flex;
          justify-content:center;
          align-items:center;
          gap:8px;
          min-height:44px;
          border:0;
          border-radius:9px;
          background:#14B8A6;
          color:#111827;
          font-family:inherit;
          font-size:14px;
          font-weight:700;
          cursor:pointer;
          padding:10px 14px;
        }

        .fpma-actualizacion button:disabled{
          opacity:.65;
          cursor:wait;
        }

        @media(max-width:900px){
          .fpma-actualizacion{
            right:12px;
            bottom:calc(
              84px + env(safe-area-inset-bottom,0px)
            );
            padding:13px;
          }
        }
      `}</style>
    </>
  );
}
