"use server";

import { exigirAccesoMaestro } from "@/lib/maestro/acceso";
import { createMasterServerClient } from "@/lib/maestro/supabase-servidor";

export type CategoriaMaestra = {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
  business_count: number;
};

export type CambioCategoria = {
  id: string;
  category_id: string;
  actor_user_id: string;
  action: "create" | "update";
  before_data: { name: string; active: boolean } | null;
  after_data: { name: string; active: boolean };
  created_at: string;
};

type Codigo = "denegado" | "invalido" | "duplicado" | "en_uso" |
  "desactualizado" | "ocupado" | "no_disponible";

function fallo(error: Codigo) {
  return { ok: false as const, error };
}

function codigo(code?: string): Codigo {
  switch (code) {
    case "42501": return "denegado";
    case "22023": return "invalido";
    case "23505": return "duplicado";
    case "23503": return "en_uso";
    case "40001": case "P0002": return "desactualizado";
    case "55P03": case "40P01": return "ocupado";
    default: return "no_disponible";
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esUuid = (s: unknown): s is string => typeof s === "string" && UUID.test(s);
const esFecha = (s: unknown): s is string => typeof s === "string" && Number.isFinite(Date.parse(s));

function esCategoria(v: unknown): v is CategoriaMaestra {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return esUuid(x.id) && typeof x.name === "string" &&
    typeof x.active === "boolean" && esFecha(x.created_at) &&
    typeof x.business_count === "number" &&
    Number.isSafeInteger(x.business_count) && x.business_count >= 0;
}

function esEstado(v: unknown): v is { name: string; active: boolean } {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return typeof x.name === "string" && typeof x.active === "boolean";
}

function esCambio(v: unknown): v is CambioCategoria {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return esUuid(x.id) && esUuid(x.category_id) && esUuid(x.actor_user_id) &&
    (x.action === "create" || x.action === "update") &&
    (x.before_data === null || esEstado(x.before_data)) &&
    esEstado(x.after_data) && esFecha(x.created_at);
}

export async function consultarCategoriasMaestro() {
  try {
    await exigirAccesoMaestro();
    const supabase = await createMasterServerClient();
    const { data, error } = await supabase.rpc("fp_master_category_overview_v1");
    if (error) return fallo(codigo(error.code));
    if (!data || !Array.isArray(data.categories) || !data.categories.every(esCategoria) ||
        !Array.isArray(data.history) || !data.history.every(esCambio)) {
      return fallo("no_disponible");
    }
    return {
      ok: true as const,
      categorias: data.categories as CategoriaMaestra[],
      historial: data.history as CambioCategoria[],
    };
  } catch {
    return fallo("no_disponible");
  }
}

export async function guardarCategoriaMaestro(solicitud: {
  id: string | null;
  nombre: string;
  activa: boolean;
  nombreAnterior: string | null;
  activaAnterior: boolean | null;
}) {
  try {
    await exigirAccesoMaestro();
    if (!solicitud || typeof solicitud !== "object" ||
        (solicitud.id !== null && !esUuid(solicitud.id)) ||
        typeof solicitud.nombre !== "string" ||
        solicitud.nombre.length > 500 ||
        typeof solicitud.activa !== "boolean" ||
        (solicitud.id === null &&
          (solicitud.nombreAnterior !== null || solicitud.activaAnterior !== null)) ||
        (solicitud.id !== null &&
          (typeof solicitud.nombreAnterior !== "string" ||
           typeof solicitud.activaAnterior !== "boolean"))) {
      return fallo("invalido");
    }
    const nombre = solicitud.nombre.trim().replace(/\s+/g, " ");
    if (nombre.length < 2 || nombre.length > 100 ||
        /[\u0000-\u001f\u007f]/.test(solicitud.nombre)) return fallo("invalido");
    const supabase = await createMasterServerClient();
    const { error } = await supabase.rpc("fp_master_category_save_v1", {
      p_category_id: solicitud.id,
      p_name: nombre,
      p_active: solicitud.activa,
      p_expected_name: solicitud.nombreAnterior,
      p_expected_active: solicitud.activaAnterior,
    });
    if (error) return fallo(codigo(error.code));
    return { ok: true as const };
  } catch {
    return fallo("no_disponible");
  }
}
