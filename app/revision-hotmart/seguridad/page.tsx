"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const DEMO_ID = "57f51a26-3bb3-4a0d-bcba-7711e2acd3d3";
const DEMO_EMAIL = "fidelizapro.revision.demo@gmail.com";

export default function SeguridadRevisionHotmart() {
  const [autorizado, setAutorizado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [clave, setClave] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [completado, setCompletado] = useState(false);

  useEffect(() => {
    let vigente = true;

    async function verificar() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.getUser();

        if (!vigente) return;

        setAutorizado(
          !error &&
          data.user?.id === DEMO_ID &&
          data.user?.email?.toLowerCase() === DEMO_EMAIL
        );
      } catch {
        if (vigente) setAutorizado(false);
      } finally {
        if (vigente) setCargando(false);
      }
    }

    void verificar();

    return () => {
      vigente = false;
    };
  }, []);

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (guardando || !autorizado || completado) return;

    setMensaje("");

    if (clave.length < 20) {
      setMensaje("Utiliza al menos 20 caracteres.");
      return;
    }

    if (new TextEncoder().encode(clave).length > 72) {
      setMensaje("La contraseña supera la longitud permitida.");
      return;
    }

    if (clave !== confirmacion) {
      setMensaje("Las contraseñas no coinciden.");
      return;
    }

    setGuardando(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.getUser();

      if (
        error ||
        data.user?.id !== DEMO_ID ||
        data.user?.email?.toLowerCase() !== DEMO_EMAIL
      ) {
        setAutorizado(false);
        setMensaje("Cuenta no autorizada.");
        return;
      }

      const { error: updateError } =
        await supabase.auth.updateUser({
          password: clave,
        });

      if (updateError) {
        setMensaje(
          "No se pudo cambiar la contraseña. " +
          "Inicia sesión nuevamente e inténtalo."
        );
        return;
      }

      setClave("");
      setConfirmacion("");
      setCompletado(true);

      try {
        const { error: logoutError } =
          await supabase.auth.signOut({
            scope: "global",
          });

        setMensaje(
          logoutError
            ? "Contraseña actualizada. No se pudo confirmar el cierre de todas las sesiones."
            : "Contraseña actualizada correctamente. Vuelve a iniciar sesión."
        );
      } catch {
        setMensaje(
          "Contraseña actualizada. No se pudo confirmar el cierre de todas las sesiones."
        );
      }

    } catch {
      setMensaje("No se pudo completar la solicitud.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#111827] text-white flex items-center justify-center p-5">

      <section className="w-full max-w-md bg-[#1D2939] border border-slate-700 rounded-2xl p-6">

        <h1 className="text-2xl font-bold text-[#14B8A6]">
          FidelizaPRO
        </h1>

        <h2 className="mt-4 text-xl font-semibold">
          Seguridad de revisión
        </h2>

        {cargando ? (
          <p className="mt-5 text-slate-300">
            Verificando acceso...
          </p>
        ) : completado ? (
          <div className="mt-5">
            <p role="status" className="text-teal-300">
              {mensaje}
            </p>
            <Link
              href="/login"
              className="block mt-5 bg-[#2563EB] rounded-lg p-3 text-center"
            >
              Iniciar sesión nuevamente
            </Link>
          </div>
        ) : autorizado ? (
          <form onSubmit={guardar} className="mt-5 space-y-4">

            <p className="text-sm text-slate-300">
              Cuenta exclusiva de revisión Hotmart.
            </p>

            <label className="block">
              Nueva contraseña
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={20}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                disabled={guardando}
                className="block mt-2 w-full bg-[#111827] border border-slate-600 rounded-lg p-3"
              />
            </label>

            <label className="block">
              Confirmar contraseña
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={20}
                value={confirmacion}
                onChange={(e) => setConfirmacion(e.target.value)}
                disabled={guardando}
                className="block mt-2 w-full bg-[#111827] border border-slate-600 rounded-lg p-3"
              />
            </label>

            {mensaje && (
              <p role="alert" className="text-amber-300 text-sm">
                {mensaje}
              </p>
            )}

            <button
              type="submit"
              disabled={guardando}
              className="w-full bg-[#2563EB] rounded-lg p-3 font-semibold disabled:opacity-50"
            >
              {guardando
                ? "Actualizando..."
                : "Actualizar contraseña"}
            </button>

          </form>
        ) : (
          <div className="mt-5">
            <p className="text-amber-300">
              Acceso restringido a la cuenta demostrativa.
            </p>
            <Link
              href="/login"
              className="block mt-5 text-[#14B8A6]"
            >
              Volver al inicio de sesión
            </Link>
          </div>
        )}

      </section>

    </main>
  );
}
