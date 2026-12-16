"use server";

import { createClient } from "@/lib/supabase/server";

export type ProgresoProgramaEscaner = {
  accumulated_quantity: number;
  completed_cycles: number;
  remaining_quantity: number;
  effective_target_quantity: number;
};

export type ProgramaEscaner =
  ProgresoProgramaEscaner & {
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
    monthly_cycle_start: string | null;
    monthly_last_period: string | null;
    monthly_cycle_deadline: string | null;
    monthly_grace_used: number;
    monthly_grace_limit: number | null;
    program_status: "active";
  };

export type ProgramaTransicionEscaner =
  ProgresoProgramaEscaner & {
    program_id: string;
    name: string;
    description: string | null;
    reward_name: string;
    version_number: number;
    target_quantity: number;
    closing_at: string;
    closing_deadline_at: string;
    program_status: "transition";
    accumulation_allowed: false;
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
  transition_programs: ProgramaTransicionEscaner[];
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

function esObjeto(
  valor: unknown
): valor is Record<string, unknown> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function numeroValido(
  valor: unknown
): valor is number {
  return (
    typeof valor === "number" &&
    Number.isFinite(valor) &&
    valor >= 0
  );
}

function progresoValido(
  valor: unknown
): boolean {
  if (!esObjeto(valor)) {
    return false;
  }

  return (
    typeof valor.program_id === "string" &&
    UUID.test(valor.program_id) &&
    typeof valor.name === "string" &&
    numeroValido(valor.target_quantity) &&
    numeroValido(valor.accumulated_quantity) &&
    numeroValido(valor.completed_cycles) &&
    numeroValido(valor.remaining_quantity) &&
    numeroValido(valor.effective_target_quantity) &&
    valor.effective_target_quantity > 0
  );
}

function programaActivoValido(
  valor: unknown
): boolean {
  return (
    esObjeto(valor) &&
    progresoValido(valor) &&
    valor.program_status === "active"
  );
}

function programaTransicionValido(
  valor: unknown
): boolean {
  return (
    esObjeto(valor) &&
    progresoValido(valor) &&
    valor.program_status === "transition" &&
    valor.accumulation_allowed === false &&
    typeof valor.closing_at === "string" &&
    typeof valor.closing_deadline_at === "string"
  );
}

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
      "consultar_progreso_programas_escaner",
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
      !esObjeto(data) ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      typeof data.loyalty_engine_enabled !== "boolean" ||
      typeof data.currency_code !== "string" ||
      typeof data.server_time !== "string" ||
      !Array.isArray(data.programs) ||
      !Array.isArray(data.transition_programs)
    ) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    if (
      !data.programs.every(programaActivoValido) ||
      !data.transition_programs.every(
        programaTransicionValido
      )
    ) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    return {
      success: true,
      configuracion:
        data as unknown as ConfiguracionEscaner,
    };

  } catch {

    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };

  }
}
