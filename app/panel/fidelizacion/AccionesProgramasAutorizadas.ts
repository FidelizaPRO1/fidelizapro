"use server";

// FidelizaPRO | NEG-38.4.3.4.2.1
// Mantiene las RPC originales, los límites y las solicitudes idempotentes.
import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";
import {
  esUUID,
  funcionSolicitud,
  solicitudValida,
  type SolicitudPrograma,
} from "./SolicitudesPrograma";

type Ambito = {
  p_business_id: string;
  p_expected_user_id: string;
};
type Referencia = Ambito & { p_request_id: string };
type Programa = Ambito & { p_program_id: string };
type Accion = "guardar" | "consultar" | "cancelar" | "eliminar";

// El formulario original comprueba los campos concretos de cada respuesta.
type Resultado = {
  data: Record<string, any> | null;
  error: { code: string } | null;
};

function objeto(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function ambitoValido(v: unknown): v is Ambito {
  return objeto(v) && esUUID(v.p_business_id) && esUUID(v.p_expected_user_id);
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

    let solicitud: SolicitudPrograma | null = null;
    let referencia: Referencia | null = null;
    let programa: Programa | null = null;

    if (accion === "guardar") {
      if (!solicitudValida(entrada, ambito.p_business_id, ambito.p_expected_user_id)) {
        return fallo("SOLICITUD_INVALIDA");
      }
      solicitud = entrada;
      referencia = { ...ambito, p_request_id: entrada.p_request_id };
    } else if (accion === "consultar" || accion === "cancelar") {
      const x = entrada as Partial<Referencia>;
      if (!esUUID(x.p_request_id)) return fallo("SOLICITUD_INVALIDA");
      referencia = { ...ambito, p_request_id: x.p_request_id };
    } else if (accion === "eliminar") {
      const x = entrada as Partial<Programa>;
      if (!esUUID(x.p_program_id)) return fallo("SOLICITUD_INVALIDA");
      programa = { ...ambito, p_program_id: x.p_program_id };
    } else {
      return fallo("SOLICITUD_INVALIDA");
    }

    const supabase = await createClient();
    const acceso = await resolverContextoOperativo(supabase, ["programas"], {
      usuarioId: ambito.p_expected_user_id,
      negocioId: ambito.p_business_id,
    });
    if (!acceso.success) return fallo(acceso.code);

    // Sin service_role ni nombres de funciones elegidos por el navegador.
    // Las RPC preservan sus autorizaciones, límites y validaciones originales.
    const resultado =
      accion === "guardar" && solicitud
        ? await supabase.rpc(funcionSolicitud(solicitud), solicitud)
        : accion === "consultar" && referencia
          ? await supabase.rpc("consultar_estado_guardado_programa", referencia)
          : accion === "cancelar" && referencia
            ? await supabase.rpc("cancelar_solicitud_guardado_programa", {
                ...referencia,
                p_reason: "Cancelación solicitada por el responsable autorizado.",
              })
            : accion === "eliminar" && programa
              ? await supabase.rpc("eliminar_programa_fidelizacion_seguro", programa)
              : null;

    if (!resultado || resultado.error) {
      return fallo(resultado?.error?.code === "42501"
        ? "ACCESO_DENEGADO"
        : "RESULTADO_NO_CONFIRMADO");
    }

    const { data } = resultado;
    if (!objeto(data) || data.business_id !== acceso.contexto.negocioId) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    if (referencia && data.request_id !== referencia.p_request_id) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }
    if (programa && data.program_id !== programa.p_program_id) {
      return fallo("RESULTADO_NO_CONFIRMADO");
    }

    // No se generan solicitudes nuevas al recuperar o cancelar una existente.
    return { data, error: null };
  } catch {
    return fallo("RESULTADO_NO_CONFIRMADO");
  }
}

export async function guardarProgramaAutorizado(solicitud: SolicitudPrograma): Promise<Resultado> {
  return ejecutar("guardar", solicitud);
}

export async function consultarSolicitudProgramaAutorizada(referencia: Referencia): Promise<Resultado> {
  return ejecutar("consultar", referencia);
}

export async function cancelarSolicitudProgramaAutorizada(referencia: Referencia): Promise<Resultado> {
  return ejecutar("cancelar", referencia);
}

export async function eliminarProgramaAutorizado(programa: Programa): Promise<Resultado> {
  return ejecutar("eliminar", programa);
}
