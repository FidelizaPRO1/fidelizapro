"use server";

// FidelizaPRO | NEG-38.4.3.4.2.3.1
import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";
import { esUUID, enteroPositivo } from "./SolicitudesPrograma";

type Ambito = {
  p_business_id: string;
  p_expected_user_id: string;
};
type Referencia = Ambito & { p_request_id: string };
type Regla = Ambito & { p_rule_id: string };
type Estado = Regla & { p_is_active: boolean };
type Solicitud = Referencia & {
  p_rule_id: string | null;
  p_rule_type: string;
  p_name: string;
  p_minimum_amount: number | null;
  p_maximum_amount: number | null;
  p_service_name: string | null;
  p_required_months: number | null;
  p_grace_months: number;
};
type Configuracion = Ambito & {
  p_mode: string;
  p_rule_id: string | null;
  p_points_per_operation: number | null;
};
type Accion = "guardar" | "consultar" | "cancelar" | "estado" | "eliminar" | "configuracion";

// Las interfaces originales validan también el contenido de cada respuesta.
type Resultado = { data: any; error: { code: string } | null };

const TIPOS = [
  "purchase_amount", "eligible_service", "confirmed_purchase",
  "confirmed_visit", "consecutive_months", "product_quantity",
];
const MODOS = ["general_only", "single", "multiple_programs", "general_and_programs"];

function objeto(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function ambitoValido(v: unknown): v is Ambito {
  return objeto(v) && esUUID(v.p_business_id) && esUUID(v.p_expected_user_id);
}
function texto(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0 && v.length <= 120;
}
function importe(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}
function solicitudValida(v: unknown): v is Solicitud {
  if (!ambitoValido(v)) return false;
  const s = v as Solicitud;
  if (
    !esUUID(s.p_request_id) ||
    !(s.p_rule_id === null || esUUID(s.p_rule_id)) ||
    !TIPOS.includes(s.p_rule_type) ||
    !texto(s.p_name)
  ) return false;

  if (s.p_rule_type === "purchase_amount") {
    if (!importe(s.p_minimum_amount) ||
        !(s.p_maximum_amount === null ||
          (importe(s.p_maximum_amount) && s.p_maximum_amount >= s.p_minimum_amount))) return false;
  } else if (s.p_minimum_amount !== null || s.p_maximum_amount !== null) return false;

  if (s.p_rule_type === "eligible_service") {
    if (!texto(s.p_service_name)) return false;
  } else if (s.p_service_name !== null) return false;

  if (s.p_rule_type === "consecutive_months") {
    return enteroPositivo(s.p_required_months) && [0, 1, 2].includes(s.p_grace_months);
  }
  return s.p_required_months === null && s.p_grace_months === 0;
}
function configuracionValida(v: unknown): v is Configuracion {
  if (!ambitoValido(v)) return false;
  const s = v as Configuracion;
  if (!MODOS.includes(s.p_mode)) return false;
  const saldoGeneral = s.p_mode === "general_only" || s.p_mode === "general_and_programs";
  return saldoGeneral
    ? esUUID(s.p_rule_id) && enteroPositivo(s.p_points_per_operation)
    : s.p_rule_id === null && s.p_points_per_operation === null;
}
function fallo(code: string): Resultado {
  return { data: null, error: { code } };
}

async function ejecutar(accion: Accion, entrada: unknown): Promise<Resultado> {
  try {
    if (!ambitoValido(entrada)) return fallo("SOLICITUD_INVALIDA");
    const ambito: Ambito = {
      p_business_id: entrada.p_business_id,
      p_expected_user_id: entrada.p_expected_user_id,
    };
    let solicitud: Solicitud | null = null;
    let referencia: Referencia | null = null;
    let regla: Regla | null = null;
    let nuevoEstado: boolean | null = null;
    let config: Configuracion | null = null;

    if (accion === "guardar") {
      if (!solicitudValida(entrada)) return fallo("SOLICITUD_INVALIDA");
      solicitud = {
        ...ambito,
        p_request_id: entrada.p_request_id,
        p_rule_id: entrada.p_rule_id,
        p_rule_type: entrada.p_rule_type,
        p_name: entrada.p_name,
        p_minimum_amount: entrada.p_minimum_amount,
        p_maximum_amount: entrada.p_maximum_amount,
        p_service_name: entrada.p_service_name,
        p_required_months: entrada.p_required_months,
        p_grace_months: entrada.p_grace_months,
      };
      referencia = { ...ambito, p_request_id: solicitud.p_request_id };
    } else if (accion === "consultar" || accion === "cancelar") {
      const x = entrada as Partial<Referencia>;
      if (!esUUID(x.p_request_id)) return fallo("SOLICITUD_INVALIDA");
      referencia = { ...ambito, p_request_id: x.p_request_id };
    } else if (accion === "estado" || accion === "eliminar") {
      const x = entrada as Partial<Estado>;
      if (!esUUID(x.p_rule_id)) return fallo("SOLICITUD_INVALIDA");
      regla = { ...ambito, p_rule_id: x.p_rule_id };
      if (accion === "estado") {
        if (typeof x.p_is_active !== "boolean") return fallo("SOLICITUD_INVALIDA");
        nuevoEstado = x.p_is_active;
      }
    } else if (accion === "configuracion") {
      if (!configuracionValida(entrada)) return fallo("SOLICITUD_INVALIDA");
      config = {
        ...ambito,
        p_mode: entrada.p_mode,
        p_rule_id: entrada.p_rule_id,
        p_points_per_operation: entrada.p_points_per_operation,
      };
    } else return fallo("SOLICITUD_INVALIDA");

    const supabase = await createClient();
    const acceso = await resolverContextoOperativo(supabase, ["programas"], {
      usuarioId: ambito.p_expected_user_id,
      negocioId: ambito.p_business_id,
    });
    if (!acceso.success) return fallo(acceso.code);

    // Solo se invocan funciones predefinidas con el cliente de sesión.
    // Las RPC conservan dependencias, límites, membresía e idempotencia.
    const resultado =
      accion === "guardar" && solicitud
        ? await supabase.rpc("guardar_regla_fidelizacion_segura", solicitud)
      : accion === "consultar" && referencia
        ? await supabase.rpc("consultar_estado_guardado_regla", referencia)
      : accion === "cancelar" && referencia
        ? await supabase.rpc("cancelar_solicitud_guardado_regla", {
            ...referencia, p_reason: "Cancelada por el responsable autorizado",
          })
      : accion === "estado" && regla && nuevoEstado !== null
        ? await supabase.rpc("configurar_estado_regla_fidelizacion", {
            ...regla, p_is_active: nuevoEstado,
          })
      : accion === "eliminar" && regla
        ? await supabase.rpc("eliminar_regla_fidelizacion_segura", regla)
      : accion === "configuracion" && config
        ? await supabase.rpc("guardar_configuracion_fidelizacion", config)
      : null;

    if (!resultado || resultado.error) {
      return fallo(resultado?.error?.code === "42501" ? "ACCESO_DENEGADO" : "RESULTADO_NO_CONFIRMADO");
    }

    const { data } = resultado;
    if (accion === "estado") {
      // La RPC devuelve boolean, incluso false al desactivar correctamente.
      return data === nuevoEstado ? { data, error: null } : fallo("RESULTADO_NO_CONFIRMADO");
    }

    if (!objeto(data) || data.business_id !== acceso.contexto.negocioId)
      return fallo("RESULTADO_NO_CONFIRMADO");
    if (referencia && data.request_id !== referencia.p_request_id)
      return fallo("RESULTADO_NO_CONFIRMADO");
    if (regla && data.rule_id !== regla.p_rule_id)
      return fallo("RESULTADO_NO_CONFIRMADO");
    if (config && (data.status !== "saved" || data.mode !== config.p_mode ||
        data.general_points_configured !== (config.p_rule_id !== null)))
      return fallo("RESULTADO_NO_CONFIRMADO");

    return { data, error: null };
  } catch {
    return fallo("RESULTADO_NO_CONFIRMADO");
  }
}

export async function guardarReglaAutorizada(s: Solicitud): Promise<Resultado> {
  return ejecutar("guardar", s);
}
export async function consultarSolicitudReglaAutorizada(s: Referencia): Promise<Resultado> {
  return ejecutar("consultar", s);
}
export async function cancelarSolicitudReglaAutorizada(s: Referencia): Promise<Resultado> {
  return ejecutar("cancelar", s);
}
export async function cambiarEstadoReglaAutorizada(s: Estado): Promise<Resultado> {
  return ejecutar("estado", s);
}
export async function eliminarReglaAutorizada(s: Regla): Promise<Resultado> {
  return ejecutar("eliminar", s);
}
export async function guardarConfiguracionAutorizada(s: Configuracion): Promise<Resultado> {
  return ejecutar("configuracion", s);
}
