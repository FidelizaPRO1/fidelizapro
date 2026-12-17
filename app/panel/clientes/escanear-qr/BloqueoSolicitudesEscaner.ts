import type {
  ContextoPersistenciaEscaner,
} from "./PersistenciaSolicitudesEscaner";

export type ResultadoBloqueo<T> =
  | {
      success: true;
      resultado: T;
    }
  | {
      success: false;
      code:
        | "CONTEXTO_INVALIDO"
        | "BLOQUEO_NO_DISPONIBLE"
        | "OTRA_PESTANA_ACTIVA"
        | "RESULTADO_NO_CONFIRMADO";
    };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function ejecutarConBloqueoEscaner<T>(
  contexto: ContextoPersistenciaEscaner,
  ejecutar: () => Promise<T>
): Promise<ResultadoBloqueo<T>> {

  if (
    !contexto ||
    !UUID.test(contexto.usuarioId) ||
    !UUID.test(contexto.negocioId)
  ) {
    return {
      success: false,
      code: "CONTEXTO_INVALIDO",
    };
  }

  if (
    typeof navigator === "undefined" ||
    !navigator.locks ||
    typeof navigator.locks.request !== "function"
  ) {
    return {
      success: false,
      code: "BLOQUEO_NO_DISPONIBLE",
    };
  }

  const clave = [
    "fp-escaner-operaciones-v1",
    contexto.usuarioId.toLowerCase(),
    contexto.negocioId.toLowerCase(),
  ].join(":");

  try {

    return await navigator.locks.request(
      clave,
      {
        mode: "exclusive",
        ifAvailable: true,
      },
      async (
        bloqueo
      ): Promise<ResultadoBloqueo<T>> => {

        if (!bloqueo) {
          return {
            success: false,
            code: "OTRA_PESTANA_ACTIVA",
          };
        }

        try {

          const resultado = await ejecutar();

          return {
            success: true,
            resultado,
          };

        } catch {

          return {
            success: false,
            code: "RESULTADO_NO_CONFIRMADO",
          };

        }
      }
    );

  } catch {

    return {
      success: false,
      code: "RESULTADO_NO_CONFIRMADO",
    };

  }
}
