"use server";

import { exigirAccesoMaestro } from "@/lib/maestro/acceso";
import { createMasterServerClient } from "@/lib/maestro/supabase-servidor";

export type AdministradorMaestro = {
  user_id: string;
  email: string | null;
  role: string;
  enabled: boolean;
  account_exists: boolean;
  mfa_configured: boolean;
  last_sign_in_at: string | null;
  is_current: boolean;
};

export type UsuariosAccesoMaestro = {
  current_user_id: string;
  current_role: "master_owner";
  current_aal: "aal2";
  supported_roles: string[];
  administrators: AdministradorMaestro[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

function esAdministrador(v: unknown): v is AdministradorMaestro {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return esUuid(x.user_id) &&
    (x.email === null || typeof x.email === "string") &&
    typeof x.role === "string" && typeof x.enabled === "boolean" &&
    typeof x.account_exists === "boolean" && typeof x.mfa_configured === "boolean" &&
    (x.last_sign_in_at === null ||
      (typeof x.last_sign_in_at === "string" && Number.isFinite(Date.parse(x.last_sign_in_at)))) &&
    typeof x.is_current === "boolean";
}

function esResultado(v: unknown): v is UsuariosAccesoMaestro {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return esUuid(x.current_user_id) && x.current_role === "master_owner" &&
    x.current_aal === "aal2" &&
    Array.isArray(x.supported_roles) &&
    x.supported_roles.length === 1 && x.supported_roles[0] === "master_owner" &&
    Array.isArray(x.administrators) && x.administrators.every(esAdministrador) &&
    x.administrators.some(a => a.user_id === x.current_user_id &&
      a.is_current && a.role === "master_owner" && a.enabled && a.account_exists);
}

export async function consultarUsuariosMaestro() {
  try {
    const acceso = await exigirAccesoMaestro();
    const supabase = await createMasterServerClient();
    const { data, error } = await supabase.rpc("fp_master_users_access_overview_v1");

    if (error || !esResultado(data) || data.current_user_id !== acceso.userId) {
      return { ok: false as const };
    }
    return { ok: true as const, datos: data };
  } catch {
    // No revelar detalles de sesion, cuentas ni errores internos.
    return { ok: false as const };
  }
}
