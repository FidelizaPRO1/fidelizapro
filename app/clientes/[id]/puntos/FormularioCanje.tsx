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

        if (guardada) {
          const solicitud = JSON.parse(guardada);

          const uuidValido =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

          if (
            typeof solicitud.recompensaId !== "string" ||
            !uuidValido.test(solicitud.recompensaId) ||
            typeof solicitud.requestId !== "string" ||
            !uuidValido.test(solicitud.requestId) ||
            solicitud.usuarioId !== usuarioActual
          ) {
            throw new Error(
              "Solicitud pendiente inválida o de otro usuario"
            );
          }

          setSolicitudPendiente(solicitud);
          setRecompensaId(solicitud.recompensaId);
          setEsError(true);
          setMensaje(
            "Existe un canje pendiente de confirmación. Reintenta la misma solicitud para verificar su resultado."
          );
        } else {
          setSolicitudPendiente(null);
          setRecompensaId("");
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

    async function realizarCanje() {
    if (
      bloqueoCanje.current ||
      guardando ||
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

        if (
          guardada !==
          (solicitudPendiente
            ? JSON.stringify(solicitudPendiente)
            : null)
        ) {
          setEsError(true);
          setMensaje(
            "La solicitud pendiente cambió en otra pestaña. Actualiza la página antes de continuar."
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

        const { data, error } = await supabase.rpc(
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
          `Canje realizado correctamente. Nuevo saldo: ${data} puntos.`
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
