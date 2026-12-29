"use server";

// FidelizaPRO
// FP-24.2.3.3.2.1
// Consulta administrativa protegida del negocio.

import {
  createMasterServerClient,
} from "@/lib/maestro/supabase-servidor";

import {
  exigirAccesoMaestro,
} from "@/lib/maestro/acceso";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PLANES = [
  "monthly",
  "annual",
  "lifetime",
  "none",
  "unrecognized",
];

const ESTADOS = [
  "active",
  "inactive",
  "suspended",
  "cancelled",
  "past_due",
  "pending",
  "expired",
  "no_membership",
  "configuration_required",
];

function objeto(valor: unknown) {
  if (
    valor === null ||
    typeof valor !== "object" ||
    Array.isArray(valor)
  ) {
    throw new Error("resultado_no_valido");
  }

  return valor as Record<string, unknown>;
}

function texto(valor: unknown): string {
  if (typeof valor !== "string") {
    throw new Error("texto_no_valido");
  }

  return valor;
}

function textoOpcional(
  valor: unknown
): string | null {
  if (valor === null) {
    return null;
  }

  return texto(valor);
}

function booleano(valor: unknown): boolean {
  if (typeof valor !== "boolean") {
    throw new Error("estado_no_valido");
  }

  return valor;
}

function fecha(valor: unknown): string {
  const resultado = texto(valor);

  if (!Number.isFinite(Date.parse(resultado))) {
    throw new Error("fecha_no_valida");
  }

  return resultado;
}

function fechaOpcional(
  valor: unknown
): string | null {
  if (valor === null) {
    return null;
  }

  return fecha(valor);
}

function fallo() {
  return {
    ok: false as const,
    error: "consulta_no_disponible" as const,
  };
}

// =============================================
// CONSULTA ADMINISTRATIVA DEL NEGOCIO
// =============================================

export async function consultarFichaNegocioMaestro(
  negocioId: string
) {
  try {
    // Verificar sesion maestra independiente.

    await exigirAccesoMaestro();

    // Validar identificador del negocio.

    if (
      typeof negocioId !== "string" ||
      !UUID.test(negocioId)
    ) {
      return fallo();
    }

    // Utilizar exclusivamente la sesion maestra.

    const supabase =
      await createMasterServerClient();

    const { data, error } = await supabase.rpc(
      "fp_master_business_detail_v1",
      {
        p_business_id: negocioId,
      }
    );

    if (error || !data) {
      return fallo();
    }

    const d = objeto(data);

    const id = texto(d.business_id);
    const plan = texto(d.plan);
    const estado = texto(d.status);

    if (
      id.toLowerCase() !== negocioId.toLowerCase() ||
      !PLANES.includes(plan) ||
      !ESTADOS.includes(estado)
    ) {
      return fallo();
    }

    // Comprobar restricciones de privacidad.

    const privacidad = objeto(d.privacy);

    if (
      privacidad.customer_contacts !== false ||
      privacidad.commercial_sales !== false ||
      privacidad.crm_data !== false ||
      privacidad.contact_export !== false
    ) {
      return fallo();
    }

    const vitalicio = booleano(d.is_lifetime);

    if (vitalicio !== (plan === "lifetime")) {
      return fallo();
    }

    const planBeneficios =
      textoOpcional(d.benefits_plan);

    if (
      planBeneficios !== null &&
      !["monthly", "annual"].includes(
        planBeneficios
      )
    ) {
      return fallo();
    }

    if (
      vitalicio &&
      planBeneficios !== "annual"
    ) {
      return fallo();
    }

    // Validar integracion de pagos.
    // Se habilitara en su fase correspondiente.

    if (
      d.payment_provider !== null ||
      d.payment_connected !== false
    ) {
      return fallo();
    }

    // Respuesta limitada a datos administrativos.
    // No devolver objetos originales completos.

    return {
      ok: true as const,

      datos: {
        id,
        nombre: texto(d.business_name),

        categoria: textoOpcional(d.category),

        pais: textoOpcional(d.country_code),

        fechaRegistro: fecha(d.created_at),

        moneda: textoOpcional(d.currency_code),

        zonaHoraria: textoOpcional(d.time_zone),

        habilitado: booleano(
          d.business_enabled
        ),

        activo: booleano(d.is_active),

        plan,
        estado,

        estadoMembresia: textoOpcional(
          d.membership_status
        ),

        vitalicio,

        planBeneficios,

        inicioPeriodo: vitalicio
          ? null
          : fechaOpcional(d.period_start),

        vencimiento: vitalicio
          ? null
          : fechaOpcional(d.period_end),

        planRecurrente: booleano(
          d.recurring_plan
        ),

        pagos: {
          plataforma: null,
          conectado: false,
        },

        privacidad: {
          contactosClientes: false,
          ventasComerciales: false,
          datosCRM: false,
          exportarContactos: false,
        },

        fechaConsulta: fecha(d.server_time),
      },
    };
  } catch {
    return fallo();
  }
}
