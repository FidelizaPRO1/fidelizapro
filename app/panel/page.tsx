import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Store } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PanelPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: members, error: memberError } = await supabase.from("business_members")
    .select("business_id").eq("user_id", user.id).eq("is_active", true).in("role", ["owner", "admin"]);
  if (memberError) throw new Error("No se pudo verificar el acceso al negocio.");
  const ids = [...new Set((members ?? []).map(m => m.business_id))];
  const container = { maxWidth: 1100, margin: "0 auto", padding: "20px 16px" };
  if (!ids.length) return <main style={container}><h1>Inicio</h1><p>No tienes un negocio activo autorizado.</p></main>;
  const { data: businesses, error: businessError } = await supabase.from("businesses")
    .select("id,name,logo_url,primary_color").in("id", ids).eq("active", true).order("name");
  if (businessError) throw new Error("No se pudo consultar el negocio.");
  if (!businesses?.length) return <main style={container}><h1>Inicio</h1><p>No tienes un negocio activo autorizado.</p></main>;
  const { data: settings, error: settingsError } = await supabase.from("business_brand_settings")
    .select("business_id,slogan,banner_path,background_color,text_color,card_frame").in("business_id", businesses.map(b => b.id));
  if (settingsError) throw new Error("No se pudo consultar la identidad comercial.");
  const byId = new Map((settings ?? []).map(s => [s.business_id, s]));
  const hex = (value: string | null | undefined, fallback: string) => value && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  async function signed(id: string, kind: "logos" | "banners", path: string | null | undefined) {
    if (!path || !path.startsWith(`${id}/${kind}/`) || !/^[0-9a-f-]{36}\.webp$/i.test(path.split("/").pop() ?? "") || path.split("/").length !== 3) return null;
    const { data, error } = await supabase.storage.from("business-brand-images").createSignedUrl(path, 300);
    return error ? null : data?.signedUrl ?? null;
  }
  const cards = await Promise.all(businesses.map(async b => {
    const s = byId.get(b.id);
    const [logo, banner] = await Promise.all([signed(b.id, "logos", b.logo_url), signed(b.id, "banners", s?.banner_path)]);
    return { b, s, logo, banner };
  }));
  return <main style={container}>
    {cards.map(({ b, s, logo, banner }) => {
      const primary = hex(b.primary_color, "#2563EB");
      const background = hex(s?.background_color, "#09090B");
      const text = hex(s?.text_color, "#FFFFFF");
      return <section key={b.id} aria-label={`Identidad de ${b.name}`} style={{ marginBottom: 20, borderRadius: 16, overflow: "hidden", background, color: text, border: s?.card_frame === "sin_marco" ? "none" : `1px solid ${primary}66`, textAlign: "center" }}>
        {banner && <div style={{ height: "clamp(110px, 22vw, 210px)", overflow: "hidden" }}><img src={banner} alt={`Banner de ${b.name}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /></div>}
        <div style={{ padding: "0 16px 24px", position: "relative" }}>
          <div style={{ width: 88, height: 88, borderRadius: "50%", overflow: "hidden", border: `3px solid ${primary}`, background, margin: banner ? "-44px auto 12px" : "20px auto 12px", display: "grid", placeItems: "center", position: "relative" }}>
            {logo ? <img src={logo} alt={`Logo de ${b.name}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <Store size={36} color={primary} aria-hidden="true" />}
          </div>
          <h1 style={{ color: primary, fontSize: 24, margin: "0 0 6px", overflowWrap: "anywhere" }}>{b.name}</h1>
          {s?.slogan && <p style={{ margin: "0 0 16px", overflowWrap: "anywhere" }}>{s.slogan}</p>}
          <Link href="/panel/mi-negocio" style={{ display: "inline-block", border: `1px solid ${primary}`, borderRadius: 8, padding: "9px 20px", color: text, textDecoration: "none", marginTop: 8 }}>Mi negocio</Link>
        </div>
      </section>;
    })}
  </main>;
}
