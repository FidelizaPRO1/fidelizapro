import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormularioMiNegocio from "./FormularioMiNegocio";
import { TextoPanel } from "../TextoPanel";

export const dynamic = "force-dynamic";

export default async function MiNegocioPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: memberships, error: membershipError } =
    await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .in("role", ["owner", "admin"]);

  if (membershipError)
    throw new Error(
      "No se pudo verificar el acceso al negocio."
    );

  const ids = [
    ...new Set(
      (memberships ?? []).map((m) => m.business_id)
    )
  ];

  if (!ids.length) redirect("/panel");

  const { data: businesses, error: businessError } =
    await supabase
      .from("businesses")
      .select(
        "id,name,category_id,slug,logo_url,primary_color,country_code"
      )
      .in("id", ids)
      .eq("active", true)
      .order("name");

  if (businessError)
    throw new Error(
      "No se pudo consultar el negocio."
    );

  if (!businesses?.length) redirect("/panel");

  const [categoryResult, settingsResult] =
    await Promise.all([
      supabase
        .from("business_categories")
        .select("id,name")
        .eq("active", true)
        .order("name"),

      supabase
        .from("business_brand_settings")
        .select(
          "business_id,slogan,description,background_color,text_color,card_frame,address,city,commercial_email,phone,whatsapp,google_maps_url,opening_hours,facebook_url,instagram_url,tiktok_url,youtube_url,website_url,google_business_url,banner_path"
        )
        .in(
          "business_id",
          businesses.map((b) => b.id)
        )
    ]);

  if (categoryResult.error || settingsResult.error) {
    throw new Error(
      "No se pudo cargar la configuración comercial."
    );
  }

  const categories = categoryResult.data ?? [];

  const settingsByBusiness = new Map(
    (settingsResult.data ?? []).map(
      (s) => [s.business_id, s]
    )
  );

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "var(--fp-background, #111827)",
        color: "var(--fp-text, #F8FAFC)",
        padding: "24px"
      }}
    >
      <div
        style={{
          maxWidth: 960,
          margin: "0 auto"
        }}
      >
        <h1
          style={{
            fontSize: 28,
            marginTop: 0
          }}
        >
          <TextoPanel clave="miNegocio" />
        </h1>

        <p
          style={{
            color: "var(--fp-muted, #94A3B8)"
          }}
        >
          <TextoPanel clave="identidadPersonalizacion" />
        </p>

        {businesses.map((business) => (
          <FormularioMiNegocio
            key={business.id}
            business={business}
            categories={categories}
            settings={
              settingsByBusiness.get(business.id) ?? null
            }
            userId={user.id}
          />
        ))}
      </div>
    </main>
  );
}
