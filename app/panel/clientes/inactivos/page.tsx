import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ClientesInactivos, {
  type ContextoInactivos,
} from "./ClientesInactivos";

// NEG-32.5.2 — Ruta protegida /panel/clientes/inactivos.
// Reutiliza el PanelLayout y la sesión de Supabase.
// No recibe business_id ni user_id por URL, no usa service_role y no
// accede directamente a tablas privadas del módulo. Las RPC de
// Clientes inactivos comprueban identidad, negocio y rol en servidor.

export const dynamic = "force-dynamic";

export default async function ClientesInactivosPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: errorAuth,
  } = await supabase.auth.getUser();

  if (errorAuth || !user) redirect("/login");

  const {
    data: membresias,
    error: errorMembresias,
  } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  if (errorMembresias || !membresias) {
    return (
      <ClientesInactivos
        contexto={null}
        estado="error"
      />
    );
  }

  const ids = [
    ...new Set(
      membresias.map((m) => m.business_id)
    ),
  ];

  if (ids.length !== 1 || !ids[0]) {
    return (
      <ClientesInactivos
        contexto={null}
        estado="acceso"
      />
    );
  }

  const {
    data: negocio,
    error: errorNegocio,
  } = await supabase
    .from("businesses")
    .select("id,name,time_zone")
    .eq("id", ids[0])
    .eq("active", true)
    .maybeSingle();

  if (errorNegocio) {
    return (
      <ClientesInactivos
        contexto={null}
        estado="error"
      />
    );
  }

  if (!negocio || negocio.id !== ids[0]) {
    return (
      <ClientesInactivos
        contexto={null}
        estado="acceso"
      />
    );
  }

  // Las fechas mostradas respetan la zona horaria del negocio.
  // El motor calcula periodos de 24 horas transcurridas.

  const zona = negocio.time_zone;

  if (
    typeof zona !== "string" ||
    !zona ||
    typeof negocio.name !== "string" ||
    !negocio.name.trim()
  ) {
    return (
      <ClientesInactivos
        contexto={null}
        estado="error"
      />
    );
  }

  try {
    new Intl.DateTimeFormat("es-CO", {
      timeZone: zona,
    });
  } catch {
    return (
      <ClientesInactivos
        contexto={null}
        estado="error"
      />
    );
  }

  const contexto: ContextoInactivos = {
    businessId: negocio.id,
    userId: user.id,
    businessName: negocio.name,
    timeZone: zona,
  };

  return (
    <ClientesInactivos
      contexto={contexto}
      estado="ok"
    />
  );
}
