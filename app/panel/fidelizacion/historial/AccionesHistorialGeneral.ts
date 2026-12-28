"use server";

import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";
import {
  consultarHistorialUnificado,
  type FiltrosHistorial,
  type ResultadoHistorial,
} from "@/lib/historial-unificado";

// FidelizaPRO | NEG-38.4.3.4.1.1

type Codigo =
  | "SESSION_REQUIRED"
  | "ACCESS_DENIED"
  | "INVALID_FILTERS"
  | "HISTORY_QUERY_FAILED";

type Respuesta =
  | { success: true; data: ResultadoHistorial }
  | { success: false; code: Codigo };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const esUuid = (v: unknown): v is string =>
  typeof v === "string" && UUID.test(v);

function fechaValida(v: unknown): boolean {
  if (v === undefined) return true;

  if (
    typeof v !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v)
  ) return false;

  const d = new Date(v + "T00:00:00Z");

  return (
    Number.isFinite(d.getTime()) &&
    d.toISOString().slice(0, 10) === v
  );
}

function textoOpcional(
  v: unknown,
  max: number
): boolean {
  return (
    v === undefined ||
    (typeof v === "string" && v.length <= max)
  );
}

function opcion(
  v: unknown,
  opciones: readonly string[]
): boolean {
  return (
    v === undefined ||
    (typeof v === "string" && opciones.includes(v))
  );
}

function filtrosValidos(
  f: unknown
): f is FiltrosHistorial {
  if (
    !f ||
    typeof f !== "object" ||
    Array.isArray(f)
  ) return false;

  const x = f as Record<string, unknown>;

  return (
    esUuid(x.negocioId) &&
    fechaValida(x.desde) &&
    fechaValida(x.hasta) &&
    !(
      typeof x.desde === "string" &&
      typeof x.hasta === "string" &&
      x.desde > x.hasta
    ) &&
    textoOpcional(x.busqueda, 120) &&
    textoOpcional(x.eventoId, 512) &&
    opcion(x.tipo, [
      "all",
      "operation",
      "adjustment",
      "redemption",
      "reversal"
    ]) &&
    opcion(x.estado, [
      "all",
      "confirmed",
      "reversed",
      "reversal_applied",
      "incomplete"
    ]) &&
    opcion(x.origen, [
      "all",
      "qr",
      "manual",
      "redemption",
      "reversal",
      "unknown"
    ]) &&
    (
      x.pagina === undefined ||
      (
        typeof x.pagina === "number" &&
        Number.isInteger(x.pagina) &&
        x.pagina >= 1 &&
        x.pagina <= 100000
      )
    )
  );
}

export async function consultarHistorialGeneralAutorizado(
  usuarioId: string,
  filtros: FiltrosHistorial
): Promise<Respuesta> {

  if (
    !esUuid(usuarioId) ||
    !filtrosValidos(filtros)
  ) {
    return {
      success: false,
      code: "INVALID_FILTERS"
    };
  }

  try {
    const supabase = await createClient();

    // Verificar identidad y permisos reales
    // exclusivamente desde el servidor.

    const acceso = await resolverContextoOperativo(
      supabase,
      ["historial"],
      {
        usuarioId,
        negocioId: filtros.negocioId
      }
    );

    if (!acceso.success) {
      return {
        success: false,
        code:
          acceso.code === "SESION_REQUERIDA"
            ? "SESSION_REQUIRED"
            : acceso.code === "ACCESO_DENEGADO"
              ? "ACCESS_DENIED"
              : "HISTORY_QUERY_FAILED"
      };
    }

    // Reutilizar el motor de historial existente.

    const data = await consultarHistorialUnificado(
      supabase,
      {
        negocioId: acceso.contexto.negocioId,
        desde: filtros.desde,
        hasta: filtros.hasta,
        busqueda: filtros.busqueda,
        tipo: filtros.tipo,
        estado: filtros.estado,
        origen: filtros.origen,
        pagina: filtros.pagina,
        eventoId: filtros.eventoId
      }
    );

    return {
      success: true,
      data
    };

  } catch (error) {

    const mensaje =
      error instanceof Error
        ? error.message
        : "";

    const code: Codigo =
      mensaje === "SESSION_REQUIRED"
        ? "SESSION_REQUIRED"
        : mensaje === "ACCESS_DENIED"
          ? "ACCESS_DENIED"
          : mensaje === "INVALID_FILTERS" ||
            mensaje === "INVALID_DATE_RANGE"
            ? "INVALID_FILTERS"
            : "HISTORY_QUERY_FAILED";

    return {
      success: false,
      code
    };
  }
}
