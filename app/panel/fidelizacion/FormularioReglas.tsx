"use client";

import { useState } from "react";

type Regla = {
  id: string;
  name: string;
  rule_type: string;
  is_active: boolean;
  minimum_amount: number | null;
  maximum_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  required_months: number | null;
  grace_months: number;
};

type Props = {
  negocioId: string;
  moneda: string;
  reglas: Regla[];
};

const tiposReglas = [
  {
    id: "purchase_amount",
    nombre: "Valor de compra",
    icono: "💰",
    descripcion: "Acumula según el importe de la compra.",
  },
  {
    id: "eligible_service",
    nombre: "Servicio elegible",
    icono: "✂️",
    descripcion: "Acumula por un servicio específico.",
  },
  {
    id: "confirmed_purchase",
    nombre: "Compra confirmada",
    icono: "🛍️",
    descripcion: "Acumula por cada compra confirmada.",
  },
  {
    id: "confirmed_visit",
    nombre: "Visita confirmada",
    icono: "📍",
    descripcion: "Acumula por cada visita confirmada.",
  },
  {
    id: "consecutive_months",
    nombre: "Renovaciones mensuales",
    icono: "📅",
    descripcion: "Premia la continuidad de pagos mensuales.",
  },
  {
    id: "product_quantity",
    nombre: "Cantidad de productos",
    icono: "📦",
    descripcion: "Acumula según las unidades adquiridas.",
  },
];

const estiloCampo = {
  width: "100%",
  boxSizing: "border-box" as const,
  background: "#111827",
  color: "#F9FAFB",
  border: "1px solid #374151",
  borderRadius: "8px",
  padding: "12px",
  marginTop: "8px",
  marginBottom: "18px",
};

export default function FormularioReglas({
  negocioId,
  moneda,
  reglas,
}: Props) {
  const [reglaId, setReglaId] = useState("");
  const [tipo, setTipo] = useState("confirmed_purchase");
  const [nombre, setNombre] = useState("");
  const [minimo, setMinimo] = useState("");
  const [maximo, setMaximo] = useState("");
  const [servicio, setServicio] = useState("");
  const [meses, setMeses] = useState("3");
  const [gracia, setGracia] = useState("0");

  function limpiarFormulario() {
    setReglaId("");
    setTipo("confirmed_purchase");
    setNombre("");
    setMinimo("");
    setMaximo("");
    setServicio("");
    setMeses("3");
    setGracia("0");
  }

  function editarRegla(regla: Regla) {
    setReglaId(regla.id);
    setTipo(regla.rule_type);
    setNombre(regla.name);
    setMinimo(
      regla.minimum_amount === null
        ? ""
        : String(regla.minimum_amount)
    );
    setMaximo(
      regla.maximum_amount === null
        ? ""
        : String(regla.maximum_amount)
    );
    setServicio(regla.service_name || "");
    setMeses(String(regla.required_months || 3));
    setGracia(String(regla.grace_months || 0));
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
        Reglas de fidelización
      </h3>

      <p style={{ color: "#9CA3AF" }}>
        Define las condiciones que deben cumplir
        tus clientes para acumular beneficios.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
          margin: "24px 0",
        }}
      >
        {tiposReglas.map((regla) => (
          <button
            key={regla.id}
            type="button"
            aria-pressed={tipo === regla.id}
            onClick={() => setTipo(regla.id)}
            style={{
              background: "#111827",
              color: "#F9FAFB",
              border:
                tipo === regla.id
                  ? "2px solid #14B8A6"
                  : "1px solid #374151",
              borderRadius: "12px",
              padding: "16px",
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            <div style={{ fontSize: "26px" }}>
              {regla.icono}
            </div>

            <strong>{regla.nombre}</strong>

            <p
              style={{
                color: "#9CA3AF",
                fontSize: "13px",
                lineHeight: "1.5",
              }}
            >
              {regla.descripcion}
            </p>
          </button>
        ))}
      </div>

      <div
        style={{
          background: "#111827",
          border: "1px solid #374151",
          borderRadius: "12px",
          padding: "20px",
        }}
      >
        <h4 style={{ color: "#14B8A6" }}>
          {reglaId ? "Editar regla" : "Crear nueva regla"}
        </h4>

        <label htmlFor={`nombre-regla-${negocioId}`}>
          Nombre personalizado de la regla
        </label>

        <input
          id={`nombre-regla-${negocioId}`}
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej. Compras frecuentes"
          maxLength={120}
          style={estiloCampo}
        />

        {tipo === "purchase_amount" && (
          <>
            <p style={{ color: "#F5B942" }}>
              Moneda del negocio: {moneda}
            </p>

            <label htmlFor={`minimo-${negocioId}`}>
              Compra mínima
            </label>

            <input
              id={`minimo-${negocioId}`}
              type="number"
              min="0"
              step="0.01"
              value={minimo}
              onChange={(e) => setMinimo(e.target.value)}
              style={estiloCampo}
            />

            <label htmlFor={`maximo-${negocioId}`}>
              Compra máxima (opcional)
            </label>

            <input
              id={`maximo-${negocioId}`}
              type="number"
              min="0"
              step="0.01"
              value={maximo}
              onChange={(e) => setMaximo(e.target.value)}
              style={estiloCampo}
            />
          </>
        )}

        {tipo === "eligible_service" && (
          <>
            <label htmlFor={`servicio-${negocioId}`}>
              Nombre del servicio elegible
            </label>

            <input
              id={`servicio-${negocioId}`}
              type="text"
              value={servicio}
              maxLength={120}
              onChange={(e) => setServicio(e.target.value)}
              placeholder="Ej. Corte de cabello"
              style={estiloCampo}
            />
          </>
        )}

        {tipo === "confirmed_purchase" && (
          <p style={{ color: "#6EE7B7" }}>
            Cada compra confirmada podrá generar
            una acumulación según el programa.
          </p>
        )}

        {tipo === "confirmed_visit" && (
          <p style={{ color: "#6EE7B7" }}>
            Cada visita confirmada podrá generar
            una acumulación según el programa.
          </p>
        )}

        {tipo === "product_quantity" && (
          <p style={{ color: "#6EE7B7" }}>
            Cada unidad adquirida contará para
            el progreso del programa. Por ejemplo,
            cuatro productos equivalen a cuatro unidades.
          </p>
        )}

        {tipo === "consecutive_months" && (
          <>
            <label>
              Meses requeridos para obtener el beneficio
            </label>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                margin: "12px 0",
              }}
            >
              {[3, 6, 9, 12].map((cantidad) => (
                <button
                  key={cantidad}
                  type="button"
                  onClick={() => setMeses(String(cantidad))}
                  style={{
                    background:
                      meses === String(cantidad)
                        ? "#14B8A6"
                        : "#1F2937",
                    color:
                      meses === String(cantidad)
                        ? "#111827"
                        : "#F9FAFB",
                    border: "1px solid #374151",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    cursor: "pointer",
                  }}
                >
                  {cantidad} meses
                </button>
              ))}
            </div>

            <label htmlFor={`meses-${negocioId}`}>
              Cantidad personalizada de meses
            </label>

            <input
              id={`meses-${negocioId}`}
              type="number"
              min="1"
              step="1"
              value={meses}
              onChange={(e) => setMeses(e.target.value)}
              style={estiloCampo}
            />

            <label htmlFor={`gracia-${negocioId}`}>
              Meses de gracia permitidos por ciclo
            </label>

            <select
              id={`gracia-${negocioId}`}
              value={gracia}
              onChange={(e) => setGracia(e.target.value)}
              style={estiloCampo}
            >
              <option value="0">Sin meses de gracia</option>
              <option value="1">1 mes de gracia</option>
              <option value="2">2 meses de gracia</option>
            </select>

            <p style={{ color: "#F5B942" }}>
              Los meses de gracia son acumulativos
              durante el ciclo. Si se supera el límite,
              se reinicia el progreso incompleto.
              El historial y los beneficios ya obtenidos
              se conservan.
            </p>
          </>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            marginTop: "20px",
          }}
        >
          <button
            type="button"
            disabled
            style={{
              flex: 1,
              background: "#14B8A6",
              color: "#111827",
              border: "none",
              borderRadius: "8px",
              padding: "14px",
              fontWeight: "bold",
              opacity: 0.5,
              cursor: "not-allowed",
            }}
          >
            {reglaId ? "Guardar cambios" : "Crear regla"}
          </button>

          <button
            type="button"
            onClick={limpiarFormulario}
            style={{
              background: "#374151",
              color: "#F9FAFB",
              border: "none",
              borderRadius: "8px",
              padding: "14px",
              cursor: "pointer",
            }}
          >
            Limpiar formulario
          </button>
        </div>
      </div>

      <h4 style={{ marginTop: "32px" }}>
        Reglas registradas
      </h4>

      {reglas.length === 0 ? (
        <p style={{ color: "#9CA3AF" }}>
          Todavía no hay reglas registradas.
        </p>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {reglas.map((regla) => (
            <article
              key={regla.id}
              style={{
                background: "#111827",
                border: "1px solid #374151",
                borderRadius: "12px",
                padding: "16px",
              }}
            >
              <strong>{regla.name}</strong>

              <p style={{ color: "#9CA3AF" }}>
                {tiposReglas.find(
                  (tipoRegla) =>
                    tipoRegla.id === regla.rule_type
                )?.nombre || regla.rule_type}
              </p>

              <p
                style={{
                  color: regla.is_active
                    ? "#6EE7B7"
                    : "#F5B942",
                }}
              >
                {regla.is_active ? "Activa" : "Inactiva"}
              </p>

              <button
                type="button"
                onClick={() => editarRegla(regla)}
                style={{
                  background: "#2563EB",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 16px",
                  cursor: "pointer",
                }}
              >
                Editar regla
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
