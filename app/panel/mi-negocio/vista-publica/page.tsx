import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TextoPanel } from "../../TextoPanel";

export const dynamic = "force-dynamic";

const vistaPublica = (id: string) =>
  "/negocio/" +
  encodeURIComponent(id) +
  "?vista=publica";

export default async function VistaPublicaPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const {
    data: membresias,
    error: membershipError
  } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  if (membershipError) {
    throw new Error(
      "No se pudo verificar el acceso al negocio."
    );
  }

  const ids = [
    ...new Set(
      (membresias ?? []).map(
        m => m.business_id
      )
    )
  ];

  if (!ids.length) {
    redirect("/panel");
  }

  const {
    data: negocios,
    error
  } = await supabase
    .from("businesses")
    .select("id,name")
    .in("id", ids)
    .eq("active", true)
    .order("name");

  if (error) {
    throw new Error(
      "No se pudo consultar el negocio."
    );
  }

  if (!negocios?.length) {
    redirect("/panel");
  }

  if (negocios.length === 1) {
    redirect(
      vistaPublica(negocios[0].id)
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "clamp(12px, 3vw, 24px)",
        background:
          "var(--fp-background, #111827)",
        color:
          "var(--fp-text, #F8FAFC)"
      }}
    >
      <div
        style={{
          maxWidth: 680,
          margin: "0 auto",
          display: "grid",
          gap: 12
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 26
          }}
        >
          <TextoPanel clave="vistaPublica" />
        </h1>

        {negocios.map(negocio => (
          <a
            key={negocio.id}
            href={vistaPublica(negocio.id)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              minHeight: 56,
              padding: 16,
              borderRadius: 12,
              border:
                "1px solid var(--fp-border, #334155)",
              background:
                "var(--fp-surface, #1E293B)",
              color:
                "var(--fp-text, #F8FAFC)",
              textDecoration: "none",
              fontWeight: 600,
              overflowWrap: "anywhere"
            }}
          >
            <span>{negocio.name}</span>

            <span aria-hidden="true">›</span>
          </a>
        ))}
      </div>
    </main>
  );
}
