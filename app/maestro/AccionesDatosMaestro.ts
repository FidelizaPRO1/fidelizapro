"use server";

// FidelizaPRO
// FP-24.2.3.2.1
// Consultas autorizadas del Panel Maestro.

import { createClient } from "@/lib/supabase/server";
import { exigirAccesoMaestro } from "@/lib/maestro/acceso";

const FILTROS = [
  "all",
  "active",
  "inactive",
  "monthly",
  "annual",
  "lifetime",
  "renewals",
] as const;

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

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Filtro = (typeof FILTROS)[number];

function objeto(valor: unknown): Record<string, unknown> {
  if (
    valor === null ||
    typeof valor !== "object" ||
    Array.isArray(valor)
  ) {
    throw new Error("resultado_no_valido");
  }

  return valor as Record<string, unknown>;
}

function cantidad(valor: unknown): number {
  if (
    typeof valor !== "number" ||
    !Number.isSafeInteger(valor) ||
    valor < 0
  ) {
    throw new Error("cantidad_no_valida");
  }

  return valor;
}

function texto(valor: unknown): string {
  if (typeof valor !== "string") {
    throw new Error("texto_no_valido");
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

function fallo() {
  return {
    ok: false as const,
    error: "consulta_no_disponible" as const,
  };
}

// ==========================================
// INDICADORES REALES
// ==========================================

export async function consultarIndicadoresMaestro() {
  try {
    // La autorizacion se verifica en cada solicitud.

    await exigirAccesoMaestro();

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "fp_master_dashboard_v1"
    );

    if (error) {
      return fallo();
    }

    const d = objeto(data);

    // Los ingresos permanecen sin conexion hasta
    // incorporar las transacciones verificadas.

    if (
      d.revenue_connected !== false ||
      d.period_revenue !== null
    ) {
      return fallo();
    }

    return {
      ok: true as const,

      datos: {
        active_businesses: cantidad(
          d.active_businesses
        ),

        registered_customers: cantidad(
          d.registered_customers
        ),

        monthly_subscriptions: cantidad(
          d.monthly_subscriptions
        ),

        annual_subscriptions: cantidad(
          d.annual_subscriptions
        ),

        lifetime_licenses: cantidad(
          d.lifetime_licenses
        ),

        total_businesses: cantidad(
          d.total_businesses
        ),

        inactive_businesses: cantidad(
          d.inactive_businesses
        ),

        renewals_next_7_days: cantidad(
          d.renewals_next_7_days
        ),

        period_revenue: null,

        revenue_connected: false,

        server_time: fecha(
          d.server_time
        ),
      },
    };

  } catch {
    return fallo();
  }
}

// ==========================================
// DIRECTORIO PROTEGIDO DE NEGOCIOS
// ==========================================

export async function consultarNegociosMaestro(
  busqueda = "",
  filtro: Filtro = "all",
  pagina = 1
) {
  try {
    await exigirAccesoMaestro();

    if (
      typeof busqueda !== "string" ||
      busqueda.length > 100
    ) {
      return fallo();
    }

    if (
      !FILTROS.includes(filtro) ||
      !Number.isSafeInteger(pagina) ||
      pagina < 1 ||
      pagina > 40001
    ) {
      return fallo();
    }

    const limite = 25;

    const desplazamiento =
      (pagina - 1) * limite;

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "fp_master_business_directory_v1",
      {
        p_search: busqueda.trim(),

        p_filter: filtro,

        p_limit: limite,

        p_offset: desplazamiento,
      }
    );

    if (error) {
      return fallo();
    }

    const d = objeto(data);

    if (
      !Array.isArray(d.businesses) ||
      d.businesses.length > limite ||
      d.limit !== limite ||
      d.offset !== desplazamiento
    ) {
      return fallo();
    }

    // Solo se proyectan los campos comerciales
    // expresamente autorizados.

    const negocios = d.businesses.map(
      (registro: unknown) => {
        const n = objeto(registro);

        const id = texto(n.id);

        const plan = texto(n.plan);

        const estado = texto(n.status);

        if (
          !UUID.test(id) ||
          !PLANES.includes(plan) ||
          !ESTADOS.includes(estado) ||
          typeof n.active !== "boolean"
        ) {
          throw new Error("negocio_no_valido");
        }

        return {
          id,

          nombre: texto(n.name),

          pais:
            n.country === null
              ? null
              : texto(n.country),

          fechaRegistro: fecha(
            n.created_at
          ),

          plan,

          estado,

          activo: n.active,

          vencimiento:
            n.period_end === null
              ? null
              : fecha(n.period_end),
        };
      }
    );

    const total = cantidad(d.total);

    return {
      ok: true as const,

      datos: {
        negocios,

        total,

        pagina,

        limite,

        totalPaginas: Math.max(
          1,
          Math.ceil(total / limite)
        ),
      },
    };

  } catch {
    return fallo();
  }
}
