"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Regla = {
  id: string;
  name: string;
  rule_type: string;
  is_active: boolean;
  minimum_amount: number | null;
  maximum_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  required_months: number | null;
  grace_months: number;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  moneda: string;
  reglas: Regla[];
};

const tiposReglas = [
  {
    id: "purchase_amount",
    nombre: "Valor de compra",
    icono: "💰",
    descripcion: "Acumula según el importe de la compra.",
    ejemplo: "Compras superiores a un importe determinado.",
    nombreEjemplo: "Ej. Compras frecuentes",
  },
  {
    id: "eligible_service",
    nombre: "Servicio elegible",
    icono: "✂️",
    descripcion: "Acumula por un servicio específico.",
    ejemplo: "Cortes de cabello, reparaciones o servicios de mensajería.",
    nombreEjemplo: "Ej. Servicios de mensajería",
  },
  {
    id: "confirmed_purchase",
    nombre: "Compra confirmada",
    icono: "🛍️",
    descripcion: "Acumula por cada compra confirmada.",
    ejemplo: "Cada compra válida cuenta para obtener una recompensa.",
    nombreEjemplo: "Ej. Clientes compradores",
  },
  {
    id: "confirmed_visit",
    nombre: "Visita confirmada",
    icono: "📍",
    descripcion: "Acumula por cada visita confirmada.",
    ejemplo: "Premia a los clientes que visitan frecuentemente tu negocio.",
    nombreEjemplo: "Ej. Visitas frecuentes",
  },
  {
    id: "consecutive_months",
    nombre: "Renovaciones mensuales",
    icono: "📅",
    descripcion: "Premia la continuidad de pagos mensuales.",
    ejemplo: "Completar seis mensualidades para obtener un beneficio.",
    nombreEjemplo: "Ej. Membresía mensual",
  },
  {
    id: "product_quantity",
    nombre: "Cantidad de productos",
    icono: "📦",
    descripcion: "Acumula según las unidades adquiridas.",
    ejemplo: "Comprar diez unidades para obtener una recompensa.",
    nombreEjemplo: "Ej. Compras por unidades",
  },
];

const estiloCampo = {
  width: "100%",
  boxSizing: "border-box" as const,
  background: "#111827",
  color: "#F9FAFB",
  border: "1px solid #374151",
  borderRadius: "8px",
  padding: "12px",
  marginTop: "8px",
  marginBottom: "18px",
  fontSize: "14px",
  fontFamily: "inherit",
  minHeight: "44px",
  colorScheme: "dark" as const,
};

type SolicitudRegla = {
  p_business_id: string;
  p_expected_user_id: string;
  p_request_id: string;
  p_rule_id: string | null;
  p_rule_type: string;
  p_name: string;
  p_minimum_amount: number | null;
  p_maximum_amount: number | null;
  p_service_name: string | null;
  p_required_months: number | null;
  p_grace_months: number;
};

export default function FormularioReglas({
  negocioId,
  usuarioId,
  moneda,
  reglas,
}: Props) {
  const router = useRouter();

  const [supabase] = useState(() => createClient());

  const [reglaId, setReglaId] = useState("");
  const [tipo, setTipo] = useState("confirmed_purchase");
  const [nombre, setNombre] = useState("");
  const [minimo, setMinimo] = useState("");
  const [maximo, setMaximo] = useState("");
  const [servicio, setServicio] = useState("");
  const [meses, setMeses] = useState("3");
  const [gracia, setGracia] = useState("0");

  const [ocupado, setOcupado] = useState(false);
  const [preparado, setPreparado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const [pendiente, setPendiente] =
    useState<SolicitudRegla | null>(null);

  const bloqueo = useRef(false);

  const clave =
    `fidelizapro-regla-pendiente-${negocioId}-${usuarioId}`;

  const bloqueado =
    ocupado || !preparado || pendiente !== null;

  const reglaSeleccionada = tiposReglas.find(
    (regla) => regla.id === tipo
  );

  useEffect(() => {
    setPreparado(false);
    setPendiente(null);

    function cargarPendiente() {
      try {
        const guardado = localStorage.getItem(clave);

        if (guardado) {
          const solicitud = JSON.parse(guardado);

          if (
            solicitud.p_business_id !== negocioId ||
            solicitud.p_expected_user_id !== usuarioId ||
            typeof solicitud.p_request_id !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              solicitud.p_request_id
            )
          ) {
            throw new Error(
              "La solicitud guardada no es válida."
            );
          }

          setPendiente(solicitud);
        } else {
          setPendiente(null);
        }

        setPreparado(true);
      } catch {
        setPreparado(false);
        setError(
          "No se pudo recuperar el estado local. Actualiza la página antes de continuar."
        );
      }
    }

    cargarPendiente();

    function actualizarDesdeOtraPestana(
      evento: StorageEvent
    ) {
      if (
        evento.key === clave ||
        evento.key === null
      ) {
        cargarPendiente();
      }
    }

    window.addEventListener(
      "storage",
      actualizarDesdeOtraPestana
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (
          evento === "SIGNED_OUT" ||
          (
            sesion &&
            sesion.user.id !== usuarioId
          )
        ) {
          setPreparado(false);
          setError(
            "La sesión cambió. Actualiza la página."
          );
        }
      }
    );

    return () => {
      window.removeEventListener(
        "storage",
        actualizarDesdeOtraPestana
      );
      subscription.unsubscribe();
    };
  }, [clave, negocioId, usuarioId, supabase]);

  function limpiarFormulario() {
    setReglaId("");
    setTipo("confirmed_purchase");
    setNombre("");
    setMinimo("");
    setMaximo("");
    setServicio("");
    setMeses("3");
    setGracia("0");
  }

  function editarRegla(regla: Regla) {
    if (bloqueado) return;

    setMensaje("");
    setError("");
    setReglaId(regla.id);
    setTipo(regla.rule_type);
    setNombre(regla.name);
    setMinimo(
      regla.minimum_amount === null
        ? ""
        : String(regla.minimum_amount)
    );
    setMaximo(
      regla.maximum_amount === null
        ? ""
        : String(regla.maximum_amount)
    );
    setServicio(regla.service_name || "");
    setMeses(String(regla.required_months || 3));
    setGracia(String(regla.grace_months || 0));
  }

  async function verificarSesion() {
    const { data, error } =
      await supabase.auth.getUser();

    if (
      error ||
      !data.user ||
      data.user.id !== usuarioId
    ) {
      throw new Error(
        "La sesión cambió. Actualiza la página."
      );
    }
  }

  async function ejecutarAccion(
    accion: () => Promise<void>
  ) {
    if (bloqueo.current || !preparado) return;

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      if (!navigator.locks) {
        throw new Error(
          "Utiliza un navegador compatible con el guardado seguro."
        );
      }

      await navigator.locks.request(
        clave,
        async () => {
          await verificarSesion();
          await accion();
        }
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "No se pudo confirmar la operación."
      );
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  function leerSolicitud(): SolicitudRegla | null {
    const guardado = localStorage.getItem(clave);

    if (!guardado) return null;

    const solicitud = JSON.parse(guardado);

    if (
      solicitud.p_business_id !== negocioId ||
      solicitud.p_expected_user_id !== usuarioId ||
      typeof solicitud.p_request_id !== "string"
    ) {
      throw new Error(
        "La solicitud pendiente no es válida."
      );
    }

    return solicitud;
  }

  function finalizarSolicitud(
    solicitud: SolicitudRegla
  ) {
    const actual = leerSolicitud();

    if (
      actual &&
      actual.p_request_id !== solicitud.p_request_id
    ) {
      throw new Error(
        "Existe otra solicitud pendiente."
      );
    }

    localStorage.removeItem(clave);
    setPendiente(null);
  }

  function confirmarResultado(
    data: any,
    solicitud: SolicitudRegla
  ) {
    if (
      !data ||
      data.business_id !== negocioId ||
      data.request_id !== solicitud.p_request_id
    ) {
      throw new Error(
        "No se pudo confirmar el resultado original."
      );
    }

    if (data.status === "saved") {
      if (
        typeof data.rule_id !== "string" ||
        data.rule_type !== solicitud.p_rule_type ||
        data.grace_months !== solicitud.p_grace_months ||
        (
          solicitud.p_rule_id &&
          data.rule_id !== solicitud.p_rule_id
        )
      ) {
        throw new Error(
          "La regla confirmada no coincide con la solicitud."
        );
      }

      finalizarSolicitud(solicitud);
      limpiarFormulario();
      setMensaje("Regla guardada correctamente.");
      router.refresh();
      return;
    }

    if (
      data.status === "cancelled" ||
      data.status === "already_cancelled"
    ) {
      finalizarSolicitud(solicitud);
      setMensaje(
        "Solicitud cancelada correctamente."
      );
      router.refresh();
      return;
    }

    if (data.status === "not_found") {
      setMensaje(
        "No hay un guardado confirmado. Puedes reintentar o cancelar la solicitud."
      );
      return;
    }

    throw new Error(
      "El servidor devolvió un estado no reconocido."
    );
  }

  async function enviarSolicitud(
    solicitud: SolicitudRegla
  ) {
    const { data, error } = await supabase.rpc(
      "guardar_regla_fidelizacion_segura",
      solicitud
    );

    if (error) {
      throw new Error(
        "No se confirmó el guardado. Consulta el estado o reintenta la solicitud original."
      );
    }

    confirmarResultado(data, solicitud);
  }

  async function guardarRegla() {
    await ejecutarAccion(async () => {
      const existente = leerSolicitud();

      if (existente) {
        setPendiente(existente);

        throw new Error(
          "Primero debes resolver la solicitud pendiente."
        );
      }

      if (
        !nombre.trim() ||
        nombre.trim().length > 120
      ) {
        throw new Error(
          "Escribe un nombre válido para la regla."
        );
      }

      if (
        !tiposReglas.some(
          (regla) => regla.id === tipo
        )
      ) {
        throw new Error("Tipo de regla no válido.");
      }

      let valorMinimo: number | null = null;
      let valorMaximo: number | null = null;
      let nombreServicio: string | null = null;
      let cantidadMeses: number | null = null;
      let mesesGracia = 0;

      if (tipo === "purchase_amount") {
        valorMinimo = Number(minimo);

        valorMaximo =
          maximo.trim() === ""
            ? null
            : Number(maximo);

        if (
          minimo.trim() === "" ||
          !Number.isFinite(valorMinimo) ||
          valorMinimo < 0 ||
          (
            valorMaximo !== null &&
            (
              !Number.isFinite(valorMaximo) ||
              valorMaximo < valorMinimo
            )
          )
        ) {
          throw new Error(
            "Revisa los importes mínimo y máximo."
          );
        }
      }

      if (tipo === "eligible_service") {
        nombreServicio = servicio.trim();

        if (
          !nombreServicio ||
          nombreServicio.length > 120
        ) {
          throw new Error(
            "Escribe un servicio válido."
          );
        }
      }

      if (tipo === "consecutive_months") {
        cantidadMeses = Number(meses);
        mesesGracia = Number(gracia);

        if (
          !Number.isInteger(cantidadMeses) ||
          cantidadMeses < 1 ||
          cantidadMeses > 2147483647 ||
          ![0, 1, 2].includes(mesesGracia)
        ) {
          throw new Error(
            "Revisa los meses requeridos y los meses de gracia."
          );
        }
      }

      const solicitud: SolicitudRegla = {
        p_business_id: negocioId,
        p_expected_user_id: usuarioId,
        p_request_id: crypto.randomUUID(),
        p_rule_id: reglaId || null,
        p_rule_type: tipo,
        p_name: nombre.trim(),
        p_minimum_amount: valorMinimo,
        p_maximum_amount: valorMaximo,
        p_service_name: nombreServicio,
        p_required_months: cantidadMeses,
        p_grace_months: mesesGracia,
      };

      localStorage.setItem(
        clave,
        JSON.stringify(solicitud)
      );

      setPendiente(solicitud);

      await enviarSolicitud(solicitud);
    });
  }

  async function recuperarSolicitud() {
    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);
        router.refresh();
        return;
      }

      const { data, error } = await supabase.rpc(
        "consultar_estado_guardado_regla",
        {
          p_business_id: negocioId,
          p_expected_user_id: usuarioId,
          p_request_id: solicitud.p_request_id,
        }
      );

      if (error) {
        throw new Error(
          "No se pudo consultar la solicitud."
        );
      }

      confirmarResultado(data, solicitud);
    });
  }

  async function reintentarSolicitud() {
    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);
        router.refresh();
        return;
      }

      await enviarSolicitud(solicitud);
    });
  }

  async function cancelarSolicitud() {
    if (
      !window.confirm(
        "¿Deseas cancelar la solicitud pendiente? Si ya fue guardada, se conservará el resultado original."
      )
    ) {
      return;
    }

    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);
        router.refresh();
        return;
      }

      const { data, error } = await supabase.rpc(
        "cancelar_solicitud_guardado_regla",
        {
          p_business_id: negocioId,
          p_expected_user_id: usuarioId,
          p_request_id: solicitud.p_request_id,
          p_reason: "Cancelada por el administrador",
        }
      );

      if (error) {
        throw new Error(
          "No se pudo confirmar la cancelación."
        );
      }

      confirmarResultado(data, solicitud);
    });
  }

  async function cambiarEstado(regla: Regla) {
    if (bloqueado) return;

    const nuevoEstado = !regla.is_active;

    if (
      !window.confirm(
        `¿Deseas ${
          nuevoEstado ? "activar" : "desactivar"
        } la regla "${regla.name}"?`
      )
    ) {
      return;
    }

    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (solicitud) {
        setPendiente(solicitud);

        throw new Error(
          "Resuelve primero la solicitud pendiente."
        );
      }

      const { data, error } = await supabase.rpc(
        "configurar_estado_regla_fidelizacion",
        {
          p_business_id: negocioId,
          p_rule_id: regla.id,
          p_is_active: nuevoEstado,
          p_expected_user_id: usuarioId,
        }
      );

      if (error) {
        router.refresh();

        throw new Error(
          "No se pudo confirmar el cambio de estado. Revisa las dependencias de la regla."
        );
      }

      if (data !== nuevoEstado) {
        router.refresh();

        throw new Error(
          "El estado recibido no coincide con el solicitado."
        );
      }

      setMensaje(
        nuevoEstado
          ? "Regla activada correctamente."
          : "Regla desactivada correctamente."
      );

           router.refresh();
    });
  }

  async function eliminarRegla(regla: Regla) {
    if (bloqueado || regla.is_active) return;

    if (
      !window.confirm(
        `¿Deseas eliminar la regla "${regla.name}"? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }

    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (solicitud) {
        setPendiente(solicitud);

        throw new Error(
          "Resuelve primero la solicitud pendiente."
        );
      }

      const { data, error } = await supabase.rpc(
        "eliminar_regla_fidelizacion_segura",
        {
          p_business_id: negocioId,
          p_rule_id: regla.id,
          p_expected_user_id: usuarioId,
        }
      );

      if (error) {
        router.refresh();

        throw new Error(
          "No se pudo eliminar la regla. Verifica sus dependencias y permisos."
        );
      }

      if (
        !data ||
        data.business_id !== negocioId ||
        data.rule_id !== regla.id ||
        !["deleted", "already_deleted"].includes(
          data.status
        )
      ) {
        router.refresh();

        throw new Error(
          "No se pudo confirmar la eliminación."
        );
      }

      setMensaje("Regla eliminada correctamente.");

      router.refresh();
    });
  }

  return (
    <section
      style={{
        background: "#1F2937",
        border: "1px solid #374151",
        borderRadius: "16px",
        padding: "clamp(14px, 3vw, 24px)",
        marginTop: "24px",
        boxSizing: "border-box",
        minWidth: 0,
        width: "100%",
      }}
    >
      <h3
        style={{
          fontSize: "22px",
          color: "#F9FAFB",
          margin: "0 0 12px",
        }}
      >
        Reglas de fidelización
      </h3>

      <p
        style={{
          color: "#9CA3AF",
          fontSize: "14px",
          lineHeight: 1.6,
          margin: "0 0 20px",
        }}
      >
        Selecciona el tipo de regla que deseas crear
        para premiar a tus clientes.
      </p>

      <div
        role="group"
        aria-label="Tipos de reglas de fidelización"
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, max(200px, calc((100% - 24px) / 3))), 1fr))",
          gap: "12px",
          margin: "24px 0",
          alignItems: "stretch",
        }}
      >
        {tiposReglas.map((regla) => {
          const seleccionada = tipo === regla.id;

          return (
            <button
              key={regla.id}
              type="button"
              disabled={bloqueado}
              aria-pressed={seleccionada}
              onClick={() => setTipo(regla.id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                gap: "10px",
                background: seleccionada
                  ? "#123333"
                  : "#111827",
                color: "#F9FAFB",
                border: seleccionada
                  ? "2px solid #14B8A6"
                  : "2px solid #374151",
                borderRadius: "14px",
                padding: "16px",
                cursor: bloqueado
                  ? "not-allowed"
                  : "pointer",
                opacity: bloqueado ? 0.6 : 1,
                textAlign: "left",
                fontFamily: "inherit",
                minWidth: 0,
                minHeight: "172px",
                boxSizing: "border-box",
                transition:
                  "background 150ms ease, border-color 150ms ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    fontSize: "29px",
                    lineHeight: 1.2,
                  }}
                >
                  {regla.icono}
                </span>

                <span
                  aria-hidden="true"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "23px",
                    height: "23px",
                    minWidth: "23px",
                    boxSizing: "border-box",
                    borderRadius: "50%",
                    border: seleccionada
                      ? "2px solid #14B8A6"
                      : "2px solid #6B7280",
                    background: seleccionada
                      ? "#14B8A6"
                      : "transparent",
                    color: "#111827",
                    fontSize: "15px",
                    fontWeight: 800,
                  }}
                >
                  {seleccionada ? "✓" : ""}
                </span>
              </div>

              <strong
                style={{
                  fontSize: "14px",
                  lineHeight: 1.5,
                  color: seleccionada
                    ? "#5EEAD4"
                    : "#F9FAFB",
                }}
              >
                {regla.nombre}
              </strong>

              <span
                style={{
                  color: "#9CA3AF",
                  fontSize: "13px",
                  lineHeight: 1.6,
                  flex: 1,
                }}
              >
                {regla.descripcion}
              </span>

              <span
                style={{
                  color: seleccionada
                    ? "#5EEAD4"
                    : "#9CA3AF",
                  fontSize: "12px",
                  fontWeight: 600,
                  paddingTop: "8px",
                  borderTop: seleccionada
                    ? "1px solid rgba(20,184,166,0.25)"
                    : "1px solid #374151",
                }}
              >
                {seleccionada
                  ? "✓ Seleccionada"
                  : "Seleccionar regla"}
              </span>
            </button>
          );
        })}
      </div>

      <div
        style={{
          background: "#111827",
          border: "1px solid #374151",
          borderRadius: "14px",
          padding: "clamp(14px, 3vw, 24px)",
          minWidth: 0,
          boxSizing: "border-box",
        }}
      >
        <h4
          style={{
            color: "#14B8A6",
            fontSize: "17px",
            margin: "0 0 18px",
          }}
        >
          {reglaId ? "Editar regla" : "Crear nueva regla"}
        </h4>

        {reglaSeleccionada && (
          <div
            aria-live="polite"
            style={{
              background: "rgba(20,184,166,0.08)",
              border: "1px solid rgba(20,184,166,0.30)",
              borderRadius: "12px",
              padding: "16px",
              marginBottom: "24px",
            }}
          >
            <p
              style={{
                color: "#9CA3AF",
                fontSize: "12px",
                margin: "0 0 8px",
              }}
            >
              Tipo de regla seleccionado
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "8px",
              }}
            >
              <span
                aria-hidden="true"
                style={{ fontSize: "24px" }}
              >
                {reglaSeleccionada.icono}
              </span>

              <strong
                style={{
                  color: "#5EEAD4",
                  fontSize: "16px",
                }}
              >
                {reglaSeleccionada.nombre}
              </strong>
            </div>

            <p
              style={{
                color: "#D1D5DB",
                fontSize: "13px",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              {reglaSeleccionada.ejemplo}
            </p>
          </div>
        )}

        <fieldset
          disabled={bloqueado}
          style={{
            border: "none",
            padding: 0,
            margin: 0,
            minWidth: 0,
            opacity: bloqueado ? 0.7 : 1,
          }}
        >
          <label htmlFor={`nombre-regla-${negocioId}`}>
            Nombre personalizado de la regla
          </label>

          <input
            id={`nombre-regla-${negocioId}`}
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder={
              reglaSeleccionada?.nombreEjemplo ||
              "Escribe el nombre de tu regla"
            }
            maxLength={120}
            style={estiloCampo}
          />

          {tipo === "purchase_amount" && (
            <>
              <p
                style={{
                  color: "#F5B942",
                  fontWeight: 600,
                  fontSize: "14px",
                  margin: "12px 0 20px",
                }}
              >
                Moneda del negocio: {moneda}
              </p>

              <label htmlFor={`minimo-${negocioId}`}>
                Compra mínima
              </label>

              <input
                id={`minimo-${negocioId}`}
                type="number"
                min="0"
                step="0.01"
                value={minimo}
                onChange={(e) => setMinimo(e.target.value)}
                placeholder="Ingresa el importe mínimo"
                style={estiloCampo}
              />

              <label htmlFor={`maximo-${negocioId}`}>
                Compra máxima (opcional)
              </label>

              <input
                id={`maximo-${negocioId}`}
                type="number"
                min="0"
                step="0.01"
                value={maximo}
                onChange={(e) => setMaximo(e.target.value)}
                placeholder="Ingresa el importe máximo"
                style={estiloCampo}
              />

              <p
                style={{
                  color: "#9CA3AF",
                  fontSize: "12px",
                  lineHeight: 1.6,
                  margin: "0 0 12px",
                }}
              >
                Si no deseas establecer un límite máximo,
                deja ese campo vacío.
              </p>
            </>
          )}

          {tipo === "eligible_service" && (
            <>
              <label htmlFor={`servicio-${negocioId}`}>
                Nombre del servicio elegible
              </label>

              <input
                id={`servicio-${negocioId}`}
                type="text"
                value={servicio}
                maxLength={120}
                onChange={(e) => setServicio(e.target.value)}
                placeholder="Ej. Corte de cabello o servicio de entrega"
                style={estiloCampo}
              />
            </>
          )}

          {tipo === "confirmed_purchase" && (
            <p
              style={{
                color: "#6EE7B7",
                fontSize: "14px",
                lineHeight: 1.6,
              }}
            >
              Cada compra confirmada podrá generar
              una acumulación según el programa.
            </p>
          )}

          {tipo === "confirmed_visit" && (
            <p
              style={{
                color: "#6EE7B7",
                fontSize: "14px",
                lineHeight: 1.6,
              }}
            >
              Cada visita confirmada podrá generar
              una acumulación según el programa.
            </p>
          )}

          {tipo === "product_quantity" && (
            <p
              style={{
                color: "#6EE7B7",
                fontSize: "14px",
                lineHeight: 1.6,
              }}
            >
              Cada unidad adquirida contará para
              el progreso del programa. Por ejemplo,
              cuatro productos equivalen a cuatro unidades.
            </p>
          )}

          {tipo === "consecutive_months" && (
            <>
              <label>
                Meses requeridos para obtener el beneficio
              </label>

              <div
                role="group"
                aria-label="Cantidad de meses requeridos"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  margin: "12px 0",
                }}
              >
                {[3, 6, 9, 12].map((cantidad) => (
                  <button
                    key={cantidad}
                    type="button"
                    aria-pressed={
                      meses === String(cantidad)
                    }
                    onClick={() => setMeses(String(cantidad))}
                    style={{
                      background:
                        meses === String(cantidad)
                          ? "#14B8A6"
                          : "#1F2937",
                      color:
                        meses === String(cantidad)
                          ? "#111827"
                          : "#F9FAFB",
                      border: "1px solid #374151",
                      borderRadius: "8px",
                      padding: "10px 16px",
                      cursor: bloqueado
                        ? "not-allowed"
                        : "pointer",
                    }}
                  >
                    {cantidad} meses
                  </button>
                ))}
              </div>

              <label htmlFor={`meses-${negocioId}`}>
                Cantidad personalizada de meses
              </label>

              <input
                id={`meses-${negocioId}`}
                type="number"
                min="1"
                step="1"
                value={meses}
                onChange={(e) => setMeses(e.target.value)}
                style={estiloCampo}
              />

              <label htmlFor={`gracia-${negocioId}`}>
                Meses de gracia permitidos por ciclo
              </label>

              <select
                id={`gracia-${negocioId}`}
                value={gracia}
                onChange={(e) => setGracia(e.target.value)}
                style={estiloCampo}
              >
                <option value="0">
                  Sin meses de gracia
                </option>

                <option value="1">
                  1 mes de gracia
                </option>

                <option value="2">
                  2 meses de gracia
                </option>
              </select>

              <p
                style={{
                  color: "#F5B942",
                  fontSize: "13px",
                  lineHeight: 1.6,
                }}
              >
                Los meses de gracia son acumulativos
                durante el ciclo. Si se supera el límite,
                se reinicia el progreso incompleto.
                El historial y los beneficios ya obtenidos
                se conservan.
              </p>
            </>
          )}
        </fieldset>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            marginTop: "20px",
          }}
        >
          <button
            type="button"
            disabled={bloqueado}
            onClick={guardarRegla}
            style={{
              flex: "1 1 200px",
              background: "#14B8A6",
              color: "#111827",
              border: "none",
              borderRadius: "10px",
              padding: "14px",
              minHeight: "48px",
              fontSize: "14px",
              fontWeight: 700,
              fontFamily: "inherit",
              opacity: bloqueado ? 0.5 : 1,
              cursor: bloqueado
                ? "not-allowed"
                : "pointer",
            }}
          >
            {ocupado
              ? "Procesando..."
              : reglaId
                ? "Guardar cambios"
                : "Crear regla"}
          </button>

          <button
            type="button"
            disabled={bloqueado}
            onClick={limpiarFormulario}
            style={{
              flex: "0 1 auto",
              background: "#374151",
              color: "#F9FAFB",
              border: "none",
              borderRadius: "10px",
              padding: "14px",
              minHeight: "48px",
              fontSize: "14px",
              fontFamily: "inherit",
              opacity: bloqueado ? 0.5 : 1,
              cursor: bloqueado
                ? "not-allowed"
                : "pointer",
            }}
          >
            Limpiar formulario
          </button>
        </div>

        {mensaje && (
          <p
            role="status"
            style={{
              color: "#6EE7B7",
              lineHeight: 1.6,
            }}
          >
            {mensaje}
          </p>
        )}

        {error && (
          <p
            role="alert"
            style={{
              color: "#FCA5A5",
              lineHeight: 1.6,
            }}
          >
            {error}
          </p>
        )}

        {pendiente && (
          <div
            style={{
              background: "#1F2937",
              border: "1px solid #F5B942",
              borderRadius: "10px",
              padding: "16px",
              marginTop: "16px",
            }}
          >
            <strong style={{ color: "#F5B942" }}>
              Solicitud de guardado pendiente
            </strong>

            <p>
              No crees otra solicitud hasta confirmar
              el resultado de la anterior.
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <button
                type="button"
                disabled={ocupado || !preparado}
                onClick={recuperarSolicitud}
                style={{
                  ...estiloCampo,
                  cursor:
                    ocupado || !preparado
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                Consultar estado
              </button>

              <button
                type="button"
                disabled={ocupado || !preparado}
                onClick={reintentarSolicitud}
                style={{
                  ...estiloCampo,
                  cursor:
                    ocupado || !preparado
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                Reintentar guardado
              </button>

              <button
                type="button"
                disabled={ocupado || !preparado}
                onClick={cancelarSolicitud}
                style={{
                  ...estiloCampo,
                  color: "#FCA5A5",
                  cursor:
                    ocupado || !preparado
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                Cancelar solicitud pendiente
              </button>
            </div>
          </div>
        )}
      </div>

      <h4
        style={{
          marginTop: "32px",
          fontSize: "17px",
          color: "#F9FAFB",
        }}
      >
        Reglas registradas
      </h4>

      {reglas.length === 0 ? (
        <p style={{ color: "#9CA3AF" }}>
          Todavía no hay reglas registradas.
        </p>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {reglas.map((regla) => (
            <article
              key={regla.id}
              style={{
                background: "#111827",
                border: "1px solid #374151",
                borderRadius: "12px",
                padding: "16px",
                minWidth: 0,
                overflowWrap: "anywhere",
              }}
            >
              <strong>{regla.name}</strong>

              <p style={{ color: "#9CA3AF" }}>
                {tiposReglas.find(
                  (tipoRegla) =>
                    tipoRegla.id === regla.rule_type
                )?.nombre || regla.rule_type}
              </p>

              <p
                style={{
                  color: regla.is_active
                    ? "#6EE7B7"
                    : "#F5B942",
                }}
              >
                {regla.is_active ? "Activa" : "Inactiva"}
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  disabled={bloqueado}
                  onClick={() => editarRegla(regla)}
                  style={{
                    background: "#2563EB",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    cursor: bloqueado
                      ? "not-allowed"
                      : "pointer",
                    opacity: bloqueado ? 0.5 : 1,
                  }}
                >
                  Editar regla
                </button>

                <button
                  type="button"
                  disabled={bloqueado}
                  onClick={() => cambiarEstado(regla)}
                  style={{
                    background: regla.is_active
                      ? "#92400E"
                      : "#047857",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    cursor: bloqueado
                      ? "not-allowed"
                      : "pointer",
                    opacity: bloqueado ? 0.5 : 1,
                  }}
                >
                                    {regla.is_active
                    ? "Desactivar regla"
                    : "Activar regla"}
                </button>

                {!regla.is_active && (
                  <button
                    type="button"
                    disabled={bloqueado}
                    onClick={() => eliminarRegla(regla)}
                    style={{
                      background: "#991B1B",
                      color: "#FFFFFF",
                      border: "1px solid #DC2626",
                      borderRadius: "8px",
                      padding: "10px 16px",
                      cursor: bloqueado
                        ? "not-allowed"
                        : "pointer",
                      opacity: bloqueado ? 0.5 : 1,
                    }}
                  >
                    Eliminar regla
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
