"use server";

import { exigirAccesoMaestro } from "@/lib/maestro/acceso";
import { createMasterServerClient } from "@/lib/maestro/supabase-servidor";

type Permiso = "business_support" | "support" | "academy" | "communications" | "aggregate_statistics";

export type BorradorDelegacion = {
  id: string;
  candidate_name: string;
  candidate_email: string;
  requested_permissions: Permiso[];
  status: "draft" | "revoked";
  revision: number;
  updated_at: string;
};

export type EventoDelegacion = {
  id: string;
  actor_user_id: string;
  action: "create" | "update" | "revoke";
  created_at: string;
  nombre: string;
  permisos: Permiso[];
};

type Codigo = "invalido" | "duplicado" | "desactualizado" | "denegado" | "no_disponible";
const PERMISOS: readonly Permiso[] = [
  "business_support", "support", "academy", "communications", "aggregate_statistics",
];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
const esFecha = (v: unknown): v is string => typeof v === "string" && Number.isFinite(Date.parse(v));
const esRevision = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 1 && v < 2147483647;

function esPermisos(v: unknown): v is Permiso[] {
  return Array.isArray(v) && v.length >= 1 && v.length <= 5 &&
    new Set(v).size === v.length && v.every(x => PERMISOS.includes(x));
}

function fallo(error: Codigo = "no_disponible") {
  return { ok: false as const, error };
}

function codigo(code?: string): Codigo {
  switch (code) {
    case "22023": return "invalido";
    case "23505": return "duplicado";
    case "40001": return "desactualizado";
    case "42501": return "denegado";
    default: return "no_disponible";
  }
}

function proyectar(v: unknown): BorradorDelegacion | null {
  if (!v || typeof v !== "object") return null;
  const x = v as Record<string, unknown>;
  if (!esUuid(x.id) || typeof x.candidate_name !== "string" ||
      typeof x.candidate_email !== "string" || !esPermisos(x.requested_permissions) ||
      (x.status !== "draft" && x.status !== "revoked") ||
      !esRevision(x.revision) || !esFecha(x.updated_at)) return null;
  return {
    id: x.id, candidate_name: x.candidate_name,
    candidate_email: x.candidate_email, requested_permissions: x.requested_permissions,
    status: x.status, revision: x.revision, updated_at: x.updated_at,
  };
}

function proyectarEvento(v: unknown): EventoDelegacion | null {
  if (!v || typeof v !== "object") return null;
  const x = v as Record<string, unknown>;
  const despues = proyectar(x.after_data);
  if (!esUuid(x.id) || !esUuid(x.actor_user_id) ||
      (x.action !== "create" && x.action !== "update" && x.action !== "revoke") ||
      !esFecha(x.created_at) || !despues) return null;
  return {
    id: x.id, actor_user_id: x.actor_user_id, action: x.action, created_at: x.created_at,
    nombre: despues.candidate_name, permisos: despues.requested_permissions,
  };
}

export async function consultarDelegacionesMaestro() {
  try {
    await exigirAccesoMaestro();
    const supabase = await createMasterServerClient();
    const { data, error } = await supabase.rpc("fp_master_delegation_overview_v1");
    if (error) return fallo(codigo(error.code));
    if (!data || data.delivery_enabled !== false || !Array.isArray(data.requests) ||
        !Array.isArray(data.history) || !esPermisos(data.permissions) ||
        data.permissions.length !== PERMISOS.length) return fallo();

    const borradores: BorradorDelegacion[] = [];
    const historial: EventoDelegacion[] = [];
    for (const v of data.requests) {
      const registro = proyectar(v);
      if (!registro) return fallo();
      borradores.push(registro);
    }
    for (const v of data.history) {
      const evento = proyectarEvento(v);
      if (!evento) return fallo();
      historial.push(evento);
    }
    return { ok: true as const, borradores, historial };
  } catch {
    return fallo();
  }
}

export async function guardarDelegacionMaestro(p: {
  id: string | null;
  revision: number | null;
  nombre: string;
  correo: string;
  permisos: Permiso[];
}) {
  try {
    await exigirAccesoMaestro();
    if (!p || typeof p !== "object" ||
        (p.id !== null && !esUuid(p.id)) ||
        (p.id === null ? p.revision !== null : !esRevision(p.revision)) ||
        typeof p.nombre !== "string" || typeof p.correo !== "string" ||
        p.nombre.length > 500 || p.correo.length > 500 ||
        /[\u0000-\u001f\u007f]/.test(p.nombre + p.correo) ||
        !esPermisos(p.permisos)) return fallo("invalido");

    const nombre = p.nombre.trim().replace(/\s+/g, " ");
    const correo = p.correo.trim().toLowerCase();
    if (nombre.length < 2 || nombre.length > 120 || correo.length > 254 ||
        !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(correo)) return fallo("invalido");

    const supabase = await createMasterServerClient();
    const { error } = await supabase.rpc("fp_master_delegation_save_v1", {
      p_request_id: p.id, p_expected_revision: p.revision,
      p_name: nombre, p_email: correo, p_permissions: p.permisos,
    });
    if (error) return fallo(codigo(error.code));
    return { ok: true as const };
  } catch {
    return fallo();
  }
}

export async function revocarDelegacionMaestro(id: string, revision: number) {
  try {
    await exigirAccesoMaestro();
    if (!esUuid(id) || !esRevision(revision)) return fallo("invalido");
    const supabase = await createMasterServerClient();
    const { error } = await supabase.rpc("fp_master_delegation_revoke_v1", {
      p_request_id: id, p_expected_revision: revision,
    });
    if (error) return fallo(codigo(error.code));
    return { ok: true as const };
  } catch {
    return fallo();
  }
}
