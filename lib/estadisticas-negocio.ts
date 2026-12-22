import type { SupabaseClient } from "@supabase/supabase-js";

// FidelizaPRO | NEG-33.2.2.1
// Contrato y conexión única con el motor de estadísticas NEG-33.2.1.
// Compartido por la interfaz y la futura exportación de Excel.
// No consulta tablas de clientes ni calcula permisos en el navegador.

export type PeriodoEstadisticas = "7" | "30" | "90" | "custom";
export type PlanEstadisticas = "monthly" | "annual" | "lifetime";

export interface FiltrosEstadisticas {
  negocioId: string;
  usuarioEsperadoId?: string;
  periodo?: PeriodoEstadisticas;
  desde?: string;
  hasta?: string;
  exportar?: boolean;
}

export interface RangoEstadisticas {
  from: string;
  to: string;
  days: number;
}

export interface CoberturaEstadisticas {
  events: number;
  purchases_with_amount: number;
  purchases_without_amount: number;
  purchases_without_currency: number;
  purchases_other_currency: number;
  purchases_not_comparable: number;
  amount_coverage_percent: number | null;
  amount_complete: boolean;
  duplicates: number;
  incomplete_events: number;
  reversed_originals_excluded: number;
  reversal_events_excluded: number;
  unknown_origin: number;
  positive_points_without_log: number;
}

export interface ResumenEstadisticas {
  purchases: number;
  visits: number;
  operations: number;
  other_operations: number;
  redemptions: number;
  buyers: number;
  one_purchase: number;
  repeat_buyers: number;
  repeat_rate: number | null;
  recorded_amount: number | null;
  average_ticket: number | null;
  new_customers: number;
  active_customers: number;
  points_credited: number;
  engaged_customers: number;
  coverage: CoberturaEstadisticas;
}

export interface TramoEstadisticas {
  from: string;
  to: string;
  purchases: number;
  visits: number;
  recorded_amount: number | null;
  amount_complete: boolean;
  purchases_with_amount: number;
}

export interface DiaSemanaEstadisticas {
  iso_day: number;
  purchases: number;
  visits: number;
}

export interface ProgramaEstadisticas {
  program_id: string;
  name: string | null;
  version: string | null;
  rule_type: string | null;
  customers: number;
}

export interface HallazgoEstadisticas {
  kind: "peak_purchase_weekday";
  iso_day: number;
  purchases: number;
  share_percent: number;
}

export interface CapacidadesEstadisticas {
  preset_7: true;
  preset_30: true;
  preset_90: boolean;
  custom_dates: boolean;
  excel_export: boolean;
  max_custom_days: number | null;
}

export interface ResultadoEstadisticas {
  ok: true;
  schema_version: 1;
  business_id: string;
  period: PeriodoEstadisticas;
  time_zone: string;
  server_time: string;
  currency_code: string | null;
  range: RangoEstadisticas;
  previous_range: RangoEstadisticas;
  plan: PlanEstadisticas;
  capabilities: CapacidadesEstadisticas;
  export_authorized: boolean;
  amount_policy: "valid_purchase_recorded_business_currency_only";
  origin_policy: "historical_origin_not_inferred";
  privacy: "aggregate_only_no_customer_identifiers";
  current: ResumenEstadisticas;
  previous: ResumenEstadisticas;
  can_compare_amount: boolean;
  series: { current: TramoEstadisticas; previous: TramoEstadisticas }[];
  weekdays: DiaSemanaEstadisticas[];
  programs: ProgramaEstadisticas[];
  insight: HallazgoEstadisticas | null;
  source_duplicates: 0;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DIA = 86400000;
const registro = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const esUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
const entero = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const numero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const numeroONulo = (v: unknown): v is number | null => v === null || numero(v);
const porcentaje = (v: unknown): v is number => numero(v) && v <= 100;
const textoONulo = (v: unknown): v is string | null => v === null || typeof v === "string";
const periodoValido = (v: unknown): v is PeriodoEstadisticas =>
  v === "7" || v === "30" || v === "90" || v === "custom";

function fechaValida(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const ms = Date.parse(v + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === v;
}

function dias(desde: string, hasta: string): number {
  return (Date.parse(hasta + "T00:00:00Z") - Date.parse(desde + "T00:00:00Z")) / DIA + 1;
}

function zonaValida(v: unknown): v is string {
  if (typeof v !== "string" || !v.trim()) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: v }).format(0);
    return true;
  } catch {
    return false;
  }
}

function rangoValido(v: unknown): v is RangoEstadisticas {
  return registro(v) && fechaValida(v.from) && fechaValida(v.to) &&
    entero(v.days) && v.days > 0 && v.days <= 366 && dias(v.from, v.to) === v.days;
}

function coberturaValida(v: unknown): v is CoberturaEstadisticas {
  if (!registro(v)) return false;
  const campos = [
    "events", "purchases_with_amount", "purchases_without_amount",
    "purchases_without_currency", "purchases_other_currency",
    "purchases_not_comparable", "duplicates", "incomplete_events",
    "reversed_originals_excluded", "reversal_events_excluded",
    "unknown_origin", "positive_points_without_log",
  ];
  return campos.every(k => entero(v[k])) && v.duplicates === 0 &&
    (v.amount_coverage_percent === null || porcentaje(v.amount_coverage_percent)) &&
    typeof v.amount_complete === "boolean";
}

function resumenValido(v: unknown): v is ResumenEstadisticas {
  if (!registro(v)) return false;
  const campos = [
    "purchases", "visits", "operations", "other_operations", "redemptions",
    "buyers", "one_purchase", "repeat_buyers", "new_customers",
    "active_customers", "points_credited", "engaged_customers",
  ];
  if (!campos.every(k => entero(v[k])) ||
      !numeroONulo(v.recorded_amount) || !numeroONulo(v.average_ticket) ||
      !(v.repeat_rate === null || porcentaje(v.repeat_rate)) ||
      !coberturaValida(v.coverage)) return false;
  // Reconciliar únicamente relaciones que el motor garantiza.
  const s = v as unknown as ResumenEstadisticas;
  return s.operations === s.purchases + s.visits + s.other_operations &&
    s.buyers === s.one_purchase + s.repeat_buyers &&
    s.buyers <= s.purchases &&
    s.coverage.purchases_with_amount + s.coverage.purchases_not_comparable === s.purchases &&
    (s.buyers === 0 ? s.repeat_rate === null : s.repeat_rate !== null) &&
    (s.purchases === 0 ? s.coverage.amount_coverage_percent === null :
      s.coverage.amount_coverage_percent !== null) &&
    (s.coverage.purchases_with_amount === 0 ? s.average_ticket === null :
      s.average_ticket !== null && s.recorded_amount !== null);
}

function tramoValido(v: unknown): v is TramoEstadisticas {
  return registro(v) && fechaValida(v.from) && fechaValida(v.to) && v.from <= v.to &&
    entero(v.purchases) && entero(v.visits) && entero(v.purchases_with_amount) &&
    v.purchases_with_amount <= v.purchases &&
    numeroONulo(v.recorded_amount) && typeof v.amount_complete === "boolean";
}

function diaValido(v: unknown): v is DiaSemanaEstadisticas {
  return registro(v) && entero(v.iso_day) && v.iso_day >= 1 && v.iso_day <= 7 &&
    entero(v.purchases) && entero(v.visits);
}

function programaValido(v: unknown): v is ProgramaEstadisticas {
  return registro(v) && esUuid(v.program_id) && textoONulo(v.name) &&
    textoONulo(v.version) && textoONulo(v.rule_type) && entero(v.customers);
}

function hallazgoValido(v: unknown): v is HallazgoEstadisticas {
  return registro(v) && v.kind === "peak_purchase_weekday" &&
    entero(v.iso_day) && v.iso_day >= 1 && v.iso_day <= 7 &&
    entero(v.purchases) && v.purchases > 0 && porcentaje(v.share_percent);
}

function validarRespuesta(
  v: unknown, negocio: string, periodo: PeriodoEstadisticas,
  desde: string | null, hasta: string | null, exportar: boolean
): v is ResultadoEstadisticas {
  if (!registro(v) || v.ok !== true || v.schema_version !== 1 ||
      v.business_id !== negocio || v.period !== periodo ||
      !zonaValida(v.time_zone) || typeof v.server_time !== "string" ||
      !Number.isFinite(Date.parse(v.server_time)) ||
      !(v.currency_code === null || typeof v.currency_code === "string" && /^[A-Z]{3}$/.test(v.currency_code)) ||
      !rangoValido(v.range) || !rangoValido(v.previous_range) ||
      v.range.days !== v.previous_range.days ||
      dias(v.previous_range.to, v.range.from) !== 2 ||
      (periodo === "custom"
        ? v.range.from !== desde || v.range.to !== hasta
        : v.range.days !== Number(periodo)) ||
      !(v.plan === "monthly" || v.plan === "annual" || v.plan === "lifetime") ||
      !registro(v.capabilities)) return false;

  const premium = v.plan !== "monthly";
  const c = v.capabilities;
  if (c.preset_7 !== true || c.preset_30 !== true || c.preset_90 !== premium ||
      c.custom_dates !== premium || c.excel_export !== premium ||
      c.max_custom_days !== (premium ? 366 : null) ||
      (!premium && (periodo === "90" || periodo === "custom" || exportar)) ||
      v.export_authorized !== (premium && exportar) ||
      v.amount_policy !== "valid_purchase_recorded_business_currency_only" ||
      v.origin_policy !== "historical_origin_not_inferred" ||
      v.privacy !== "aggregate_only_no_customer_identifiers" ||
      v.source_duplicates !== 0 ||
      !resumenValido(v.current) || !resumenValido(v.previous) ||
      v.can_compare_amount !== (v.current.coverage.amount_complete && v.previous.coverage.amount_complete) ||
      !Array.isArray(v.series) || v.series.length < 1 || v.series.length > 8 ||
      !v.series.every(item => registro(item) && tramoValido(item.current) && tramoValido(item.previous)) ||
      !Array.isArray(v.weekdays) || v.weekdays.length !== 7 ||
      !v.weekdays.every(diaValido) ||
      !Array.isArray(v.programs) || !v.programs.every(programaValido) ||
      !(v.insight === null || hallazgoValido(v.insight))) return false;

  const r = v as unknown as ResultadoEstadisticas;
  if (new Set(r.weekdays.map(d => d.iso_day)).size !== 7 ||
      new Set(r.programs.map(p => p.program_id)).size !== r.programs.length ||
      r.weekdays.reduce((s, d) => s + d.purchases, 0) !== r.current.purchases ||
      r.weekdays.reduce((s, d) => s + d.visits, 0) !== r.current.visits) return false;

  for (const clave of ["current", "previous"] as const) {
    const range = clave === "current" ? r.range : r.previous_range;
    const summary = r[clave];
    const tramos = r.series.map(item => item[clave]);
    if (tramos[0].from !== range.from || tramos[tramos.length - 1].to !== range.to ||
        tramos.some((t, i) => i > 0 && dias(tramos[i - 1].to, t.from) !== 2) ||
        tramos.reduce((s, t) => s + t.purchases, 0) !== summary.purchases ||
        tramos.reduce((s, t) => s + t.visits, 0) !== summary.visits ||
        tramos.reduce((s, t) => s + t.purchases_with_amount, 0) !== summary.coverage.purchases_with_amount ||
        summary.coverage.amount_complete !==
          (r.currency_code !== null && summary.purchases === summary.coverage.purchases_with_amount) ||
        (r.currency_code === null && summary.recorded_amount !== null)) return false;
  }
  return true;
}

/**
 * Usa el cliente Supabase de sesión existente (servidor o navegador).
 * El RPC decide el negocio autorizado y las capacidades de la membresía.
 * Los errores son códigos neutros para traducir en los cinco idiomas.
 */
export async function consultarEstadisticasNegocio(
  supabase: SupabaseClient,
  filtros: FiltrosEstadisticas
): Promise<ResultadoEstadisticas> {
  if (!esUuid(filtros.negocioId)) throw new Error("BUSINESS_REQUIRED");
  const negocio = filtros.negocioId.toLowerCase();
  const periodo = filtros.periodo ?? "30";
  const exportar = filtros.exportar ?? false;
  const desde = filtros.desde ?? null;
  const hasta = filtros.hasta ?? null;

  if (!periodoValido(periodo) || typeof exportar !== "boolean") {
    throw new Error("INVALID_FILTERS");
  }
  if (periodo === "custom") {
    if (!fechaValida(desde) || !fechaValida(hasta) ||
        desde < "1900-01-01" || desde > hasta || dias(desde, hasta) > 366) {
      throw new Error("INVALID_DATE_RANGE");
    }
  } else if (desde !== null || hasta !== null) {
    throw new Error("INVALID_DATE_RANGE");
  }

  const { data: { user }, error: errorSesion } = await supabase.auth.getUser();
  if (errorSesion || !user ||
      (filtros.usuarioEsperadoId !== undefined && filtros.usuarioEsperadoId !== user.id)) {
    throw new Error("SESSION_REQUIRED");
  }

  const { data, error } = await supabase.rpc("fp_estadisticas_consultar", {
    p_business_id: negocio,
    p_expected_user_id: user.id,
    p_period: periodo,
    p_from: desde,
    p_to: hasta,
    p_export: exportar,
  });

  if (error) {
    if (error.code === "42501") throw new Error("ACCESS_DENIED");
    if (error.code === "22023") throw new Error("INVALID_STATISTICS_REQUEST");
    if (error.code === "PGRST301" || error.code === "PGRST303" || error.code === "28000") {
      throw new Error("SESSION_REQUIRED");
    }
    throw new Error("STATISTICS_QUERY_FAILED");
  }

  if (!validarRespuesta(data, negocio, periodo, desde, hasta, exportar)) {
    throw new Error("INVALID_STATISTICS_RESPONSE");
  }
  return data;
}
