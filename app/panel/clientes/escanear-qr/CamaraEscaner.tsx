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

    window.addEventListener("pagehide", salir);

    return () => {
      montadoRef.current = false;

      document.removeEventListener(
        "visibilitychange",
        suspender
      );

      window.removeEventListener("pagehide", salir);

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

          const codigo = resultado.getText().trim();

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
    <div className="space-y-3">

      <div className="relative flex aspect-[4/3] max-h-80 items-center justify-center overflow-hidden rounded-xl bg-[#111827]">

        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`absolute inset-0 h-full w-full object-contain ${
            activa || preparando
              ? "opacity-100"
              : "opacity-0"
          }`}
        />

        <div className="pointer-events-none absolute aspect-square w-[58%] max-w-52">

          <span className="absolute left-0 top-0 h-9 w-9 rounded-tl-lg border-l-4 border-t-4 border-teal-400" />

          <span className="absolute right-0 top-0 h-9 w-9 rounded-tr-lg border-r-4 border-t-4 border-teal-400" />

          <span className="absolute bottom-0 left-0 h-9 w-9 rounded-bl-lg border-b-4 border-l-4 border-teal-400" />

          <span className="absolute bottom-0 right-0 h-9 w-9 rounded-br-lg border-b-4 border-r-4 border-teal-400" />

          {!activa && (
            <div className="flex h-full items-center justify-center">

              {preparando ? (
                <LoaderCircle
                  size={42}
                  className="animate-spin text-teal-400"
                />
              ) : (
                <Camera
                  size={48}
                  strokeWidth={1.4}
                  className="text-slate-400"
                />
              )}

            </div>
          )}

          {activa && (
            <span className="absolute left-2 right-2 top-1/2 h-px bg-teal-400" />
          )}

        </div>

      </div>

      <p
        role="status"
        className="text-center text-sm opacity-75"
      >
        {preparando
          ? t.preparando
          : activa
            ? t.instruccion
            : t.camaraInactiva}
      </p>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm"
        >
          <AlertCircle
            size={20}
            className="shrink-0 text-red-500"
          />

          <span>
            {estado === "incompatible"
              ? t.noCompatible
              : t.permiso}
          </span>
        </div>
      )}

      {activa || preparando ? (
        <div className="grid gap-2 sm:grid-cols-2">

          <button
            type="button"
            onClick={detener}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-3 text-sm font-medium text-white hover:bg-red-700"
          >
            <CameraOff size={18} />
            {t.detener}
          </button>

          <button
            type="button"
            disabled={preparando || bloqueado}
            onClick={cambiarCamara}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-blue-500 px-3 py-3 text-sm font-medium hover:bg-blue-500/10 disabled:opacity-50"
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
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Camera size={19} />

          {error ? t.reintentar : t.camara}
        </button>
      )}

    </div>
  );
}
