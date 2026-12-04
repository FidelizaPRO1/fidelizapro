
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type SolicitudPendiente = {
  requestId: string;
  puntos: number;
  motivo: string;
  userId?: string;
};

function solicitudValida(
  solicitud: SolicitudPendiente | null
): solicitud is SolicitudPendiente {
  return (
    !!solicitud &&
    typeof solicitud.requestId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      solicitud.requestId
    ) &&
    Number.isSafeInteger(solicitud.puntos) &&
    solicitud.puntos > 0 &&
    ["Compra", "Visita"].includes(solicitud.motivo)
  );
}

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
  const sesionValida = useRef(false);

  const usuarioSesionActiva =
    useRef<string | null>(null);

  const versionSesion = useRef(0);

  function operacionSesionValida(
    versionInicial: number,
    usuarioInicial: string
  ) {
    return (
      sesionValida.current &&
      versionSesion.current === versionInicial &&
      usuarioSesionActiva.current === usuarioInicial
    );
  }

  function invalidarSesion(texto: string) {
    sesionValida.current = false;
    usuarioSesionActiva.current = null;
    versionSesion.current += 1;

    setPreparado(false);
    setSolicitudPendiente(null);
    setCantidad("");
    setMotivo("Compra");
    setEsError(true);
    setMensaje(texto);
  }

  async function obtenerUsuarioActual() {
    const supabase = createClient();

    const { data, error } =
      await supabase.auth.getUser();

    if (error || !data.user) {
      throw new Error(
        "No fue posible verificar la identidad del usuario."
      );
    }

    return data.user.id;
  }

  const claveSolicitud =
    `fidelizapro-puntos-pendientes-${clienteId}`;

  const claveBloqueo =
    `fidelizapro-bloqueo-puntos-${clienteId}`;

  useEffect(() => {
    let activo = true;

    let usuarioDeLaSesion:
      string | null | undefined = undefined;

    sesionValida.current = false;
    usuarioSesionActiva.current = null;
    versionSesion.current += 1;

    setPreparado(false);
    setSolicitudPendiente(null);
    setCantidad("");
    setMotivo("Compra");
    setMensaje("");
    setEsError(false);

    async function recuperarSolicitud() {
      try {
        const usuarioActual =
          await obtenerUsuarioActual();

        if (!activo) return;

        if (
          usuarioDeLaSesion !== undefined &&
          usuarioDeLaSesion !== usuarioActual
        ) {
          activo = false;

          invalidarSesion(
            "La sesión cambió durante la recuperación. Actualiza la página antes de continuar."
          );

          return;
        }

        usuarioDeLaSesion = usuarioActual;

        const guardada =
          localStorage.getItem(claveSolicitud);

        if (guardada) {
          const solicitud = JSON.parse(
            guardada
          ) as SolicitudPendiente | null;

          if (!solicitud || !solicitud.userId) {
            setEsError(true);
            setMensaje(
              "Existe una solicitud antigua sin usuario identificado. Contacta con soporte para resolverla de forma segura."
            );
            return;
          }

          if (solicitud.userId !== usuarioActual) {
            setEsError(true);
            setMensaje(
              "Existe una solicitud pendiente de otro usuario. Inicia sesión con la cuenta que la creó."
            );
            return;
          }

          if (!solicitudValida(solicitud)) {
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

        usuarioSesionActiva.current = usuarioActual;
        sesionValida.current = true;

        setPreparado(true);
      } catch {
        if (!activo) return;

        invalidarSesion(
          "No fue posible recuperar las solicitudes guardadas. No registres nuevos puntos hasta resolverlo."
        );
      }
    }

    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (!activo) return;

        const usuarioNuevo =
          sesion?.user.id ?? null;

       if (
  evento !== "SIGNED_OUT" &&
  usuarioDeLaSesion === undefined &&
  usuarioNuevo !== null
) {
  usuarioDeLaSesion = usuarioNuevo;
  return;
}

        if (
          evento !== "SIGNED_OUT" &&
          usuarioNuevo !== null &&
          usuarioNuevo === usuarioDeLaSesion
        ) {
          return;
        }

        activo = false;

        invalidarSesion(
          "La sesión cambió. Actualiza la página antes de continuar."
        );
      }
    );

    void recuperarSolicitud();

    return () => {
      activo = false;

      sesionValida.current = false;
      usuarioSesionActiva.current = null;
      versionSesion.current += 1;

      subscription.unsubscribe();
    };
  }, [claveSolicitud]);

  async function cancelarSolicitud() {
    if (
      bloqueo.current ||
      !preparado ||
      !solicitudPendiente
    ) {
      return;
    }

    const usuarioInicial =
      usuarioSesionActiva.current;

    const versionInicial =
      versionSesion.current;

    if (
      !usuarioInicial ||
      !operacionSesionValida(
        versionInicial,
        usuarioInicial
      )
    ) {
      invalidarSesion(
        "La sesión no es válida. Actualiza la página antes de cancelar la solicitud."
      );
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.locks ||
      typeof navigator.locks.request !== "function"
    ) {
      setEsError(true);
      setMensaje(
        "Tu navegador no permite cancelar solicitudes de forma segura."
      );
      return;
    }

    const confirmada = window.confirm(
      "¿Deseas cancelar esta solicitud pendiente? Si los puntos ya fueron registrados, no se eliminarán."
    );

    if (!confirmada) return;

    if (
      !operacionSesionValida(
        versionInicial,
        usuarioInicial
      )
    ) {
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
          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (!lock) {
            setEsError(true);
            setMensaje(
              "Otra pestaña está procesando esta solicitud. Espera y vuelve a intentarlo."
            );
            return;
          }

          const guardada =
            localStorage.getItem(claveSolicitud);

          const usuarioVerificado =
            await obtenerUsuarioActual();

          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (usuarioVerificado !== usuarioInicial) {
            invalidarSesion(
              "La sesión cambió durante la cancelación. Actualiza la página antes de continuar."
            );
            return;
          }

          if (!solicitudPendiente.userId) {
            setEsError(true);
            setMensaje(
              "Esta solicitud antigua no tiene un usuario identificado. Contacta con soporte."
            );
            return;
          }

          if (
            solicitudPendiente.userId !== usuarioVerificado
          ) {
            setEsError(true);
            setMensaje(
              "No puedes cancelar una solicitud que pertenece a otro usuario."
            );
            return;
          }

          if (!solicitudValida(solicitudPendiente)) {
            setEsError(true);
            setMensaje(
              "La solicitud pendiente no es válida. Contacta con soporte."
            );
            return;
          }

          if (
            !guardada ||
            guardada !== JSON.stringify(solicitudPendiente) ||
            localStorage.getItem(claveSolicitud) !== guardada
          ) {
            setEsError(true);
            setMensaje(
              "La solicitud guardada cambió. Actualiza la página y verifica el historial."
            );
            router.refresh();
            return;
          }

          const supabase = createClient();

        const { data, error } = await supabase.rpc(
  "cancelar_solicitud_puntos_segura",
  {
    p_customer_id: clienteId,
    p_request_id: solicitudPendiente.requestId,
    p_reason: "Cancelación solicitada por el usuario",
    p_expected_user_id: usuarioInicial,
  }
);

          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (error) {
            setEsError(true);

            if (error.code === "FP005") {
              setMensaje(
                "Solo el propietario o un administrador del negocio puede cancelar esta solicitud. La solicitud permanece protegida."
              );
              return;
            }

            if (error.code === "FP009") {
              setMensaje(
                "La sesión cambió. Actualiza la página antes de continuar."
              );
              return;
            }

            setMensaje(
              "No fue posible confirmar la cancelación. La solicitud permanece guardada. Verifica tu sesión y vuelve a intentarlo."
            );
            return;
          }

          if (
            data !== "cancelled" &&
            data !== "already_cancelled" &&
            data !== "already_processed"
          ) {
            setEsError(true);
            setMensaje(
              "No se pudo confirmar el estado de la solicitud. No registres nuevos puntos todavía."
            );
            return;
          }

          if (
            localStorage.getItem(claveSolicitud) !== guardada
          ) {
            setEsError(true);
            setMensaje(
              "La solicitud cambió durante la operación. Actualiza la página y verifica el historial."
            );
            router.refresh();
            return;
          }

          localStorage.removeItem(claveSolicitud);

          setSolicitudPendiente(null);
          setCantidad("");
          setMotivo("Compra");
          setEsError(false);

          if (data === "already_processed") {
            setMensaje(
              "La solicitud ya había sido procesada. Los puntos registrados se conservan."
            );
          } else {
            setMensaje(
              "Solicitud cancelada correctamente. No se agregarán puntos por esta solicitud."
            );
          }

          router.refresh();
        }
      );
    } catch {
      if (
        operacionSesionValida(
          versionInicial,
          usuarioInicial
        )
      ) {
        setEsError(true);
        setMensaje(
          "No fue posible confirmar la cancelación. Verifica tu conexión y vuelve a intentarlo."
        );
      }
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  async function sumarPuntos() {
    if (bloqueo.current || !preparado) return;

    const usuarioInicial =
      usuarioSesionActiva.current;

    const versionInicial =
      versionSesion.current;

    if (
      !usuarioInicial ||
      !operacionSesionValida(
        versionInicial,
        usuarioInicial
      )
    ) {
      invalidarSesion(
        "La sesión no es válida. Actualiza la página antes de registrar puntos."
      );
      return;
    }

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
          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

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
            if (!solicitudValida(solicitud)) {
              setEsError(true);
              setMensaje(
                "La solicitud guardada no es válida. Contacta con soporte antes de registrar nuevos puntos."
              );
              return;
            }

            const usuarioDeLaSolicitud =
              await obtenerUsuarioActual();

            if (
              !operacionSesionValida(
                versionInicial,
                usuarioInicial
              )
            ) {
              return;
            }

            if (usuarioDeLaSolicitud !== usuarioInicial) {
              invalidarSesion(
                "La sesión cambió durante la recuperación de la solicitud. Actualiza la página antes de continuar."
              );
              return;
            }

            if (
              !solicitud.userId ||
              solicitud.userId !== usuarioDeLaSolicitud
            ) {
              invalidarSesion(
                "La solicitud guardada no pertenece a tu usuario o no tiene una identidad válida. No puedes procesarla."
              );
              return;
            }

            if (
              localStorage.getItem(claveSolicitud) !== guardada
            ) {
              setEsError(true);
              setMensaje(
                "La solicitud guardada cambió. Actualiza la página antes de continuar."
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
                solicitud.motivo ||
              solicitudPendiente.userId !==
                solicitud.userId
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

            if (!["Compra", "Visita"].includes(motivo)) {
              setEsError(true);
              setMensaje(
                "Selecciona un motivo válido."
              );
              return;
            }

            const usuarioActual =
              await obtenerUsuarioActual();

            if (
              !operacionSesionValida(
                versionInicial,
                usuarioInicial
              )
            ) {
              return;
            }

            if (usuarioActual !== usuarioInicial) {
              invalidarSesion(
                "La sesión cambió durante la creación de la solicitud. Actualiza la página antes de continuar."
              );
              return;
            }

            solicitud = {
              requestId: crypto.randomUUID(),
              puntos,
              motivo,
              userId: usuarioActual,
            };
          }

          const usuarioVerificado =
            await obtenerUsuarioActual();

          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (usuarioVerificado !== usuarioInicial) {
            invalidarSesion(
              "La sesión cambió durante la operación. Actualiza la página antes de registrar puntos."
            );
            return;
          }

          if (!solicitud.userId) {
            setEsError(true);
            setMensaje(
              "Esta solicitud antigua no tiene un usuario identificado. Contacta con soporte para resolverla de forma segura."
            );
            return;
          }

          if (solicitud.userId !== usuarioVerificado) {
            setEsError(true);
            setMensaje(
              "Esta solicitud pertenece a otro usuario. Inicia sesión con la cuenta que la creó para continuar."
            );
            return;
          }

          if (
            localStorage.getItem(claveSolicitud) !== guardada
          ) {
            setEsError(true);
            setMensaje(
              "La solicitud guardada cambió. Actualiza la página antes de registrar puntos."
            );
            return;
          }

          localStorage.setItem(
            claveSolicitud,
            JSON.stringify(solicitud)
          );

          setSolicitudPendiente(solicitud);
          setCantidad(String(solicitud.puntos));
          setMotivo(solicitud.motivo);

          const supabase = createClient();

                   const { error } = await supabase.rpc(
            "registrar_movimiento_puntos_seguro",
            {
              p_customer_id: clienteId,
              p_points_change: solicitud.puntos,
              p_reason: solicitud.motivo,
              p_request_id: solicitud.requestId,
              p_expected_user_id: usuarioInicial,
            }
          );

          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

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

              case "FP008":
                setMensaje(
                  "La solicitud fue cancelada o su identificador no está disponible. No registres nuevos puntos hasta confirmar el estado de la solicitud pendiente."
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
            "Puntos agregados correctamente."
          );

          router.refresh();
        }
      );
    } catch {
      if (
        operacionSesionValida(
          versionInicial,
          usuarioInicial
        )
      ) {
        setEsError(true);

        setMensaje(
          "No fue posible confirmar la operación. Verifica la conexión y vuelve a intentarlo."
        );
      }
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

      {solicitudPendiente && (
        <button
          type="button"
          disabled={guardando || !preparado}
          onClick={() => void cancelarSolicitud()}
          style={{
            padding: 14,
            border: "1px solid #F87171",
            borderRadius: 8,
            background: "transparent",
            color: "#F87171",
            fontWeight: "bold",
            cursor:
              guardando || !preparado
                ? "not-allowed"
                : "pointer",
            opacity:
              guardando || !preparado ? 0.6 : 1,
          }}
        >
          Cancelar solicitud
        </button>
      )}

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
