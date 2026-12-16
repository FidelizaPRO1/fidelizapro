"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Camera,
  ScanLine,
  Search,
  ShieldCheck,
  Home,
} from "lucide-react";

import type { IdiomaPanel } from "../../IdiomasPanel";
import { obtenerTextosEscaner } from "./IdiomasEscaner";

const IDIOMAS = ["ES", "EN", "PT", "FR", "IT"];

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

          <h2 className="flex items-center gap-2 font-semibold">
            <ScanLine size={21} className="text-blue-500" />
            {t.escanear}
          </h2>

          <div className="relative mt-4 flex aspect-[4/3] max-h-80 items-center justify-center overflow-hidden rounded-xl bg-[#111827]">

            <div className="relative aspect-square w-[58%] max-w-52">

              <span className="absolute left-0 top-0 h-9 w-9 rounded-tl-lg border-l-4 border-t-4 border-teal-400" />

              <span className="absolute right-0 top-0 h-9 w-9 rounded-tr-lg border-r-4 border-t-4 border-teal-400" />

              <span className="absolute bottom-0 left-0 h-9 w-9 rounded-bl-lg border-b-4 border-l-4 border-teal-400" />

              <span className="absolute bottom-0 right-0 h-9 w-9 rounded-br-lg border-b-4 border-r-4 border-teal-400" />

              <div className="flex h-full items-center justify-center">
                <Camera
                  size={48}
                  strokeWidth={1.4}
                  className="text-slate-400"
                />
              </div>

            </div>

          </div>

          <p className="mt-3 text-center text-sm opacity-70">
            {t.camaraInactiva}
          </p>

          <button
            type="button"
            disabled
            className="mt-4 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white opacity-60"
          >
            <Camera size={19} />
            {t.camara}
          </button>

          <p className="mt-3 text-center text-xs opacity-70">
            {t.instruccion}
          </p>

        </section>

        <div className="space-y-4">

          <section className="rounded-2xl border border-slate-500/30 p-5">

            <h2 className="flex items-center gap-2 font-semibold">
              <Search size={21} className="text-blue-500" />
              {t.busquedaManual}
            </h2>

            <p className="mt-3 text-sm leading-relaxed opacity-75">
              {t.ayudaBusqueda}
            </p>

            <Link
              href="/panel/clientes"
              className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-blue-500 px-4 py-3 text-center text-sm font-medium hover:bg-blue-500/10"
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
