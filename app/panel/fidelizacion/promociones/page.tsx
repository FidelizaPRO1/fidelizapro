
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  resolverContextoOperativo,
  permisoOperativo,
} from "@/lib/contexto-operativo";

// NEG-38.4.3.4.3.5 — acceso de promociones segun permisos efectivos.

import PromocionesPanel from "@/components/panel/PromocionesPanel";

export const dynamic = "force-dynamic";

function AvisoAcceso({
  mensaje,
}: {
  mensaje: string;
}) {
  return (
    <section
      style={{
        maxWidth: 1450,
        margin: "24px auto",
        padding: 24,
        borderRadius: 12,
        border: "1px solid var(--fp-border, #374151)",
        background: "var(--fp-surface, #111827)",
        color: "var(--fp-text, #f3f4f6)",
      }}
    >
      <h1
        style={{
          fontSize: 26,
          fontWeight: 700,
          marginBottom: 12,
        }}
      >
        Promociones
      </h1>

      <p role="alert">
        {mensaje}
      </p>
    </section>
  );
}

export default async function PromocionesPage() {
  const supabase = await createClient();

  const acceso = await resolverContextoOperativo(
    supabase,
    ["programas"]
  );

  if (!acceso.success) {
    if (acceso.code === "SESION_REQUERIDA") {
      redirect("/login");
    }

    return (
      <AvisoAcceso
        mensaje={
          acceso.code === "ACCESO_DENEGADO"
            ? "No tienes autorización para gestionar promociones de este negocio."
            : "No fue posible verificar los permisos del negocio."
        }
      />
    );
  }

  const contexto = acceso.contexto;

  const permisoGestion = permisoOperativo(
    contexto,
    "programas"
  );

  if (!permisoGestion) {
    return (
      <AvisoAcceso
        mensaje="No tienes autorización para gestionar promociones de este negocio."
      />
    );
  }

  const { data: resumen, error: errorPromociones } =
    await supabase.rpc("fp_promo_resumen", {
      p_business_id: contexto.negocioId,
      p_expected_user_id: contexto.usuarioId,
    });

  if (
    errorPromociones ||
    !resumen ||
    typeof resumen !== "object" ||
    Array.isArray(resumen) ||
    resumen.ok === false ||
    resumen.role !== contexto.rol
  ) {
    return (
      <AvisoAcceso
        mensaje="No fue posible autorizar el acceso al módulo de Promociones."
      />
    );
  }

  return (
    <PromocionesPanel
      key={contexto.usuarioId + "-" + contexto.negocioId}
      businessId={contexto.negocioId}
      permisoGestion={permisoGestion}
    />
  );
}
