
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Canal = "in_person" | "remote";

type Recompensa = {
  earned_reward_id: string;
  program_id: string;
  reward_name: string;
  cycle_number: number;
  earned_at: string;
  expires_at: string;
  redeemed_at: string | null;
  expired_at: string | null;
  reversed_at: string | null;
  status: "available" | "redeemed" | "expired" | "reversed";
  can_redeem: boolean;
  remaining_seconds: number;
  redemption_id: string | null;
  redemption_channel: Canal | null;
  redeemed_by: string | null;
};

type Solicitud = {
  p_business_id: string;
  p_earned_reward_id: string;
  p_expected_user_id: string;
  p_request_id: string;
  p_redemption_channel: Canal;
};

type Props = {
  negocioId: string;
  clienteId: string;
  usuarioId: string;
  motorActivo: boolean;
};

const uuidValido = (valor: unknown): valor is string =>
  typeof valor === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor
  );

const etiquetasEstado = {
  available: "Disponible",
  redeemed: "Canjeada",
  expired: "Vencida",
  reversed: "Revertida",
};

function formatoFecha(fecha: string | null) {
  if (!fecha) return "—";

  return new Date(fecha).toLocaleString("es-CO");
}

function colorVencimiento(segundos: number) {
  if (segundos <= 7 * 86400) return "#DC2626";
  if (segundos <= 15 * 86400) return "#D97706";

  return "#16A34A";
}

function dividirTiempo(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));

  return [
    {
      valor: Math.floor(total / 86400),
      etiqueta: "Días",
    },
    {
      valor: Math.floor((total % 86400) / 3600),
      etiqueta: "Horas",
    },
    {
      valor: Math.floor((total % 3600) / 60),
      etiqueta: "Minutos",
    },
    {
      valor: total % 60,
      etiqueta: "Segundos",
    },
  ];
}

export default function FormularioCanjeIntegral({
  negocioId,
  clienteId,
  usuarioId,
  motorActivo,
}: Props) {
  const router = useRouter();

  const [supabase] = useState(() => createClient());

  const [recompensas, setRecompensas] =
    useState<Recompensa[]>([]);

  const [canales, setCanales] =
    useState<Record<string, Canal>>({});

  const [pendiente, setPendiente] =
    useState<Solicitud | null>(null);

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [preparado, setPreparado] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);

  const [tiempoServidor, setTiempoServidor] =
    useState(0);

  const referenciaTiempo = useRef({
    servidor: 0,
    monotono: 0,
  });

  const ejecutando = useRef(false);
  const sesionValida = useRef(true);

  const clave =
    `fidelizapro-canje-integral-` +
    `${negocioId}-${clienteId}`;

  const claveBloqueo = `${clave}-bloqueo`;

  function mostrarMensaje(
    texto: string,
    esError = false
  ) {
    setMensaje(texto);
    setError(esError);
  }

  function solicitudValida(
    valor: unknown
  ): valor is Solicitud {
    if (!valor || typeof valor !== "object") {
      return false;
    }

    const s = valor as Solicitud;

    return (
      s.p_business_id === negocioId &&
      s.p_expected_user_id === usuarioId &&
      uuidValido(s.p_earned_reward_id) &&
      uuidValido(s.p_request_id) &&
      (
        s.p_redemption_channel === "in_person" ||
        s.p_redemption_channel === "remote"
      )
    );
  }

  function leerPendiente(): Solicitud | null {
    const guardado = localStorage.getItem(clave);

    if (!guardado) return null;

    const datos: unknown = JSON.parse(guardado);

    if (!solicitudValida(datos)) {
      throw new Error(
        "Existe una solicitud de canje incompatible."
      );
    }

    return datos;
  }

  async function verificarSesion() {
    if (!sesionValida.current) {
      throw new Error("La sesión ha cambiado.");
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (
      authError ||
      !user ||
      user.id !== usuarioId ||
      !sesionValida.current
    ) {
      throw new Error(
        "No se pudo verificar la sesión actual."
      );
    }
  }

  async function cargarRecompensas() {
    await verificarSesion();

    const inicio = performance.now();

    const { data, error: rpcError } =
      await supabase.rpc(
        "consultar_recompensas_obtenidas_cliente",
        {
          p_business_id: negocioId,
          p_customer_id: clienteId,
          p_expected_user_id: usuarioId,
        }
      );

    if (
      rpcError ||
      !data ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      !Array.isArray(data.rewards)
    ) {
      throw new Error(
        "No se pudieron consultar las recompensas."
      );
    }

    const servidor = Date.parse(data.server_time);

    if (!Number.isFinite(servidor)) {
      throw new Error(
        "No se pudo verificar la hora del servidor."
      );
    }

    const ahora = performance.now();

    const tiempoEstimado =
      servidor + Math.max(0, ahora - inicio);

    await verificarSesion();

    referenciaTiempo.current = {
      servidor: tiempoEstimado,
      monotono: ahora,
    };

    setTiempoServidor(tiempoEstimado);

    setRecompensas(data.rewards as Recompensa[]);

    return data.rewards as Recompensa[];
  }

  useEffect(() => {
    let activo = true;

    sesionValida.current = true;

    setPreparado(false);
    setBloqueado(false);
    setCargando(true);
    setPendiente(null);
    setRecompensas([]);

    async function iniciar() {
      try {
        const solicitud = leerPendiente();

        if (!activo) return;

        setPendiente(solicitud);

        if (solicitud) {
          mostrarMensaje(
            "Existe un canje pendiente de confirmación."
          );
        }

        if (motorActivo || solicitud) {
          await cargarRecompensas();
        }
      } catch (e) {
        if (!activo) return;

        setBloqueado(true);

        mostrarMensaje(
          e instanceof Error
            ? e.message
            : "No se pudo preparar el formulario.",
          true
        );
      } finally {
        if (activo) {
          setPreparado(true);
          setCargando(false);
        }
      }
    }

    void iniciar();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (
          evento === "SIGNED_OUT" ||
          (
            evento === "SIGNED_IN" &&
            sesion?.user.id !== usuarioId
          )
        ) {
          sesionValida.current = false;

          setBloqueado(true);
          setRecompensas([]);

          mostrarMensaje(
            "La sesión ha cambiado. Actualiza la página.",
            true
          );
        }
      }
    );

    function sincronizar(evento: StorageEvent) {
      if (
        evento.key !== clave &&
        evento.key !== null
      ) {
        return;
      }

      try {
        setPendiente(leerPendiente());
      } catch {
        setBloqueado(true);

        mostrarMensaje(
          "Existe una solicitud incompatible en otra pestaña.",
          true
        );
      }
    }

    window.addEventListener(
      "storage",
      sincronizar
    );

    return () => {
      activo = false;

      subscription.unsubscribe();

      window.removeEventListener(
        "storage",
        sincronizar
      );
    };
  }, [clave, usuarioId, motorActivo, supabase]);

  useEffect(() => {
    const intervalo = window.setInterval(() => {
      const referencia = referenciaTiempo.current;

      if (referencia.servidor > 0) {
        setTiempoServidor(
          referencia.servidor +
          Math.max(
            0,
            performance.now() -
              referencia.monotono
          )
        );
      }
    }, 1000);

    return () => {
      window.clearInterval(intervalo);
    };
  }, []);

  function segundosRestantes(
    recompensa: Recompensa
  ) {
    if (
      recompensa.status !== "available" ||
      !tiempoServidor
    ) {
      return 0;
    }

    return Math.max(
      0,
      Math.floor(
        (
          Date.parse(recompensa.expires_at) -
          tiempoServidor
        ) / 1000
      )
    );
  }

  async function ejecutarConBloqueo(
    accion: () => Promise<void>
  ) {
    if (
      ejecutando.current ||
      bloqueado ||
      !preparado
    ) {
      return;
    }

    ejecutando.current = true;
    setOcupado(true);

    try {
      if (!navigator.locks) {
        throw new Error(
          "Utiliza un navegador compatible con el bloqueo seguro."
        );
      }

      await navigator.locks.request(
        claveBloqueo,
        async () => {
          await verificarSesion();
          await accion();
        }
      );
    } catch (e) {
      mostrarMensaje(
        e instanceof Error
          ? e.message
          : "No se pudo confirmar el canje.",
        true
      );
    } finally {
      ejecutando.current = false;
      setOcupado(false);
    }
  }

  
  function limpiarConfirmada(
    solicitud: Solicitud
  ) {
    if (!sesionValida.current) {
      throw new Error(
        "La sesión cambió durante el canje."
      );
    }

    const guardada = leerPendiente();

    if (
      !guardada ||
      guardada.p_request_id !==
        solicitud.p_request_id
    ) {
      throw new Error(
        "La solicitud guardada ha cambiado."
      );
    }

    localStorage.removeItem(clave);

    setPendiente(null);

    router.refresh();
  }


  function limpiarCancelada(
    solicitud: Solicitud
  ) {
    if (!sesionValida.current) {
      throw new Error(
        "La sesión cambió durante la cancelación."
      );
    }

    const guardada = leerPendiente();

    if (
      !guardada ||
      guardada.p_request_id !==
        solicitud.p_request_id
    ) {
      throw new Error(
        "La solicitud guardada ha cambiado."
      );
    }

    localStorage.removeItem(clave);

    setPendiente(null);

    router.refresh();
  }

  async function enviarSolicitud(
    solicitud: Solicitud
  ) {
    await verificarSesion();

    const { data, error: rpcError } =
      await supabase.rpc(
        "confirmar_canje_recompensa_obtenida_segura",
        solicitud
      );

    if (rpcError) {
      mostrarMensaje(
        "No se recibió una confirmación válida. " +
        "La solicitud original se conserva.",
        true
      );

      return;
    }

    if (
      !data ||
      data.status !== "redeemed" ||
      !uuidValido(data.redemption_id) ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      data.earned_reward_id !==
        solicitud.p_earned_reward_id ||
      data.request_id !==
        solicitud.p_request_id ||
      data.redeemed_by !== usuarioId ||
      data.redemption_channel !==
        solicitud.p_redemption_channel
    ) {
      throw new Error(
        "La confirmación de canje es inconsistente."
      );
    }

    await verificarSesion();

    limpiarConfirmada(solicitud);

    mostrarMensaje(
      "Recompensa entregada y canjeada correctamente."
    );

    try {
      await cargarRecompensas();
    } catch {
      setBloqueado(true);

      mostrarMensaje(
        "Canje confirmado. Actualiza la página " +
        "para consultar el historial."
      );
    }
  }

  async function confirmarCanje(
    recompensa: Recompensa
  ) {
    if (
      !motorActivo ||
      pendiente ||
      !recompensa.can_redeem ||
      segundosRestantes(recompensa) <= 0
    ) {
      return;
    }

    await ejecutarConBloqueo(async () => {
      const anterior = leerPendiente();

      if (anterior) {
        setPendiente(anterior);

        mostrarMensaje(
          "Debes resolver primero el canje anterior.",
          true
        );

        return;
      }

      const actuales =
        await cargarRecompensas();

      const actual = actuales.find(
        (r) =>
          r.earned_reward_id ===
          recompensa.earned_reward_id
      );

      if (
        !actual ||
        actual.status !== "available" ||
        !actual.can_redeem ||
        actual.remaining_seconds <= 0
      ) {
        throw new Error(
          "La recompensa ya no está disponible."
        );
      }

      const canal =
        canales[actual.earned_reward_id] ??
        "in_person";

      const confirmar = window.confirm(
        `¿Confirmas la entrega de "${actual.reward_name}" ` +
        `mediante canje ${
          canal === "in_person"
            ? "presencial"
            : "remoto"
        }?`
      );

      if (!confirmar) return;

      const solicitud: Solicitud = {
        p_business_id: negocioId,
        p_earned_reward_id:
          actual.earned_reward_id,
        p_expected_user_id: usuarioId,
        p_request_id: crypto.randomUUID(),
        p_redemption_channel: canal,
      };

      await verificarSesion();

      localStorage.setItem(
        clave,
        JSON.stringify(solicitud)
      );

      setPendiente(solicitud);

      await enviarSolicitud(solicitud);
    });
  }

 
  async function recuperarCanje(
    reintentar: boolean
  ) {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe un canje pendiente."
        );

        return;
      }

      setPendiente(solicitud);

      await verificarSesion();

      const { data, error: rpcError } =
        await supabase.rpc(
          "consultar_estado_canje_recompensa_obtenida",
          {
            p_business_id: negocioId,
            p_customer_id: clienteId,
            p_earned_reward_id:
              solicitud.p_earned_reward_id,
            p_expected_user_id: usuarioId,
            p_request_id: solicitud.p_request_id,
            p_redemption_channel:
              solicitud.p_redemption_channel,
          }
        );

      if (
        rpcError ||
        !data ||
        data.business_id !== negocioId ||
        data.customer_id !== clienteId ||
        data.earned_reward_id !==
          solicitud.p_earned_reward_id ||
        data.request_id !== solicitud.p_request_id
      ) {
        throw new Error(
          "No se pudo verificar el estado original. " +
          "La solicitud se conserva."
        );
      }

      await verificarSesion();

      if (data.status === "redeemed") {
        if (
          !uuidValido(data.redemption_id) ||
          data.redeemed_by !== usuarioId ||
          data.redemption_channel !==
            solicitud.p_redemption_channel
        ) {
          throw new Error(
            "La confirmación recuperada es inconsistente."
          );
        }

        limpiarConfirmada(solicitud);

        mostrarMensaje(
          "El canje original ya estaba confirmado. " +
          "No se realizó una segunda entrega."
        );

        await cargarRecompensas();

        return;
      }

      if (data.status === "cancelled") {
        limpiarCancelada(solicitud);

        mostrarMensaje(
          "La solicitud original ya estaba cancelada."
        );

        return;
      }

      if (
        data.status !== "not_found" &&
        data.status !== "expired" &&
        data.status !== "reversed" &&
        data.status !== "redeemed_by_other_request"
      ) {
        throw new Error(
          "El servidor devolvió un estado desconocido."
        );
      }

      if (!reintentar) {
        mostrarMensaje(
          `Estado del servidor: ${data.status}. ` +
          "La solicitud original se conserva."
        );

        return;
      }

      if (!motorActivo) {
        throw new Error(
          "El motor integral está deshabilitado."
        );
      }

      if (data.status !== "not_found") {
        throw new Error(
          "Esta solicitud no permite reintentar " +
          "el canje. Primero revisa su estado."
        );
      }

      if (
        !window.confirm(
          "¿Reintentar el canje utilizando " +
          "exactamente el mismo identificador?"
        )
      ) {
        return;
      }

      await enviarSolicitud(solicitud);
    });
  }


  async function cancelarCanje() {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe una solicitud pendiente."
        );

        return;
      }

      if (!motorActivo) {
        throw new Error(
          "El motor integral está deshabilitado."
        );
      }

      if (
        !window.confirm(
          "¿Deseas cancelar esta solicitud de canje? " +
          "Se conservará el registro de cancelación."
        )
      ) {
        return;
      }

      await verificarSesion();

      const { data, error: rpcError } =
        await supabase.rpc(
          "cancelar_solicitud_canje_recompensa_obtenida",
          {
            p_business_id: negocioId,
            p_customer_id: clienteId,
            p_earned_reward_id:
              solicitud.p_earned_reward_id,
            p_expected_user_id: usuarioId,
            p_request_id: solicitud.p_request_id,
            p_redemption_channel:
              solicitud.p_redemption_channel,
            p_reason:
              "Cancelación solicitada por el responsable del negocio.",
          }
        );

      if (
        rpcError ||
        !data ||
        data.business_id !== negocioId ||
        data.customer_id !== clienteId ||
        data.earned_reward_id !==
          solicitud.p_earned_reward_id ||
        data.request_id !== solicitud.p_request_id
      ) {
        throw new Error(
          "No se pudo confirmar la cancelación. " +
          "La solicitud original se conserva."
        );
      }

      await verificarSesion();

      if (data.status === "redeemed") {
        if (
          !uuidValido(data.redemption_id) ||
          data.redeemed_by !== usuarioId ||
          data.redemption_channel !==
            solicitud.p_redemption_channel
        ) {
          throw new Error(
            "El canje confirmado no coincide con la solicitud."
          );
        }

        limpiarConfirmada(solicitud);

        mostrarMensaje(
          "El canje ya estaba confirmado. " +
          "No se realizó una reversión automática."
        );

        await cargarRecompensas();

        return;
      }

      if (
        data.status !== "cancelled" &&
        data.status !== "already_cancelled"
      ) {
        throw new Error(
          "El servidor no confirmó la cancelación."
        );
      }

      limpiarCancelada(solicitud);

      mostrarMensaje(
        "Solicitud cancelada correctamente. " +
        "El registro permanente se conserva."
      );

      await cargarRecompensas();
    });
  }


  if (
    !motorActivo &&
    !pendiente &&
    !bloqueado
  ) {
    return null;
  }

  const controlesBloqueados =
    ocupado ||
    bloqueado ||
    !preparado ||
    Boolean(pendiente) ||
    !motorActivo;

  const estiloBoton = {
    padding: "12px",
    border: 0,
    borderRadius: "10px",
    background: "#14B8A6",
    color: "#111827",
    fontWeight: 700,
    cursor: "pointer",
  };

  const estiloTarjeta = {
    border: "1px solid #94a3b8",
    borderRadius: "12px",
    padding: "16px",
    display: "grid",
    gap: "12px",
  };

  const disponibles = recompensas
    .filter(
      (r) =>
        r.status === "available" &&
        segundosRestantes(r) > 0
    )
    .sort(
      (a, b) =>
        Date.parse(a.expires_at) -
        Date.parse(b.expires_at)
    );

  const historial = recompensas
    .filter(
      (r) =>
        r.status !== "available" ||
        segundosRestantes(r) <= 0
    )
    .sort(
      (a, b) =>
        Date.parse(b.earned_at) -
        Date.parse(a.earned_at)
    );

  return (
    <section
      aria-busy={ocupado || cargando}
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
          Recompensas obtenidas
        </h2>

        <p style={{ opacity: 0.8 }}>
          Consulta las recompensas ganadas
          y confirma su entrega al cliente.
        </p>
      </header>

      {pendiente && (
        <div
          style={{
            ...estiloTarjeta,
            borderColor: "#D97706",
          }}
        >
          <strong>
            Canje pendiente de confirmación
          </strong>

          <small
            style={{
              overflowWrap: "anywhere",
            }}
          >
            Identificador: {
              pendiente.p_request_id
            }
          </small>

          <p>
            No entregues nuevamente la recompensa
            sin confirmar el canje original.
          </p>

          <button
            type="button"
            style={estiloBoton}
            disabled={
              ocupado ||
              bloqueado ||
              !preparado
            }
            onClick={() =>
              recuperarCanje(false)
            }
          >
            Consultar estado
          </button>

          
          <button
            type="button"
            style={estiloBoton}
            disabled={
              ocupado ||
              bloqueado ||
              !preparado ||
              !motorActivo
            }
            onClick={() =>
              recuperarCanje(true)
            }
          >
            Reintentar mismo canje
          </button>

          <button
            type="button"
            style={{
              ...estiloBoton,
              background: "#DC2626",
              color: "#FFFFFF",
            }}
            disabled={
              ocupado ||
              bloqueado ||
              !preparado ||
              !motorActivo
            }
            
            onClick={() =>
              cancelarCanje()
            }
          >
            Cancelar solicitud pendiente
          </button>
        </div>
      )}

      {cargando && (
        <p>Cargando recompensas...</p>
      )}


      {!cargando &&
        !bloqueado &&
        disponibles.length === 0 && (
          <p>
            No hay recompensas disponibles
            para reclamar.
          </p>
        )}

      {disponibles.map((recompensa) => {
        const segundos =
          segundosRestantes(recompensa);

        const color =
          colorVencimiento(segundos);

        return (
          <article
            key={recompensa.earned_reward_id}
            style={{
              ...estiloTarjeta,
              borderColor: color,
            }}
          >
            <strong
              style={{
                fontSize: "18px",
              }}
            >
              {recompensa.reward_name}
            </strong>

            <span style={{ color }}>
              Disponible para reclamar
            </span>

            <small>
              Obtenida: {
                formatoFecha(
                  recompensa.earned_at
                )
              }
            </small>

            <small>
              Fecha límite: {
                formatoFecha(
                  recompensa.expires_at
                )
              }
            </small>

            <strong style={{ color }}>
              Tiempo restante
            </strong>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(4, minmax(0, 1fr))",
                gap: "6px",
              }}
            >
              {dividirTiempo(segundos).map(
                (parte) => (
                  <div
                    key={parte.etiqueta}
                    style={{
                      border:
                        `1px solid ${color}`,
                      borderRadius: "8px",
                      padding: "8px 2px",
                      textAlign: "center",
                      minWidth: 0,
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        fontSize: "20px",
                        color,
                        fontVariantNumeric:
                          "tabular-nums",
                      }}
                    >
                      {String(
                        parte.valor
                      ).padStart(2, "0")}
                    </strong>

                    <small
                      style={{
                        fontSize: "11px",
                      }}
                    >
                      {parte.etiqueta}
                    </small>
                  </div>
                )
              )}
            </div>

            {segundos <= 3 * 86400 && (
              <p
                style={{
                  color: "#DC2626",
                  fontWeight: 600,
                }}
              >
                La recompensa está próxima
                a vencer.
              </p>
            )}

            <label>
              Modalidad de canje

              <select
                disabled={controlesBloqueados}
                value={
                  canales[
                    recompensa.earned_reward_id
                  ] ?? "in_person"
                }
                onChange={(event) =>
                  setCanales((actuales) => ({
                    ...actuales,
                    [recompensa.earned_reward_id]:
                      event.target.value as Canal,
                  }))
                }
                style={{
                  display: "block",
                  width: "100%",
                  padding: "12px",
                  marginTop: "8px",
                  border: "1px solid #94a3b8",
                  borderRadius: "10px",
                  background: "transparent",
                  color: "inherit",
                }}
              >
                <option value="in_person">
                  Presencial
                </option>

                <option value="remote">
                  Remoto
                </option>
              </select>
            </label>

            <button
              type="button"
              disabled={
                controlesBloqueados ||
                !recompensa.can_redeem ||
                segundos <= 0
              }
              onClick={() =>
                confirmarCanje(recompensa)
              }
              style={{
                ...estiloBoton,
                opacity:
                  controlesBloqueados ||
                  !recompensa.can_redeem
                    ? 0.5
                    : 1,
              }}
            >
              {ocupado
                ? "Procesando..."
                : "Confirmar entrega de recompensa"}
            </button>
          </article>
        );
      })}

      {historial.length > 0 && (
        <div
          style={{
            display: "grid",
            gap: "12px",
          }}
        >
          <h3>Historial de recompensas</h3>

          {historial.map((recompensa) => {
            const estado =
              recompensa.status === "available"
                ? "expired"
                : recompensa.status;

            return (
              <article
                key={recompensa.earned_reward_id}
                style={estiloTarjeta}
              >
                <strong>
                  {recompensa.reward_name}
                </strong>

                <span>
                  Estado: {
                    etiquetasEstado[estado]
                  }
                </span>

                <small>
                  Obtenida: {
                    formatoFecha(
                      recompensa.earned_at
                    )
                  }
                </small>

                {estado === "redeemed" && (
                  <>
                    <small>
                      Canjeada: {
                        formatoFecha(
                          recompensa.redeemed_at
                        )
                      }
                    </small>

                    <small>
                      Modalidad: {
                        recompensa.redemption_channel ===
                        "remote"
                          ? "Remoto"
                          : "Presencial"
                      }
                    </small>
                  </>
                )}

                {estado === "expired" && (
                  <small>
                    Vencimiento: {
                      formatoFecha(
                        recompensa.expires_at
                      )
                    }
                  </small>
                )}

                {estado === "reversed" && (
                  <small>
                    Revertida: {
                      formatoFecha(
                        recompensa.reversed_at
                      )
                    }
                  </small>
                )}
              </article>
            );
          })}
        </div>
      )}

      {mensaje && (
        <p
          role={error ? "alert" : "status"}
          style={{
            color: error
              ? "#DC2626"
              : "#16A34A",
            fontWeight: 600,
            overflowWrap: "anywhere",
          }}
        >
          {mensaje}
        </p>
      )}
    </section>
  );
}
