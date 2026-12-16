import type {
  SolicitudOperacionEscaner,
} from "./AccionesOperacionEscaner";

import type {
  SolicitudCanjeEscaner,
} from "./AccionesCanjeEscaner";

export type ContextoPersistenciaEscaner = {
  usuarioId: string;
  negocioId: string;
};

export type SolicitudPendienteEscaner =
  | {
      version: 1;
      tipo: "operacion";
      usuarioId: string;
      negocioId: string;
      creadaEn: string;
      solicitud: SolicitudOperacionEscaner;
    }
  | {
      version: 1;
      tipo: "canje";
      usuarioId: string;
      negocioId: string;
      creadaEn: string;
      solicitud: SolicitudCanjeEscaner;
    };

export type ResultadoPersistencia =
  | {
      success: true;
      pendiente: SolicitudPendienteEscaner | null;
    }
  | {
      success: false;
      code:
        | "CONTEXTO_INVALIDO"
        | "ALMACENAMIENTO_NO_DISPONIBLE"
        | "SOLICITUD_INVALIDA"
        | "SOLICITUD_PENDIENTE";
    };

const PREFIJO = "fp-escaner-pendiente-v1";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esUUID(valor: unknown): valor is string {
  return (
    typeof valor === "string" &&
    UUID.test(valor)
  );
}

function esObjeto(
  valor: unknown
): valor is Record<string, unknown> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function contextoValido(
  contexto: ContextoPersistenciaEscaner
): boolean {
  return (
    !!contexto &&
    esUUID(contexto.usuarioId) &&
    esUUID(contexto.negocioId)
  );
}

function obtenerClave(
  contexto: ContextoPersistenciaEscaner
): string {
  return [
    PREFIJO,
    contexto.usuarioId,
    contexto.negocioId,
  ].join(":");
}

function solicitudValida(
  valor: unknown,
  contexto: ContextoPersistenciaEscaner
): valor is SolicitudPendienteEscaner {

  if (
    !esObjeto(valor) ||
    valor.version !== 1 ||
    valor.usuarioId !== contexto.usuarioId ||
    valor.negocioId !== contexto.negocioId ||
    typeof valor.creadaEn !== "string" ||
    !Number.isFinite(Date.parse(valor.creadaEn)) ||
    !esObjeto(valor.solicitud)
  ) {
    return false;
  }

  const s = valor.solicitud;

  if (
    !esUUID(s.clienteId) ||
    !esUUID(s.solicitudId)
  ) {
    return false;
  }

  if (valor.tipo === "canje") {
    return esUUID(s.recompensaId);
  }

  if (
    valor.tipo !== "operacion" ||
    (
      s.programaId !== null &&
      !esUUID(s.programaId)
    ) ||
    !esObjeto(s.datos)
  ) {
    return false;
  }

  const d = s.datos;

  return (
    (
      d.operation_type === "purchase" ||
      d.operation_type === "visit" ||
      d.operation_type === "service"
    ) &&

    (
      d.purchase_amount === null ||
      (
        typeof d.purchase_amount === "number" &&
        Number.isFinite(d.purchase_amount) &&
        d.purchase_amount >= 0
      )
    ) &&

    typeof d.currency_code === "string" &&
    /^[A-Z]{3}$/.test(d.currency_code) &&

    (
      d.service_name === null ||
      (
        typeof d.service_name === "string" &&
        d.service_name.length <= 500
      )
    ) &&

    (
      d.product_quantity === null ||
      (
        typeof d.product_quantity === "number" &&
        Number.isSafeInteger(d.product_quantity) &&
        d.product_quantity > 0 &&
        d.product_quantity <= 2147483647
      )
    ) &&

    (
      d.monthly_period === null ||
      (
        typeof d.monthly_period === "string" &&
        /^\d{4}-(0[1-9]|1[0-2])-01$/
          .test(d.monthly_period)
      )
    )
  );
}

export function recuperarSolicitudPendiente(
  contexto: ContextoPersistenciaEscaner
): ResultadoPersistencia {

  if (!contextoValido(contexto)) {
    return {
      success: false,
      code: "CONTEXTO_INVALIDO",
    };
  }

  try {

    const contenido = window.localStorage.getItem(
      obtenerClave(contexto)
    );

    if (contenido === null) {
      return {
        success: true,
        pendiente: null,
      };
    }

    let pendiente: unknown;

    try {
      pendiente = JSON.parse(contenido);
    } catch {
      return {
        success: false,
        code: "SOLICITUD_INVALIDA",
      };
    }

    if (!solicitudValida(pendiente, contexto)) {
      return {
        success: false,
        code: "SOLICITUD_INVALIDA",
      };
    }

    return {
      success: true,
      pendiente,
    };

  } catch {

    return {
      success: false,
      code: "ALMACENAMIENTO_NO_DISPONIBLE",
    };

  }
}

export function guardarSolicitudPendiente(
  contexto: ContextoPersistenciaEscaner,
  pendiente: SolicitudPendienteEscaner
): ResultadoPersistencia {

  if (!contextoValido(contexto)) {
    return {
      success: false,
      code: "CONTEXTO_INVALIDO",
    };
  }

  if (!solicitudValida(pendiente, contexto)) {
    return {
      success: false,
      code: "SOLICITUD_INVALIDA",
    };
  }

  const anterior =
    recuperarSolicitudPendiente(contexto);

  if (anterior.success === false) {
    return anterior;
  }

  if (anterior.pendiente) {

    if (
      JSON.stringify(anterior.pendiente) ===
      JSON.stringify(pendiente)
    ) {
      return anterior;
    }

    return {
      success: false,
      code: "SOLICITUD_PENDIENTE",
    };

  }

  try {

    const clave = obtenerClave(contexto);

    const contenido = JSON.stringify(pendiente);

    window.localStorage.setItem(
      clave,
      contenido
    );

    if (
      window.localStorage.getItem(clave) !==
      contenido
    ) {
      return {
        success: false,
        code: "ALMACENAMIENTO_NO_DISPONIBLE",
      };
    }

    return {
      success: true,
      pendiente,
    };

  } catch {

    return {
      success: false,
      code: "ALMACENAMIENTO_NO_DISPONIBLE",
    };

  }
}

export function eliminarSolicitudResuelta(
  contexto: ContextoPersistenciaEscaner,
  solicitudId: string
): ResultadoPersistencia {

  if (!esUUID(solicitudId)) {
    return {
      success: false,
      code: "SOLICITUD_INVALIDA",
    };
  }

  const actual =
    recuperarSolicitudPendiente(contexto);

  if (actual.success === false) {
    return actual;
  }

  if (!actual.pendiente) {
    return actual;
  }

  if (
    actual.pendiente.solicitud.solicitudId !==
    solicitudId
  ) {
    return {
      success: false,
      code: "SOLICITUD_PENDIENTE",
    };
  }

  try {

    window.localStorage.removeItem(
      obtenerClave(contexto)
    );

    return recuperarSolicitudPendiente(contexto);

  } catch {

    return {
      success: false,
      code: "ALMACENAMIENTO_NO_DISPONIBLE",
    };

  }
}
