import "server-only";

// FidelizaPRO
// FP-24.2.3.2.3.3.1
// Verificacion central de la sesion maestra.

import {
  createMasterServerClient,
} from "./supabase-servidor";

export type AccesoMaestro =
  | {
      estado: "autorizado";
      userId: string;
      role: "master_owner";
    }
  | {
      estado: "sin_sesion";
    }
  | {
      estado: "doble_autenticacion";
    }
  | {
      estado: "denegado";
    }
  | {
      estado: "no_disponible";
    };

export async function consultarAccesoMaestro():
  Promise<AccesoMaestro> {

  try {

    const supabase =
      await createMasterServerClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (!user) {

      return {
        estado: "sin_sesion",
      };

    }

    if (authError) {

      return {
        estado: "no_disponible",
      };

    }

    const {
      data,
      error,
    } = await supabase.rpc(
      "fp_master_access_v1"
    );

    if (error) {

      return {
        estado: "no_disponible",
      };

    }

    if (data === "mfa_required") {

      return {
        estado: "doble_autenticacion",
      };

    }

    if (data === "authorized") {

      return {
        estado: "autorizado",
        userId: user.id,
        role: "master_owner",
      };

    }

    return {
      estado: "denegado",
    };

  } catch {

    return {
      estado: "no_disponible",
    };

  }
}

export async function exigirAccesoMaestro() {

  const acceso =
    await consultarAccesoMaestro();

  if (acceso.estado !== "autorizado") {

    throw new Error(
      "Acceso maestro no autorizado"
    );

  }

  return acceso;
}
