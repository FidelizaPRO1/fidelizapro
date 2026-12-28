"use server";
// FidelizaPRO | NEG-38.4.3.3.3.2.1

import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";

import type {
  DatosOperacionEscaner,
} from "./ValidacionOperacionEscaner";

import type {
  ContextoPersistenciaEscaner,
} from "./PersistenciaSolicitudesEscaner";

export type SolicitudOperacionEscaner = {
  clienteId: string;
  programaId: string | null;
  solicitudId: string;
  datos: DatosOperacionEscaner;
};

export type CodigoErrorOperacion =
  | "SOLICITUD_INVALIDA"
  | "SESION_REQUERIDA"
  | "ACCESO_DENEGADO"
  | "OPERACION_RECHAZADA"
  | "RESULTADO_NO_CONFIRMADO";

export type ResultadoOperacionEscaner =
  | {
      success: true;
      solicitudId: string;
      resultado: Record<string, unknown>;
    }
  | {
      success: false;
      solicitudId: string;
      code: CodigoErrorOperacion;
    };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esObjeto(
  valor: unknown
): valor is Record<string, unknown> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function esUUID(
  valor: unknown
): valor is string {
  return (
    typeof valor === "string" &&
    UUID.test(valor)
  );
}

function contextoValido(
  contexto: unknown
): contexto is ContextoPersistenciaEscaner {

  return (
    esObjeto(contexto) &&
    esUUID(contexto.usuarioId) &&
    esUUID(contexto.negocioId)
  );
}

function datosValidos(
  datos: DatosOperacionEscaner
): boolean {

  if (!esObjeto(datos)) {
    return false;
  }

  if (
    !["purchase", "visit", "service"].includes(
      datos.operation_type
    )
  ) {
    return false;
  }

  if (
    typeof datos.currency_code !== "string" ||
    !/^[A-Z]{3}$/.test(datos.currency_code)
  ) {
    return false;
  }

  if (
    datos.purchase_amount !== null &&
    (
      typeof datos.purchase_amount !== "number" ||
      !Number.isFinite(datos.purchase_amount) ||
      datos.purchase_amount < 0
    )
  ) {
    return false;
  }

  if (
    datos.product_quantity !== null &&
    (
      !Number.isSafeInteger(datos.product_quantity) ||
      datos.product_quantity <= 0 ||
      datos.product_quantity > 2147483647
    )
  ) {
    return false;
  }

  if (
    datos.service_name !== null &&
    (
      typeof datos.service_name !== "string" ||
      datos.service_name.trim().length === 0 ||
      datos.service_name.length > 500
    )
  ) {
    return false;
  }

  if (
    datos.monthly_period !== null &&
    (
      typeof datos.monthly_period !== "string" ||
      !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(
        datos.monthly_period
      )
    )
  ) {
    return false;
  }

  return true;
}

export async function registrarOperacionEscaner(
  solicitud: SolicitudOperacionEscaner,
  contextoEsperado: ContextoPersistenciaEscaner
): Promise<ResultadoOperacionEscaner> {

  const solicitudId =
    typeof solicitud?.solicitudId === "string"
      ? solicitud.solicitudId
      : "";

  function fallo(
    code: CodigoErrorOperacion
  ): ResultadoOperacionEscaner {

    return {
      success: false,
      solicitudId,
      code,
    };
  }

  try {

    if (
      !esObjeto(solicitud) ||
      !esUUID(solicitud.clienteId) ||
      !esUUID(solicitudId) ||
      (
        solicitud.programaId !== null &&
        !esUUID(solicitud.programaId)
      ) ||
      !datosValidos(solicitud.datos)
    ) {
      return fallo("SOLICITUD_INVALIDA");
    }

    if (!contextoValido(contextoEsperado)) {
      return fallo("SOLICITUD_INVALIDA");
    }

    const supabase = await createClient();

    const acceso = await resolverContextoOperativo(
      supabase,
      ["compras"],
      contextoEsperado
    );

    if (!acceso.success) {
      return fallo(
        acceso.code === "ERROR_SERVIDOR"
          ? "RESULTADO_NO_CONFIRMADO"
          : acceso.code
      );
    }

    const negocioId = acceso.contexto.negocioId;
    const usuarioId = acceso.contexto.usuarioId;

    const datos = solicitud.datos;

    const { data, error } = await supabase.rpc(
      "registrar_operacion_desde_escaner",
      {
        p_business_id: negocioId,
        p_customer_id: solicitud.clienteId,
        p_expected_user_id: usuarioId,
        p_request_id: solicitudId,
        p_operation_type: datos.operation_type,
        p_purchase_amount: datos.purchase_amount,
        p_currency_code: datos.currency_code,
        p_service_name:
          datos.service_name?.trim() || null,
        p_product_quantity:
          datos.product_quantity,
        p_monthly_period:
          datos.monthly_period,
        p_program_id: solicitud.programaId,
      }
    );

    if (error) {

      if (error.code === "42501") {
        return fallo("ACCESO_DENEGADO");
      }

      if (error.code === "22023") {
        return fallo("SOLICITUD_INVALIDA");
      }

      if (
        error.code === "P0001" ||
        error.code === "23514"
      ) {
        return fallo("OPERACION_RECHAZADA");
      }

      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    if (
      !esObjeto(data) ||
      data.status !== "processed" ||
      data.request_id !== solicitudId
    ) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    return {
      success: true,
      solicitudId,
      resultado: data,
    };

  } catch {

    return fallo("RESULTADO_NO_CONFIRMADO");

  }
}
