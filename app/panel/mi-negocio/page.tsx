import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MiNegocioPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: memberships, error: membershipError } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  if (membershipError) throw new Error("No se pudo verificar el acceso al negocio.");
  const ids = [...new Set((memberships ?? []).map((m) => m.business_id))];
  if (!ids.length) redirect("/panel");

  const { data: businesses, error: businessError } = await supabase
    .from("businesses")
    .select("id,name,category_id,slug,logo_url,primary_color")
    .in("id", ids)
    .eq("active", true)
    .order("name");
  if (businessError) throw new Error("No se pudo consultar el negocio.");
  if (!businesses?.length) redirect("/panel");

  return (
    <main style={{ minHeight: "100vh", background: "#09090B", color: "#FFFFFF", padding: "24px" }}>
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <strong style={{ color: "#14B8A6" }}>FidelizaPRO</strong>
          <Link href="/panel" style={{ color: "#93C5FD" }}>Volver al panel</Link>
        </header>
        <h1 style={{ fontSize: 28, marginTop: 32 }}>Mi negocio</h1>
        <p style={{ color: "#A1A1AA" }}>Identidad comercial y personalización</p>
        {businesses.map((business) => (
          <section key={business.id} style={{ border: "1px solid #27272A", borderRadius: 16, padding: 24, marginTop: 20 }}>
            <div style={{ width: 48, height: 48, borderRadius: "50%", background: /^#[0-9a-f]{6}$/i.test(business.primary_color) ? business.primary_color : "#2563EB", display: "grid", placeItems: "center", fontWeight: 700 }}>
              {business.name.slice(0, 1).toUpperCase()}
            </div>
            <h2 style={{ fontSize: 22, marginTop: 16 }}>{business.name}</h2>
            <p style={{ color: "#A1A1AA" }}>Acceso administrativo verificado. La edición comercial se incorporará en el siguiente componente.</p>
          </section>
        ))}
      </div>
    </main>
  );
}
