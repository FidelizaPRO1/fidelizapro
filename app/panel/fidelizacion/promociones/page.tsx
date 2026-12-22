
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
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

  // 1. Validar la sesión del usuario.
  const {
    data: { user },
    error: errorUsuario,
  } = await supabase.auth.getUser();

  if (errorUsuario || !user) {
    redirect("/login");
  }

  // 2. Consultar membresías activas y autorizadas.
  const { data: membresias, error: errorMembresias } =
    await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .in("role", ["owner", "admin"]);

  if (errorMembresias) {
    return (
      <AvisoAcceso
        mensaje="No fue posible verificar los permisos del negocio."
      />
    );
  }

  const negocios = Array.from(
    new Set(
      (membresias ?? [])
        .map((item) => item.business_id)
        .filter(
          (id): id is string =>
            typeof id === "string" && id.length > 0
        )
    )
  );

  // 3. Impedir acceso sin un negocio autorizado.
  if (negocios.length !== 1) {
    return (
      <AvisoAcceso
        mensaje="No se pudo identificar un negocio autorizado para gestionar promociones."
      />
    );
  }

  // 4. Verificar que el negocio esté activo.
  const { data: negocio, error: errorNegocio } =
    await supabase
      .from("businesses")
      .select("id")
      .eq("id", negocios[0])
      .eq("active", true)
      .maybeSingle();

  if (errorNegocio || !negocio) {
    return (
      <AvisoAcceso
        mensaje="El negocio no está disponible o no tienes autorización para acceder."
      />
    );
  }

  // 5. Validar el acceso al módulo de Promociones.
  const { data: resumen, error: errorPromociones } =
    await supabase.rpc("fp_promo_resumen", {
      p_business_id: negocio.id,
      p_expected_user_id: user.id,
    });

  if (
    errorPromociones ||
    !resumen ||
    typeof resumen !== "object" ||
    Array.isArray(resumen) ||
    resumen.ok === false ||
    !["owner", "admin"].includes(String(resumen.role))
  ) {
    return (
      <AvisoAcceso
        mensaje="No fue posible autorizar el acceso al módulo de Promociones."
      />
    );
  }

  // 6. Mostrar la interfaz del negocio autorizado.
  return (
    <PromocionesPanel businessId={negocio.id} />
  );
}
