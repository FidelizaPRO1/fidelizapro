"use server";
// FidelizaPRO | NEG-38.4.3.3.3.2.2

import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";

import type {
  ContextoPersistenciaEscaner,
} from "./PersistenciaSolicitudesEscaner";

import type {
  SolicitudOperacionEscaner,
} from "./AccionesOperacionEscaner";

export type EstadoOperacionRecuperada =
  | "processed"
  | "cancelled"
  | "reversed"
  | "incomplete"
  | "not_found";

export type ResultadoRecuperacionOperacion =
  | {
      success: true;
      solicitudId: string;
      estado: EstadoOperacionRecuperada;
      operacionId: string | null;
    }
  | {
      success: false;
      solicitudId: string;
      code:
        | "SOLICITUD_INVALIDA"
        | "ACCESO_DENEGADO"
        | "RESULTADO_NO_CONFIRMADO";
    };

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

export async function recuperarEstadoOperacionEscaner(
  solicitud: SolicitudOperacionEscaner,
  contexto: ContextoPersistenciaEscaner
): Promise<ResultadoRecuperacionOperacion> {

  const solicitudId =
    typeof solicitud?.solicitudId === "string"
      ? solicitud.solicitudId
      : "";

  const fallo = (
    code: Extract<
      ResultadoRecuperacionOperacion,
      { success: false }
    >["code"]
  ): ResultadoRecuperacionOperacion => ({
    success: false,
    solicitudId,
    code,
  });

  try {

    if (
      !esObjeto(solicitud) ||
      !esUUID(solicitudId) ||
      !esUUID(solicitud.clienteId) ||
      !esObjeto(contexto) ||
      !esUUID(contexto.usuarioId) ||
      !esUUID(contexto.negocioId)
    ) {
      return fallo("SOLICITUD_INVALIDA");
    }

    const supabase = await createClient();

    const acceso = await resolverContextoOperativo(
      supabase,
      ["compras"],
      contexto
    );

    if (!acceso.success) {
      return fallo(
        acceso.code === "ERROR_SERVIDOR"
          ? "RESULTADO_NO_CONFIRMADO"
          : "ACCESO_DENEGADO"
      );
    }

    const { data, error } = await supabase.rpc(
      "consultar_estado_operacion_fidelizacion",
      {
        p_business_id: acceso.contexto.negocioId,
        p_customer_id: solicitud.clienteId,
        p_request_id: solicitudId,
        p_expected_user_id: acceso.contexto.usuarioId,
      }
    );

    if (error) {

      if (
        error.code === "42501" ||
        error.code === "FP008"
      ) {
        return fallo("ACCESO_DENEGADO");
      }

      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    if (
      !esObjeto(data) ||
      data.request_id !== solicitudId
    ) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    const estado = data.status;

    if (
      estado !== "processed" &&
      estado !== "cancelled" &&
      estado !== "reversed" &&
      estado !== "incomplete" &&
      estado !== "not_found"
    ) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    const requiereOperacion =
      estado === "processed" ||
      estado === "reversed" ||
      estado === "incomplete";

    if (
      requiereOperacion &&
      !esUUID(data.operation_id)
    ) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    return {
      success: true,
      solicitudId,
      estado,
      operacionId:
        esUUID(data.operation_id)
          ? data.operation_id
          : null,
    };

  } catch {

    return fallo("RESULTADO_NO_CONFIRMADO");

  }
}
