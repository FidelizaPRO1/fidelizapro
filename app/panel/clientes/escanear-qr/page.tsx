import Link from "next/link";

export default function EscanearQRPage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm opacity-70">
            Clientes / Escanear QR
          </p>

          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Escanear QR del cliente
          </h1>

          <p className="mt-2 text-sm opacity-75">
            Identifica a tus clientes y gestiona sus compras,
            visitas y recompensas.
          </p>
        </div>

        <Link
          href="/panel"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Volver al inicio
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-slate-500/30 p-5">
          <h2 className="font-semibold">
            Escanear código QR
          </h2>

          <p className="mt-2 text-sm opacity-70">
            Identificación mediante la cámara del dispositivo.
          </p>

          <div className="relative mt-5 flex aspect-square max-h-72 items-center justify-center overflow-hidden rounded-xl bg-[#111827]">
            <div className="relative h-40 w-40">
              <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-teal-400" />
              <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-teal-400" />
              <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-teal-400" />
              <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-teal-400" />

              <div className="flex h-full items-center justify-center">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M4 7h4l2-3h4l2 3h4v13H4z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </div>
            </div>
          </div>

          <p className="mt-3 text-center text-sm opacity-70">
            Cámara desactivada
          </p>

          <button
            type="button"
            disabled
            className="mt-4 w-full cursor-not-allowed rounded-lg bg-blue-600 px-4 py-3 font-medium text-white opacity-60"
          >
            Activar cámara
          </button>
        </section>

        <section className="rounded-xl border border-slate-500/30 p-5">
          <h2 className="font-semibold">
            Buscar cliente manualmente
          </h2>

          <p className="mt-2 text-sm opacity-70">
            Consulta tus clientes registrados cuando no
            tengan disponible su código QR.
          </p>

          <Link
            href="/panel/clientes"
            className="mt-5 block rounded-lg border border-blue-500 px-4 py-3 text-center text-sm font-medium"
          >
            Consultar mis clientes
          </Link>
        </section>
      </div>

      <section className="rounded-xl border border-teal-500/30 p-4">
        <h2 className="text-sm font-semibold">
          Identificación segura
        </h2>

        <p className="mt-1 text-sm opacity-70">
          Las operaciones deberán estar asociadas a clientes
          autorizados de tu negocio.
        </p>
      </section>
    </main>
  );
}
