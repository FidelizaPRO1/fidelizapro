import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";
import HistorialMovimientosPanel from "@/components/panel/HistorialMovimientosPanel";
import { TextoPanel } from "@/app/panel/TextoPanel";
import { History, ShieldAlert } from "lucide-react";

// NEG-3.4.2.3 / NEG-38.4.3.4.1.2.2 — Ruta protegida por permiso efectivo.
// Mantiene el Layout del panel y el motor unificado de solo lectura.
export const dynamic = "force-dynamic";
export const revalidate = 0;

function AvisoAcceso({ clave }: { clave: "fidErrorAcceso" }) {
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

  // El contexto operativo decide el acceso usando la sesión real y el negocio activo.
  const acceso = await resolverContextoOperativo(supabase, ["historial"]);

  if (!acceso.success) {
    if (acceso.code === "SESION_REQUERIDA") redirect("/login");
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }

  const { contexto } = acceso;

  // Únicamente consultar la zona horaria del negocio ya autorizado.
  const { data: negocio, error: errorNegocio } = await supabase
    .from("businesses")
    .select("id, time_zone")
    .eq("id", contexto.negocioId)
    .eq("active", true)
    .maybeSingle();

  if (
    errorNegocio ||
    !negocio ||
    negocio.id !== contexto.negocioId ||
    !zonaValida(negocio.time_zone)
  ) {
    return <AvisoAcceso clave="fidErrorAcceso" />;
  }

  // Cada filtro, página y detalle vuelve a verificarse en la acción protegida.
  return (
    <HistorialMovimientosPanel
      businessId={contexto.negocioId}
      expectedUserId={contexto.usuarioId}
      businessTimeZone={negocio.time_zone}
      initialServerTime={new Date().toISOString()}
    />
  );
}
