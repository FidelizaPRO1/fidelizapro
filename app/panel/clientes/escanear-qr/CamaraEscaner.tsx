"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import type { IScannerControls } from "@zxing/browser";
import type { IdiomaPanel } from "../../IdiomasPanel";
import { obtenerTextosEscaner } from "./IdiomasEscaner";

type Props = {
  idioma: IdiomaPanel;
  onCodigo: (codigo: string) => void;
  bloqueado?: boolean;
};

type Estado =
  | "inactiva"
  | "preparando"
  | "activa"
  | "permiso"
  | "incompatible";

type Orientacion = "environment" | "user";

export default function CamaraEscaner({
  idioma,
  onCodigo,
  bloqueado = false,
}: Props) {

  const t = obtenerTextosEscaner(idioma);

  const videoRef = useRef<HTMLVideoElement>(null);
  const controlesRef = useRef<IScannerControls | null>(null);
  const flujoRef = useRef<MediaStream | null>(null);
  const sesionRef = useRef(0);
  const lecturaRef = useRef(false);
  const ocupadoRef = useRef(false);
  const montadoRef = useRef(false);
  const callbackRef = useRef(onCodigo);

  const [estado, setEstado] =
    useState<Estado>("inactiva");

  const [orientacion, setOrientacion] =
    useState<Orientacion>("environment");

  useEffect(() => {
    callbackRef.current = onCodigo;
  }, [onCodigo]);

  function liberarRecursos() {

    sesionRef.current += 1;
    ocupadoRef.current = false;

    try {
      controlesRef.current?.stop();
    } catch {
      // Continuar liberando los recursos.
    }

    controlesRef.current = null;

    flujoRef.current?.getTracks().forEach(
      track => track.stop()
    );

    flujoRef.current = null;

    const video = videoRef.current;

    if (video) {

      const flujo = video.srcObject;

      if (flujo instanceof MediaStream) {
        flujo.getTracks().forEach(
          track => track.stop()
        );
      }

      video.pause();
      video.srcObject = null;
    }
  }

  function detener() {

    liberarRecursos();

    if (montadoRef.current) {
      setEstado("inactiva");
    }
  }

  useEffect(() => {

    montadoRef.current = true;

    const suspender = () => {
      if (document.hidden) {
        detener();
      }
    };

    const salir = () => {
      detener();
    };

    document.addEventListener(
      "visibilitychange",
      suspender
    );

    window.addEventListener(
      "pagehide",
      salir
    );

    return () => {

      montadoRef.current = false;

      document.removeEventListener(
        "visibilitychange",
        suspender
      );

      window.removeEventListener(
        "pagehide",
        salir
      );

      liberarRecursos();
    };

  }, []);

  useEffect(() => {
    if (bloqueado) {
      detener();
    }
  }, [bloqueado]);

  async function activar(
    direccion: Orientacion = orientacion
  ) {

    if (bloqueado || ocupadoRef.current) return;

    liberarRecursos();

    if (
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setEstado("incompatible");
      return;
    }

    const video = videoRef.current;

    if (!video) return;

    const sesion = ++sesionRef.current;

    lecturaRef.current = false;
    ocupadoRef.current = true;

    setEstado("preparando");
    setOrientacion(direccion);

    try {

      const { BrowserQRCodeReader } =
        await import("@zxing/browser");

      if (
        !montadoRef.current ||
        sesion !== sesionRef.current
      ) {
        return;
      }

      const flujo =
        await navigator.mediaDevices.getUserMedia({

          audio: false,

          video: {
            facingMode: { ideal: direccion },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },

        });

      if (
        !montadoRef.current ||
        sesion !== sesionRef.current
      ) {

        flujo.getTracks().forEach(
          track => track.stop()
        );

        return;
      }

      flujoRef.current = flujo;

      const lector = new BrowserQRCodeReader();

      const controles = await lector.decodeFromStream(
        flujo,
        video,
        (resultado) => {

          if (
            !resultado ||
            !montadoRef.current ||
            sesion !== sesionRef.current ||
            lecturaRef.current
          ) {
            return;
          }

          const codigo =
            resultado.getText().trim();

          if (!codigo) return;

          lecturaRef.current = true;

          detener();

          callbackRef.current(codigo);
        }
      );

      if (
        !montadoRef.current ||
        sesion !== sesionRef.current
      ) {

        controles.stop();

        flujo.getTracks().forEach(
          track => track.stop()
        );

        return;
      }

      controlesRef.current = controles;
      ocupadoRef.current = false;

      setEstado("activa");

    } catch {

      if (
        !montadoRef.current ||
        sesion !== sesionRef.current
      ) {
        return;
      }

      liberarRecursos();
      setEstado("permiso");
    }
  }

  function cambiarCamara() {

    const nuevaOrientacion =
      orientacion === "environment"
        ? "user"
        : "environment";

    detener();

    void activar(nuevaOrientacion);
  }

  const activa = estado === "activa";
  const preparando = estado === "preparando";

  const error =
    estado === "permiso" ||
    estado === "incompatible";

  return (

    <div className="fp-camara">

      <div className="visor">

        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={
            activa || preparando
              ? "video visible"
              : "video oculto"
          }
        />

        <div className="marco">

          <span className="esquina superior-izquierda" />
          <span className="esquina superior-derecha" />
          <span className="esquina inferior-izquierda" />
          <span className="esquina inferior-derecha" />

          {!activa && (

            <div className="icono-central">

              {preparando ? (

                <span className="cargando">
                  <LoaderCircle size={42} />
                </span>

              ) : (

                <Camera
                  size={48}
                  strokeWidth={1.4}
                />

              )}

            </div>

          )}

          {activa && (
            <span className="linea-lectura" />
          )}

        </div>

      </div>

      <p role="status" className="estado">

        {preparando
          ? t.preparando
          : activa
            ? t.instruccion
            : t.camaraInactiva}

      </p>

      {error && (

        <div role="alert" className="alerta">

          <AlertCircle size={20} />

          <span>

            {estado === "incompatible"
              ? t.noCompatible
              : t.permiso}

          </span>

        </div>

      )}

      {activa || preparando ? (

        <div className="controles">

          <button
            type="button"
            onClick={detener}
            className="boton detener"
          >

            <CameraOff size={18} />
            {t.detener}

          </button>

          <button
            type="button"
            disabled={preparando || bloqueado}
            onClick={cambiarCamara}
            className="boton cambiar"
          >

            <RefreshCw size={18} />
            {t.cambiarCamara}

          </button>

        </div>

      ) : (

        <button
          type="button"
          disabled={bloqueado}
          onClick={() => void activar()}
          className="boton activar"
        >

          <Camera size={19} />

          {error ? t.reintentar : t.camara}

        </button>

      )}

      <style jsx>{`

        .fp-camara {
          display: grid;
          gap: 12px;
          width: 100%;
          min-width: 0;
          color: var(--fp-text, #F9FAFB);
        }

        .visor {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          aspect-ratio: 4 / 3;
          max-height: 320px;
          overflow: hidden;
          border-radius: 14px;
          background: #111827;
          border: 1px solid #334155;
        }

        .video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .visible {
          opacity: 1;
        }

        .oculto {
          opacity: 0;
        }

        .marco {
          position: absolute;
          pointer-events: none;
          width: 58%;
          max-width: 208px;
          aspect-ratio: 1 / 1;
        }

        .esquina {
          position: absolute;
          width: 36px;
          height: 36px;
          border: 0 solid #2DD4BF;
        }

        .superior-izquierda {
          top: 0;
          left: 0;
          border-top-width: 4px;
          border-left-width: 4px;
          border-top-left-radius: 10px;
        }

        .superior-derecha {
          top: 0;
          right: 0;
          border-top-width: 4px;
          border-right-width: 4px;
          border-top-right-radius: 10px;
        }

        .inferior-izquierda {
          bottom: 0;
          left: 0;
          border-bottom-width: 4px;
          border-left-width: 4px;
          border-bottom-left-radius: 10px;
        }

        .inferior-derecha {
          bottom: 0;
          right: 0;
          border-bottom-width: 4px;
          border-right-width: 4px;
          border-bottom-right-radius: 10px;
        }

        .icono-central {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          color: #94A3B8;
        }

        .cargando {
          display: flex;
          color: #2DD4BF;
          animation: girar 1s linear infinite;
        }

        @keyframes girar {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .linea-lectura {
          position: absolute;
          left: 8px;
          right: 8px;
          top: 50%;
          height: 2px;
          background: #2DD4BF;
          box-shadow: 0 0 8px #14B8A6;
        }

        .estado {
          margin: 0;
          text-align: center;
          font-size: 13px;
          line-height: 1.5;
          color: var(--fp-muted, #94A3B8);
        }

        .alerta {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 12px;
          border: 1px solid #EF4444;
          border-radius: 10px;
          background: rgba(239, 68, 68, .08);
          font-size: 13px;
          line-height: 1.5;
        }

        .alerta :global(svg) {
          flex-shrink: 0;
          color: #EF4444;
        }

        .controles {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }

        .boton {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          min-height: 44px;
          padding: 10px 14px;
          border-radius: 9px;
          border: 1px solid transparent;
          font: inherit;
          font-size: 14px;
          font-weight: 600;
          line-height: 1.4;
          cursor: pointer;
          transition: background .15s ease;
        }

        .boton :global(svg) {
          flex-shrink: 0;
        }

        .activar {
          background: #2563EB;
          color: #FFFFFF;
        }

        .activar:hover:not(:disabled) {
          background: #1D4ED8;
        }

        .detener {
          background: #DC2626;
          color: #FFFFFF;
        }

        .detener:hover:not(:disabled) {
          background: #B91C1C;
        }

        .cambiar {
          border-color: #2563EB;
          background: var(--fp-surface, #1F2937);
          color: var(--fp-text, #F9FAFB);
        }

        .cambiar:hover:not(:disabled) {
          background: rgba(37, 99, 235, .12);
        }

        .boton:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .boton:focus-visible {
          outline: 2px solid #14B8A6;
          outline-offset: 3px;
        }

        @media (max-width: 480px) {

          .controles {
            grid-template-columns: 1fr;
          }

          .visor {
            max-height: 280px;
          }

        }

        @media (prefers-reduced-motion: reduce) {

          .cargando {
            animation: none;
          }

          .boton {
            transition: none;
          }

        }

      `}</style>

    </div>
  );
}
