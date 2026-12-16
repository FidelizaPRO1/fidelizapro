"use server";

import { createClient } from "@/lib/supabase/server";

import {
  consultarProgramasEscaner,
  type ConfiguracionEscaner,
} from "./AccionesProgramasEscaner";

import type {
  ClienteEscaneado,
} from "./AccionesEscaner";

export type ResultadoActualizacionEscaner =
  | {
      success: true;
      cliente: ClienteEscaneado;
      configuracion: ConfiguracionEscaner;
    }
  | {
      success: false;
      code:
        | "CLIENTE_INVALIDO"
        | "SESION_REQUERIDA"
        | "ACCESO_DENEGADO"
        | "ERROR_SERVIDOR";
    };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function actualizarClienteEscaner(
  clienteId: string
): Promise<ResultadoActualizacionEscaner> {

  try {

    if (
      typeof clienteId !== "string" ||
      !UUID.test(clienteId)
    ) {
      return {
        success: false,
        code: "CLIENTE_INVALIDO",
      };
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: errorUsuario,
    } = await supabase.auth.getUser();

    if (errorUsuario || !user) {
      return {
        success: false,
        code: "SESION_REQUERIDA",
      };
    }

    const resultado =
      await consultarProgramasEscaner(clienteId);

    if (resultado.success === false) {
      return resultado;
    }

    const configuracion =
      resultado.configuracion;

    if (
      configuracion.customer_id !== clienteId ||
      !UUID.test(configuracion.business_id)
    ) {
      return {
        success: false,
        code: "ACCESO_DENEGADO",
      };
    }

    const {
      data: cliente,
      error: errorCliente,
    } = await supabase
      .from("customers")
      .select("id, full_name, points_balance")
      .eq("id", clienteId)
      .eq(
        "business_id",
        configuracion.business_id
      )
      .maybeSingle();

    if (errorCliente) {
      return {
        success: false,
        code:
          errorCliente.code === "42501"
            ? "ACCESO_DENEGADO"
            : "ERROR_SERVIDOR",
      };
    }

    if (!cliente) {
      return {
        success: false,
        code: "CLIENTE_INVALIDO",
      };
    }

    if (
      cliente.id !== clienteId ||
      typeof cliente.full_name !== "string" ||
      typeof cliente.points_balance !== "number" ||
      !Number.isFinite(cliente.points_balance)
    ) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    return {
      success: true,

      cliente: {
        id: cliente.id,
        full_name: cliente.full_name,
        points_balance: cliente.points_balance,
      },

      configuracion,
    };

  } catch {

    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };

  }
}
