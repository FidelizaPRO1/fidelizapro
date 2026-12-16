"use server";

import { createClient } from "@/lib/supabase/server";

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

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function obtenerContextoEscaner():
  Promise<ResultadoContextoEscaner> {

  try {

    const supabase = await createClient();

    const {
      data: { user },
      error: errorUsuario,
    } = await supabase.auth.getUser();

    if (
      errorUsuario ||
      !user ||
      !UUID.test(user.id)
    ) {
      return {
        success: false,
        code: "SESION_REQUERIDA",
      };
    }

    const {
      data: membresias,
      error: errorMembresias,
    } = await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .in("role", ["owner", "admin"])
      .limit(2);

    if (errorMembresias) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    if (
      !membresias ||
      membresias.length !== 1
    ) {
      return {
        success: false,
        code: "ACCESO_DENEGADO",
      };
    }

    const negocioId =
      membresias[0].business_id;

    if (
      typeof negocioId !== "string" ||
      !UUID.test(negocioId)
    ) {
      return {
        success: false,
        code: "ACCESO_DENEGADO",
      };
    }

    return {
      success: true,
      contexto: {
        usuarioId: user.id,
        negocioId,
      },
    };

  } catch {

    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };

  }
}
