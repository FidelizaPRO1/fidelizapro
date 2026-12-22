
import type { SupabaseClient } from "@supabase/supabase-js";

export type TipoHistorial =
  | "all"
  | "operation"
  | "adjustment"
  | "redemption"
  | "reversal";

export type EstadoHistorial =
  | "all"
  | "confirmed"
  | "reversed"
  | "reversal_applied"
  | "incomplete";

export type OrigenHistorial =
  | "all"
  | "qr"
  | "manual"
  | "redemption"
  | "reversal"
  | "unknown";

export interface FiltrosHistorial {
  negocioId: string;
  desde?: string;
  hasta?: string;
  busqueda?: string;
  tipo?: TipoHistorial;
  estado?: EstadoHistorial;
  origen?: OrigenHistorial;
  pagina?: number;
  eventoId?: string;
}

export interface EventoHistorial {
  event_id: string;
  source_id: string;
  request_id: string | null;
  customer_id: string;
  customer_name: string | null;
  actor_name: string | null;
  event_at: string;
  category: string;
  event_type: string;
  origin: string;
  event_status: string;
  related_event_id: string | null;
  amount: number | null;
  currency_code: string | null;
  points_delta: number | null;
  points_balance_after: number | null;
  program_effects: Record<string, unknown>[];
  reward_name: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
}

export interface ResultadoHistorial {
  ok: boolean;
  business_id: string;
  time_zone: string;
  server_time: string;
  page: number;
  page_size: number;
  total_pages: number;
  total_records: number;
  summary: {
    operations: number;
    redemptions: number;
    reversals: number;
    incomplete: number;
  };
  records: EventoHistorial[];
  origin_policy: string;
}

export async function consultarHistorialUnificado(
  supabase: SupabaseClient,
  filtros: FiltrosHistorial
): Promise<ResultadoHistorial> {
  const {
    data: { user },
    error: errorSesion,
  } = await supabase.auth.getUser();

  if (errorSesion || !user) {
    throw new Error("SESSION_REQUIRED");
  }

  if (!filtros.negocioId?.trim()) {
    throw new Error("BUSINESS_REQUIRED");
  }

  const pagina = filtros.pagina ?? 1;
  const busqueda = filtros.busqueda?.trim() ?? "";

  if (
    !Number.isInteger(pagina) ||
    pagina < 1 ||
    pagina > 100000 ||
    busqueda.length > 120
  ) {
    throw new Error("INVALID_FILTERS");
  }

  if (
    filtros.desde &&
    filtros.hasta &&
    filtros.desde > filtros.hasta
  ) {
    throw new Error("INVALID_DATE_RANGE");
  }

  const { data, error } = await supabase.rpc(
    "fp_historial_consultar",
    {
      p_business_id: filtros.negocioId,
      p_expected_user_id: user.id,
      p_desde: filtros.desde || null,
      p_hasta: filtros.hasta || null,
      p_busqueda: busqueda,
      p_tipo: filtros.tipo ?? "all",
      p_estado: filtros.estado ?? "all",
      p_origen: filtros.origen ?? "all",
      p_pagina: pagina,
      p_evento_id: filtros.eventoId || null,
    }
  );

  if (error) {
    if (error.code === "42501") {
      throw new Error("ACCESS_DENIED");
    }

    if (error.code === "22023") {
      throw new Error("INVALID_FILTERS");
    }

    throw new Error("HISTORY_QUERY_FAILED");
  }

  if (
    !data ||
    data.ok !== true ||
    data.business_id !== filtros.negocioId ||
    !Array.isArray(data.records)
  ) {
    throw new Error("INVALID_HISTORY_RESPONSE");
  }

  return data as ResultadoHistorial;
}

export async function consultarDetalleHistorial(
  supabase: SupabaseClient,
  negocioId: string,
  eventoId: string
): Promise<EventoHistorial | null> {
  if (!eventoId.trim()) {
    throw new Error("EVENT_REQUIRED");
  }

  const resultado = await consultarHistorialUnificado(
    supabase,
    {
      negocioId,
      eventoId,
      pagina: 1,
    }
  );

  return resultado.records[0] ?? null;
}
