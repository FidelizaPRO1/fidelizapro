
"use client";

import { useState } from "react";

type TipoOperacion =
  | "purchase"
  | "visit"
  | "service"
  | "monthly_renewal";

type Programa = {
  program_id: string;
  name: string;
  description: string | null;
  target_quantity: number;
  reward_name: string;
  rule_type: string;
  minimum_amount: number | null;
  maximum_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  required_months: number | null;
  grace_months: number;
  expires_at: string | null;
};

type Configuracion = {
  business_id: string;
  customer_id: string;
  loyalty_engine_enabled: boolean;
  currency_code: string;
  time_zone: string | null;
  accumulation_mode: string;
  server_time: string;
  programs: Programa[];
  general_points_rule: {
    rule_type: string;
    points_per_operation: number;
  } | null;
};

type Props = {
  configuracion: Configuracion;
};

const etiquetasReglas: Record<string, string> = {
  purchase_amount: "Monto de compra",
  eligible_service: "Servicio elegible",
  confirmed_purchase: "Compra confirmada",
  confirmed_visit: "Visita confirmada",
  consecutive_months: "Mensualidades",
  product_quantity: "Cantidad de productos",
};

export default function FormularioOperacionIntegral({
  configuracion,
}: Props) {
  const [tipo, setTipo] =
    useState<TipoOperacion>("purchase");

  const [monto, setMonto] = useState("");
  const [servicio, setServicio] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [seleccionados, setSeleccionados] =
    useState<string[]>([]);

  const [mensaje, setMensaje] = useState("");

  const modoUnico =
    configuracion.accumulation_mode === "single";

  function cambiarTipo(nuevoTipo: TipoOperacion) {
    setTipo(nuevoTipo);
    setSeleccionados([]);
    setMonto("");
    setServicio("");
    setCantidad("");
    setMensaje("");
  }

  function esElegible(programa: Programa) {
    switch (programa.rule_type) {
      case "purchase_amount": {
        const valor = Number(monto);

        return (
          tipo === "purchase" &&
          monto.trim() !== "" &&
          Number.isFinite(valor) &&
          valor >= 0 &&
          programa.currency_code ===
            configuracion.currency_code &&
          (
            programa.minimum_amount === null ||
            valor >= programa.minimum_amount
          ) &&
          (
            programa.maximum_amount === null ||
            valor <= programa.maximum_amount
          )
        );
      }

      case "eligible_service":
        return (
          tipo === "service" &&
          servicio.trim() !== "" &&
          servicio.trim().toLowerCase() ===
            programa.service_name?.trim().toLowerCase()
        );

      case "confirmed_purchase":
        return tipo === "purchase";

      case "confirmed_visit":
        return tipo === "visit";

      case "consecutive_months":
        return (
          tipo === "monthly_renewal" &&
          Boolean(configuracion.time_zone)
        );

      case "product_quantity":
        return (
          tipo === "purchase" &&
          Number.isSafeInteger(Number(cantidad)) &&
          Number(cantidad) > 0 &&
          Number(cantidad) <= 2147483647
        );

      default:
        return false;
    }
  }

  const elegibles =
    configuracion.programs.filter(esElegible);

  const seleccionValida =
    seleccionados.filter((id) =>
      elegibles.some(
        (programa) => programa.program_id === id
      )
    );

  function seleccionarPrograma(id: string) {
    setMensaje("");

    setSeleccionados((actuales) => {
      if (actuales.includes(id)) {
        return actuales.filter(
          (actual) => actual !== id
        );
      }

      if (modoUnico) {
        return [id];
      }

      return [...actuales, id];
    });
  }

  if (!configuracion.loyalty_engine_enabled) {
    return null;
  }

  const estiloCampo = {
    width: "100%",
    padding: "12px",
    border: "1px solid #94a3b8",
    borderRadius: "10px",
    background: "transparent",
    color: "inherit",
    boxSizing: "border-box" as const,
  };

  return (
    <section
      style={{
        border: "1px solid #94a3b8",
        borderRadius: "16px",
        padding: "20px",
        display: "grid",
        gap: "18px",
      }}
    >
      <header>
        <h2 style={{ margin: 0 }}>
          Registrar operación
        </h2>

        <p style={{ opacity: 0.8 }}>
          Selecciona la operación realizada por el
          cliente. FidelizaPRO identificará los
          programas aplicables.
        </p>
      </header>

      <label>
        Tipo de operación

        <select
          style={estiloCampo}
          value={tipo}
          onChange={(event) =>
            cambiarTipo(
              event.target.value as TipoOperacion
            )
          }
        >
          <option value="purchase">
            Compra
          </option>

          <option value="visit">
            Visita
          </option>

          <option value="service">
            Servicio
          </option>

          <option value="monthly_renewal">
            Pago de mensualidad
          </option>
        </select>
      </label>

      {tipo === "purchase" && (
        <>
          <label>
            Monto de compra (
            {configuracion.currency_code})

            <input
              style={estiloCampo}
              type="number"
              min="0"
              step="0.01"
              value={monto}
              placeholder="Ingresa el monto"
              onChange={(event) => {
                setMonto(event.target.value);
                setSeleccionados([]);
                setMensaje("");
              }}
            />
          </label>

          <label>
            Cantidad de productos o unidades

            <input
              style={estiloCampo}
              type="number"
              min="1"
              max="2147483647"
              step="1"
              value={cantidad}
              placeholder="Si corresponde"
              onChange={(event) => {
                setCantidad(event.target.value);
                setSeleccionados([]);
                setMensaje("");
              }}
            />
          </label>
        </>
      )}

      {tipo === "service" && (
        <label>
          Servicio realizado

          <input
            style={estiloCampo}
            type="text"
            maxLength={120}
            value={servicio}
            placeholder="Nombre del servicio"
            onChange={(event) => {
              setServicio(event.target.value);
              setSeleccionados([]);
              setMensaje("");
            }}
          />
        </label>
      )}

      {tipo === "monthly_renewal" && (
        <div>
          <strong>Mensualidad del periodo actual</strong>

          <p>
            {configuracion.time_zone
              ? "El periodo se determinará según la zona horaria del negocio."
              : "El negocio debe configurar su zona horaria."}
          </p>
        </div>
      )}

      <div>
        <h3>Programas elegibles</h3>

        {elegibles.length === 0 && (
          <p>
            No hay programas elegibles con los datos
            ingresados.
          </p>
        )}

        <div
          style={{
            display: "grid",
            gap: "12px",
          }}
        >
          {elegibles.map((programa) => {
            const activo =
              seleccionValida.includes(
                programa.program_id
              );

            return (
              <button
                key={programa.program_id}
                type="button"
                aria-pressed={activo}
                onClick={() =>
                  seleccionarPrograma(
                    programa.program_id
                  )
                }
                style={{
                  padding: "16px",
                  borderRadius: "12px",
                  border: activo
                    ? "2px solid #14B8A6"
                    : "1px solid #94a3b8",
                  background: activo
                    ? "rgba(20,184,166,0.12)"
                    : "transparent",
                  color: "inherit",
                  textAlign: "left",
                  cursor: "pointer",
                  display: "grid",
                  gap: "6px",
                }}
              >
                <strong>
                  {activo ? "✓ " : ""}
                  {programa.name}
                </strong>

                <span>
                  {etiquetasReglas[
                    programa.rule_type
                  ] ?? programa.rule_type}
                </span>

                <span>
                  Meta: {programa.target_quantity}
                </span>

                <span>
                  Recompensa: {programa.reward_name}
                </span>

                {programa.description && (
                  <small>
                    {programa.description}
                  </small>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {configuracion.accumulation_mode ===
        "general_and_programs" && (
        <div
          style={{
            border: "1px solid #14B8A6",
            borderRadius: "12px",
            padding: "14px",
          }}
        >
          <strong>Saldo general</strong>

          <p>
            {configuracion.general_points_rule
              ? `Hasta ${configuracion.general_points_rule.points_per_operation} puntos por operación, según la regla configurada.`
              : "Regla de saldo general pendiente de configurar."}
          </p>
        </div>
      )}

      <button
        type="button"
        disabled={seleccionValida.length === 0}
        onClick={() =>
          setMensaje(
            "Selección preparada. El registro integral todavía no está habilitado."
          )
        }
        style={{
          padding: "14px",
          border: 0,
          borderRadius: "12px",
          background: "#14B8A6",
          color: "#111827",
          fontWeight: 700,
          opacity:
            seleccionValida.length === 0 ? 0.5 : 1,
          cursor:
            seleccionValida.length === 0
              ? "not-allowed"
              : "pointer",
        }}
      >
        Revisar operación
      </button>

      {mensaje && (
        <p role="status">{mensaje}</p>
      )}
    </section>
  );
}
