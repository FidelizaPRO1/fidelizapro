"use client";

import { useState, type CSSProperties } from "react";

export type AccionPrograma =
  | {
      tipo: "editar";
      programaId: string;
    }
  | {
      tipo: "eliminar";
      programaId: string;
    }
  | {
      tipo: "version";
      programaId: string;
    }
  | {
      tipo: "cerrar";
      programaId: string;
      diasTransicion: number;
    };

type Props = {
  programaId: string;
  nombre: string;
  estado: string;
  bloqueado: boolean;
  onAccion: (accion: AccionPrograma) => void;
};

const boton: CSSProperties = {
  width: "auto",
  minHeight: 36,
  padding: "8px 14px",
  borderRadius: 8,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
  border: "1px solid #374151",
};

export default function AccionesPrograma({
  programaId,
  nombre,
  estado,
  bloqueado,
  onAccion,
}: Props) {
  const [mostrarCierre, setMostrarCierre] =
    useState(false);

  const [dias, setDias] = useState("30");

  const cantidad = Number(dias);

  const diasValidos =
    Number.isInteger(cantidad) &&
    cantidad > 0 &&
    cantidad <= 2147483647;

    const permiteEliminar =
    estado === "Borrador" ||
    estado === "Activo" ||
    estado === "Inactivo" ||
    estado === "Programado";

  if (!permiteEliminar) {
    return null;
  }

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        marginTop: 16,
        borderTop: "1px solid #374151",
        paddingTop: 16,
      }}
    >
           {(estado === "Borrador" || estado === "Activo") && (
        <button
          type="button"
          disabled={bloqueado}
          onClick={() => {
            if (bloqueado) return;

            onAccion({
              tipo: "editar",
              programaId,
            });
          }}
          style={{
            ...boton,
            background: "#2563EB",
            color: "#FFFFFF",
            opacity: bloqueado ? 0.5 : 1,
            cursor: bloqueado
              ? "not-allowed"
              : "pointer",
          }}
        >
          {estado === "Activo"
            ? "Editar programa"
            : "Editar borrador"}
        </button>
      )}

                {permiteEliminar && (
        <button
          type="button"
          disabled={bloqueado}
          onClick={() => {
            if (bloqueado) return;

            const confirmado = window.confirm(
              `¿Deseas eliminar el programa "${nombre}"? Solo podrá eliminarse si no tiene progreso, recompensas, historial ni versiones vinculadas. Esta acción no se puede deshacer.`
            );

            if (confirmado) {
              onAccion({
                tipo: "eliminar",
                programaId,
              });
            }
          }}
          style={{
            ...boton,
            background: "#B91C1C",
            color: "#FFFFFF",
            border: "1px solid #B91C1C",
            opacity: bloqueado ? 0.5 : 1,
            cursor: bloqueado
              ? "not-allowed"
              : "pointer",
          }}
        >
          Eliminar programa
        </button>
      )}

      {estado === "Activo" && (
        <>
          <button
            type="button"
            disabled={bloqueado}
            onClick={() => {
              if (
                window.confirm(
                  `¿Deseas crear una nueva versión de "${nombre}"? El programa actual conservará sus condiciones hasta publicar la nueva versión.`
                )
              ) {
                onAccion({
                  tipo: "version",
                  programaId,
                });
              }
            }}
            style={{
              ...boton,
              background: "#0F766E",
              color: "#FFFFFF",
              opacity: bloqueado ? 0.5 : 1,
            }}
          >
            Crear nueva versión
          </button>

          <button
            type="button"
            disabled={bloqueado}
            aria-expanded={mostrarCierre}
            onClick={() =>
              setMostrarCierre((anterior) => !anterior)
            }
            style={{
              ...boton,
              background: "#92400E",
              color: "#FFFFFF",
              opacity: bloqueado ? 0.5 : 1,
            }}
          >
            {mostrarCierre
              ? "Ocultar opciones de cierre"
              : "Iniciar cierre del programa"}
          </button>

          {mostrarCierre && (
            <fieldset
              disabled={bloqueado}
              style={{
                margin: 0,
                padding: 16,
                minWidth: 0,
                width: "100%",
                flexBasis: "100%",
                boxSizing: "border-box",
                background: "#25231B",
                border: "1px solid #78602F",
                borderRadius: 12,
                display: "grid",
                gap: 14,
              }}
            >
              <legend
                style={{
                  color: "#F5B942",
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                Plazo de transición
              </legend>

              <p
                style={{
                  color: "#CBD5E1",
                  fontSize: 13,
                  lineHeight: 1.7,
                  margin: 0,
                }}
              >
                Los clientes con progreso elegible
                podrán completar su ciclo pendiente
                durante el plazo de transición,
                sin superar la vigencia original
                del programa.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(60px, 1fr))",
                  gap: 8,
                }}
              >
                {[7, 15, 30, 60, 90].map(
                  (opcion) => (
                    <button
                      key={opcion}
                      type="button"
                      aria-pressed={
                        dias === String(opcion)
                      }
                      onClick={() =>
                        setDias(String(opcion))
                      }
                      style={{
                        ...boton,
                        padding: "10px 4px",
                        background:
                          dias === String(opcion)
                            ? "#164E4A"
                            : "#1F2937",
                        color:
                          dias === String(opcion)
                            ? "#5EEAD4"
                            : "#F9FAFB",
                        border: `1px solid ${
                          dias === String(opcion)
                            ? "#14B8A6"
                            : "#374151"
                        }`,
                      }}
                    >
                      <span
                        style={{
                          display: "block",
                          fontSize: 20,
                        }}
                      >
                        {opcion}
                      </span>
                      días
                    </button>
                  )
                )}
              </div>

              <label
                style={{
                  display: "grid",
                  gap: 8,
                  fontSize: 13,
                  color: "#F9FAFB",
                }}
              >
                Personalizar cantidad de días *

                <input
                  type="number"
                  min={1}
                  max={2147483647}
                  step={1}
                  value={dias}
                  onChange={(e) =>
                    setDias(e.target.value)
                  }
                  aria-invalid={!diasValidos}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: 12,
                    borderRadius: 10,
                    border: `1px solid ${
                      diasValidos
                        ? "#374151"
                        : "#FCA5A5"
                    }`,
                    background: "#111827",
                    color: "#F9FAFB",
                    colorScheme: "dark",
                  }}
                />
              </label>

              {!diasValidos && (
                <p
                  role="alert"
                  style={{
                    color: "#FCA5A5",
                    fontSize: 12,
                    margin: 0,
                  }}
                >
                  Introduce un número entero
                  de días mayor que cero.
                </p>
              )}

              <div
                style={{
                  background: "#111827",
                  borderRadius: 10,
                  padding: 12,
                  fontSize: 12,
                  lineHeight: 1.7,
                  color: "#CBD5E1",
                }}
              >
                Las recompensas ya obtenidas
                conservarán su plazo individual
                de reclamación. El historial
                no será eliminado.
              </div>

              <button
                type="button"
                disabled={
                  bloqueado || !diasValidos
                }
                onClick={() => {
                  if (
                    !diasValidos ||
                    bloqueado
                  ) {
                    return;
                  }

                  const confirmado =
                    window.confirm(
                      `¿Confirmas el inicio del cierre de "${nombre}" con un plazo de transición de ${cantidad} días, sujeto a su vigencia original?`
                    );

                  if (confirmado) {
                    onAccion({
                      tipo: "cerrar",
                      programaId,
                      diasTransicion: cantidad,
                    });
                  }
                }}
                style={{
                  ...boton,
                  background: "#451A1A",
                  color: "#FCA5A5",
                  opacity:
                    bloqueado || !diasValidos
                      ? 0.5
                      : 1,
                }}
              >
                Confirmar inicio del cierre
              </button>
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
