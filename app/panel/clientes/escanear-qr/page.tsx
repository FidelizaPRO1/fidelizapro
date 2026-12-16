"use client";

import {
  useState,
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
} from "lucide-react";

import type { IdiomaPanel } from "../../IdiomasPanel";
import { obtenerTextosEscaner } from "./IdiomasEscaner";
import CamaraEscaner from "./CamaraEscaner";

const IDIOMAS = ["ES", "EN", "PT", "FR", "IT"];

const TEXTOS_LECTURA = {
  ES: {
    detectado: "Código QR detectado",
    pendiente: "Lectura completada. La identificación segura del cliente todavía no está conectada.",
  },
  EN: {
    detectado: "QR code detected",
    pendiente: "Scan completed. Secure customer identification is not connected yet.",
  },
  PT: {
    detectado: "Código QR detectado",
    pendiente: "Leitura concluída. A identificação segura do cliente ainda não está conectada.",
  },
  FR: {
    detectado: "QR code détecté",
    pendiente: "Lecture terminée. L’identification sécurisée du client n’est pas encore connectée.",
  },
  IT: {
    detectado: "Codice QR rilevato",
    pendiente: "Scansione completata. L’identificazione sicura del cliente non è ancora collegata.",
  },
};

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
  const lectura = TEXTOS_LECTURA[idioma] ?? TEXTOS_LECTURA.ES;

  const [detectado, setDetectado] = useState(false);

  function recibirCodigo(codigo: string) {
    if (!codigo.trim()) return;

    // La lectura no implica autorización del cliente.
    // La validación se incorporará desde el servidor.

    setDetectado(true);
  }

  function reiniciarEscaner() {
    setDetectado(false);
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

          {!detectado ? (
            <CamaraEscaner
              idioma={idioma}
              onCodigo={recibirCodigo}
            />
          ) : (
            <div className="space-y-4">

              <div
                role="status"
                className="rounded-xl border border-teal-500/40 bg-teal-500/5 p-6 text-center"
              >
                <CheckCircle2
                  size={52}
                  className="mx-auto text-teal-500"
                />

                <h3 className="mt-4 text-lg font-semibold">
                  {lectura.detectado}
                </h3>

                <p className="mt-3 text-sm leading-relaxed opacity-75">
                  {lectura.pendiente}
                </p>
              </div>

              <button
                type="button"
                onClick={reiniciarEscaner}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700"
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
