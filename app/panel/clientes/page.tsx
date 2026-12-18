import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MisClientes from "./MisClientes";
import { consultarResumenActividadClientes } from "./ResumenActividadClientes";

export const dynamic = "force-dynamic";

export default async function ClientesPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const { data: membresias, error: errorMembresias } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  const ids = [...new Set((membresias ?? []).map(m => m.business_id))];
  if (errorMembresias || ids.length !== 1) {
    return <MisClientes clientes={[]} estado="acceso" />;
  }
  const { data: negocio, error: errorNegocio } = await supabase
    .from("businesses")
    .select("id, time_zone")
    .eq("id", ids[0])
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
    />
  );
}



