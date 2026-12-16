"use client";

import {
  useState,
  useRef,
  useSyncExternalStore,
} from "react";

import Link from "next/link";

import {
  ScanLine,
  Search,
  ShieldCheck,
  Home,
  CheckCircle2,
  RefreshCw,
  UserRound,
  ShoppingBag,
  Gift,
  Star,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import type { IdiomaPanel } from "../../IdiomasPanel";

import { obtenerTextosEscaner } from "./IdiomasEscaner";
import CamaraEscaner from "./CamaraEscaner";

import {
  identificarClienteQR,
  type ClienteEscaneado,
  type ResultadoEscaner,
} from "./AccionesEscaner";

const IDIOMAS = ["ES", "EN", "PT", "FR", "IT"];

const TEXTOS = {
  ES: {
    puntos: "Saldo general de puntos",
    sesion: "Tu sesión ha finalizado. Inicia sesión nuevamente.",
    acceso: "No tienes autorización para realizar esta operación.",
    error: "No fue posible identificar al cliente. Intenta nuevamente.",
    volver: "Iniciar sesión",
  },
  EN: {
    puntos: "Total points balance",
    sesion: "Your session has expired. Please sign in again.",
    acceso: "You are not authorized to perform this operation.",
    error: "Unable to identify the customer. Please try again.",
    volver: "Sign in",
  },
  PT: {
    puntos: "Saldo geral de pontos",
    sesion: "Sua sessão expirou. Entre novamente.",
    acceso: "Você não tem autorização para realizar esta operação.",
    error: "Não foi possível identificar o cliente. Tente novamente.",
    volver: "Entrar",
  },
  FR: {
    puntos: "Solde total de points",
    sesion: "Votre session a expiré. Reconnectez-vous.",
    acceso: "Vous n’êtes pas autorisé à effectuer cette opération.",
    error: "Impossible d’identifier le client. Réessayez.",
    volver: "Se connecter",
  },
  IT: {
    puntos: "Saldo totale dei punti",
    sesion: "La sessione è scaduta. Accedi nuovamente.",
    acceso: "Non sei autorizzato a eseguire questa operazione.",
    error: "Impossibile identificare il cliente. Riprova.",
    volver: "Accedi",
  },
};

const LOCALES = {
  ES: "es-CO",
  EN: "en-US",
  PT: "pt-BR",
  FR: "fr-FR",
  IT: "it-IT",
};

type ErrorEscaner = Extract<
  ResultadoEscaner,
  { success: false }
>["code"];

type EstadoEscaner =
  | "inicial"
  | "procesando"
  | "identificado"
  | "error";

function leerIdioma(): IdiomaPanel {
  try {
    const valor = localStorage
      .getItem("fp-idioma-panel")
      ?.toUpperCase();

    return valor && IDIOMAS.includes(valor)
      ? (valor as IdiomaPanel)
      : "ES";
  } catch {
    return "ES";
  }
}

function suscribirIdioma(actualizar: () => void) {
  const intervalo = window.setInterval(actualizar, 150);

  window.addEventListener("storage", actualizar);
  window.addEventListener("focus", actualizar);

  return () => {
    window.clearInterval(intervalo);
    window.removeEventListener("storage", actualizar);
    window.removeEventListener("focus", actualizar);
  };
}

function idiomaServidor(): IdiomaPanel {
  return "ES";
}

export default function EscanearQRPage() {
  const idioma = useSyncExternalStore(
    suscribirIdioma,
    leerIdioma,
    idiomaServidor
  );

  const t = obtenerTextosEscaner(idioma);
  const textos = TEXTOS[idioma] ?? TEXTOS.ES;

  const [estado, setEstado] =
    useState<EstadoEscaner>("inicial");

  const [cliente, setCliente] =
    useState<ClienteEscaneado | null>(null);

  const [error, setError] =
    useState<ErrorEscaner | null>(null);

  const ocupadoRef = useRef(false);
  const solicitudRef = useRef(0);

  async function recibirCodigo(codigo: string) {
    if (ocupadoRef.current) return;

    ocupadoRef.current = true;

    const solicitud = ++solicitudRef.current;

    setCliente(null);
    setError(null);
    setEstado("procesando");

    try {
      const resultado =
        await identificarClienteQR(codigo);

      if (solicitud !== solicitudRef.current) {
        return;
      }

      if (resultado.success === true) {
        setCliente(resultado.customer);
        setEstado("identificado");
      } else {
        setError(resultado.code);
        setEstado("error");
      }
    } catch {
      if (solicitud === solicitudRef.current) {
        setError("ERROR_SERVIDOR");
        setEstado("error");
      }
    } finally {
      if (solicitud === solicitudRef.current) {
        ocupadoRef.current = false;
      }
    }
  }

  function reiniciarEscaner() {
    solicitudRef.current += 1;
    ocupadoRef.current = false;

    setCliente(null);
    setError(null);
    setEstado("inicial");
  }

  function mensajeError() {
    switch (error) {
      case "QR_INVALIDO":
        return t.codigoInvalido;

      case "SESION_REQUERIDA":
        return textos.sesion;

      case "ACCESO_DENEGADO":
        return textos.acceso;

      default:
        return textos.error;
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">

      <header className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <p className="text-xs opacity-70">
            {t.clientes} / {t.escanear}
          </p>

          <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold sm:text-3xl">
            <ScanLine
              size={28}
              className="shrink-0 text-blue-500"
            />

            {t.titulo}
          </h1>

          <p className="mt-2 text-sm opacity-75">
            {t.descripcion}
          </p>
        </div>

        <Link
          href="/panel"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Home size={17} />
          {t.inicio}
        </Link>

      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[1.3fr_1fr]">

        <section className="rounded-2xl border border-slate-500/30 p-4 sm:p-5">

          <h2 className="mb-4 flex items-center gap-2 font-semibold">
            <ScanLine
              size={21}
              className="text-blue-500"
            />

            {t.escanear}
          </h2>

          {estado === "inicial" && (
            <CamaraEscaner
              idioma={idioma}
              onCodigo={recibirCodigo}
            />
          )}

          {estado === "procesando" && (
            <div
              role="status"
              className="rounded-xl border border-blue-500/30 p-8 text-center"
            >
              <LoaderCircle
                size={48}
                className="mx-auto animate-spin text-blue-500"
              />

              <p className="mt-4 text-sm font-medium">
                {t.procesando}
              </p>
            </div>
          )}

          {estado === "error" && (
            <div className="space-y-4">

              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/5 p-6 text-center"
              >
                <AlertCircle
                  size={44}
                  className="mx-auto text-red-500"
                />

                <p className="mt-4 text-sm font-medium">
                  {mensajeError()}
                </p>
              </div>

              {error === "SESION_REQUERIDA" ? (
                <Link
                  href="/login"
                  className="block rounded-lg bg-blue-600 px-4 py-3 text-center font-medium text-white"
                >
                  {textos.volver}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={reiniciarEscaner}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white"
                >
                  <RefreshCw size={18} />
                  {t.reintentar}
                </button>
              )}

            </div>
          )}

          {estado === "identificado" && cliente && (
            <div className="space-y-4">

              <div className="flex items-center gap-2 rounded-lg border border-teal-500/30 bg-teal-500/5 p-3 text-sm font-semibold">
                <CheckCircle2
                  size={21}
                  className="shrink-0 text-teal-500"
                />

                {t.identificado}
              </div>

              <div className="rounded-xl border border-slate-500/30 p-4">

                <div className="flex items-center gap-3">

                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-500/15">
                    <UserRound
                      size={30}
                      className="text-blue-500"
                    />
                  </div>

                  <h3 className="break-words text-lg font-bold">
                    {cliente.full_name}
                  </h3>

                </div>

                <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">

                  <p className="flex items-center gap-2 text-sm opacity-80">
                    <Star
                      size={18}
                      className="text-amber-500"
                    />

                    {textos.puntos}
                  </p>

                  <p className="mt-2 text-3xl font-bold text-amber-500">
                    {new Intl.NumberFormat(
                      LOCALES[idioma] ?? LOCALES.ES
                    ).format(cliente.points_balance)}
                  </p>

                </div>

              </div>

              <div className="space-y-2">

                <button
                  type="button"
                  disabled
                  title={t.pendiente}
                  className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white opacity-60"
                >
                  <ShoppingBag size={19} />
                  {t.compra}
                </button>

                <button
                  type="button"
                  disabled
                  title={t.pendiente}
                  className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-amber-500/50 px-4 py-3 text-sm font-medium opacity-60"
                >
                  <Gift size={19} />
                  {t.recompensas}
                </button>

                <button
                  type="button"
                  disabled
                  title={t.pendiente}
                  className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-500/40 px-4 py-3 text-sm font-medium opacity-60"
                >
                  <UserRound size={19} />
                  {t.perfil}
                </button>

                <p className="text-center text-xs opacity-70">
                  {t.pendiente}
                </p>

              </div>

              <button
                type="button"
                onClick={reiniciarEscaner}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-blue-500 px-4 py-3 text-sm font-medium hover:bg-blue-500/10"
              >
                <RefreshCw size={18} />
                {t.otroCliente}
              </button>

            </div>
          )}

        </section>

        <div className="space-y-4">

          <section className="rounded-2xl border border-slate-500/30 p-5">

            <h2 className="flex items-center gap-2 font-semibold">
              <Search
                size={21}
                className="text-blue-500"
              />

              {t.busquedaManual}
            </h2>

            <p className="mt-3 text-sm leading-relaxed opacity-75">
              {t.ayudaBusqueda}
            </p>

            <Link
              href="/panel/clientes"
              className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-lg border border-blue-500 px-4 py-3 text-center text-sm font-medium hover:bg-blue-500/10"
            >
              <Search size={17} />
              {t.consultarClientes}
            </Link>

          </section>

          <section className="rounded-2xl border border-teal-500/30 bg-teal-500/5 p-5">

            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck
                size={22}
                className="shrink-0 text-teal-500"
              />

              {t.seguridad}
            </h2>

            <p className="mt-2 text-sm leading-relaxed opacity-75">
              {t.ayudaSeguridad}
            </p>

          </section>

        </div>

      </div>

    </main>
  );
}
