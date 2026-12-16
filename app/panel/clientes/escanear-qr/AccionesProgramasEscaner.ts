"use server";

import { createClient } from "@/lib/supabase/server";

export type ProgramaEscaner = {
  program_id: string;
  name: string;
  description: string | null;
  target_quantity: number;
  reward_name: string;
  version_number: number;
  published_at: string;
  expires_at: string | null;
  reward_claim_days: number;
  rule_id: string;
  rule_type: string;
  rule_name: string;
  minimum_amount: number | null;
  maximum_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  required_months: number | null;
  grace_months: number | null;
};

export type ReglaGeneralEscaner = {
  rule_id: string;
  rule_type: string;
  name: string;
  minimum_amount: number | null;
  maximum_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  points_per_operation: number;
};

export type ConfiguracionEscaner = {
  business_id: string;
  customer_id: string;
  loyalty_engine_enabled: boolean;
  currency_code: string;
  time_zone: string | null;
  accumulation_mode: string;
  general_points_rule: ReglaGeneralEscaner | null;
  server_time: string;
  programs: ProgramaEscaner[];
};

export type ResultadoProgramasEscaner =
  | {
      success: true;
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

export async function consultarProgramasEscaner(
  clienteId: string
): Promise<ResultadoProgramasEscaner> {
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

    const { data, error } = await supabase.rpc(
      "consultar_configuracion_operacion_fidelizacion",
      {
        p_business_id: negocioId,
        p_customer_id: clienteId,
        p_expected_user_id: user.id,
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
      typeof data !== "object" ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      !Array.isArray(data.programs) ||
      typeof data.loyalty_engine_enabled !== "boolean"
    ) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    return {
      success: true,
      configuracion: data as ConfiguracionEscaner,
    };

  } catch {
    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };
  }
}
