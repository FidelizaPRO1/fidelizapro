import { obtenerContextoEscaner } from "./ContextoEscaner";

import {
  guardarSolicitudPendiente,
  recuperarSolicitudPendiente,
  eliminarSolicitudResuelta,
  type ContextoPersistenciaEscaner,
  type SolicitudPendienteEscaner,
} from "./PersistenciaSolicitudesEscaner";

import {
  ejecutarConBloqueoEscaner,
} from "./BloqueoSolicitudesEscaner";

export type ResultadoEnvioProtegido<T> =
  | {
      success: true;
      resultado: T;
      pendienteConservada: boolean;
    }
  | {
      success: false;
      code:
        | "CONTEXTO_NO_CONFIRMADO"
        | "SOLICITUD_PENDIENTE"
        | "PERSISTENCIA_NO_DISPONIBLE"
        | "BLOQUEO_NO_DISPONIBLE"
        | "OTRA_PESTANA_ACTIVA"
        | "RESULTADO_NO_CONFIRMADO";
    };

export async function enviarSolicitudProtegida<T>(
  contexto: ContextoPersistenciaEscaner,
  pendiente: SolicitudPendienteEscaner,
  enviar: () => Promise<T>,
  resultadoDefinitivo: (resultado: T) => boolean
): Promise<ResultadoEnvioProtegido<T>> {

  const bloqueo = await ejecutarConBloqueoEscaner(
    contexto,

    async (): Promise<ResultadoEnvioProtegido<T>> => {

      const sesion = await obtenerContextoEscaner();

      if (
        sesion.success === false ||
        sesion.contexto.usuarioId !== contexto.usuarioId ||
        sesion.contexto.negocioId !== contexto.negocioId
      ) {
        return {
          success: false,
          code: "CONTEXTO_NO_CONFIRMADO",
        };
      }

      const anterior =
        recuperarSolicitudPendiente(contexto);

      if (anterior.success === false) {
        return {
          success: false,
          code: "PERSISTENCIA_NO_DISPONIBLE",
        };
      }

      if (anterior.pendiente) {

        return {
          success: false,
          code: "SOLICITUD_PENDIENTE",
        };

      }

      const guardado = guardarSolicitudPendiente(
        contexto,
        pendiente
      );

      if (guardado.success === false) {
        return {
          success: false,
          code:
            guardado.code === "SOLICITUD_PENDIENTE"
              ? "SOLICITUD_PENDIENTE"
              : "PERSISTENCIA_NO_DISPONIBLE",
        };
      }

      try {

        const resultado = await enviar();

        if (!resultadoDefinitivo(resultado)) {
          return {
            success: true,
            resultado,
            pendienteConservada: true,
          };
        }

        const limpieza = eliminarSolicitudResuelta(
          contexto,
          pendiente.solicitud.solicitudId
        );

        return {
          success: true,
          resultado,
          pendienteConservada:
            limpieza.success === false ||
            limpieza.pendiente !== null,
        };

      } catch {

        return {
          success: false,
          code: "RESULTADO_NO_CONFIRMADO",
        };

      }

    }
  );

  if (bloqueo.success === false) {

    return {
      success: false,
      code:
        bloqueo.code === "OTRA_PESTANA_ACTIVA"
          ? "OTRA_PESTANA_ACTIVA"
          : bloqueo.code === "BLOQUEO_NO_DISPONIBLE"
            ? "BLOQUEO_NO_DISPONIBLE"
            : bloqueo.code === "CONTEXTO_INVALIDO"
              ? "CONTEXTO_NO_CONFIRMADO"
              : "RESULTADO_NO_CONFIRMADO",
    };

  }

  return bloqueo.resultado;
}
