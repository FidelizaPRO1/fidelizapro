
"use client";

import { useState, type CSSProperties } from "react";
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

const estilos: Record<string, CSSProperties> = {
  contenedor: {
    background: "#1F2937",
    border: "1px solid #374151",
    borderRadius: "16px",
    padding: "clamp(16px, 3vw, 24px)",
    boxSizing: "border-box",
    width: "100%",
    minWidth: 0,
  },

  encabezado: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginBottom: "24px",
  },

  icono: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "48px",
    height: "48px",
    minWidth: "48px",
    borderRadius: "12px",
    background: "rgba(20, 184, 166, 0.10)",
    border: "1px solid rgba(20, 184, 166, 0.30)",
    color: "#14B8A6",
  },

  titulo: {
    fontSize: "19px",
    fontWeight: 600,
    color: "#F9FAFB",
    margin: "0 0 5px",
  },

  descripcion: {
    fontSize: "13px",
    lineHeight: 1.6,
    color: "#9CA3AF",
    margin: 0,
  },

  formulario: {
    display: "grid",
    gap: "22px",
    border: "none",
    padding: 0,
    margin: 0,
    minWidth: 0,
  },

  grupo: {
    display: "flex",
    flexDirection: "column",
    gap: "9px",
    minWidth: 0,
  },

  etiqueta: {
    display: "block",
    fontSize: "14px",
    fontWeight: 600,
    color: "#F9FAFB",
  },

  campo: {
    display: "block",
    width: "100%",
    minWidth: 0,
    minHeight: "46px",
    boxSizing: "border-box",
    border: "1px solid #4B5563",
    borderRadius: "10px",
    background: "#111827",
    color: "#F9FAFB",
    padding: "12px 14px",
    fontSize: "14px",
    fontFamily: "inherit",
    colorScheme: "dark",
  },

  ayuda: {
    fontSize: "12px",
    lineHeight: 1.6,
    color: "#9CA3AF",
    margin: 0,
  },

  columnas: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
    gap: "22px",
    alignItems: "start",
  },

  informacion: {
    background: "rgba(20, 184, 166, 0.06)",
    border: "1px solid rgba(20, 184, 166, 0.25)",
    borderRadius: "12px",
    padding: "16px",
  },

  tituloInformacion: {
    color: "#14B8A6",
    fontSize: "14px",
    fontWeight: 600,
    margin: "0 0 6px",
  },

  textoInformacion: {
    color: "#D1D5DB",
    fontSize: "13px",
    lineHeight: 1.6,
    margin: 0,
  },

  error: {
    border: "1px solid rgba(239, 68, 68, 0.35)",
    background: "rgba(239, 68, 68, 0.08)",
    color: "#FCA5A5",
    borderRadius: "10px",
    padding: "14px",
    fontSize: "13px",
    lineHeight: 1.6,
  },

  exito: {
    border: "1px solid rgba(20, 184, 166, 0.35)",
    background: "rgba(20, 184, 166, 0.08)",
    color: "#6EE7B7",
    borderRadius: "10px",
    padding: "14px",
    fontSize: "13px",
    lineHeight: 1.6,
  },

  boton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    width: "100%",
    minHeight: "48px",
    padding: "14px 18px",
    background: "#14B8A6",
    color: "#111827",
    border: "none",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: 700,
    fontFamily: "inherit",
    boxSizing: "border-box",
  },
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

  const botonDeshabilitado =
    guardando ||
    !configuracionValida ||
    !hayCambios;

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

  return (
    <section style={estilos.contenedor}>
      <div style={estilos.encabezado}>
        <div style={estilos.icono}>
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#14B8A6"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              width: "26px",
              height: "26px",
              display: "block",
              flexShrink: 0,
            }}
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18" />
            <path d="M12 3c-5 5-5 13 0 18" />
            <path d="M12 3c5 5 5 13 0 18" />
          </svg>
        </div>

        <div style={{ minWidth: 0 }}>
          <h2 style={estilos.titulo}>
            Configuración regional
          </h2>

          <p style={estilos.descripcion}>
            Personaliza el país, la moneda y la zona
            horaria de tu negocio.
          </p>
        </div>
      </div>

      <fieldset
        disabled={guardando}
        style={{
          ...estilos.formulario,
          opacity: guardando ? 0.7 : 1,
        }}
      >
        <div style={estilos.grupo}>
          <label
            htmlFor={`pais-${negocioId}`}
            style={estilos.etiqueta}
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
            style={estilos.campo}
          />

          <select
            id={`pais-${negocioId}`}
            value={pais}
            onChange={(e) =>
              cambiarPais(e.target.value)
            }
            style={estilos.campo}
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

          <p style={estilos.ayuda}>
            Sugeriremos la moneda y la zona horaria
            según el país seleccionado.
          </p>
        </div>

        <div style={estilos.columnas}>
          <div style={estilos.grupo}>
            <label
              htmlFor={`moneda-${negocioId}`}
              style={estilos.etiqueta}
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
              style={estilos.campo}
            />

            <select
              id={`moneda-${negocioId}`}
              value={moneda}
              onChange={(e) => {
                limpiarMensajes();
                setMoneda(e.target.value);
                setBuscarMoneda("");
              }}
              style={estilos.campo}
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

            <p style={estilos.ayuda}>
              Puedes utilizar una moneda diferente
              a la sugerida.
            </p>
          </div>

          <div style={estilos.grupo}>
            <label
              htmlFor={`zona-${negocioId}`}
              style={estilos.etiqueta}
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
              style={{
                ...estilos.campo,
                opacity: !pais ? 0.5 : 1,
                cursor: !pais
                  ? "not-allowed"
                  : "pointer",
              }}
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

            <p style={estilos.ayuda}>
              Se utilizará para calcular fechas,
              vencimientos y renovaciones mensuales.
            </p>
          </div>
        </div>

        <div style={estilos.informacion}>
          <p style={estilos.tituloInformacion}>
            Configuración inteligente
          </p>

          <p style={estilos.textoInformacion}>
            FidelizaPRO adapta la configuración regional
            a tu negocio. Puedes revisar y modificar
            las opciones antes de guardar.
          </p>
        </div>

        {error && (
          <div role="alert" style={estilos.error}>
            {error}
          </div>
        )}

        {mensaje && (
          <div role="status" style={estilos.exito}>
            {mensaje}
          </div>
        )}

        <button
          type="button"
          onClick={guardarConfiguracion}
          disabled={botonDeshabilitado}
          style={{
            ...estilos.boton,
            opacity: botonDeshabilitado ? 0.5 : 1,
            cursor: botonDeshabilitado
              ? "not-allowed"
              : "pointer",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              width: "18px",
              height: "18px",
              flexShrink: 0,
            }}
          >
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z" />
            <path d="M17 21v-8H7v8" />
            <path d="M7 3v5h10" />
          </svg>

          {guardando
            ? "Guardando configuración..."
            : "Guardar configuración regional"}
        </button>
      </fieldset>
    </section>
  );
}
