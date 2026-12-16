"use server";

import { createClient } from "@/lib/supabase/server";

export type RecompensaEscaner = {
  earned_reward_id: string;
  program_id: string;
  reward_name: string;
  cycle_number: number;
  earned_at: string;
  expires_at: string;
  redeemed_at: string | null;
  expired_at: string | null;
  reversed_at: string | null;
  status: string;
  can_redeem: boolean;
  remaining_seconds: number;
  redemption_id: string | null;
  redemption_channel: string | null;
};

export type ResultadoRecompensasEscaner =
  | {
      success: true;
      server_time: string;
      recompensas: RecompensaEscaner[];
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

function fechaValida(
  valor: unknown
): valor is string {
  return (
    typeof valor === "string" &&
    Number.isFinite(Date.parse(valor))
  );
}

function fechaOpcional(
  valor: unknown
): valor is string | null {
  return valor === null || fechaValida(valor);
}

function textoOpcional(
  valor: unknown
): valor is string | null {
  return (
    valor === null ||
    typeof valor === "string"
  );
}

function recompensaValida(
  valor: unknown
): valor is RecompensaEscaner {

  if (!esObjeto(valor)) {
    return false;
  }

  return (
    typeof valor.earned_reward_id === "string" &&
    UUID.test(valor.earned_reward_id) &&

    typeof valor.program_id === "string" &&
    UUID.test(valor.program_id) &&

    typeof valor.reward_name === "string" &&

    typeof valor.cycle_number === "number" &&
    Number.isSafeInteger(valor.cycle_number) &&
    valor.cycle_number >= 0 &&

    fechaValida(valor.earned_at) &&
    fechaValida(valor.expires_at) &&

    fechaOpcional(valor.redeemed_at) &&
    fechaOpcional(valor.expired_at) &&
    fechaOpcional(valor.reversed_at) &&

    typeof valor.status === "string" &&
    typeof valor.can_redeem === "boolean" &&

    typeof valor.remaining_seconds === "number" &&
    Number.isFinite(valor.remaining_seconds) &&
    valor.remaining_seconds >= 0 &&

    (
      valor.redemption_id === null ||
      (
        typeof valor.redemption_id === "string" &&
        UUID.test(valor.redemption_id)
      )
    ) &&

    textoOpcional(valor.redemption_channel)
  );
}

export async function consultarRecompensasEscaner(
  clienteId: string
): Promise<ResultadoRecompensasEscaner> {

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
      "consultar_recompensas_obtenidas_cliente",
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
      !fechaValida(data.server_time) ||
      !Array.isArray(data.rewards) ||
      !data.rewards.every(recompensaValida)
    ) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    const recompensas: RecompensaEscaner[] =
      data.rewards.map(
        (r: RecompensaEscaner) => ({
          earned_reward_id: r.earned_reward_id,
          program_id: r.program_id,
          reward_name: r.reward_name,
          cycle_number: r.cycle_number,
          earned_at: r.earned_at,
          expires_at: r.expires_at,
          redeemed_at: r.redeemed_at,
          expired_at: r.expired_at,
          reversed_at: r.reversed_at,
          status: r.status,

          can_redeem:
            r.status === "available" &&
            r.can_redeem === true &&
            Date.parse(r.expires_at) >
              Date.parse(data.server_time as string),

          remaining_seconds:
            r.status === "available" &&
            r.can_redeem === true
              ? r.remaining_seconds
              : 0,

          redemption_id: r.redemption_id,
          redemption_channel: r.redemption_channel,
        })
      );

    return {
      success: true,
      server_time: data.server_time,
      recompensas,
    };

  } catch {

    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };

  }
}
