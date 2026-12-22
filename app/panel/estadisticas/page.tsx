import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EstadisticasPanel from "@/components/panel/EstadisticasPanel";
import { TextoPanel } from "@/app/panel/TextoPanel";
import { BarChart3, ShieldAlert } from "lucide-react";

// NEG-33.2.2.3 — Ruta dinámica protegida de Estadísticas.
// Conserva el layout global y reutiliza el motor agregado de solo lectura.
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
      aria-labelledby="fp-estadisticas-acceso-titulo"
    >
      <h1
        id="fp-estadisticas-acceso-titulo"
        style={{
          display: "flex", alignItems: "center", gap: 10,
          fontSize: 24, lineHeight: 1.25, fontWeight: 750,
          overflowWrap: "anywhere", margin: "0 0 14px",
        }}
      >
        <BarChart3 size={25} color="#14b8a6" aria-hidden="true" style={{ flexShrink: 0 }} />
        <TextoPanel clave="estadisticas" />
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

export default async function EstadisticasPage() {
  const supabase = await createClient();

  // 1. Validación de identidad en servidor con el cliente de sesión del proyecto.
  // No se utiliza service_role ni una identidad recibida desde la URL.
  const { data: { user }, error: errorUsuario } = await supabase.auth.getUser();
  if (errorUsuario || !user) redirect("/login");

  // 2. Restringir a propietarios y administradores con vínculo activo.
  // La vigencia comercial y las capacidades por plan se comprueban en la RPC.
  const { data: membresias, error: errorMembresias } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  if (errorMembresias || !Array.isArray(membresias)) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }

  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (membresias.some(item => !item || typeof item.business_id !== "string" || !UUID.test(item.business_id))) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }
  const ids = Array.from(new Set(membresias.map(item => item.business_id as string)));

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
  if (!negocio || !ids.includes(negocio.id) || !zonaValida(negocio.time_zone)) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }

  // 4. La interfaz consulta únicamente mediante consultarEstadisticasNegocio.
  // fp_estadisticas_consultar revalida identidad, rol, negocio, suscripción y
  // restricciones de fechas en cada petición. No se obtienen contactos ni se
  // duplican consultas de estadísticas desde la página de servidor.
  return (
    <EstadisticasPanel
      businessId={negocio.id}
      expectedUserId={user.id}
      businessTimeZone={negocio.time_zone}
      initialServerTime={new Date().toISOString()}
    />
  );
}
