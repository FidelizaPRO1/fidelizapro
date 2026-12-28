"use server";
// FidelizaPRO | NEG-38.4.3.3.3.3.2 | app/panel/clientes/escanear-qr/AccionesCanjeEscaner.ts

import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";

import type {
  ContextoPersistenciaEscaner,
} from "./PersistenciaSolicitudesEscaner";

export type SolicitudCanjeEscaner = {
  clienteId: string;
  recompensaId: string;
  solicitudId: string;
};

export type ResultadoCanjeEscaner =
  | {
      success: true;
      solicitudId: string;
      canjeId: string;
      fechaCanje: string;
    }
  | {
      success: false;
      solicitudId: string;
      code:
        | "SOLICITUD_INVALIDA"
        | "SESION_REQUERIDA"
        | "ACCESO_DENEGADO"
        | "RECOMPENSA_VENCIDA"
        | "RECOMPENSA_REVERTIDA"
        | "RECOMPENSA_YA_RECLAMADA"
        | "SOLICITUD_CANCELADA"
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

function contextoValido(
  contexto: unknown
): contexto is ContextoPersistenciaEscaner {

  return (
    esObjeto(contexto) &&
    esUUID(contexto.usuarioId) &&
    esUUID(contexto.negocioId)
  );

}

async function gestionarCanje(
  solicitud: SolicitudCanjeEscaner,
  confirmar: boolean,
  contextoEsperado: ContextoPersistenciaEscaner
): Promise<ResultadoCanjeEscaner> {

  const solicitudId =
    typeof solicitud?.solicitudId === "string"
      ? solicitud.solicitudId
      : "";

  const fallo = (
    code: Extract<
      ResultadoCanjeEscaner,
      { success: false }
    >["code"]
  ): ResultadoCanjeEscaner => ({
    success: false,
    solicitudId,
    code,
  });

  try {

    if (
      !esObjeto(solicitud) ||
      !esUUID(solicitud.clienteId) ||
      !esUUID(solicitud.recompensaId) ||
      !esUUID(solicitudId)
    ) {
      return fallo("SOLICITUD_INVALIDA");
    }

    if (
      !contextoValido(contextoEsperado)
    ) {
      return fallo("SOLICITUD_INVALIDA");
    }

    const supabase = await createClient();

    const acceso = await resolverContextoOperativo(
      supabase, ["canjes"], contextoEsperado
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

    const parametros = {
      p_business_id: negocioId,
      p_earned_reward_id: solicitud.recompensaId,
      p_expected_user_id: usuarioId,
      p_request_id: solicitudId,
      p_redemption_channel: "in_person",
    };

    const consultarEstado = async () => {

      return await supabase.rpc(
        "consultar_estado_canje_recompensa_obtenida",
        {
          ...parametros,
          p_customer_id: solicitud.clienteId,
        }
      );

    };

    const interpretar = (
      data: unknown
    ): ResultadoCanjeEscaner => {

      if (
        !esObjeto(data) ||
        data.business_id !== negocioId ||
        data.customer_id !== solicitud.clienteId ||
        data.earned_reward_id !== solicitud.recompensaId ||
        data.request_id !== solicitudId
      ) {
        return fallo("RESULTADO_NO_CONFIRMADO");
      }

      if (data.status === "redeemed") {

        if (
          !esUUID(data.redemption_id) ||
          data.redemption_channel !== "in_person" ||
          data.redeemed_by !== usuarioId ||
          typeof data.redeemed_at !== "string" ||
          !Number.isFinite(
            Date.parse(data.redeemed_at)
          )
        ) {
          return fallo("RESULTADO_NO_CONFIRMADO");
        }

        return {
          success: true,
          solicitudId,
          canjeId: data.redemption_id,
          fechaCanje: data.redeemed_at,
        };

      }

      switch (data.status) {

        case "expired":
          return fallo("RECOMPENSA_VENCIDA");

        case "reversed":
          return fallo("RECOMPENSA_REVERTIDA");

        case "redeemed_by_other_request":
          return fallo("RECOMPENSA_YA_RECLAMADA");

        case "cancelled":
          return fallo("SOLICITUD_CANCELADA");

        default:
          return fallo("RESULTADO_NO_CONFIRMADO");

      }

    };

    // Verificar identidad y estado antes de confirmar.

    const estado = await consultarEstado();

    if (estado.error) {

      return fallo(
        estado.error.code === "42501" ||
        estado.error.code === "FP005"
          ? "ACCESO_DENEGADO"
          : "RESULTADO_NO_CONFIRMADO"
      );

    }

    if (
      !esObjeto(estado.data) ||
      estado.data.business_id !== negocioId ||
      estado.data.customer_id !== solicitud.clienteId ||
      estado.data.earned_reward_id !== solicitud.recompensaId ||
      estado.data.request_id !== solicitudId
    ) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    // Consultar el estado nunca registra un canje.

    if (
      !confirmar ||
      estado.data.status !== "not_found"
    ) {
      return interpretar(estado.data);
    }

    // Reutilizar el motor seguro existente.

    const resultado = await supabase.rpc(
      "confirmar_canje_recompensa_obtenida_segura",
      parametros
    );

    if (!resultado.error) {

      const respuesta =
        interpretar(resultado.data);

      if (respuesta.success) {
        return respuesta;
      }

    }

    // Consultar la misma solicitud ante un
    // resultado incierto, sin generar otro ID.

    const verificacion =
      await consultarEstado();

    if (verificacion.error) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    return interpretar(verificacion.data);

  } catch {

    return fallo("RESULTADO_NO_CONFIRMADO");

  }

}

export async function confirmarCanjeEscaner(
  solicitud: SolicitudCanjeEscaner,
  contextoEsperado: ContextoPersistenciaEscaner
): Promise<ResultadoCanjeEscaner> {

  return gestionarCanje(
    solicitud,
    true,
    contextoEsperado
  );

}

export async function consultarEstadoCanjeEscaner(
  solicitud: SolicitudCanjeEscaner,
  contextoEsperado: ContextoPersistenciaEscaner
): Promise<ResultadoCanjeEscaner> {

  return gestionarCanje(
    solicitud,
    false,
    contextoEsperado
  );

}
