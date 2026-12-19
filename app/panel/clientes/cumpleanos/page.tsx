import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Cumpleanos, { type ContextoCumpleanos } from "./Cumpleanos";

// NEG-31.4.2 — Ruta protegida /panel/clientes/cumpleanos.
// Reutiliza el PanelLayout y la sesión de Supabase.
// No recibe business_id ni user_id por URL, no usa service_role y no
// consulta fechas de nacimiento directamente. Todas las RPC de
// Cumpleaños comprueban nuevamente identidad, negocio y rol en servidor.
export const dynamic = "force-dynamic";

export default async function CumpleanosPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: errorAuth,
  } = await supabase.auth.getUser();

  if (errorAuth || !user) redirect("/login");

  const { data: membresias, error: errorMembresias } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  if (errorMembresias || !membresias) {
    return <Cumpleanos contexto={null} estado="error" />;
  }

  const ids = [...new Set(membresias.map((m) => m.business_id))];

  // Selección inequívoca igual a Referidos: si hay más de un negocio
  // autorizado, no se elige uno arbitrariamente ni se mezclan sus datos.
  if (ids.length !== 1 || !ids[0]) {
    return <Cumpleanos contexto={null} estado="acceso" />;
  }

  const { data: negocio, error: errorNegocio } = await supabase
    .from("businesses")
    .select("id,name,time_zone")
    .eq("id", ids[0])
    .eq("active", true)
    .maybeSingle();

  if (errorNegocio) {
    return <Cumpleanos contexto={null} estado="error" />;
  }

  if (!negocio || negocio.id !== ids[0]) {
    return <Cumpleanos contexto={null} estado="acceso" />;
  }

  // La fecha civil de felicitación depende de la zona horaria del
  // negocio; no se impone Colombia ni se usa una zona por defecto.
  const zona = negocio.time_zone;

  if (typeof zona !== "string" || !zona ||
      typeof negocio.name !== "string" || !negocio.name.trim()) {
    return <Cumpleanos contexto={null} estado="error" />;
  }

  try {
    new Intl.DateTimeFormat("es-CO", { timeZone: zona });
  } catch {
    return <Cumpleanos contexto={null} estado="error" />;
  }

  const contexto: ContextoCumpleanos = {
    businessId: negocio.id,
    userId: user.id,
    businessName: negocio.name,
    timeZone: zona,
  };

  return <Cumpleanos contexto={contexto} estado="ok" />;
}
