import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TableroCRM from "./TableroCRM";

import {
  resolverContextoOperativo
} from "@/lib/contexto-operativo";

import {
  consultarResumenActividadClientes,
  type ResumenActividadCliente,
} from "../ResumenActividadClientes";

export const dynamic = "force-dynamic";

export default async function CRMPage() {
  const supabase = await createClient();

  const acceso = await resolverContextoOperativo(
    supabase,
    ["crm", "clientes"]
  );

  if (!acceso.success) {
    if (acceso.code === "SESION_REQUERIDA") {
      redirect("/login");
    }

    redirect("/panel");
  }

  const businessId = acceso.contexto.negocioId;

  const esPropietario =
    acceso.contexto.rol === "owner";

  // El personal opera solo con permisos
  // individuales y alcance protegido.

  if (
    !esPropietario &&
    !acceso.contexto.enforcement
  ) {
    redirect("/panel");
  }

  const { data: negocio, error: errorNegocio } =
    await supabase
      .from("businesses")
      .select("id, country_code")
      .eq("id", businessId)
      .eq("active", true)
      .maybeSingle();

  if (errorNegocio || !negocio) {
    redirect("/panel");
  }

  const { data: tablero, error: errorTablero } =
    await supabase.rpc("crm_consultar_tablero", {
      p_business_id: businessId,
      p_desde: null,
      p_hasta: null,
      p_busqueda: null,
      p_filtro: "todos",
      p_limit: 100,
      p_offset: 0,
    });

  let resumen: Record<
    string,
    ResumenActividadCliente
  > | null = null;

  // Los indicadores generales del negocio
  // permanecen exclusivos del propietario.

  if (esPropietario && !errorTablero && tablero) {
    const desde = tablero.indicadores?.periodo_desde;
    const hasta = tablero.indicadores?.periodo_hasta;

    if (
      typeof desde === "string" &&
      typeof hasta === "string" &&
      Number.isFinite(Date.parse(desde)) &&
      Number.isFinite(Date.parse(hasta)) &&
      Date.parse(desde) < Date.parse(hasta)
    ) {
      const resultado =
        await consultarResumenActividadClientes(
          businessId,
          desde,
          hasta
        );

      if (resultado.success) {
        resumen = resultado.porCliente;
      }
    }
  }

  return (
    <TableroCRM
      key={
        acceso.contexto.usuarioId +
        ":" +
        businessId +
        ":" +
        acceso.contexto.rol
      }
      businessId={businessId}
      datosIniciales={
        errorTablero || !tablero
          ? null
          : {
              ...tablero,
              country_code:
                negocio.country_code ?? null,
            }
      }
      resumenInicial={resumen}
      esPropietario={esPropietario}
    />
  );
}
