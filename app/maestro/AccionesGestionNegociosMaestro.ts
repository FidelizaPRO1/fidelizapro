
"use server";

// FidelizaPRO
// FP-24.2.3.4.2.2
// Gestion administrativa protegida de negocios.

import {
  createMasterServerClient,
} from "@/lib/maestro/supabase-servidor";

import {
  exigirAccesoMaestro,
} from "@/lib/maestro/acceso";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type CodigoError =
  | "consulta_no_disponible"
  | "solicitud_no_valida"
  | "estado_desactualizado"
  | "operacion_no_permitida"
  | "acceso_no_autorizado";

function fallo(
  codigo: CodigoError = "consulta_no_disponible"
) {
  return {
    ok: false as const,
    error: codigo,
  };
}

function objeto(valor: unknown) {
  if (
    valor === null ||
    typeof valor !== "object" ||
    Array.isArray(valor)
  ) {
    throw new Error("objeto_no_valido");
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
  return valor === null
    ? null
    : texto(valor);
}

function booleano(
  valor: unknown
): boolean {
  if (typeof valor !== "boolean") {
    throw new Error("booleano_no_valido");
  }

  return valor;
}

function cantidad(
  valor: unknown
): number {
  if (
    typeof valor !== "number" ||
    !Number.isSafeInteger(valor) ||
    valor < 0
  ) {
    throw new Error("cantidad_no_valida");
  }

  return valor;
}

function identificador(
  valor: unknown
): string {
  const id = texto(valor);

  if (!UUID.test(id)) {
    throw new Error("identificador_no_valido");
  }

  return id;
}

function fecha(valor: unknown): string {
  const dato = texto(valor);

  if (!Number.isFinite(Date.parse(dato))) {
    throw new Error("fecha_no_valida");
  }

  return dato;
}

// =====================================================
// CAMBIO ADMINISTRATIVO
// =====================================================

export async function cambiarEstadoNegocioMaestro(

  negocioId: string,

  estadoActual: boolean,

  estadoNuevo: boolean,

  motivo: string,

  operacionId: string

) {
  try {

    // Autenticacion maestra independiente.

    await exigirAccesoMaestro();

    // Validacion previa de los parametros.

    if (
      typeof negocioId !== "string" ||
      !UUID.test(negocioId) ||

      typeof operacionId !== "string" ||
      !UUID.test(operacionId) ||

      typeof estadoActual !== "boolean" ||

      typeof estadoNuevo !== "boolean" ||

      estadoActual === estadoNuevo ||

      typeof motivo !== "string"
    ) {
      return fallo("solicitud_no_valida");
    }

    const motivoSeguro = motivo.trim();

    if (
      motivoSeguro.length < 8 ||
      motivoSeguro.length > 500
    ) {
      return fallo("solicitud_no_valida");
    }

    const supabase =
      await createMasterServerClient();

    const { data, error } =
      await supabase.rpc(

        "fp_master_set_business_enabled_v1",

        {
          p_business_id: negocioId,

          p_expected_enabled: estadoActual,

          p_new_enabled: estadoNuevo,

          p_reason: motivoSeguro,

          p_operation_id: operacionId,
        }

      );

    if (error) {

      if (error.code === "42501") {
        return fallo("acceso_no_autorizado");
      }

      if (error.code === "40001") {
        return fallo("estado_desactualizado");
      }

      if (error.code === "22023") {
        return fallo("operacion_no_permitida");
      }

      return fallo();

    }

    if (!data) {
      return fallo();
    }

    const d = objeto(data);

    const id =
      identificador(d.business_id);

    const operacion =
      identificador(d.operation_id);

    const anterior =
      booleano(d.previous_enabled);

    const nuevo =
      booleano(d.new_enabled);

    if (
      d.ok !== true ||

      id.toLowerCase() !==
        negocioId.toLowerCase() ||

      operacion.toLowerCase() !==
        operacionId.toLowerCase() ||

      anterior !== estadoActual ||

      nuevo !== estadoNuevo
    ) {
      return fallo();
    }

    return {

      ok: true as const,

      datos: {

        negocioId: id,

        operacionId: operacion,

        repetida:
          booleano(d.repeated),

        estadoAnterior:
          anterior,

        estadoNuevo:
          nuevo,

        estadoActual:
          booleano(d.current_enabled),

        fecha:
          fecha(d.created_at),

      },

    };

  } catch {

    return fallo();

  }
}

// =====================================================
// CONSULTA DEL HISTORIAL
// =====================================================

export async function consultarHistorialNegocioMaestro(

  negocioId: string,

  pagina: number = 1

) {
  try {

    await exigirAccesoMaestro();

    if (

      typeof negocioId !== "string" ||

      !UUID.test(negocioId) ||

      !Number.isSafeInteger(pagina) ||

      pagina < 1 ||

      pagina > 5001

    ) {
      return fallo("solicitud_no_valida");
    }

    const limite = 20;

    const desplazamiento =
      (pagina - 1) * limite;

    const supabase =
      await createMasterServerClient();

    const { data, error } =
      await supabase.rpc(

        "fp_master_business_history_v1",

        {

          p_business_id: negocioId,

          p_limit: limite,

          p_offset: desplazamiento,

        }

      );

    if (error) {

      if (error.code === "42501") {
        return fallo("acceso_no_autorizado");
      }

      return fallo();

    }

    if (!data) {
      return fallo();
    }

    const d = objeto(data);

    const id =
      identificador(d.business_id);

    if (

      id.toLowerCase() !==
        negocioId.toLowerCase() ||

      d.limit !== limite ||

      d.offset !== desplazamiento ||

      !Array.isArray(d.history) ||

      d.history.length > limite

    ) {
      return fallo();
    }

    const historial = d.history.map(
      (registro: unknown) => {

        const h = objeto(registro);

        const idNegocio =
          identificador(h.business_id);

        if (
          idNegocio.toLowerCase() !==
          negocioId.toLowerCase()
        ) {
          throw new Error(
            "negocio_no_autorizado"
          );
        }

        const anterior =
          booleano(h.previous_enabled);

        const nuevo =
          booleano(h.new_enabled);

        if (anterior === nuevo) {
          throw new Error(
            "operacion_no_valida"
          );
        }

        return {

          operacionId:
            identificador(h.operation_id),

          responsableId:
            identificador(h.actor_id),

          responsableCorreo:
            textoOpcional(h.actor_email),

          estadoAnterior:
            anterior,

          estadoNuevo:
            nuevo,

          motivo:
            texto(h.reason),

          fecha:
            fecha(h.created_at),

        };

      }
    );

    const total =
      cantidad(d.total);

    return {

      ok: true as const,

      datos: {

        negocioId: id,

        historial,

        total,

        pagina,

        limite,

        totalPaginas:
          Math.max(
            1,
            Math.ceil(total / limite)
          ),

        fechaConsulta:
          fecha(d.server_time),

      },

    };

  } catch {

    return fallo();

  }
}
