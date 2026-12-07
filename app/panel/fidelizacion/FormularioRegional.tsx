
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Pais = {
  code: string;
  name: string;
  default_currency_code: string | null;
};

type Moneda = {
  code: string;
  name: string;
  decimal_places: number;
};

type ZonaHoraria = {
  country_code: string;
  time_zone: string;
  is_default: boolean;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  paisActual: string | null;
  monedaActual: string;
  zonaHorariaActual: string | null;
  paises: Pais[];
  monedas: Moneda[];
  zonasHorarias: ZonaHoraria[];
};

export default function FormularioRegional({
  negocioId,
  usuarioId,
  paisActual,
  monedaActual,
  zonaHorariaActual,
  paises,
  monedas,
  zonasHorarias,
}: Props) {
  const router = useRouter();

  const [pais, setPais] = useState(paisActual || "");
  const [moneda, setMoneda] = useState(monedaActual || "");
  const [zona, setZona] = useState(zonaHorariaActual || "");
  const [buscarPais, setBuscarPais] = useState("");
  const [buscarMoneda, setBuscarMoneda] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const normalizar = (texto: string) =>
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const paisesFiltrados = paises
    .filter(
      (p) =>
        p.code === pais ||
        normalizar(`${p.name} ${p.code}`).includes(
          normalizar(buscarPais)
        )
    )
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  const monedasFiltradas = monedas
    .filter(
      (m) =>
        m.code === moneda ||
        normalizar(`${m.name} ${m.code}`).includes(
          normalizar(buscarMoneda)
        )
    )
    .sort((a, b) => a.code.localeCompare(b.code));

  const zonasDisponibles = zonasHorarias
    .filter((z) => z.country_code === pais)
    .sort((a, b) =>
      a.time_zone.localeCompare(b.time_zone)
    );

  const configuracionValida =
    paises.some((p) => p.code === pais) &&
    monedas.some((m) => m.code === moneda) &&
    zonasDisponibles.some((z) => z.time_zone === zona);

  const hayCambios =
    pais !== (paisActual || "") ||
    moneda !== monedaActual ||
    zona !== (zonaHorariaActual || "");

  function limpiarMensajes() {
    setMensaje("");
    setError("");
  }

  function cambiarPais(codigo: string) {
    limpiarMensajes();
    setPais(codigo);
    setBuscarPais("");
    setBuscarMoneda("");

    const seleccionado = paises.find(
      (p) => p.code === codigo
    );

    const monedaSugerida =
      seleccionado?.default_currency_code;

    setMoneda(
      monedas.some((m) => m.code === monedaSugerida)
        ? monedaSugerida || ""
        : ""
    );

    const zonas = zonasHorarias.filter(
      (z) => z.country_code === codigo
    );

    const predeterminada = zonas.find(
      (z) => z.is_default
    );

    setZona(
      zonas.length === 1
        ? zonas[0].time_zone
        : predeterminada?.time_zone || ""
    );
  }

  async function guardarConfiguracion() {
    if (guardando) return;

    limpiarMensajes();

    if (!configuracionValida) {
      setError(
        "Selecciona un país, una moneda y una zona horaria válidos."
      );
      return;
    }

    if (!hayCambios) {
      setMensaje(
        "Tu configuración regional ya está actualizada."
      );
      return;
    }

    if (
      monedaActual &&
      moneda !== monedaActual &&
      !window.confirm(
        "Vas a cambiar la moneda de tu negocio. " +
          "Este cambio no convierte los importes históricos " +
          "y puede estar restringido por tus reglas existentes. " +
          "¿Deseas continuar?"
      )
    ) {
      return;
    }

    setGuardando(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (
        authError ||
        !user ||
        user.id !== usuarioId
      ) {
        setError(
          "Tu sesión cambió o ha expirado. Actualiza la página."
        );
        return;
      }

      const { data, error: rpcError } =
        await supabase.rpc(
          "guardar_configuracion_regional_negocio",
          {
            p_business_id: negocioId,
            p_expected_user_id: usuarioId,
            p_country_code: pais,
            p_currency_code: moneda,
            p_time_zone: zona,
          }
        );

      if (rpcError) {
        if (rpcError.code === "42501") {
          setError(
            "No tienes autorización para modificar este negocio."
          );
        } else if (rpcError.code === "23503") {
          setError(
            "No se puede cambiar esta configuración porque existen reglas o registros vinculados."
          );
        } else {
          setError(
            "No fue posible guardar la configuración. " +
              "Revisa las condiciones de fidelización e inténtalo nuevamente."
          );
        }
        return;
      }

      if (
        !data ||
        data.status !== "saved" ||
        data.business_id !== negocioId ||
        data.country_code !== pais ||
        data.currency_code !== moneda ||
        data.time_zone !== zona
      ) {
        setError(
          "No pudimos confirmar el resultado. " +
            "Actualiza la página antes de volver a guardar."
        );
        return;
      }

      setMensaje(
        "Configuración regional guardada correctamente."
      );

      router.refresh();
    } catch {
      setError(
        "No pudimos confirmar el guardado. " +
          "Comprueba tu conexión y actualiza la página."
      );
    } finally {
      setGuardando(false);
    }
  }

  const claseCampo =
    "w-full rounded-lg border border-gray-600 " +
    "bg-gray-900 px-4 py-3 text-sm text-white " +
    "outline-none transition focus:border-teal-400 " +
    "focus:ring-1 focus:ring-teal-400";

  return (
    <section className="rounded-2xl border border-gray-700 bg-gray-800 p-5 sm:p-6">
      <div className="mb-6 flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18" />
          </svg>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white">
            Configuración regional
          </h2>

          <p className="mt-1 text-sm leading-relaxed text-gray-400">
            Personaliza el país, la moneda y la zona
            horaria de tu negocio.
          </p>
        </div>
      </div>

      <fieldset
        disabled={guardando}
        className="space-y-5 disabled:opacity-70"
      >
        <div>
          <label
            htmlFor={`pais-${negocioId}`}
            className="mb-2 block text-sm font-medium text-white"
          >
            País del negocio
          </label>

          <input
            type="search"
            aria-label="Buscar país"
            placeholder="Buscar país..."
            value={buscarPais}
            onChange={(e) =>
              setBuscarPais(e.target.value)
            }
            className={`${claseCampo} mb-2`}
          />

          <select
            id={`pais-${negocioId}`}
            value={pais}
            onChange={(e) =>
              cambiarPais(e.target.value)
            }
            className={claseCampo}
          >
            <option value="">
              Selecciona tu país
            </option>

            {paisesFiltrados.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>

          <p className="mt-2 text-xs text-gray-400">
            Sugeriremos la moneda y la zona horaria
            según el país seleccionado.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor={`moneda-${negocioId}`}
              className="mb-2 block text-sm font-medium text-white"
            >
              Moneda del negocio
            </label>

            <input
              type="search"
              aria-label="Buscar moneda"
              placeholder="Buscar moneda..."
              value={buscarMoneda}
              onChange={(e) =>
                setBuscarMoneda(e.target.value)
              }
              className={`${claseCampo} mb-2`}
            />

            <select
              id={`moneda-${negocioId}`}
              value={moneda}
              onChange={(e) => {
                limpiarMensajes();
                setMoneda(e.target.value);
                setBuscarMoneda("");
              }}
              className={claseCampo}
            >
              <option value="">
                Selecciona una moneda
              </option>

              {monedasFiltradas.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.code} — {m.name}
                </option>
              ))}
            </select>

            <p className="mt-2 text-xs text-gray-400">
              Puedes utilizar una moneda diferente
              a la sugerida.
            </p>
          </div>

          <div>
            <label
              htmlFor={`zona-${negocioId}`}
              className="mb-2 block text-sm font-medium text-white"
            >
              Zona horaria
            </label>

            <select
              id={`zona-${negocioId}`}
              value={zona}
              disabled={!pais}
              onChange={(e) => {
                limpiarMensajes();
                setZona(e.target.value);
              }}
              className={`${claseCampo} disabled:opacity-50`}
            >
              <option value="">
                Selecciona tu zona horaria
              </option>

              {zonasDisponibles.map((z) => (
                <option
                  key={z.time_zone}
                  value={z.time_zone}
                >
                  {z.time_zone.replace(/_/g, " ")}
                </option>
              ))}
            </select>

            <p className="mt-2 text-xs leading-relaxed text-gray-400">
              Se utilizará para calcular fechas,
              vencimientos y renovaciones mensuales.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-teal-500/20 bg-teal-500/5 p-4">
          <p className="text-sm font-medium text-teal-400">
            Configuración inteligente
          </p>

          <p className="mt-1 text-xs leading-relaxed text-gray-300">
            FidelizaPRO adapta la configuración regional
            a tu negocio. Puedes revisar y modificar
            las opciones antes de guardar.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {mensaje && (
          <div
            role="status"
            className="rounded-lg border border-teal-500/30 bg-teal-500/10 p-3 text-sm text-teal-300"
          >
            {mensaje}
          </div>
        )}

        <button
          type="button"
          onClick={guardarConfiguracion}
          disabled={
            guardando ||
            !configuracionValida ||
            !hayCambios
          }
          className="w-full rounded-xl bg-teal-500 px-5 py-3.5 text-sm font-semibold text-gray-900 transition hover:bg-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {guardando
            ? "Guardando configuración..."
            : "Guardar configuración regional"}
        </button>
      </fieldset>
    </section>
  );
}
