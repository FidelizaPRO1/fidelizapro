"use server";

import { createClient } from "@/lib/supabase/server";

export type ClienteEscaneado = {
  id: string;
  full_name: string;
  points_balance: number;
};

export type ResultadoEscaner =
  | {
      success: true;
      customer: ClienteEscaneado;
    }
  | {
      success: false;
      code:
        | "QR_INVALIDO"
        | "SESION_REQUERIDA"
        | "ACCESO_DENEGADO"
        | "ERROR_SERVIDOR";
    };

const FORMATO_QR =
  /^FP:C:1:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function identificarClienteQR(
  codigo: string
): Promise<ResultadoEscaner> {
  try {
    if (
      typeof codigo !== "string" ||
      codigo.length > 100
    ) {
      return {
        success: false,
        code: "QR_INVALIDO",
      };
    }

    const qr = codigo.trim();

    if (
      qr.length !== 43 ||
      !FORMATO_QR.test(qr)
    ) {
      return {
        success: false,
        code: "QR_INVALIDO",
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

    const {
      data: membresias,
      error: errorMembresias,
    } = await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .in("role", ["owner", "admin"]);

    if (errorMembresias) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    const negocios = Array.from(
      new Set(
        (membresias ?? [])
          .map(m => m.business_id)
          .filter(Boolean)
      )
    );

    if (negocios.length !== 1) {
      return {
        success: false,
        code: "ACCESO_DENEGADO",
      };
    }

    const negocioId = negocios[0];

    const { data, error } = await supabase.rpc(
      "identificar_cliente_por_qr",
      {
        p_business_id: negocioId,
        p_codigo: qr,
      }
    );

    if (error) {
      return {
        success: false,
        code:
          error.code === "42501"
            ? "ACCESO_DENEGADO"
            : "ERROR_SERVIDOR",
      };
    }

    if (
      !data ||
      typeof data !== "object"
    ) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    if (data.success !== true) {
      return {
        success: false,
        code: "QR_INVALIDO",
      };
    }

    const cliente = data.customer;

    if (
      !cliente ||
      typeof cliente.id !== "string" ||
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
      customer: {
        id: cliente.id,
        full_name: cliente.full_name,
        points_balance: cliente.points_balance,
      },
    };

  } catch {
    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };
  }
}
