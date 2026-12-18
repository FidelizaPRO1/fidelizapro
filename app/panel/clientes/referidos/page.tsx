import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Referidos, { type ContextoReferidos } from "./Referidos";

// NEG-30.4.2 — Ruta protegida /panel/clientes/referidos.
// Reutiliza PanelLayout, la sesión de Supabase y las políticas vigentes.
// La página no acepta identificadores de negocio ni de usuario por URL.
// Las RPC de Referidos vuelven a validar identidad y permisos en el servidor.
export const dynamic = "force-dynamic";

export default async function ReferidosPage() {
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
    return <Referidos contexto={null} estado="error" />;
  }

  const ids = [...new Set(membresias.map((m) => m.business_id))];

  // Mantiene la selección inequívoca de negocio del resto del panel.
  // Si existen varias membresías, no se elige un negocio arbitrariamente.
  if (ids.length !== 1 || !ids[0]) {
    return <Referidos contexto={null} estado="acceso" />;
  }

  const { data: negocio, error: errorNegocio } = await supabase
    .from("businesses")
    .select("id,name,currency_code,time_zone")
    .eq("id", ids[0])
    .eq("active", true)
    .maybeSingle();

  if (errorNegocio) {
    return <Referidos contexto={null} estado="error" />;
  }

  if (!negocio || negocio.id !== ids[0]) {
    return <Referidos contexto={null} estado="acceso" />;
  }

  // No se impone COP ni America/Bogota a otros negocios.
  // Se utilizan la moneda y la zona horaria de la configuración regional real.
  const moneda = negocio.currency_code;
  const zona = negocio.time_zone;

  if (
    typeof moneda !== "string" ||
    !/^[A-Z]{3}$/.test(moneda) ||
    typeof zona !== "string" ||
    !zona
  ) {
    return <Referidos contexto={null} estado="error" />;
  }

  try {
    new Intl.NumberFormat("es-CO", { style: "currency", currency: moneda });
    new Intl.DateTimeFormat("es-CO", { timeZone: zona });
  } catch {
    return <Referidos contexto={null} estado="error" />;
  }

  const contexto: ContextoReferidos = {
    businessId: negocio.id,
    userId: user.id,
    businessName: negocio.name,
    currencyCode: moneda,
    timeZone: zona,
  };

  // Solo se entregan identificadores y datos de presentación necesarios.
  // No se exponen claves privilegiadas ni se recuperan clientes aquí.
  return <Referidos contexto={contexto} estado="ok" />;
}
