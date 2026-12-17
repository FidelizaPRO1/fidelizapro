"use server";

import { createClient } from "@/lib/supabase/server";

import { obtenerContextoEscaner } from "./ContextoEscaner";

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

    const sesion = await obtenerContextoEscaner();

    if (
      !sesion.success ||
      sesion.contexto.usuarioId !== contexto.usuarioId ||
      sesion.contexto.negocioId !== contexto.negocioId
    ) {
      return fallo("ACCESO_DENEGADO");
    }

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "consultar_estado_operacion_fidelizacion",
      {
        p_business_id: contexto.negocioId,
        p_customer_id: solicitud.clienteId,
        p_request_id: solicitudId,
        p_expected_user_id: contexto.usuarioId,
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
