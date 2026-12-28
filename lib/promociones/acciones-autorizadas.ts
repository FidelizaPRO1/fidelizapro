
"use server";

// FidelizaPRO | NEG-38.4.3.4.3.1
import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";

type Datos = Record<string, unknown>;
type Resultado = { data: Datos | null; error: { message: string } | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const FILTROS = ["all","active","scheduled","draft","paused","ended","expired","archived"];
const ESTADOS = ["publish","pause","end","archive"];
const IMAGENES = ["reserve","confirm","prepare_delete","confirm_delete"];

function objeto(v: unknown): v is Datos {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function uuid(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}
function texto(v: unknown, max: number): v is string {
  return typeof v === "string" && Array.from(v).length <= max;
}
function entero(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
}
function precio(v: unknown): boolean {
  return v === null || (typeof v === "number" && Number.isFinite(v) && v > 0);
}
function fecha(v: unknown): boolean {
  return v === null || (typeof v === "string" && FECHA.test(v));
}
function opcion(v: unknown, opciones: string[]): boolean {
  return typeof v === "string" && opciones.includes(v);
}
function error(message: string): Resultado {
  return { data: null, error: { message } };
}

// Solo se admiten las seis RPC existentes del modulo.
// El actor se obtiene siempre de la sesion del servidor.
function argumentos(funcion: unknown, p: Datos): Datos | null {
  switch (funcion) {
    case "fp_promo_resumen":
    case "fp_promo_listar_imagenes":
      return {};
    case "fp_promo_listar":
      if (!opcion(p.p_filter, FILTROS) || !texto(p.p_search, 80) ||
          !entero(p.p_page, 1, 100000)) return null;
      return { p_filter: p.p_filter, p_search: p.p_search, p_page: p.p_page };
    case "fp_promo_guardar":
      if (!uuid(p.p_request_id) ||
          !(p.p_promotion_id === null || uuid(p.p_promotion_id)) ||
          !texto(p.p_title, 80) || !p.p_title.trim() ||
          !texto(p.p_conditions, 300) ||
          !precio(p.p_normal_price) || !precio(p.p_offer_price) ||
          !fecha(p.p_start_date) || !fecha(p.p_end_date)) return null;
      return {
        p_request_id: p.p_request_id,
        p_promotion_id: p.p_promotion_id,
        p_title: p.p_title,
        p_conditions: p.p_conditions,
        p_normal_price: p.p_normal_price,
        p_offer_price: p.p_offer_price,
        p_start_date: p.p_start_date,
        p_end_date: p.p_end_date,
      };
    case "fp_promo_cambiar_estado":
      if (!uuid(p.p_request_id) || !uuid(p.p_promotion_id) ||
          !opcion(p.p_action, ESTADOS)) return null;
      return {
        p_request_id: p.p_request_id,
        p_promotion_id: p.p_promotion_id,
        p_action: p.p_action,
      };
    case "fp_promo_gestionar_imagen":
      if (!uuid(p.p_request_id) || !uuid(p.p_promotion_id) ||
          !opcion(p.p_action, IMAGENES)) return null;
      if (p.p_action === "reserve") {
        if (p.p_image_id !== null ||
            !opcion(p.p_mime_type, ["image/jpeg","image/png","image/webp"]) ||
            !entero(p.p_size_bytes, 1, 307200)) return null;
      } else if (!uuid(p.p_image_id) || p.p_mime_type !== null ||
                 p.p_size_bytes !== null) return null;
      return {
        p_request_id: p.p_request_id,
        p_promotion_id: p.p_promotion_id,
        p_action: p.p_action,
        p_image_id: p.p_image_id,
        p_mime_type: p.p_mime_type,
        p_size_bytes: p.p_size_bytes,
      };
    default:
      return null;
  }
}

export async function ejecutarPromocionAutorizada(
  funcion: string,
  entrada: unknown
): Promise<Resultado> {
  try {
    if (!objeto(entrada) || !uuid(entrada.p_business_id) ||
        !uuid(entrada.p_expected_user_id)) {
      return error("Identificador inválido.");
    }
    const args = argumentos(funcion, entrada);
    if (args === null) return error("Parametros de consulta no validos");

    const supabase = await createClient();
    const acceso = await resolverContextoOperativo(supabase, ["programas"], {
      negocioId: entrada.p_business_id,
      usuarioId: entrada.p_expected_user_id,
    });
    if (!acceso.success) {
      return error(acceso.code === "SESION_REQUERIDA"
        ? "Tu sesión ha finalizado. Inicia sesión nuevamente."
        : "Acceso no autorizado");
    }
    const contexto = acceso.contexto;
    const { data, error: fallo } = await supabase.rpc(funcion, {
      ...args,
      p_business_id: contexto.negocioId,
      p_expected_user_id: contexto.usuarioId,
    });
    if (fallo) {
      // Solo se conservan los mensajes de validacion explicitos del motor.
      return error(fallo.code === "P0001" && texto(fallo.message, 240)
        ? fallo.message
        : "No fue posible completar la operación.");
    }
    if (!objeto(data)) return error("Respuesta del sistema no válida.");
    if (data.business_id !== undefined && data.business_id !== contexto.negocioId) {
      return error("Respuesta del sistema no válida.");
    }
    if (funcion === "fp_promo_resumen" && data.role !== contexto.rol) {
      return error("Acceso no autorizado");
    }
    if (data.ok === false) {
      return error(texto(data.message, 240)
        ? data.message
        : "La operación no fue autorizada.");
    }
    return { data, error: null };
  } catch {
    // No se cambia ni se vuelve a generar el identificador de solicitud.
    return error("No fue posible completar la operación.");
  }
}
