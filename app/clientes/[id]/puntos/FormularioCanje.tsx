"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Recompensa = {
  id: string;
  name: string;
  points_required: number;
};

export default function FormularioCanje({
  clienteId,
  puntosDisponibles,
  recompensas,
}: {
  clienteId: string;
  puntosDisponibles: number;
  recompensas: Recompensa[];
}) {
  const router = useRouter();
  const bloqueoCanje = useRef(false);
  const [recompensaId, setRecompensaId] = useState("");
  
const [guardando, setGuardando] = useState(false);
const [mensaje, setMensaje] = useState("");
const [esError, setEsError] = useState(false);
const [solicitudPendiente, setSolicitudPendiente] = useState<{
  recompensaId: string;
  requestId: string;
  usuarioId: string;
} | null>(null);

const [usuarioId, setUsuarioId] = useState<string | null>(null);
const sesionValida = useRef(false);
const usuarioSesionActiva = useRef<string | null>(null);

const claveSolicitud = `fidelizapro-canje-pendiente-${clienteId}`;
const [solicitudCargada, setSolicitudCargada] = useState(false);

const [solicitudBloqueada, setSolicitudBloqueada] = useState<{
  requestId: string | null;
  contenidoOriginal: string;
} | null>(null);

const [identificadorRecuperado, setIdentificadorRecuperado] =
  useState("");

const [revisionConfirmada, setRevisionConfirmada] =
  useState(false);

  useEffect(() => {
    const supabase = createClient();
    let activo = true;
    let invalidada = false;

    setSolicitudCargada(false);
    setUsuarioId(null);
    sesionValida.current = false;
    usuarioSesionActiva.current = null;

    function invalidarSesion() {
      invalidada = true;
      sesionValida.current = false;
      usuarioSesionActiva.current = null;

      if (!activo) return;

      setUsuarioId(null);
      setSolicitudCargada(false);
      setEsError(true);
      setMensaje(
        "La sesión cambió. Actualiza la página antes de continuar."
      );
    }

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((evento, sesion) => {
        if (!activo) return;

        const usuarioActual = sesion?.user?.id ?? null;

        if (
          evento === "SIGNED_OUT" ||
          (
            usuarioSesionActiva.current !== null &&
            usuarioActual !== usuarioSesionActiva.current
          )
        ) {
          invalidarSesion();
        }
      });

    async function recuperarSolicitud() {
      try {
        const { data, error } =
          await supabase.auth.getUser();

        if (!activo || invalidada) return;

        if (error || !data.user) {
          invalidarSesion();
          return;
        }

        const usuarioActual = data.user.id;

        usuarioSesionActiva.current = usuarioActual;
        sesionValida.current = true;
        setUsuarioId(usuarioActual);

              const guardada =
          localStorage.getItem(claveSolicitud);

        setSolicitudBloqueada(null);
        setSolicitudPendiente(null);
        setRecompensaId("");

        if (guardada !== null) {
          let solicitud = null;

          try {
            solicitud = JSON.parse(guardada);
          } catch {
            solicitud = null;
          }

          const uuidValido =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

          const requestIdValido =
            typeof solicitud?.requestId === "string" &&
            uuidValido.test(solicitud.requestId);

          if (
            !requestIdValido ||
            typeof solicitud?.recompensaId !== "string" ||
            !uuidValido.test(solicitud.recompensaId) ||
            solicitud.usuarioId !== usuarioActual
          ) {
            setSolicitudBloqueada({
              requestId: requestIdValido
                ? solicitud.requestId
                : null,
              contenidoOriginal: guardada,
            });

            setSolicitudCargada(false);
            setEsError(true);
            setMensaje(
              requestIdValido
                ? "Existe una solicitud pendiente que requiere recuperación segura."
                : "Existe una solicitud dañada sin identificador válido. Se requiere revisión antes de continuar."
            );
            return;
          }

          setSolicitudPendiente(solicitud);
          setRecompensaId(solicitud.recompensaId);
          setEsError(true);
          setMensaje(
            "Existe un canje pendiente de confirmación. Reintenta la misma solicitud para verificar su resultado."
          );
        } else {
          setMensaje("");
          setEsError(false);
        }

        setSolicitudCargada(true);
      } catch {
        if (!activo || invalidada) return;

        setSolicitudCargada(false);
        setEsError(true);
        setMensaje(
          "No fue posible recuperar la solicitud pendiente de forma segura. Verifica el historial antes de continuar."
        );
      }
    }

    void recuperarSolicitud();

    return () => {
      activo = false;
      subscription.unsubscribe();
      sesionValida.current = false;
      usuarioSesionActiva.current = null;
    };
  }, [claveSolicitud]);

    const recompensa = recompensas.find(
    (item) => item.id === recompensaId
  );

  async function resolverSolicitudBloqueada() {
    if (
      bloqueoCanje.current ||
      guardando ||
      !solicitudBloqueada ||
      !usuarioId ||
      !sesionValida.current ||
      usuarioSesionActiva.current !== usuarioId
    ) return;

    const solicitud = solicitudBloqueada;
    const usuarioInicial = usuarioId;

    const uuidValido =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    const identificador =
      solicitud.requestId ??
      identificadorRecuperado.trim();

    if (!uuidValido.test(identificador)) {
      setEsError(true);
      setMensaje(
        "Debes proporcionar un identificador original válido."
      );
      return;
    }

    if (!solicitud.requestId) {
      if (!revisionConfirmada) {
        setEsError(true);
        setMensaje(
          "Debes confirmar la revisión administrativa de la solicitud."
        );
        return;
      }

      setEsError(true);
      setMensaje(
        "El identificador recuperado requiere verificación segura antes de desbloquear la solicitud."
      );
      return;
    }

    const confirmado = window.confirm(
      "¿Deseas resolver esta solicitud pendiente? Si ya fue procesada, se conservará el movimiento. Si no fue procesada, se cancelará de forma segura."
    );

    if (!confirmado) return;

    bloqueoCanje.current = true;
    setGuardando(true);
    setMensaje("");
    setEsError(false);

    try {
      if (!navigator.locks) {
        throw new Error(
          "El navegador no permite el bloqueo de seguridad requerido."
        );
      }

      await navigator.locks.request(
        `fidelizapro:canje:${clienteId}`,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            throw new Error(
              "Otra pestaña está procesando una solicitud."
            );
          }

          const supabase = createClient();

          const { data: datosUsuario, error: errorUsuario } =
            await supabase.auth.getUser();

          if (
            errorUsuario ||
            datosUsuario.user?.id !== usuarioInicial ||
            !sesionValida.current ||
            usuarioSesionActiva.current !== usuarioInicial
          ) {
            throw new Error(
              "La sesión cambió. Actualiza la página."
            );
          }

          if (
            localStorage.getItem(claveSolicitud) !==
            solicitud.contenidoOriginal
          ) {
            throw new Error(
              "La solicitud cambió en otra pestaña. Actualiza la página."
            );
          }

                    const { data, error } = await supabase.rpc(
            "recuperar_solicitud_canje_segura",
            {
              p_customer_id: clienteId,
              p_request_id: solicitud.requestId,
              p_reason: "Recuperación segura de solicitud de canje bloqueada",
              p_expected_user_id: usuarioInicial,
            }
          );

                    if (error) {
            if (error.code === "FP005") {
              throw new Error(
                "Solo el propietario o un administrador del negocio puede resolver esta solicitud pendiente."
              );
            }

            if (error.code === "FP009") {
              throw new Error(
                "La sesión cambió. Actualiza la página antes de continuar."
              );
            }

            throw new Error(
              "No fue posible verificar la solicitud de forma segura. La solicitud permanece protegida."
            );
          }

          if (
            !sesionValida.current ||
            usuarioSesionActiva.current !== usuarioInicial
          ) return;

          if (
            data !== "already_processed" &&
            data !== "already_cancelled" &&
            data !== "cancelled"
          ) {
            throw new Error(
              "El resultado de la solicitud no pudo confirmarse."
            );
          }

          if (
            localStorage.getItem(claveSolicitud) !==
            solicitud.contenidoOriginal
          ) {
            throw new Error(
              "La solicitud cambió. Actualiza la página."
            );
          }

          localStorage.removeItem(claveSolicitud);

          setSolicitudBloqueada(null);
          setSolicitudPendiente(null);
          setRecompensaId("");
          setSolicitudCargada(true);
          setEsError(false);

          setMensaje(
            data === "already_processed"
              ? "La solicitud ya fue procesada. Verifica el historial antes de realizar otro canje."
              : "Solicitud cancelada correctamente. Puedes continuar."
          );

          router.refresh();
        }
      );
    } catch (error) {
      setEsError(true);
      setMensaje(
        error instanceof Error
          ? error.message
          : "No fue posible resolver la solicitud de forma segura."
      );
    } finally {
      bloqueoCanje.current = false;
      setGuardando(false);
    }
  }
      async function realizarCanje() {
    if (
      bloqueoCanje.current ||
      guardando ||
      solicitudBloqueada !== null ||
      !solicitudCargada ||
      !sesionValida.current ||
      !usuarioId ||
      usuarioSesionActiva.current !== usuarioId
    ) return;

    const usuarioInicial = usuarioId;

    if (!solicitudPendiente) {
      if (!recompensa) return;

      if (puntosDisponibles < recompensa.points_required) {
        setEsError(true);
        setMensaje("El cliente no tiene puntos suficientes.");
        return;
      }

      const confirmado = window.confirm(
        `¿Confirmas el canje de "${recompensa.name}" por ${recompensa.points_required} puntos? Esta operación descontará puntos del cliente.`
      );

      if (!confirmado) return;
    }

    bloqueoCanje.current = true;
    setGuardando(true);
    setMensaje("");
    setEsError(false);

    try {
      const supabase = createClient();

      async function ejecutarCanje() {
        const { data: datosUsuario, error: errorUsuario } =
          await supabase.auth.getUser();

        if (
          errorUsuario ||
          datosUsuario.user?.id !== usuarioInicial ||
          !sesionValida.current ||
          usuarioSesionActiva.current !== usuarioInicial
        ) {
          setEsError(true);
          setMensaje(
            "La sesión cambió. Actualiza la página antes de continuar."
          );
          return;
        }

               const guardada = localStorage.getItem(claveSolicitud);

        let solicitudCoincide = false;

        if (!solicitudPendiente) {
          solicitudCoincide = guardada === null;
        } else if (guardada !== null) {
          try {
            const almacenada = JSON.parse(guardada);

            solicitudCoincide =
              almacenada?.requestId === solicitudPendiente.requestId &&
              almacenada?.recompensaId === solicitudPendiente.recompensaId &&
              almacenada?.usuarioId === solicitudPendiente.usuarioId;
          } catch {
            solicitudCoincide = false;
          }
        }

        if (!solicitudCoincide) {
          setEsError(true);
          setMensaje(
            "La solicitud pendiente cambió o está dañada. Actualiza la página antes de continuar."
          );
          return;
        }

        if (
          solicitudPendiente &&
          solicitudPendiente.usuarioId !== usuarioInicial
        ) {
          setEsError(true);
          setMensaje(
            "La solicitud pertenece a otro usuario."
          );
          return;
        }

        const idRecompensa =
          solicitudPendiente?.recompensaId ?? recompensa?.id;

        if (!idRecompensa) return;

        const requestId =
          solicitudPendiente?.requestId ?? crypto.randomUUID();

        const nuevaSolicitud = {
          recompensaId: idRecompensa,
          requestId,
          usuarioId: usuarioInicial,
        };

        const solicitudSerializada =
          JSON.stringify(nuevaSolicitud);

        localStorage.setItem(
          claveSolicitud,
          solicitudSerializada
        );

        setSolicitudPendiente(nuevaSolicitud);

                const { error } = await supabase.rpc(
          "canjear_recompensa_segura",
          {
            p_customer_id: clienteId,
            p_reward_id: idRecompensa,
            p_request_id: requestId,
            p_expected_user_id: usuarioInicial,
          }
        );

        if (
          !sesionValida.current ||
          usuarioSesionActiva.current !== usuarioInicial
        ) {
          return;
        }

        if (error) {
          const erroresDefinitivos = [
            "El cliente no tiene puntos suficientes",
            "Recompensa no disponible",
            "La recompensa tiene un costo inválido",
            "Cliente no disponible o sin autorización",
            "Solicitud cancelada",
          ];

          const errorDefinitivo =
            error.code === "P0001" &&
            erroresDefinitivos.includes(error.message);

          if (
            errorDefinitivo &&
            localStorage.getItem(claveSolicitud) ===
              solicitudSerializada
          ) {
            localStorage.removeItem(claveSolicitud);
            setSolicitudPendiente(null);
          }

          setEsError(true);

          if (error.code === "FP009") {
            setMensaje(
              "La sesión cambió. Actualiza la página antes de continuar."
            );
            return;
          }

          setMensaje(
            errorDefinitivo
              ? "Error: " + error.message
              : "No se pudo confirmar el resultado del canje. Reintenta la misma solicitud. No inicies otro canje."
          );

          return;
        }

        if (
          localStorage.getItem(claveSolicitud) ===
          solicitudSerializada
        ) {
          localStorage.removeItem(claveSolicitud);
        }

                setSolicitudPendiente(null);
        setEsError(false);
        setMensaje(
          "Canje realizado correctamente."
        );
        setRecompensaId("");
        router.refresh();
      }

      if (!navigator.locks) {
        setEsError(true);
        setMensaje(
          "Este navegador no permite realizar el canje con el bloqueo de seguridad requerido."
        );
        return;
      }

      await navigator.locks.request(
        `fidelizapro:canje:${clienteId}`,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            setEsError(true);
            setMensaje(
              "Otra pestaña está procesando un canje de este cliente. Espera a que termine y actualiza esta página."
            );
            return;
          }

          await ejecutarCanje();
        }
      );

    } catch {
      setEsError(true);
      setMensaje(
        "No fue posible confirmar el canje. Verifica el historial o recupera la solicitud pendiente antes de iniciar otro."
      );
    } finally {
      bloqueoCanje.current = false;
      setGuardando(false);
    }
  }
  return (
  <section>

      <p style={{ color: "#9CA3AF" }}>
        Selecciona una recompensa disponible para este cliente.
      </p>

      {recompensas.length === 0 && !solicitudPendiente ? (
        <p style={{ color: "#F5B942" }}>
          Este negocio todavía no tiene recompensas activas.
        </p>
      ) : (
    
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void realizarCanje();
          }}
          style={{ display: "grid", gap: 16 }}
        >
          <label htmlFor="recompensa-canje">
            Recompensa
          </label>

                   <select
            id="recompensa-canje"
            required={!solicitudPendiente}
            disabled={
              guardando ||
              !solicitudCargada ||
              solicitudPendiente !== null
            }
            value={recompensaId}
            onChange={(e) => {
              if (
                bloqueoCanje.current ||
                solicitudPendiente ||
                !solicitudCargada
              ) return;

              setRecompensaId(e.target.value);
              setMensaje("");
              setEsError(false);
            }}

            style={{
              padding: 14,
              borderRadius: 8,
              border: "1px solid #374151",
              background: "#111827",
              color: "#FFFFFF",
              width: "100%",
            }}
          >
            <option value="">Seleccionar recompensa</option>

            {recompensas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.points_required} puntos
              </option>
            ))}
          </select>

          {recompensa && (
            <p style={{ color: "#14B8A6" }}>
              Costo: {recompensa.points_required} puntos.
              {" "}
              Saldo actual: {puntosDisponibles} puntos.
            </p>
          )}

                    <button
            type="submit"
            disabled={
              guardando ||
              !solicitudCargada ||
              (!solicitudPendiente &&
                (!recompensa ||
                  puntosDisponibles <
                    (recompensa?.points_required ?? 0)))
            }
            style={{
              padding: 14,
              border: 0,
              borderRadius: 8,
              background: "#F5B942",
              color: "#111827",
              fontWeight: "bold",
              cursor: guardando ? "wait" : "pointer",
              opacity:
                guardando ||
                !solicitudCargada ||
                (!solicitudPendiente &&
                  (!recompensa ||
                    puntosDisponibles <
                      (recompensa?.points_required ?? 0)))
                  ? 0.6
                  : 1,
            }}
          >
            {guardando
              ? "Procesando..."
              : solicitudPendiente
                ? "Recuperar canje pendiente"
                                : "Confirmar canje"}
          </button>
        </form>
      )}

            {solicitudBloqueada && (
        <div
          style={{
            marginTop: 16,
            padding: 16,
            border: "1px solid #F5B942",
            borderRadius: 10,
            background: "#111827",
          }}
        >
          <p
            style={{
              color: "#F5B942",
              fontWeight: "bold",
              marginTop: 0,
            }}
          >
            Solicitud pendiente bloqueada
          </p>

          <p style={{ color: "#D1D5DB", fontSize: 14 }}>
            {solicitudBloqueada.requestId
              ? "Verifica y resuelve la solicitud anterior antes de realizar un nuevo canje."
              : "La solicitud no tiene un identificador válido. Contacta al administrador para revisar el historial y resolver el bloqueo de forma segura."}
          </p>

                    {!solicitudBloqueada.requestId && (
            <div style={{ display: "grid", gap: 12, marginBottom: 16 }}>
              <label htmlFor="identificador-recuperado">
                Identificador original de la solicitud
              </label>

              <input
                id="identificador-recuperado"
                type="text"
                value={identificadorRecuperado}
                disabled={guardando}
                placeholder="Identificador UUID original"
                onChange={(e) => {
                  setIdentificadorRecuperado(e.target.value);
                  setRevisionConfirmada(false);
                }}
                style={{
                  padding: 12,
                  width: "100%",
                  boxSizing: "border-box",
                  borderRadius: 8,
                  border: "1px solid #374151",
                  background: "#111827",
                  color: "#FFFFFF",
                }}
              />

              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  color: "#D1D5DB",
                  fontSize: 14,
                }}
              >
                <input
                  type="checkbox"
                  checked={revisionConfirmada}
                  disabled={guardando}
                  onChange={(e) =>
                    setRevisionConfirmada(e.target.checked)
                  }
                />

                <span>
                  He revisado el historial y dispongo de evidencia
                  del identificador original de esta solicitud.
                </span>
              </label>
            </div>
          )}

          {solicitudBloqueada.requestId && (
            <button
              type="button"
              disabled={guardando || !usuarioId}
              onClick={() => {
                void resolverSolicitudBloqueada();
              }}
              style={{
                padding: 14,
                width: "100%",
                border: 0,
                borderRadius: 8,
                background: "#F5B942",
                color: "#111827",
                fontWeight: "bold",
                cursor: guardando ? "wait" : "pointer",
                opacity: guardando || !usuarioId ? 0.6 : 1,
              }}
            >
              {guardando
                ? "Verificando solicitud..."
                : "Resolver solicitud pendiente"}
            </button>
          )}
        </div>
      )}

      {mensaje && (
        <p
          role="status"
          style={{
            color: esError ? "#FCA5A5" : "#14B8A6",
            marginTop: 16,
          }}
        >
          {mensaje}
        </p>
      )}
    </section>
  );
}
