"use server";

import { createClient } from "@/lib/supabase/server";

export type ProgresoActividadCliente = {
  program_id: string;
  program_name: string;
  reward_name: string;
  accumulated_quantity: number;
  target_quantity: number;
  completed_cycles: number;
  expires_at: string | null;
};

export type ResumenActividadCliente = {
  customer_id: string;
  compras: number;
  visitas: number;
  servicios: number;
  renovaciones: number;
  ultima_compra: string | null;
  ultima_actividad: string | null;
  programas: ProgresoActividadCliente[];
};

export type ResultadoResumenActividad =
  | { success: true; porCliente: Record<string, ResumenActividadCliente>; server_time: string }
  | { success: false };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function esUUID(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}
function esFecha(v: unknown): v is string {
  return typeof v === "string" && Number.isFinite(Date.parse(v));
}
function fechaOpcional(v: unknown): v is string | null {
  return v === null || esFecha(v);
}
function esCantidad(v: unknown): v is number {
  return typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
}
function esProgreso(v: unknown): v is ProgresoActividadCliente {
  return esObjeto(v) &&
    esUUID(v.program_id) &&
    typeof v.program_name === "string" &&
    typeof v.reward_name === "string" &&
    esCantidad(v.accumulated_quantity) &&
    esCantidad(v.target_quantity) && v.target_quantity > 0 &&
    esCantidad(v.completed_cycles) &&
    fechaOpcional(v.expires_at);
}
function esResumen(v: unknown): v is ResumenActividadCliente {
  return esObjeto(v) &&
    esUUID(v.customer_id) &&
    esCantidad(v.compras) && esCantidad(v.visitas) &&
    esCantidad(v.servicios) && esCantidad(v.renovaciones) &&
    fechaOpcional(v.ultima_compra) && fechaOpcional(v.ultima_actividad) &&
    Array.isArray(v.programas) && v.programas.every(esProgreso);
}

export async function consultarResumenActividadClientes(
  negocioId: string,
  desde: string | null = null,
  hasta: string | null = null
): Promise<ResultadoResumenActividad> {
  try {
    if (!esUUID(negocioId) || !fechaOpcional(desde) || !fechaOpcional(hasta) ||
      (desde && hasta && Date.parse(desde) >= Date.parse(hasta))) {
      return { success: false };
    }

    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || !esUUID(user.id)) return { success: false };

    // El RPC verifica de nuevo usuario, negocio activo y rol owner/admin.
    // Nunca usamos una clave de servicio ni escrituras desde el cliente.
    const { data, error } = await supabase.rpc(
      "consultar_resumen_actividad_comercial_clientes_v1",
      {
        p_business_id: negocioId,
        p_expected_user_id: user.id,
        p_desde: desde,
        p_hasta: hasta,
      }
    );
    if (error || !esObjeto(data) ||
        data.business_id !== negocioId ||
        !esFecha(data.server_time) ||
        !Array.isArray(data.clientes) ||
        !data.clientes.every(esResumen)) {
      return { success: false };
    }

    const porCliente: Record<string, ResumenActividadCliente> = {};
    for (const cliente of data.clientes as ResumenActividadCliente[]) {
      if (Object.prototype.hasOwnProperty.call(porCliente, cliente.customer_id)) return { success: false };
      porCliente[cliente.customer_id] = {
        customer_id: cliente.customer_id,
        compras: cliente.compras,
        visitas: cliente.visitas,
        servicios: cliente.servicios,
        renovaciones: cliente.renovaciones,
        ultima_compra: cliente.ultima_compra,
        ultima_actividad: cliente.ultima_actividad,
        programas: cliente.programas.map(p => ({
          program_id: p.program_id,
          program_name: p.program_name,
          reward_name: p.reward_name,
          accumulated_quantity: p.accumulated_quantity,
          target_quantity: p.target_quantity,
          completed_cycles: p.completed_cycles,
          expires_at: p.expires_at,
        })),
      };
    }
    return { success: true, porCliente, server_time: data.server_time };
  } catch {
    return { success: false };
  }
}



