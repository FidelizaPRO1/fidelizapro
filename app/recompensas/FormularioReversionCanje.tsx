"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  canjeId: string;
  puntos: number;
  usuarioId: string;
};

type SolicitudPendiente = {
  requestId: string;
  canjeId: string;
  usuarioId: string;
  motivo: string;
};

const uuidValido =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function leerSolicitud(
  contenido: string,
  canjeId: string,
  usuarioId: string
): SolicitudPendiente {
  const solicitud = JSON.parse(contenido);

  if (
    !solicitud ||
    typeof solicitud.requestId !== "string" ||
    !uuidValido.test(solicitud.requestId) ||
    solicitud.canjeId !== canjeId ||
    solicitud.usuarioId !== usuarioId ||
    typeof solicitud.motivo !== "string" ||
    !solicitud.motivo.trim() ||
    solicitud.motivo.length > 500
  ) {
    throw new Error(
      "Existe una solicitud pendiente que requiere revisión de soporte."
    );
  }

  return solicitud;
}

export default function FormularioReversionCanje({
  canjeId,
  puntos,
  usuarioId,
}: Props) {
  const router = useRouter();

  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [completado, setCompletado] = useState(false);

  const [pendiente, setPendiente] =
    useState<SolicitudPendiente | null>(null);

  const bloqueo = useRef(false);
  const sesionValida = useRef(false);

  const claveSolicitud =
    `fidelizapro-reversion-canje-${canjeId}`;

  const claveBloqueo =
    `fidelizapro:reversion-canje:${canjeId}`;

  useEffect(() => {
    const supabase = createClient();

    let activo = true;
    let invalidada = false;

    sesionValida.current = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (!activo) return;

        if (
          evento === "SIGNED_OUT" ||
          (sesion && sesion.user.id !== usuarioId)
        ) {
          invalidada = true;
          sesionValida.current = false;
          setBloqueado(true);
          setEsError(true);
                   setMensaje(
            !navigator.onLine
              ? "No hay conexión a Internet. Restablece la conexión y actualiza la página."
              : "La sesión cambió. Actualiza la página."
          );
        }
      }
    );

    async function recuperarSolicitud() {
      try {
        const { data, error } =
          await supabase.auth.getUser();

        if (!activo || invalidada) return;

               if (error) {
          if (
            !navigator.onLine ||
            error.name === "AuthRetryableFetchError"
          ) {
            throw new Error(
              "No fue posible conectar con el servidor. Comprueba tu conexión a Internet y actualiza la página."
            );
          }

          throw new Error(
            "No fue posible verificar la sesión. Actualiza la página."
          );
        }

        if (data.user?.id !== usuarioId) {
          throw new Error(
            "La sesión cambió. Actualiza la página."
          );
        }

        sesionValida.current = true;

        const guardada =
          localStorage.getItem(claveSolicitud);

        if (guardada) {
          const solicitud = leerSolicitud(
            guardada,
            canjeId,
            usuarioId
          );

          setPendiente(solicitud);
          setMotivo(solicitud.motivo);
          setAbierto(true);
          setEsError(true);
          setMensaje(
            "Existe una devolución pendiente de confirmación. Reintenta la misma solicitud."
          );
        }

        setCargado(true);
      } catch (error) {
        if (!activo || invalidada) return;

        setBloqueado(true);
        setEsError(true);
        setMensaje(
          error instanceof Error
            ? error.message
            : "No fue posible recuperar la solicitud."
        );
      }
    }

    void recuperarSolicitud();

    return () => {
      activo = false;
      sesionValida.current = false;
      subscription.unsubscribe();
    };
  }, [canjeId, usuarioId, claveSolicitud]);

  async function revertirCanje() {
    if (
      bloqueo.current ||
      guardando ||
      bloqueado ||
      completado ||
      !cargado ||
      !sesionValida.current
    ) {
      return;
    }

    const motivoLimpio = motivo.trim();

    if (
      !motivoLimpio ||
      motivoLimpio.length > 500
    ) {
      setEsError(true);
      setMensaje(
        "Ingresa un motivo válido para la devolución."
      );
      return;
    }

    if (!navigator.locks) {
      setEsError(true);
      setMensaje(
        "Este navegador no permite el bloqueo de seguridad requerido."
      );
      return;
    }

    const confirmado = window.confirm(
      `¿Confirmas la devolución de ${puntos} puntos al cliente?\n\n` +
      "El canje original permanecerá en el historial."
    );

    if (!confirmado) return;

    bloqueo.current = true;
    setGuardando(true);
    setMensaje("");
    setEsError(false);

    try {
      await navigator.locks.request(
        claveBloqueo,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            throw new Error(
              "Otra pestaña está procesando esta devolución."
            );
          }

          const supabase = createClient();

          const { data, error: errorUsuario } =
            await supabase.auth.getUser();

                    if (!sesionValida.current) {
            setBloqueado(true);

            throw new Error(
              "La sesión cambió. Actualiza la página."
            );
          }

          if (errorUsuario) {
            if (
              !navigator.onLine ||
              errorUsuario.name === "AuthRetryableFetchError"
            ) {
              throw new Error(
                "No fue posible conectar con el servidor. Comprueba tu conexión a Internet y vuelve a intentarlo."
              );
            }

            setBloqueado(true);

            throw new Error(
              "No fue posible verificar la sesión. Actualiza la página."
            );
          }

          if (data.user?.id !== usuarioId) {
            sesionValida.current = false;
            setBloqueado(true);

            throw new Error(
              "La sesión cambió. Actualiza la página."
            );
          }

          const guardada =
            localStorage.getItem(claveSolicitud);

          let solicitud: SolicitudPendiente;

          if (guardada) {
            try {
              solicitud = leerSolicitud(
                guardada,
                canjeId,
                usuarioId
              );
            } catch {
              setBloqueado(true);

              throw new Error(
                "Solicitud pendiente no válida. Contacta con soporte."
              );
            }

            if (
              !pendiente ||
              pendiente.requestId !==
                solicitud.requestId ||
              pendiente.motivo !== solicitud.motivo
            ) {
              setPendiente(solicitud);
              setMotivo(solicitud.motivo);

              throw new Error(
                "Se recuperó una solicitud pendiente. Revisa el motivo y pulsa Reintentar devolución."
              );
            }
          } else {
            if (pendiente) {
              setBloqueado(true);
              router.refresh();

              throw new Error(
                "La solicitud pendiente cambió. Verifica el historial y actualiza la página."
              );
            }

            solicitud = {
              requestId: crypto.randomUUID(),
              canjeId,
              usuarioId,
              motivo: motivoLimpio,
            };
          }

          const serializada =
            JSON.stringify(solicitud);

          if (
            localStorage.getItem(claveSolicitud) !==
            guardada
          ) {
            throw new Error(
              "La solicitud cambió en otra pestaña. Actualiza la página."
            );
          }

          localStorage.setItem(
            claveSolicitud,
            serializada
          );

          setPendiente(solicitud);

          if (!sesionValida.current) return;

          const { error } = await supabase.rpc(
            "revertir_canje_seguro",
            {
              p_redemption_id: canjeId,
              p_reason: solicitud.motivo,
              p_request_id: solicitud.requestId,
              p_expected_user_id: usuarioId,
            }
          );

          if (!sesionValida.current) return;

          if (error) {
            const erroresDefinitivos = [
              "El canje ya fue revertido",
              "Canje sin movimiento original verificable",
              "Canje no disponible",
              "Canje no disponible o sin autorización",
              "Solicitud cancelada",
            ];

            if (
              error.code === "P0001" &&
              erroresDefinitivos.includes(
                error.message
              )
            ) {
              if (
                localStorage.getItem(
                  claveSolicitud
                ) === serializada
              ) {
                localStorage.removeItem(
                  claveSolicitud
                );
              }

              setPendiente(null);
              setBloqueado(true);
              router.refresh();

              throw new Error(error.message);
            }

            throw new Error(
              "No fue posible confirmar la devolución. Reintenta la misma solicitud."
            );
          }

          if (
            localStorage.getItem(claveSolicitud) ===
            serializada
          ) {
            localStorage.removeItem(
              claveSolicitud
            );
          }

          setPendiente(null);
          setCompletado(true);
          setAbierto(false);
          setEsError(false);
          setMensaje(
            "Canje revertido correctamente. Puntos devueltos al cliente."
          );

          router.refresh();
        }
      );
    } catch (error) {
      setEsError(true);
      setMensaje(
        error instanceof Error
          ? error.message
          : "No fue posible confirmar la devolución."
      );
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  return (
    <div
      style={{
        borderTop: "1px solid #374151",
        marginTop: 16,
        paddingTop: 16,
      }}
    >
      {!abierto &&
        !completado &&
        !bloqueado && (
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <button
              type="button"
              disabled={!cargado || guardando}
              onClick={() => {
                setAbierto(true);
                setMensaje("");
              }}
              style={{
                ...estiloBoton,
                background: "#92400E",
                color: "#FFFFFF",
              }}
            >
              ↶ Revertir canje
            </button>
          </div>
        )}

      {abierto &&
        !completado &&
        !bloqueado && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void revertirCanje();
            }}
            style={{
              display: "grid",
              gap: 12,
            }}
          >
            <strong
              style={{ color: "#F5B942" }}
            >
              Devolución de {puntos} puntos
            </strong>

            <p
              style={{
                color: "#9CA3AF",
                fontSize: 14,
                margin: 0,
              }}
            >
              El canje original se conservará
              en el historial.
            </p>

            <label>
              Motivo de la devolución

              <textarea
                required
                maxLength={500}
                rows={3}
                value={motivo}
                disabled={
                  guardando || pendiente !== null
                }
                placeholder="Explica por qué se revierte este canje."
                onChange={(e) => {
                  setMotivo(e.target.value);
                  setMensaje("");
                }}
                style={{
                  display: "block",
                  width: "100%",
                  padding: 12,
                  marginTop: 8,
                  borderRadius: 8,
                  border: "1px solid #374151",
                  background: "#111827",
                  color: "#FFFFFF",
                  fontSize: 16,
                  boxSizing: "border-box",
                  resize: "vertical",
                }}
              />
            </label>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "flex-end",
                gap: 10,
              }}
            >
              {!pendiente && (
                <button
                  type="button"
                  disabled={guardando}
                  onClick={() => {
                    setAbierto(false);
                    setMotivo("");
                    setMensaje("");
                  }}
                  style={{
                    ...estiloBoton,
                    background: "#374151",
                    color: "#FFFFFF",
                  }}
                >
                  Cancelar
                </button>
              )}

              <button
                type="submit"
                disabled={
                  guardando ||
                  !cargado ||
                  bloqueado
                }
                style={{
                  ...estiloBoton,
                  background: "#F5B942",
                  color: "#111827",
                  opacity: guardando ? 0.6 : 1,
                }}
              >
                {guardando
                  ? "Procesando..."
                  : pendiente
                    ? "Reintentar devolución"
                    : "Confirmar devolución"}
              </button>
            </div>
          </form>
        )}

      {mensaje && (
        <p
          role="status"
          style={{
            color: esError
              ? "#F87171"
              : "#14B8A6",
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          {mensaje}
        </p>
      )}

      {bloqueado && (
        <a
          href="https://wa.me/573012507868"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: "#14B8A6",
            fontSize: 14,
          }}
        >
          Contactar con soporte
        </a>
      )}
    </div>
  );
}

const estiloBoton = {
  minHeight: 44,
  padding: "10px 14px",
  border: "none",
  borderRadius: 8,
  fontSize: 14,
  fontWeight: "bold" as const,
  cursor: "pointer",
};
