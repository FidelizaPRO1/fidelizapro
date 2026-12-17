"use server";

import { createClient } from "@/lib/supabase/server";

export type ResultadoQRPersonal =
  | {
      success: true;
      codigo: string;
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

const QR_PERSONAL =
  /^FP:C:1:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function obtenerQRPersonal(
  clienteId: string
): Promise<ResultadoQRPersonal> {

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

    const {
      data: cliente,
      error: errorCliente,
    } = await supabase
      .from("customers")
      .select("id")
      .eq("id", clienteId)
      .eq("business_id", negocioId)
      .maybeSingle();

    if (errorCliente || !cliente) {
      return {
        success: false,
        code: "ACCESO_DENEGADO",
      };
    }

    const { data, error } = await supabase.rpc(
      "obtener_qr_personal_cliente",
      {
        p_business_id: negocioId,
        p_customer_id: clienteId,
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
      typeof data !== "string" ||
      !QR_PERSONAL.test(data)
    ) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    return {
      success: true,
      codigo: data,
    };

  } catch {

    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };

  }
}
