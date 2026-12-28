"use server";
// FidelizaPRO | NEG-38.4.3.3.3.1.1

import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";

import type {
  ContextoPersistenciaEscaner,
} from "./PersistenciaSolicitudesEscaner";

export type ResultadoContextoEscaner =
  | {
      success: true;
      contexto: ContextoPersistenciaEscaner;
    }
  | {
      success: false;
      code:
        | "SESION_REQUERIDA"
        | "ACCESO_DENEGADO"
        | "ERROR_SERVIDOR";
    };

export async function obtenerContextoEscaner():
  Promise<ResultadoContextoEscaner> {

  try {
    const supabase = await createClient();

    const acceso = await resolverContextoOperativo(
      supabase,
      ["compras"]
    );

    if (!acceso.success) return acceso;

    return {
      success: true,
      contexto: {
        usuarioId: acceso.contexto.usuarioId,
        negocioId: acceso.contexto.negocioId,
      },
    };

  } catch {
    return {
      success: false,
      code: "ERROR_SERVIDOR"
    };
  }
}
