import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import HistorialMovimientosPanel from "@/components/panel/HistorialMovimientosPanel";
import { TextoPanel } from "@/app/panel/TextoPanel";
import { History, ShieldAlert } from "lucide-react";

// NEG-3.4.2.3 — Ruta protegida del historial de movimientos y canjes.
// Mantiene el Layout del panel y el motor unificado de solo lectura.
export const dynamic = "force-dynamic";
export const revalidate = 0;

function AvisoAcceso({ clave }: { clave: "fidErrorAcceso" | "fidSinNegocios" }) {
  return (
    <section
      style={{
        maxWidth: 1450,
        width: "100%",
        boxSizing: "border-box",
        margin: "0 auto",
        padding: "20px 16px 40px",
        color: "var(--fp-text)",
      }}
      aria-labelledby="fp-historial-acceso-titulo"
    >
      <h1
        id="fp-historial-acceso-titulo"
        style={{
          display: "flex", alignItems: "center", gap: 10,
          fontSize: 24, lineHeight: 1.25, fontWeight: 750,
          overflowWrap: "anywhere", margin: "0 0 14px",
        }}
      >
        <History size={25} color="#14b8a6" aria-hidden="true" style={{ flexShrink: 0 }} />
        <TextoPanel clave="historial" />
      </h1>
      <div
        role="alert"
        style={{
          display: "flex", alignItems: "flex-start", gap: 10,
          boxSizing: "border-box", minWidth: 0, padding: 14,
          borderRadius: 10, border: "1px solid var(--fp-border)",
          background: "var(--fp-surface)", overflowWrap: "anywhere",
        }}
      >
        <ShieldAlert size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
        <span><TextoPanel clave={clave} /></span>
      </div>
    </section>
  );
}

function zonaValida(zona: unknown): zona is string {
  if (typeof zona !== "string" || !zona.trim()) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zona }).format(0);
    return true;
  } catch {
    return false;
  }
}

export default async function HistorialPage() {
  const supabase = await createClient();

  // 1. Validación de identidad en servidor con el cliente de sesión del proyecto.
  // No se utiliza service_role ni una identidad recibida desde la URL.
  const { data: { user }, error: errorUsuario } = await supabase.auth.getUser();
  if (errorUsuario || !user) redirect("/login");

  // 2. Restringir a propietarios y administradores con membresía activa.
  const { data: membresias, error: errorMembresias } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  if (errorMembresias) return <AvisoAcceso clave="fidErrorAcceso" />;

  const ids = Array.from(new Set((membresias ?? [])
    .map(item => item.business_id)
    .filter((id): id is string => typeof id === "string" && id.length > 0)));

  if (ids.length === 0) return <AvisoAcceso clave="fidSinNegocios" />;

  // 3. Resolver el negocio activo sin escoger arbitrariamente entre varios.
  // Se recuperan como máximo dos para detectar ambigüedad, sin traer clientes.
  const { data: negocios, error: errorNegocios } = await supabase
    .from("businesses")
    .select("id, time_zone")
    .in("id", ids)
    .eq("active", true)
    .limit(2);

  if (errorNegocios || !Array.isArray(negocios)) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }

  if (negocios.length === 0) return <AvisoAcceso clave="fidSinNegocios" />;
  if (negocios.length !== 1) return <AvisoAcceso clave="fidErrorAcceso" />;

  const negocio = negocios[0];
  if (!ids.includes(negocio.id) || !zonaValida(negocio.time_zone)) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }

  // 4. La interfaz carga exclusivamente mediante el adaptador guardado y la
  // RPC fp_historial_consultar. Esa RPC vuelve a verificar identidad, rol y
  // negocio en cada búsqueda, página o detalle. No se consulta el historial
  // dos veces ni se cargan transacciones en la página de servidor.
  return (
    <HistorialMovimientosPanel
      businessId={negocio.id}
      expectedUserId={user.id}
      businessTimeZone={negocio.time_zone}
      initialServerTime={new Date().toISOString()}
    />
  );
}
