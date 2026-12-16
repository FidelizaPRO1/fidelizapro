"use server";

import { createClient } from "@/lib/supabase/server";

type RecompensaBase = {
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

export type RecompensaEscaner = RecompensaBase & {
  reward_image_url?: string | null;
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

const BUCKET = "reward-images";
const DURACION_URL = 900;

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
): valor is RecompensaBase {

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

function rutaImagenValida(
  ruta: unknown,
  negocioId: string
): ruta is string {

  if (
    typeof ruta !== "string" ||
    ruta.length > 1024 ||
    !ruta.startsWith(`${negocioId}/`) ||
    /[\\?#%\x00-\x1f\x7f]/.test(ruta)
  ) {
    return false;
  }

  const segmentos = ruta.split("/");

  return segmentos.every(
    segmento =>
      segmento.length > 0 &&
      segmento !== "." &&
      segmento !== ".."
  );
}

async function recuperarImagenes(
  supabase: Awaited<ReturnType<typeof createClient>>,
  negocioId: string,
  clienteId: string,
  recompensas: RecompensaBase[]
): Promise<Map<string, string>> {

  const imagenes = new Map<string, string>();

  if (recompensas.length === 0) {
    return imagenes;
  }

  const identificadores = Array.from(
    new Set(
      recompensas.map(r => r.earned_reward_id)
    )
  );

  // Consultas agrupadas para limitar el tamaño
  // de cada solicitud.

  for (
    let inicio = 0;
    inicio < identificadores.length;
    inicio += 50
  ) {

    try {

      const lote = identificadores.slice(
        inicio,
        inicio + 50
      );

      const { data, error } = await supabase
        .from("loyalty_earned_rewards")
        .select(
          "id, reward_image_path_snapshot"
        )
        .eq("business_id", negocioId)
        .eq("customer_id", clienteId)
        .in("id", lote);

      if (error || !data) {
        continue;
      }

      const rutasPorRecompensa =
        new Map<string, string>();

      for (const fila of data) {

        if (
          typeof fila.id === "string" &&
          lote.includes(fila.id) &&
          rutaImagenValida(
            fila.reward_image_path_snapshot,
            negocioId
          )
        ) {
          rutasPorRecompensa.set(
            fila.id,
            fila.reward_image_path_snapshot
          );
        }

      }

      const rutas = Array.from(
        new Set(rutasPorRecompensa.values())
      );

      if (rutas.length === 0) {
        continue;
      }

      const {
        data: firmadas,
        error: errorFirmas,
      } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(
          rutas,
          DURACION_URL
        );

      if (errorFirmas || !firmadas) {
        continue;
      }

      const urlsPorRuta =
        new Map<string, string>();

      for (const imagen of firmadas) {

        if (
          !imagen.error &&
          typeof imagen.path === "string" &&
          rutas.includes(imagen.path) &&
          typeof imagen.signedUrl === "string" &&
          imagen.signedUrl.startsWith("https://")
        ) {
          urlsPorRuta.set(
            imagen.path,
            imagen.signedUrl
          );
        }

      }

      for (
        const [id, ruta] of rutasPorRecompensa
      ) {

        const url = urlsPorRuta.get(ruta);

        if (url) {
          imagenes.set(id, url);
        }

      }

    } catch {

      // Una imagen no disponible no debe
      // impedir consultar las recompensas.

      continue;

    }

  }

  return imagenes;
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
          .filter(
            (id): id is string =>
              typeof id === "string" &&
              UUID.test(id)
          )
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

    const horaServidor = data.server_time;

    const recompensasBase: RecompensaBase[] =
      data.rewards;

    const imagenes = await recuperarImagenes(
      supabase,
      negocioId,
      clienteId,
      recompensasBase
    );

    const recompensas: RecompensaEscaner[] =
      recompensasBase.map(r => {

        const puedeCanjear =
          r.status === "available" &&
          r.can_redeem === true &&
          Date.parse(r.expires_at) >
            Date.parse(horaServidor);

        return {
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

          can_redeem: puedeCanjear,

          remaining_seconds: puedeCanjear
            ? r.remaining_seconds
            : 0,

          redemption_id: r.redemption_id,
          redemption_channel: r.redemption_channel,

          reward_image_url:
            imagenes.get(r.earned_reward_id) ??
            null,
        };

      });

    return {
      success: true,
      server_time: horaServidor,
      recompensas,
    };

  } catch {

    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };

  }
}
