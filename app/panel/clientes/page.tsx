// FidelizaPRO | NEG-38.4.3.3.1.3 | app/panel/clientes/page.tsx
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";
import MisClientes from "./MisClientes";
import { consultarResumenActividadClientes } from "./ResumenActividadClientes";

export const dynamic = "force-dynamic";

export default async function ClientesPage() {
  const supabase = await createClient();
  const acceso=await resolverContextoOperativo(supabase,["clientes"]);
  if(!acceso.success){
    if(acceso.code==="SESION_REQUERIDA")redirect("/login");
    return <MisClientes clientes={[]} estado={acceso.code==="ERROR_SERVIDOR"?"error":"acceso"} />;
  }
  const {usuarioId,negocioId}=acceso.contexto;
  const { data: negocio, error: errorNegocio } = await supabase
    .from("businesses")
    .select("id, time_zone")
    .eq("id", negocioId)
    .eq("active", true)
    .maybeSingle();
  if (errorNegocio || !negocio) return <MisClientes clientes={[]} estado="acceso" />;

  const { data: clientes, error: errorClientes } = await supabase
    .from("customers")
    .select("id, full_name, phone, email, points_balance", { count: "exact" })
    .eq("business_id", negocio.id)
    .order("created_at", { ascending: false });

  if (errorClientes) return <MisClientes clientes={[]} estado="error" />;

  const resumen = await consultarResumenActividadClientes(negocio.id);

  return (
    <MisClientes
      clientes={clientes ?? []}
      estado="ok"
      resumen={resumen.success ? resumen.porCliente : null}
      zonaHoraria={negocio.time_zone ?? null}
      ambito={{usuarioId,negocioId}}
    />
  );
}


