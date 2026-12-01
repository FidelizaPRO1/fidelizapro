"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type SolicitudReversion = {
  requestId: string;
  motivo: string;
  userId: string;
  movimientoId: string;
};

export default function FormularioReversion({
  movimientoId,
  puntos,
  usuarioId,
}: {
  movimientoId: string;
  puntos: number;
  usuarioId: string;
}) {
  const router = useRouter();

  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [completado, setCompletado] = useState(false);
  const [preparado, setPreparado] = useState(false);

  const [pendiente, setPendiente] =
    useState<SolicitudReversion | null>(null);

  const bloqueo = useRef(false);

  const clave =
    `fidelizapro:reversion:${usuarioId}:${movimientoId}`;

  function leerSolicitud(): SolicitudReversion | null {
    const contenido = localStorage.getItem(clave);

    if (!contenido) return null;

    const solicitud = JSON.parse(contenido);

    if (
      solicitud.userId !== usuarioId ||
      solicitud.movimientoId !== movimientoId ||
      typeof solicitud.requestId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        solicitud.requestId
      ) ||
      typeof solicitud.motivo !== "string" ||
      !solicitud.motivo.trim()
    ) {
      throw new Error("Solicitud pendiente no válida.");
    }

    return solicitud;
  }

  useEffect(() => {
    try {
      const contenido = localStorage.getItem(clave);

      if (contenido) {
        const solicitud = JSON.parse(contenido);

        if (
          solicitud.userId !== usuarioId ||
          solicitud.movimientoId !== movimientoId ||
          typeof solicitud.requestId !== "string" ||
          typeof solicitud.motivo !== "string"
        ) {
          throw new Error("Solicitud no válida.");
        }

        setPendiente(solicitud);
        setMotivo(solicitud.motivo);
        setAbierto(true);
        setMensaje(
          "Existe una solicitud pendiente. Puedes reintentarla sin duplicar el descuento."
        );
      }

      setPreparado(true);
    } catch {
      setMensaje(
        "No fue posible recuperar el estado de la solicitud. Actualiza la página."
      );
    }
  }, [clave, usuarioId, movimientoId]);

  async function revertir() {
    if (
      bloqueo.current ||
      guardando ||
      completado ||
      !preparado
    ) {
      return;
    }

    if (!motivo.trim()) {
      setMensaje("Debes indicar el motivo de la reversión.");
      return;
    }

    if (
      !window.confirm(
        `¿Confirmas la reversión de ${puntos} punto(s)? El movimiento original permanecerá en el historial.`
      )
    ) {
      return;
    }

    bloqueo.current = true;
    setGuardando(true);
    setMensaje("");

    try {
      if (!navigator.locks) {
        throw new Error(
          "Este navegador no permite realizar la operación de forma segura."
        );
      }

      await navigator.locks.request(
        `fidelizapro:reversion:${movimientoId}`,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            throw new Error(
              "Otra pestaña está procesando esta reversión."
            );
          }

          const supabase = createClient();

          const {
            data: { user },
            error: errorUsuario,
          } = await supabase.auth.getUser();

          if (
            errorUsuario ||
            !user ||
            user.id !== usuarioId
          ) {
            throw new Error(
              "La sesión cambió. Actualiza la página antes de continuar."
            );
          }

          let solicitud = leerSolicitud();

          if (!solicitud) {
            solicitud = {
              requestId: crypto.randomUUID(),
              motivo: motivo.trim(),
              userId: usuarioId,
              movimientoId,
            };

            localStorage.setItem(
              clave,
              JSON.stringify(solicitud)
            );
          }

          setPendiente(solicitud);
          setMotivo(solicitud.motivo);

          const { error } = await supabase.rpc(
            "revertir_movimiento_puntos_seguro",
            {
              p_movement_id: movimientoId,
              p_reason: solicitud.motivo,
              p_request_id: solicitud.requestId,
              p_expected_user_id: usuarioId,
            }
          );

          if (error) {
            if (
              [
                "Saldo insuficiente para revertir",
                "El movimiento ya fue revertido",
                "Movimiento no elegible para reversión",
                "Movimiento no disponible o sin autorización",
                "Movimiento no disponible",
                "Solicitud cancelada",
                "Identificador de solicitud ya utilizado",
              ].includes(error.message)
            ) {
              localStorage.removeItem(clave);
              setPendiente(null);
              router.refresh();
            }

            throw new Error(error.message);
          }

          localStorage.removeItem(clave);
          setPendiente(null);
          setCompletado(true);
          setAbierto(false);
          setMotivo("");

          setMensaje(
            "Movimiento revertido correctamente."
          );

          router.refresh();
        }
      );
    } catch (error) {
      setMensaje(
        error instanceof Error
          ? error.message
          : "No fue posible confirmar la reversión. Puedes reintentar la solicitud."
      );
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  return (
    <div
      style={{
        width: "100%",
        marginTop: 12,
      }}
    >
      {!completado && !abierto && (
        <button
          type="button"
          disabled={!preparado || guardando}
          onClick={() => {
            setAbierto(true);
            setMensaje("");
          }}
          style={{
            background: "transparent",
            border: "1px solid #F87171",
            color: "#F87171",
            padding: "8px 12px",
            borderRadius: 8,
            cursor: preparado ? "pointer" : "not-allowed",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Revertir movimiento
        </button>
      )}

      {abierto && !completado && (
        <div
          style={{
            display: "grid",
            gap: 12,
            padding: 14,
            background: "#111827",
            border: "1px solid #374151",
            borderRadius: 10,
          }}
        >
          <strong style={{ color: "#F87171" }}>
            Revertir {puntos} punto(s)
          </strong>

          <p
            style={{
              color: "#9CA3AF",
              fontSize: 13,
              margin: 0,
            }}
          >
            El movimiento original no será eliminado.
            Se registrará un nuevo movimiento de corrección.
          </p>

          <label
            htmlFor={`motivo-${movimientoId}`}
            style={{ fontSize: 13 }}
          >
            Motivo obligatorio
          </label>

          <textarea
            id={`motivo-${movimientoId}`}
            value={motivo}
            onChange={(e) => {
              const nuevoMotivo = e.target.value;
              setMotivo(nuevoMotivo);

              if (
                nuevoMotivo.trim() &&
                mensaje === "Debes indicar el motivo de la reversión."
              ) {
                setMensaje("");
              }
            }}
            disabled={guardando || !!pendiente}
            placeholder="Explica el motivo de la corrección"
            maxLength={500}
            rows={3}
            required
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: "#1F2937",
              color: "#FFFFFF",
              border: "1px solid #374151",
              borderRadius: 8,
              padding: 10,
              resize: "vertical",
            }}
          />

                   <button
            type="button"
            disabled={
              guardando ||
              !preparado
            }
            onClick={revertir}
            style={{
              background: "#B91C1C",
              color: "#FFFFFF",
              border: "none",
              borderRadius: 8,
              padding: 10,
              fontWeight: 600,
              cursor: guardando
                ? "not-allowed"
                : "pointer",
              opacity: guardando ? 0.6 : 1,
            }}
          >
            {guardando
              ? "Procesando..."
              : pendiente
              ? "Reintentar reversión"
              : "Confirmar reversión"}
          </button>

          <button
            type="button"
            disabled={guardando}
            onClick={() => {
              setAbierto(false);

              if (!pendiente) {
                setMotivo("");
                setMensaje("");
              }
            }}
            style={{
              background: "transparent",
              color: "#9CA3AF",
              border: "1px solid #374151",
              borderRadius: 8,
              padding: 10,
              cursor: "pointer",
            }}
          >
            {pendiente ? "Cerrar" : "Volver"}
          </button>
        </div>
      )}

           {mensaje && (
        <p
          role="status"
          style={{
            color: completado
              ? "#14B8A6"
              : mensaje === "Debes indicar el motivo de la reversión."
              ? "#F87171"
              : "#FBBF24",
            fontSize: 13,
            marginTop: 10,
            fontWeight: 600,
          }}
        >
          {mensaje}
        </p>
      )}
    </div>
  );
}
