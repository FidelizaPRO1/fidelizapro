
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function FidelizacionPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: membresias, error: membershipError } =
    await supabase
      .from("business_members")
      .select("business_id, role, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .in("role", ["owner", "admin"]);

  const negociosIds = Array.from(
    new Set(
      (membresias || []).map(
        (membresia) => membresia.business_id
      )
    )
  );

  const resultadoNegocios =
    !membershipError && negociosIds.length > 0
      ? await supabase
          .from("businesses")
          .select("id, name, active")
          .in("id", negociosIds)
          .eq("active", true)
          .order("name")
      : { data: [], error: null };

  const negocios = resultadoNegocios.data || [];

  const errorConsulta =
    Boolean(membershipError) ||
    Boolean(resultadoNegocios.error);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#111827",
        color: "#F9FAFB",
        padding: "32px 20px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "32px",
          }}
        >
          <h1 style={{ fontSize: "30px" }}>
            <span style={{ color: "#2563EB" }}>
              Fideliza
            </span>
            <span style={{ color: "#14B8A6" }}>
              PRO
            </span>
          </h1>

          <Link
            href="/panel"
            style={{ color: "#14B8A6" }}
          >
            Volver al panel
          </Link>
        </header>

        <h2 style={{ fontSize: "28px" }}>
          Configuración de fidelización
        </h2>

        <p
          style={{
            color: "#9CA3AF",
            lineHeight: "1.6",
            marginBottom: "28px",
          }}
        >
          Administra las reglas, modalidades,
          programas y recompensas de tu negocio.
        </p>

        {errorConsulta ? (
          <p role="alert" style={{ color: "#FCA5A5" }}>
            No se pudo verificar el acceso a los
            negocios. Actualiza la página.
          </p>
        ) : negocios.length === 0 ? (
          <p style={{ color: "#F5B942" }}>
            No tienes negocios activos con permisos
            de administración.
          </p>
        ) : (
          <section
            style={{
              display: "grid",
              gap: "16px",
            }}
          >
            {negocios.map((negocio) => (
              <article
                key={negocio.id}
                style={{
                  background: "#1F2937",
                  border: "1px solid #374151",
                  borderRadius: "16px",
                  padding: "24px",
                }}
              >
                <h3 style={{ fontSize: "22px" }}>
                  {negocio.name}
                </h3>

                <p style={{ color: "#14B8A6" }}>
                  Negocio activo
                </p>

                <p style={{ color: "#9CA3AF" }}>
                  Configuración reservada a
                  propietarios y administradores.
                </p>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
