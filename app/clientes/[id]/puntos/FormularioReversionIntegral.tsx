
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Programa = {
  program_id: string;
  program_name: string;
  program_version: number;
  movement_id: string;
  quantity_change: number;
  balance_after: number;
  quantity_reversed: number | null;
};


type Operacion = {
  operation_id: string;
  request_id: string;
  business_id: string;
  customer_id: string;
  operation_type: string;
  purchase_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  product_quantity: number | null;
  monthly_period: string | null;
  accumulation_mode: string;
  created_by: string;
  created_by_name: string | null;
  created_at: string;
  status: "processed" | "reversed" | "incomplete";
  general_points: number | null;
  general_points_reversed: number | null;
  reversal_id: string | null;
  reversal_reason: string | null;
  reversed_by: string | null;
  reversed_by_name: string | null;
  reversed_at: string | null;
  can_request_reversal: boolean;
  programs: Programa[];
};

type CursorHistorial = {
  created_at: string;
  operation_id: string;
};

type Solicitud = {
  p_business_id: string;
  p_operation_id: string;
  p_expected_user_id: string;
  p_request_id: string;
  p_reason: string;
};

type Props = {
  negocioId: string;
  clienteId: string;
  usuarioId: string;
  motorActivo: boolean;
  puedeRevertir: boolean;
};

const uuidValido = (valor: unknown): valor is string =>
  typeof valor === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor
  );

const tiposOperacion: Record<string, string> = {
  purchase: "Compra",
  visit: "Visita",
  service: "Servicio",
  monthly_renewal: "Renovación mensual",
};

const modosAcumulacion: Record<string, string> = {
  single: "Programa individual",
  multiple_programs: "Múltiples programas",
  general_and_programs: "Saldo general y programas",
  general_only: "Solo saldo general",
};

const estadosOperacion = {
  processed: "Procesada",
  reversed: "Revertida",
  incomplete: "Incompleta",
};

function formatoFecha(fecha: string | null) {
  if (!fecha) return "—";

  return new Date(fecha).toLocaleString("es-CO");
}

function formatoMoneda(
  valor: number,
  moneda: string | null
) {
  try {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: moneda || "COP",
    }).format(valor);
  } catch {
    return `${valor} ${moneda || ""}`;
  }
}

export default function FormularioReversionIntegral({
  negocioId,
  clienteId,
  usuarioId,
  motorActivo,
  puedeRevertir,
}: Props) {
  const router = useRouter();

  const [supabase] = useState(() => createClient());

  const [operaciones, setOperaciones] =
    useState<Operacion[]>([]);

  const [motivos, setMotivos] =
    useState<Record<string, string>>({});

  const [pendiente, setPendiente] =
    useState<Solicitud | null>(null);

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [preparado, setPreparado] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  
  const [motorServidor, setMotorServidor] = useState(false);

  const [cursorHistorial, setCursorHistorial] =
    useState<CursorHistorial | null>(null);

  const ejecutando = useRef(false);
  const sesionValida = useRef(true);

  const clave =
    `fidelizapro-reversion-integral-` +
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
      uuidValido(s.p_operation_id) &&
      uuidValido(s.p_request_id) &&
      typeof s.p_reason === "string" &&
      s.p_reason.trim().length >= 1 &&
      s.p_reason.trim().length <= 500
    );
  }

  function leerPendiente(): Solicitud | null {
    const guardado = localStorage.getItem(clave);

    if (!guardado) return null;

    const datos: unknown = JSON.parse(guardado);

    if (!solicitudValida(datos)) {
      throw new Error(
        "Existe una solicitud de reversión incompatible."
      );
    }

    return datos;
  }

  async function verificarSesion() {
    if (!sesionValida.current || !puedeRevertir) {
      throw new Error(
        "La sesión o autorización no está disponible."
      );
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

  
  async function cargarHistorial(
    cursor: CursorHistorial | null = null
  ) {
    await verificarSesion();

    const { data, error: rpcError } =
      await supabase.rpc(
        "consultar_historial_operaciones_fidelizacion_paginado",
        {
          p_business_id: negocioId,
          p_customer_id: clienteId,
          p_expected_user_id: usuarioId,
          p_before_created_at:
            cursor?.created_at ?? null,
          p_before_operation_id:
            cursor?.operation_id ?? null,
        }
      );

    if (
      rpcError ||
      !data ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      data.can_manage_reversals !== true ||
      typeof data.loyalty_engine_enabled !== "boolean" ||
      typeof data.has_more !== "boolean" ||
      data.history_limit !== 20 ||
      !Array.isArray(data.operations) ||
      data.operations.length > 20
    ) {
      throw new Error(
        "No se pudo consultar el historial integral paginado."
      );
    }

    const registros = data.operations as Operacion[];

    if (
      registros.some(
        (o) =>
          !o ||
          o.business_id !== negocioId ||
          o.customer_id !== clienteId ||
          !uuidValido(o.operation_id) ||
          typeof o.created_at !== "string" ||
          !Number.isFinite(Date.parse(o.created_at)) ||
          !Array.isArray(o.programs) ||
          !["processed", "reversed", "incomplete"].includes(
            o.status
          )
      )
    ) {
      throw new Error(
        "El historial contiene registros inconsistentes."
      );
    }

    const identificadores = new Set(
      registros.map((o) => o.operation_id)
    );

    if (identificadores.size !== registros.length) {
      throw new Error(
        "La página contiene operaciones duplicadas."
      );
    }

    let siguienteCursor: CursorHistorial | null = null;

    if (data.has_more) {
      const ultimo =
        registros[registros.length - 1];

      if (
        registros.length !== 20 ||
        !ultimo ||
        !uuidValido(data.next_before_operation_id) ||
        typeof data.next_before_created_at !== "string" ||
        !Number.isFinite(
          Date.parse(data.next_before_created_at)
        ) ||
        data.next_before_operation_id !==
          ultimo.operation_id ||
        data.next_before_created_at !==
          ultimo.created_at
      ) {
        throw new Error(
          "El cursor del historial es inconsistente."
        );
      }

      siguienteCursor = {
        created_at: data.next_before_created_at,
        operation_id: data.next_before_operation_id,
      };

      if (
        cursor &&
        cursor.created_at === siguienteCursor.created_at &&
        cursor.operation_id === siguienteCursor.operation_id
      ) {
        throw new Error(
          "La paginación no avanzó correctamente."
        );
      }
    }

    if (
      cursor &&
      registros.some(
        (o) => o.operation_id === cursor.operation_id
      )
    ) {
      throw new Error(
        "El historial repitió la operación del cursor."
      );
    }

    await verificarSesion();

    setMotorServidor(
      data.loyalty_engine_enabled === true
    );

    if (cursor) {
      setOperaciones((anteriores) => {
        const combinadas = new Map<string, Operacion>();

        for (const operacion of anteriores) {
          combinadas.set(
            operacion.operation_id,
            operacion
          );
        }

        for (const operacion of registros) {
          combinadas.set(
            operacion.operation_id,
            operacion
          );
        }

        return Array.from(combinadas.values());
      });
    } else {
      setOperaciones(registros);
    }

    setCursorHistorial(siguienteCursor);

    return registros;
  }

  useEffect(() => {
    let activo = true;

    sesionValida.current = true;

    setPreparado(false);
    setBloqueado(false);
    setCargando(true);
    setPendiente(null);
    setOperaciones([]);
    setCursorHistorial(null);
    setMotorServidor(false);

    async function iniciar() {

      try {
        if (!puedeRevertir) return;

        const solicitud = leerPendiente();

        if (!activo) return;

        setPendiente(solicitud);

        if (solicitud) {
          mostrarMensaje(
            "Existe una reversión pendiente de confirmación."
          );
        }

        if (motorActivo || solicitud) {
          await cargarHistorial();
        }
      } catch (e) {
        if (!activo) return;

        setBloqueado(true);

        mostrarMensaje(
          e instanceof Error
            ? e.message
            : "No se pudo preparar el historial.",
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
          setOperaciones([]);
          setMotorServidor(false);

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
  }, [
    clave,
    usuarioId,
    motorActivo,
    puedeRevertir,
    supabase,
  ]);

  async function ejecutarConBloqueo(
    accion: () => Promise<void>
  ) {
    if (
      ejecutando.current ||
      bloqueado ||
      !preparado ||
      !puedeRevertir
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
          : "No se pudo completar la solicitud.",
        true
      );
    } finally {
      ejecutando.current = false;
      setOcupado(false);
    }
  }

  function verificarRespuesta(
    data: any,
    solicitud: Solicitud
  ) {
    if (
      !data ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      data.operation_id !== solicitud.p_operation_id ||
      data.request_id !== solicitud.p_request_id
    ) {
      throw new Error(
        "La respuesta del servidor no coincide con la solicitud."
      );
    }
  }

  function verificarReversion(
    data: any,
    solicitud: Solicitud
  ) {
    verificarRespuesta(data, solicitud);

    if (
      data.status !== "reversed" ||
      !uuidValido(data.reversal_id) ||
      data.reversed_by !== usuarioId
    ) {
      throw new Error(
        "La confirmación de reversión es inconsistente."
      );
    }
  }

  function limpiarSolicitud(
    solicitud: Solicitud
  ) {
    if (!sesionValida.current) {
      throw new Error(
        "La sesión cambió durante la operación."
      );
    }

    const guardada = leerPendiente();

    if (
      !guardada ||
      guardada.p_request_id !== solicitud.p_request_id ||
      guardada.p_operation_id !== solicitud.p_operation_id ||
      guardada.p_reason !== solicitud.p_reason
    ) {
      throw new Error(
        "La solicitud guardada ha cambiado."
      );
    }

    localStorage.removeItem(clave);

    setPendiente(null);

    router.refresh();
  }

  async function actualizarDespuesDeConfirmar() {
    try {
      await cargarHistorial();
    } catch {
      setBloqueado(true);

      mostrarMensaje(
        "La solicitud quedó resuelta. Actualiza la página para consultar el historial."
      );
    }
  }

  async function enviarSolicitud(
    solicitud: Solicitud
  ) {
    await verificarSesion();

    if (!motorActivo || !motorServidor) {
      throw new Error(
        "El motor integral está deshabilitado."
      );
    }

    const { data, error: rpcError } =
      await supabase.rpc(
        "revertir_operacion_fidelizacion_segura",
        solicitud
      );

    if (rpcError) {
      mostrarMensaje(
        "No se recibió una confirmación válida. " +
        "Consulta el estado de la solicitud original.",
        true
      );

      return;
    }

    verificarReversion(data, solicitud);

    await verificarSesion();

    limpiarSolicitud(solicitud);

    mostrarMensaje(
      "Operación revertida correctamente. " +
      "El historial original se conserva."
    );

    await actualizarDespuesDeConfirmar();
  }

  async function solicitarReversion(
    operacion: Operacion
  ) {
    if (
      !motorActivo ||
      !motorServidor ||
      !puedeRevertir ||
      pendiente ||
      !operacion.can_request_reversal ||
      operacion.status !== "processed"
    ) {
      return;
    }

    await ejecutarConBloqueo(async () => {
      const anterior = leerPendiente();

      if (anterior) {
        setPendiente(anterior);

        mostrarMensaje(
          "Debes resolver primero la reversión anterior.",
          true
        );

        return;
      }

      const motivo =
        (motivos[operacion.operation_id] || "").trim();

      if (
        motivo.length < 1 ||
        motivo.length > 500
      ) {
        throw new Error(
          "Escribe un motivo válido de reversión."
        );
      }


      await verificarSesion();

      const actual = operaciones.find(
        (o) =>
          o.operation_id === operacion.operation_id
      );

      if (
        !actual ||
        actual.business_id !== negocioId ||
        actual.customer_id !== clienteId ||
        !uuidValido(actual.operation_id) ||
        actual.status !== "processed" ||
        !actual.can_request_reversal ||
        !motorActivo ||
        !motorServidor
      ) {
        throw new Error(
          "La operación no está disponible para solicitar una reversión."
        );
      }


      if (
        !window.confirm(
          "¿Confirmas la solicitud de reversión de esta operación completa? " +
          "El servidor verificará los puntos, programas y recompensas asociados."
        )
      ) {
        return;
      }

      const solicitud: Solicitud = {
        p_business_id: negocioId,
        p_operation_id: actual.operation_id,
        p_expected_user_id: usuarioId,
        p_request_id: crypto.randomUUID(),
        p_reason: motivo,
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

  async function recuperarReversion(
    reintentar: boolean
  ) {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe una reversión pendiente."
        );

        return;
      }

      setPendiente(solicitud);

      const { data, error: rpcError } =
        await supabase.rpc(
          "consultar_estado_reversion_fidelizacion",
          {
            ...solicitud,
            p_customer_id: clienteId,
          }
        );

      if (rpcError) {
        throw new Error(
          "No se pudo verificar el estado original. " +
          "La solicitud se conserva."
        );
      }

      verificarRespuesta(data, solicitud);

      await verificarSesion();

      if (data.status === "reversed") {
        verificarReversion(data, solicitud);

        limpiarSolicitud(solicitud);

        mostrarMensaje(
          "La reversión original ya estaba confirmada. " +
          "No se realizó una segunda reversión."
        );

        await actualizarDespuesDeConfirmar();

        return;
      }

      if (data.status === "cancelled") {
        limpiarSolicitud(solicitud);

        mostrarMensaje(
          "La solicitud original ya estaba cancelada."
        );

        await actualizarDespuesDeConfirmar();

        return;
      }

      if (
        data.status !== "not_found" &&
        data.status !== "reversed_by_other_request"
      ) {
        throw new Error(
          "El servidor devolvió un estado desconocido."
        );
      }

      if (
        data.status === "reversed_by_other_request"
      ) {
        mostrarMensaje(
          "La operación ya fue revertida mediante otra solicitud. " +
          "Cancela la solicitud pendiente para resolverla."
        );

        return;
      }

      if (!reintentar) {
        mostrarMensaje(
          "No existe una reversión confirmada para esta solicitud. " +
          "Puedes consultar nuevamente, reintentar o cancelar."
        );

        return;
      }

      if (!motorActivo || !motorServidor) {
        throw new Error(
          "El motor integral está deshabilitado."
        );
      }

      if (
        !window.confirm(
          "¿Reintentar utilizando exactamente el mismo identificador?"
        )
      ) {
        return;
      }

      await enviarSolicitud(solicitud);
    });
  }

  async function cancelarReversion() {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe una solicitud pendiente."
        );

        return;
      }

      if (
        !window.confirm(
          "¿Cancelar esta solicitud de reversión? " +
          "Si ya fue ejecutada, se recuperará su confirmación."
        )
      ) {
        return;
      }

      await verificarSesion();

      const { data, error: rpcError } =
        await supabase.rpc(
          "cancelar_solicitud_reversion_fidelizacion",
          {
            ...solicitud,
            p_customer_id: clienteId,
            p_cancellation_reason:
              "Cancelación solicitada por el administrador.",
          }
        );

      if (rpcError) {
        throw new Error(
          "No se pudo confirmar la cancelación. " +
          "La solicitud original se conserva."
        );
      }

      verificarRespuesta(data, solicitud);

      await verificarSesion();

      if (data.status === "reversed") {
        verificarReversion(data, solicitud);

        limpiarSolicitud(solicitud);

        mostrarMensaje(
          "La reversión ya estaba confirmada. " +
          "No se realizó otra modificación de saldo."
        );

        await actualizarDespuesDeConfirmar();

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

      limpiarSolicitud(solicitud);

      mostrarMensaje(
        "Solicitud cancelada correctamente. " +
        "El registro permanente se conserva."
      );

      await actualizarDespuesDeConfirmar();
    });
  }

  if (!puedeRevertir) {
    return null;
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
    !motorActivo ||
    !motorServidor;

  const estiloBoton = {
    padding: "12px",
    border: 0,
    borderRadius: "10px",
    background: "#14B8A6",
    color: "#111827",
    fontWeight: 700,
    cursor: "pointer",
  };

  const estiloPeligro = {
    ...estiloBoton,
    background: "#DC2626",
    color: "#FFFFFF",
  };

  const estiloTarjeta = {
    border: "1px solid #94a3b8",
    borderRadius: "12px",
    padding: "16px",
    display: "grid",
    gap: "12px",
  };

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
          Historial de operaciones integrales
        </h2>

        <p style={{ opacity: 0.8 }}>
          Consulta las operaciones registradas y solicita
          reversiones autorizadas sin eliminar el historial.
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
            Reversión pendiente de confirmación
          </strong>

          <small
            style={{ overflowWrap: "anywhere" }}
          >
            Identificador: {pendiente.p_request_id}
          </small>

          <p>
            No registres otra reversión hasta resolver
            la solicitud original.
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
              recuperarReversion(false)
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
              !motorActivo ||
              !motorServidor
            }
            onClick={() =>
              recuperarReversion(true)
            }
          >
            Reintentar misma reversión
          </button>

          <button
            type="button"
            style={estiloPeligro}
            disabled={
              ocupado ||
              bloqueado ||
              !preparado
            }
            onClick={cancelarReversion}
          >
            Cancelar solicitud pendiente
          </button>
        </div>
      )}

      <button
        type="button"
        style={estiloBoton}
        disabled={
          ocupado ||
          cargando ||
          bloqueado ||
          !preparado
        }
        onClick={() =>
          ejecutarConBloqueo(async () => {
            await cargarHistorial();

            mostrarMensaje(
              "Historial actualizado."
            );
          })
        }
      >
        Actualizar historial
      </button>

      {cargando && (
        <p>Cargando operaciones...</p>
      )}

      {!cargando &&
        !bloqueado &&
        operaciones.length === 0 && (
          <p>
            No hay operaciones integrales registradas.
          </p>
        )}

      
      {!cargando &&
        !bloqueado &&
        operaciones.length > 0 && (
          <p
            style={{
              opacity: 0.8,
              fontSize: "14px",
            }}
          >
            Operaciones cargadas: {operaciones.length}.
            {" "}
            {cursorHistorial
              ? "Hay más operaciones disponibles."
              : "Historial completo cargado."}
          </p>
        )}


      {operaciones.map((operacion) => {
        const revertida =
          operacion.status === "reversed";

        const motivo =
          motivos[operacion.operation_id] || "";

        const colorEstado =
          revertida
            ? "#64748B"
            : operacion.status === "processed"
              ? "#16A34A"
              : "#D97706";

        return (
          <article
            key={operacion.operation_id}
            style={estiloTarjeta}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <strong style={{ fontSize: "18px" }}>
                {
                  tiposOperacion[operacion.operation_type] ||
                  operacion.operation_type
                }
              </strong>

              <strong style={{ color: colorEstado }}>
                {estadosOperacion[operacion.status]}
              </strong>
            </div>

            <small>
              Fecha: {formatoFecha(operacion.created_at)}
            </small>

            <small>
              Modalidad: {
                modosAcumulacion[operacion.accumulation_mode] ||
                operacion.accumulation_mode
              }
            </small>

            {operacion.purchase_amount !== null && (
              <strong>
                {
                  formatoMoneda(
                    operacion.purchase_amount,
                    operacion.currency_code
                  )
                }
              </strong>
            )}

            {operacion.service_name && (
              <span>
                Servicio: {operacion.service_name}
              </span>
            )}

            {operacion.product_quantity !== null && (
              <span>
                Cantidad: {operacion.product_quantity}
              </span>
            )}

            {operacion.monthly_period && (
              <span>
                Período mensual: {operacion.monthly_period}
              </span>
            )}

            <div
              style={{
                borderTop: "1px solid #94a3b8",
                paddingTop: "12px",
                display: "grid",
                gap: "8px",
              }}
            >
              <strong>Saldo general</strong>

              <span>
                Puntos registrados: {
                  operacion.general_points ?? "Sin confirmar"
                }
              </span>

              {revertida && (
                <span>
                  Puntos revertidos: {
                    operacion.general_points_reversed ?? "Sin confirmar"
                  }
                </span>
              )}
            </div>

            {operacion.programs.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gap: "8px",
                }}
              >
                <strong>Programas asociados</strong>

                {operacion.programs.map((programa) => (
                  <div
                    key={programa.movement_id}
                    style={{
                      ...estiloTarjeta,
                      padding: "12px",
                    }}
                  >
                    <strong>
                      {programa.program_name}
                    </strong>

                    <small>
                      Versión: {programa.program_version}
                    </small>

                    <span>
                      Progreso registrado: +{
                        programa.quantity_change
                      }
                    </span>

                    <span>
                      Progreso después del movimiento: {
                        programa.balance_after
                      }
                    </span>

                    {revertida && (
                      <span>
                        Cantidad revertida: {
                          programa.quantity_reversed ?? "Sin confirmar"
                        }
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <details>
              <summary
                style={{ cursor: "pointer" }}
              >
                Información de auditoría
              </summary>

              <div
                style={{
                  display: "grid",
                  gap: "8px",
                  paddingTop: "10px",
                  overflowWrap: "anywhere",
                }}
              >
                <small>
                  Operación: {operacion.operation_id}
                </small>

                <small>
                  Solicitud: {operacion.request_id}
                </small>

                
                <small>
                  Responsable de la operación:{" "}
                  <strong>
                    {operacion.created_by_name ||
                      "Nombre no disponible"}
                  </strong>
                </small>

                <small>
                  Identificador del responsable: {
                    operacion.created_by
                  }
                </small>

                {revertida && (
                  <>
                    <small>
                      Reversión: {operacion.reversal_id}
                    </small>

                    <small>
                      Responsable de reversión:{" "}
                      <strong>
                        {operacion.reversed_by_name ||
                          "Nombre no disponible"}
                      </strong>
                    </small>

                    <small>
                      Identificador del responsable de reversión: {
                        operacion.reversed_by
                      }
                    </small>
                  </>
                )}

              </div>
            </details>

            {revertida && (
              <div
                style={{
                  borderTop: "1px solid #94a3b8",
                  paddingTop: "12px",
                  display: "grid",
                  gap: "8px",
                }}
              >
                <strong>Operación revertida</strong>

                <span>
                  Motivo: {operacion.reversal_reason}
                </span>

                <small>
                  Fecha de reversión: {
                    formatoFecha(operacion.reversed_at)
                  }
                </small>

                <small>
                  El registro original se conserva.
                </small>
              </div>
            )}

            {operacion.status === "incomplete" && (
              <p style={{ color: "#D97706" }}>
                Operación pendiente de revisión.
                No se permite solicitar su reversión.
              </p>
            )}

            {operacion.status === "processed" &&
              operacion.can_request_reversal &&
              motorActivo &&
              motorServidor && (
                <div
                  style={{
                    display: "grid",
                    gap: "10px",
                    borderTop: "1px solid #94a3b8",
                    paddingTop: "12px",
                  }}
                >
                  <label>
                    Motivo obligatorio de reversión

                    <textarea
                      value={motivo}
                      maxLength={500}
                      rows={3}
                      disabled={controlesBloqueados}
                      placeholder="Escribe el motivo de la reversión..."
                      onChange={(event) =>
                        setMotivos((actuales) => ({
                          ...actuales,
                          [operacion.operation_id]:
                            event.target.value,
                        }))
                      }
                      style={{
                        display: "block",
                        width: "100%",
                        boxSizing: "border-box",
                        marginTop: "8px",
                        padding: "12px",
                        border: "1px solid #94a3b8",
                        borderRadius: "10px",
                        background: "transparent",
                        color: "inherit",
                        resize: "vertical",
                      }}
                    />
                  </label>

                  <small>
                    {motivo.length}/500 caracteres
                  </small>

                  <button
                    type="button"
                    style={{
                      ...estiloPeligro,
                      opacity:
                        controlesBloqueados ||
                        !motivo.trim()
                          ? 0.5
                          : 1,
                    }}
                    disabled={
                      controlesBloqueados ||
                      !motivo.trim()
                    }
                    onClick={() =>
                      solicitarReversion(operacion)
                    }
                  >
                    {
                      ocupado
                        ? "Procesando..."
                        : "Solicitar reversión completa"
                    }
                  </button>

                  <small>
                    La reversión está sujeta a las
                    validaciones de seguridad del servidor.
                  </small>
                </div>
              )}
          
          </article>
        );
      })}

      {cursorHistorial && (
        <button
          type="button"
          style={{
            ...estiloBoton,
            opacity:
              ocupado || cargando || bloqueado
                ? 0.5
                : 1,
          }}
          disabled={
            ocupado ||
            cargando ||
            bloqueado ||
            !preparado
          }
          onClick={() =>
            ejecutarConBloqueo(async () => {
              await cargarHistorial(cursorHistorial);

              mostrarMensaje(
                "Operaciones anteriores cargadas."
              );
            })
          }
        >
          {ocupado
            ? "Cargando operaciones..."
            : "Cargar más operaciones"}
        </button>
      )}

      {!cursorHistorial &&
        !cargando &&
        !bloqueado &&
        operaciones.length > 0 && (
          <p
            style={{
              opacity: 0.7,
              textAlign: "center",
              fontSize: "13px",
            }}
          >
            No hay más operaciones anteriores.
          </p>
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
