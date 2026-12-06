"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Regla = {
  id: string;
  name: string;
  rule_type: string;
  is_active: boolean;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  modalidadActual: string;
  reglaGeneralActual: string | null;
  puntosGeneralesActuales: number;
  reglas: Regla[];
};

const modalidades = [
  {
    id: "general_only",
    nombre: "Solo saldo general",
    descripcion:
      "Acumula puntos en el saldo general del cliente.",
  },
  {
    id: "single",
    nombre: "Un programa por operación",
    descripcion:
      "Permite seleccionar un programa de fidelización.",
  },
  {
    id: "multiple_programs",
    nombre: "Varios programas por operación",
    descripcion:
      "Permite acumular en varios programas elegibles.",
  },
  {
    id: "general_and_programs",
    nombre: "Saldo general y programas",
    descripcion:
      "Combina puntos generales y programas elegibles.",
  },
];

const tiposSaldoGeneral = [
  "purchase_amount",
  "eligible_service",
  "confirmed_purchase",
  "confirmed_visit",
];

export default function FormularioConfiguracion({
  negocioId,
  usuarioId,
  modalidadActual,
  reglaGeneralActual,
  puntosGeneralesActuales,
  reglas,
}: Props) {
  const [supabase] = useState(() => createClient());

  const [modalidad, setModalidad] =
    useState(modalidadActual);

  const [reglaGeneral, setReglaGeneral] =
    useState(reglaGeneralActual || "");

  const [puntos, setPuntos] =
    useState(String(puntosGeneralesActuales));

  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const reglasElegibles = reglas.filter(
    (regla) =>
      regla.is_active &&
      tiposSaldoGeneral.includes(regla.rule_type)
  );

  const utilizaSaldoGeneral =
    modalidad === "general_only" ||
    modalidad === "general_and_programs";

  async function guardarConfiguracion() {
    if (ocupado) return;

    setMensaje("");
    setError("");

    if (
      !modalidades.some(
        (opcion) => opcion.id === modalidad
      )
    ) {
      setError("Selecciona una modalidad válida.");
      return;
    }

    const cantidad = Number(puntos);

    if (
      utilizaSaldoGeneral &&
      (
        !reglasElegibles.some(
          (regla) => regla.id === reglaGeneral
        ) ||
        !Number.isSafeInteger(cantidad) ||
        cantidad <= 0 ||
        cantidad > 2147483647
      )
    ) {
      setError(
        "Selecciona una regla activa y una cantidad válida de puntos."
      );
      return;
    }

    if (
      !window.confirm(
        "¿Confirmas guardar esta configuración?"
      )
    ) {
      return;
    }

    setOcupado(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (
        authError ||
        !user ||
        user.id !== usuarioId
      ) {
        throw new Error(
          "La sesión cambió. Actualiza la página."
        );
      }

      if (utilizaSaldoGeneral) {
        const resultado = await supabase.rpc(
          "configurar_puntos_generales_negocio",
          {
            p_business_id: negocioId,
            p_expected_user_id: usuarioId,
            p_rule_id: reglaGeneral,
            p_points_per_operation: cantidad,
          }
        );

        if (
          resultado.error ||
          resultado.data !== true
        ) {
          throw new Error(
            "No se pudo confirmar la configuración del saldo general."
          );
        }
      }

      const resultadoModalidad =
        await supabase.rpc(
          "configurar_modalidad_fidelizacion",
          {
            p_business_id: negocioId,
            p_mode: modalidad,
            p_expected_user_id: usuarioId,
          }
        );

      if (
        resultadoModalidad.error ||
        resultadoModalidad.data !== modalidad
      ) {
        throw new Error(
          "No se confirmó la modalidad. Revisa la configuración antes de continuar."
        );
      }

      setMensaje(
        "Configuración guardada correctamente."
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "No se pudo confirmar el guardado."
      );
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section
      style={{
        background: "#1F2937",
        border: "1px solid #374151",
        borderRadius: "16px",
        padding: "24px",
        marginTop: "24px",
      }}
    >
      <h3 style={{ fontSize: "22px" }}>
        Modalidades de acumulación
      </h3>

      <p style={{ color: "#9CA3AF" }}>
        Selecciona cómo acumularán puntos
        y beneficios tus clientes.
      </p>

      <fieldset
        disabled={ocupado}
        style={{
          border: "none",
          padding: 0,
          margin: "20px 0",
          display: "grid",
          gap: "12px",
        }}
      >
        {modalidades.map((opcion) => (
          <label
            key={opcion.id}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "12px",
              padding: "16px",
              borderRadius: "12px",
              cursor: "pointer",
              background: "#111827",
              border:
                modalidad === opcion.id
                  ? "2px solid #14B8A6"
                  : "1px solid #374151",
            }}
          >
            <input
              type="radio"
              name={`modalidad-${negocioId}`}
              value={opcion.id}
              checked={modalidad === opcion.id}
              onChange={() =>
                setModalidad(opcion.id)
              }
              style={{
                accentColor: "#14B8A6",
                marginTop: "4px",
              }}
            />

            <div>
              <strong>{opcion.nombre}</strong>

              <p
                style={{
                  color: "#9CA3AF",
                  fontSize: "14px",
                  marginBottom: 0,
                }}
              >
                {opcion.descripcion}
              </p>
            </div>
          </label>
        ))}
      </fieldset>

      {utilizaSaldoGeneral && (
        <fieldset
          disabled={ocupado}
          style={{
            background: "#111827",
            border: "1px solid #374151",
            borderRadius: "12px",
            padding: "20px",
            marginBottom: "20px",
          }}
        >
          <legend style={{ color: "#F5B942" }}>
            Configuración del saldo general
          </legend>

          <label
            htmlFor={`regla-${negocioId}`}
            style={{ display: "block" }}
          >
            Regla de acumulación
          </label>

          <select
            id={`regla-${negocioId}`}
            value={reglaGeneral}
            onChange={(e) =>
              setReglaGeneral(e.target.value)
            }
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: "#1F2937",
              color: "#F9FAFB",
              border: "1px solid #374151",
              borderRadius: "8px",
              padding: "12px",
              margin: "10px 0 20px",
            }}
          >
            <option value="">
              Seleccionar regla activa
            </option>

            {reglasElegibles.map((regla) => (
              <option
                key={regla.id}
                value={regla.id}
              >
                {regla.name}
              </option>
            ))}
          </select>

          {reglasElegibles.length === 0 && (
            <p style={{ color: "#F5B942" }}>
              Primero debes crear y activar una
              regla compatible con el saldo general.
            </p>
          )}

          <label
            htmlFor={`puntos-${negocioId}`}
            style={{ display: "block" }}
          >
            Puntos por operación elegible
          </label>

          <input
            id={`puntos-${negocioId}`}
            type="number"
            min="1"
            max="2147483647"
            step="1"
            value={puntos}
            onChange={(e) =>
              setPuntos(e.target.value)
            }
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: "#1F2937",
              color: "#F9FAFB",
              border: "1px solid #374151",
              borderRadius: "8px",
              padding: "12px",
              marginTop: "10px",
            }}
          />
        </fieldset>
      )}

      {error && (
        <p role="alert" style={{ color: "#FCA5A5" }}>
          {error}
        </p>
      )}

      {mensaje && (
        <p role="status" style={{ color: "#6EE7B7" }}>
          {mensaje}
        </p>
      )}

      <button
        type="button"
        disabled={
          ocupado ||
          (
            utilizaSaldoGeneral &&
            reglasElegibles.length === 0
          )
        }
        onClick={guardarConfiguracion}
        style={{
          width: "100%",
          padding: "14px",
          border: "none",
          borderRadius: "10px",
          background: "#14B8A6",
          color: "#111827",
          fontWeight: "bold",
          cursor: ocupado ? "wait" : "pointer",
          opacity: ocupado ? 0.6 : 1,
        }}
      >
        {ocupado
          ? "Guardando configuración..."
          : "Guardar configuración"}
      </button>
    </section>
  );
}
