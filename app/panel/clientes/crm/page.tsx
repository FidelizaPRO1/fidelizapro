import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TableroCRM from "./TableroCRM";
import {
  consultarResumenActividadClientes,
  type ResumenActividadCliente,
} from "../ResumenActividadClientes";

export const dynamic = "force-dynamic";

export default async function CRMPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: membresias, error: errorAcceso } =
    await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .in("role", ["owner", "admin"]);

  if (errorAcceso || !membresias) {
    redirect("/panel");
  }

  const negocios = Array.from(
    new Set(membresias.map(m => m.business_id))
  );

  if (negocios.length !== 1) {
    redirect("/panel");
  }

  const businessId = negocios[0];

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

  let resumen: Record<string, ResumenActividadCliente> | null = null;

  // Usar las fechas efectivas ya decididas por el CRM.
  // No se registran operaciones ni se modifican las reglas.
  if (!errorTablero && tablero) {
    const desde = tablero.indicadores?.periodo_desde;
    const hasta = tablero.indicadores?.periodo_hasta;

    if (
      typeof desde === "string" &&
      typeof hasta === "string" &&
      Number.isFinite(Date.parse(desde)) &&
      Number.isFinite(Date.parse(hasta)) &&
      Date.parse(desde) < Date.parse(hasta)
    ) {
      const resultado = await consultarResumenActividadClientes(
        businessId, desde, hasta
      );
      if (resultado.success) {
        resumen = resultado.porCliente;
      }
    }
  }

  return (
    <TableroCRM
      businessId={businessId}
      datosIniciales={
        errorTablero || !tablero
          ? null
          : {
              ...tablero,
              country_code: negocio.country_code ?? null,
            }
      }
      resumenInicial={resumen}
    />
  );
}



