"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type SolicitudPendiente = {
  requestId: string;
  puntos: number;
  motivo: string;
};

export default function FormularioPuntos({
  clienteId,
}: {
  clienteId: string;
}) {
  const router = useRouter();

  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("Compra");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);
  const [preparado, setPreparado] = useState(false);

  const [solicitudPendiente, setSolicitudPendiente] =
    useState<SolicitudPendiente | null>(null);

  const bloqueo = useRef(false);

  const claveSolicitud =
    `fidelizapro-puntos-pendientes-${clienteId}`;

  const claveBloqueo =
    `fidelizapro-bloqueo-puntos-${clienteId}`;

  useEffect(() => {
    setPreparado(false);

    try {
      const guardada = localStorage.getItem(claveSolicitud);

      if (guardada) {
        const solicitud = JSON.parse(
          guardada
        ) as SolicitudPendiente;

        if (
          typeof solicitud.requestId !== "string" ||
          !Number.isSafeInteger(solicitud.puntos) ||
          solicitud.puntos <= 0 ||
          !["Compra", "Visita"].includes(solicitud.motivo)
        ) {
          throw new Error("Solicitud inválida");
        }

        setSolicitudPendiente(solicitud);
        setCantidad(String(solicitud.puntos));
        setMotivo(solicitud.motivo);
        setEsError(true);

        setMensaje(
          "Existe una solicitud pendiente. Reintenta para confirmar su resultado sin duplicar los puntos."
        );
      } else {
        setSolicitudPendiente(null);
        setCantidad("");
        setMotivo("Compra");
        setMensaje("");
        setEsError(false);
      }

      setPreparado(true);
    } catch {
      setEsError(true);
      setMensaje(
        "No fue posible recuperar las solicitudes guardadas. No registres nuevos puntos hasta resolverlo."
      );
    }
  }, [claveSolicitud]);

  async function sumarPuntos() {
    if (bloqueo.current || !preparado) return;

    if (
      typeof navigator === "undefined" ||
      !navigator.locks ||
      typeof navigator.locks.request !== "function"
    ) {
      setEsError(true);
      setMensaje(
        "Tu navegador no permite procesar puntos de forma segura. Actualiza tu navegador o utiliza uno compatible."
      );
      return;
    }

    bloqueo.current = true;

    setGuardando(true);
    setMensaje("");
    setEsError(false);

    try {
      await navigator.locks.request(
        claveBloqueo,
        { mode: "exclusive", ifAvailable: true },
        async (lock) => {
          if (!lock) {
            setEsError(true);
            setMensaje(
              "Otra pestaña está procesando puntos de este cliente. Espera a que termine y actualiza esta página antes de continuar."
            );
            return;
          }

          const guardada =
            localStorage.getItem(claveSolicitud);

          if (!guardada && solicitudPendiente) {
            setSolicitudPendiente(null);
            setCantidad("");
            setMotivo("Compra");
            setEsError(false);

            setMensaje(
              "La solicitud pendiente ya no está disponible en este navegador. Verifica el saldo y el historial antes de registrar nuevos puntos."
            );

            router.refresh();
            return;
          }

          let solicitud: SolicitudPendiente | null =
            guardada ? JSON.parse(guardada) : null;

          if (guardada) {
            if (
              !solicitud ||
              typeof solicitud.requestId !== "string" ||
              !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                solicitud.requestId
              ) ||
              !Number.isSafeInteger(solicitud.puntos) ||
              solicitud.puntos <= 0 ||
              !["Compra", "Visita"].includes(
                solicitud.motivo
              )
            ) {
              setEsError(true);
              setMensaje(
                "La solicitud guardada no es válida. Contacta con soporte antes de registrar nuevos puntos."
              );
              return;
            }

            if (
              !solicitudPendiente ||
              solicitudPendiente.requestId !==
                solicitud.requestId ||
              solicitudPendiente.puntos !==
                solicitud.puntos ||
              solicitudPendiente.motivo !==
                solicitud.motivo
            ) {
              setSolicitudPendiente(solicitud);
              setCantidad(String(solicitud.puntos));
              setMotivo(solicitud.motivo);
              setEsError(true);

              setMensaje(
                "Se encontró una solicitud pendiente de otra pestaña. Revisa la cantidad y el motivo antes de presionar Reintentar solicitud."
              );

              return;
            }
          }

          if (!solicitud) {
            const puntos = Number(cantidad);

            if (
              !Number.isSafeInteger(puntos) ||
              puntos <= 0
            ) {
              setEsError(true);
              setMensaje(
                "Ingresa una cantidad válida de puntos."
              );
              return;
            }

            solicitud = {
              requestId: crypto.randomUUID(),
              puntos,
              motivo,
            };
          }

          localStorage.setItem(
            claveSolicitud,
            JSON.stringify(solicitud)
          );

          setSolicitudPendiente(solicitud);
          setCantidad(String(solicitud.puntos));
          setMotivo(solicitud.motivo);

          const supabase = createClient();

          const { data, error } = await supabase.rpc(
            "registrar_movimiento_puntos",
            {
              p_customer_id: clienteId,
              p_points_change: solicitud.puntos,
              p_reason: solicitud.motivo,
              p_request_id: solicitud.requestId,
            }
          );

          if (error) {
            setEsError(true);

            switch (error.code) {
              case "FP001":
                setMensaje(
                  "Tu sesión no está disponible. Inicia sesión nuevamente para confirmar la solicitud pendiente."
                );
                break;

              case "FP002":
                setMensaje(
                  "La solicitud no tiene un identificador válido. Contacta con soporte antes de registrar nuevos puntos."
                );
                break;

              case "FP003":
                setMensaje(
                  "La cantidad de puntos no es válida. Contacta con soporte para resolver la solicitud pendiente."
                );
                break;

              case "FP004":
                setMensaje(
                  "El motivo del movimiento no es válido. Contacta con soporte para resolver la solicitud pendiente."
                );
                break;

              case "FP005":
                setMensaje(
                  "No tienes autorización para realizar esta operación o el cliente no está disponible."
                );
                break;

              case "FP006":
                setMensaje(
                  "Se detectó un conflicto en la solicitud. No registres nuevos puntos hasta contactar con soporte."
                );
                break;

              case "FP007":
                setMensaje(
                  "El cliente no tiene puntos suficientes para realizar esta operación."
                );
                break;

              default:
                setMensaje(
                  "No fue posible confirmar la operación. Verifica tu conexión y reintenta la misma solicitud."
                );
                break;
            }

            return;
          }

          const solicitudActual =
            localStorage.getItem(claveSolicitud);

          if (
            solicitudActual !==
            JSON.stringify(solicitud)
          ) {
            setEsError(true);

            setMensaje(
              "La operación fue confirmada por el servidor, pero la solicitud guardada cambió. Actualiza la página y verifica el historial antes de continuar."
            );

            router.refresh();
            return;
          }

          localStorage.removeItem(claveSolicitud);

          setSolicitudPendiente(null);
          setCantidad("");
          setEsError(false);

          setMensaje(
            `Puntos agregados correctamente. Saldo actual: ${data} puntos.`
          );

          router.refresh();
        }
      );
    } catch {
      setEsError(true);

      setMensaje(
        "No fue posible confirmar la operación. Verifica la conexión y vuelve a intentarlo."
      );
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void sumarPuntos();
      }}
      style={{ display: "grid", gap: 10, marginTop: 0 }}
    >
      <label htmlFor="cantidad-puntos">
        Cantidad de puntos
      </label>

      <input
        id="cantidad-puntos"
        type="number"
        min="1"
        step="1"
        required
        value={cantidad}
        disabled={
          guardando || !!solicitudPendiente || !preparado
        }
        onChange={(e) => setCantidad(e.target.value)}
        placeholder="Ejemplo: 1"
        style={{
          padding: 14,
          borderRadius: 8,
          border: "1px solid #374151",
          background: "#111827",
          color: "#FFFFFF",
        }}
      />

      <label htmlFor="motivo-puntos">Motivo</label>

      <select
        id="motivo-puntos"
        value={motivo}
        disabled={
          guardando || !!solicitudPendiente || !preparado
        }
        onChange={(e) => setMotivo(e.target.value)}
        style={{
          padding: 14,
          borderRadius: 8,
          border: "1px solid #374151",
          background: "#111827",
          color: "#FFFFFF",
        }}
      >
        <option value="Compra">Compra</option>
        <option value="Visita">Visita</option>
      </select>

      <button
        type="submit"
        disabled={guardando || !preparado}
        style={{
          padding: 14,
          border: 0,
          borderRadius: 8,
          background: "#14B8A6",
          color: "#111827",
          fontWeight: "bold",
          cursor:
            guardando || !preparado
              ? "not-allowed"
              : "pointer",
          opacity: guardando || !preparado ? 0.6 : 1,
        }}
      >
        {guardando
          ? "Guardando..."
          : solicitudPendiente
          ? "Reintentar solicitud"
          : "Sumar puntos"}
      </button>

      {mensaje && (
        <p
          role="status"
          style={{
            color: esError ? "#F87171" : "#14B8A6",
          }}
        >
          {mensaje}
        </p>
      )}
    </form>
  );
}
