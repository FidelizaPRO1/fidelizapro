"use server";
// FidelizaPRO | NEG-38.4.3.3.3.4.1 | app/panel/clientes/escanear-qr/ActualizarClienteEscaner.ts

import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo, type AmbitoOperativo } from "@/lib/contexto-operativo";

import {
  consultarProgramasEscaner,
  type ConfiguracionEscaner,
} from "./AccionesProgramasEscaner";

import { identificarClienteQR, type ClienteEscaneado } from "./AccionesEscaner";

export type ResultadoActualizacionEscaner =
  | {
      success: true;
      cliente: ClienteEscaneado;
      configuracion: ConfiguracionEscaner;
    }
  | {
      success: false;
      code:
        | "CLIENTE_INVALIDO"
        | "SESION_REQUERIDA"
        | "ACCESO_DENEGADO"
        | "ERROR_SERVIDOR";
    };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function actualizarClienteEscaner(
  clienteId: string,
  contextoEsperado?: AmbitoOperativo,
  codigoQR?: string
): Promise<ResultadoActualizacionEscaner> {

  try {

    if (
      typeof clienteId !== "string" ||
      !UUID.test(clienteId)
    ) {
      return {
        success: false,
        code: "CLIENTE_INVALIDO",
      };
    }

    const supabase = await createClient();

    // Compatibilidad durante el despliegue: la interfaz anterior solo puede
    // actualizar por ficha si también tiene permiso de Clientes.
    const porQR = codigoQR !== undefined;
    if (porQR && (typeof codigoQR !== "string" || !contextoEsperado)) {
      return {success:false,code:"ACCESO_DENEGADO"};
    }
    const acceso = await resolverContextoOperativo(
      supabase, porQR?["compras"]:["compras","clientes"], contextoEsperado
    );
    if (!acceso.success) return acceso;
    const ambito = {
      usuarioId: acceso.contexto.usuarioId,
      negocioId: acceso.contexto.negocioId
    };

    // Primero verificar que el QR identifica exactamente al cliente solicitado.
    // No consultar otra ficha como consecuencia de un QR distinto.
    let clienteQR: ClienteEscaneado | null = null;
    if (porQR) {
      const lectura = await identificarClienteQR(codigoQR!, ambito);
      if (!lectura.success) return {
        success:false,
        code: lectura.code === "QR_INVALIDO" ? "CLIENTE_INVALIDO" : lectura.code
      };
      if (lectura.customer.id !== clienteId) {
        return { success:false, code:"ACCESO_DENEGADO" };
      }
      clienteQR = lectura.customer;
    }

    const resultado = await consultarProgramasEscaner(clienteId, ambito);
    if (!resultado.success) return resultado;
    const configuracion = resultado.configuracion;
    if (
      configuracion.customer_id !== clienteId ||
      configuracion.business_id !== ambito.negocioId
    ) {
      return { success:false, code:"ACCESO_DENEGADO" };
    }

    // No conceder consulta directa de la base de clientes a quien solo
    // registra compras. Reutilizamos el resultado del QR autorizado.
    if (clienteQR) {
      return {success:true,cliente:clienteQR,configuracion};
    }

    const {
      data: cliente,
      error: errorCliente,
    } = await supabase
      .from("customers")
      .select("id, full_name, points_balance")
      .eq("id", clienteId)
      .eq(
        "business_id",
        configuracion.business_id
      )
      .maybeSingle();

    if (errorCliente) {
      return {
        success: false,
        code:
          errorCliente.code === "42501"
            ? "ACCESO_DENEGADO"
            : "ERROR_SERVIDOR",
      };
    }

    if (!cliente) {
      return {
        success: false,
        code: "CLIENTE_INVALIDO",
      };
    }

    if (
      cliente.id !== clienteId ||
      typeof cliente.full_name !== "string" ||
      typeof cliente.points_balance !== "number" ||
      !Number.isFinite(cliente.points_balance)
    ) {
      return {
        success: false,
        code: "ERROR_SERVIDOR",
      };
    }

    return {
      success: true,

      cliente: {
        id: cliente.id,
        full_name: cliente.full_name,
        points_balance: cliente.points_balance,
      },

      configuracion,
    };

  } catch {

    return {
      success: false,
      code: "ERROR_SERVIDOR",
    };

  }
}
