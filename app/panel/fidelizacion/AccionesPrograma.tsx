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
                  `¿Deseas crear una nueva versión de "${nombre}"? El programa actual conservará sus condiciones hasta publicar la nueva versión. Al publicarla, finalizará definitivamente la acumulación anterior.`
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
              ? "Cancelar finalización"
              : "Finalizar programa"}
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
                Finalización definitiva
              </legend>
              <p style={{ color: "#F9FAFB", fontSize: 13, lineHeight: 1.7, margin: 0 }}>
                Al finalizar este programa, la acumulación de puntos se detendrá inmediatamente.
              </p>
              <ul style={{ color: "#CBD5E1", fontSize: 13, lineHeight: 1.7, margin: 0, paddingLeft: 20 }}>
                <li>Los puntos incompletos vencerán y no se transferirán a otros programas.</li>
                <li>Las recompensas obtenidas conservarán su plazo individual de reclamación.</li>
                <li>El historial de operaciones se conservará.</li>
              </ul>
              <p role="alert" style={{ color: "#FCA5A5", fontSize: 13, fontWeight: 600, margin: 0 }}>
                Esta acción es irreversible.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <button type="button" disabled={bloqueado} onClick={() => setMostrarCierre(false)}
                  style={{ ...boton, background: "#1F2937", color: "#FFFFFF" }}>
                  Cancelar
                </button>
                <button type="button" disabled={bloqueado}
                  onClick={() => {
                    if (bloqueado) return;
                    if (window.confirm(`¿Confirmas la finalización definitiva de "${nombre}"? No se podrá volver a acumular puntos en este programa.`)) {
                      setMostrarCierre(false);
                      // Compatibilidad temporal con el contrato de solicitudes vigente.
                      onAccion({ tipo: "cerrar", programaId, diasTransicion: 30 });
                    }
                  }}
                  style={{ ...boton, background: "#451A1A", color: "#FCA5A5", opacity: bloqueado ? 0.5 : 1 }}>
                  Confirmar finalización
                </button>
              </div>
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}