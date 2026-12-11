import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Store, Users, ShoppingBag, Gift, Star, UserPlus, ScanLine } from "lucide-react";

type Activity = { id: string; tipo: string; fecha: string };
const activityTypes = {
  cliente: { label: "Cliente registrado", Icon: UserPlus, color: "#60A5FA" },
  operacion: { label: "Compra o visita registrada", Icon: ShoppingBag, color: "#2DD4BF" },
  canje: { label: "Recompensa entregada", Icon: Gift, color: "#F5B942" },
  programa: { label: "Programa publicado", Icon: Star, color: "#A78BFA" },
};

export const dynamic = "force-dynamic";

function countValue(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function combined(a: unknown, b: unknown): number | null {
  const x = countValue(a), y = countValue(b);
  return x === null || y === null ? null : countValue(x + y);
}

export default async function PanelPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: members, error: memberError } = await supabase.from("business_members")
    .select("business_id").eq("user_id", user.id).eq("is_active", true).in("role", ["owner", "admin"]);
  if (memberError) throw new Error("No se pudo verificar el acceso al negocio.");
  const ids = [...new Set((members ?? []).map(m => m.business_id))];
  const container = { maxWidth: 1440, width: "100%", boxSizing: "border-box" as const, margin: "0 auto", padding: "clamp(16px, 3vw, 32px)" };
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
    const [logo, banner, result, activityResult] = await Promise.all([
      signed(b.id, "logos", b.logo_url),
      signed(b.id, "banners", s?.banner_path),
      supabase.rpc("consultar_resumen_negocio_seguro", { p_business_id: b.id }),
      supabase.rpc("consultar_actividad_reciente_segura", { p_business_id: b.id }),
    ]);
    const summary = !result.error && result.data && typeof result.data === "object" && !Array.isArray(result.data)
      ? result.data as Record<string, unknown> : null;
    const activity = !activityResult.error && Array.isArray(activityResult.data)
      ? activityResult.data.filter((item: unknown): item is Activity => {
          if (!item || typeof item !== "object") return false;
          const a = item as Record<string, unknown>;
          return typeof a.id === "string" && typeof a.tipo === "string" &&
            Object.prototype.hasOwnProperty.call(activityTypes, a.tipo) &&
            typeof a.fecha === "string" && Number.isFinite(Date.parse(a.fecha));
        }).slice(0, 5) : null;
    return { b, s, logo, banner, summary, activity };
  }));
  return <main style={container}>
    {cards.map(({ b, s, logo, banner, summary, activity }) => {
      const primary = hex(b.primary_color, "#2563EB");
      const background = hex(s?.background_color, "#09090B");
      const text = hex(s?.text_color, "#FFFFFF");
      const metrics = [
        { label: "Clientes", Icon: Users, color: "#60A5FA", value: countValue(summary?.clientes) },
        { label: "Compras y visitas", Icon: ShoppingBag, color: "#2DD4BF", value: combined(summary?.operaciones_motor, summary?.compras_visitas_anteriores) },
        { label: "Premios entregados", Icon: Gift, color: "#F5B942", value: combined(summary?.canjes_motor, summary?.canjes_anteriores) },
        { label: "Programas activos", Icon: Star, color: "#A78BFA", value: countValue(summary?.programas_activos) },
      ];
      return <div key={b.id} style={{ marginBottom: 24 }}><section aria-label={`Identidad de ${b.name}`} style={{ marginBottom: 28, borderRadius: 20, overflow: "hidden", background, color: text, border: s?.card_frame === "sin_marco" ? "none" : `1px solid ${primary}66`, textAlign: "center" }}>
        {banner && <div style={{ height: "clamp(140px, 26vw, 300px)", overflow: "hidden" }}><img src={banner} alt={`Banner de ${b.name}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /></div>}
        <div style={{ padding: "0 16px 24px", position: "relative" }}>
          <div style={{ width: 104, height: 104, borderRadius: "50%", overflow: "hidden", border: `3px solid ${primary}`, background, margin: banner ? "-52px auto 12px" : "20px auto 12px", display: "grid", placeItems: "center", position: "relative" }}>
            {logo ? <img src={logo} alt={`Logo de ${b.name}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <Store size={36} color={primary} aria-hidden="true" />}
          </div>
          <h1 style={{ color: primary, fontSize: 28, margin: "0 0 6px", overflowWrap: "anywhere" }}>{b.name}</h1>
          {s?.slogan && <p style={{ margin: "0 0 16px", overflowWrap: "anywhere" }}>{s.slogan}</p>}
          <Link href="/panel/mi-negocio" style={{ display: "inline-block", border: `1px solid ${primary}`, borderRadius: 8, padding: "9px 20px", color: text, textDecoration: "none", marginTop: 8 }}>Mi negocio</Link>
        </div>
      </section>
      <section aria-label={`Resumen de ${b.name}`} style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 14px" }}>Resumen de mi negocio</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
          {metrics.map(({ label, Icon, color, value }) => <div key={label} style={{ border: "1px solid #64748b55", borderRadius: 16, padding: "clamp(12px, 2vw, 22px)", minWidth: 0, background: `linear-gradient(135deg, ${color}18, ${color}05)`, boxShadow: "0 4px 14px #0000000D" }}>
            <div style={{ width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: 12, background: `${color}20` }}><Icon size={22} color={color} aria-hidden="true" /></div>
            <div style={{ fontSize: 14, marginTop: 12, overflowWrap: "anywhere" }}>{label}</div>
            <div style={{ fontSize: 32, fontWeight: 700, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{value === null ? "—" : value.toLocaleString("es-CO")}</div>
          </div>)}
        </div>
        {metrics.some(m => m.value === null) && <p role="status" style={{ fontSize: 13 }}>Algunos indicadores no están disponibles. Intenta actualizar la página.</p>}
        <p style={{ fontSize: 12, opacity: 0.8 }}>Los movimientos históricos están incluidos. Los canjes anteriores están pendientes de conciliación.</p>
      </section>
      <section aria-label={`Acciones rápidas de ${b.name}`} style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 14px" }}>Acciones rápidas</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
          {[
            { label: "Registrar cliente", Icon: UserPlus, color: "#60A5FA" },
            { label: "Escanear QR", Icon: ScanLine, color: "#2DD4BF" },
            { label: "Registrar compra o visita", Icon: ShoppingBag, color: "#A78BFA" },
            { label: "Consultar recompensa", Icon: Gift, color: "#F5B942" },
          ].map(({ label, Icon, color }) => <button key={label} type="button" disabled aria-label={`${label}: conexión pendiente`} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 112, minWidth: 0, padding: "14px 10px", border: "1px solid #64748b55", borderRadius: 16, background: `${color}0D`, color: "inherit", font: "inherit", cursor: "not-allowed" }}>
            <div style={{ width: 42, height: 42, display: "grid", placeItems: "center", borderRadius: 12, background: `${color}20` }}><Icon size={25} color={color} aria-hidden="true" /></div>
            <span style={{ fontSize: 13, textAlign: "center", overflowWrap: "anywhere" }}>{label}</span>
          </button>)}
        </div>
        <p style={{ fontSize: 12, opacity: 0.8 }}>Accesos pendientes de conectar con los módulos correspondientes.</p>
      </section>
      <section aria-label={`Actividad reciente de ${b.name}`} style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 14px" }}>Actividad reciente</h2>
        <div style={{ border: "1px solid #64748b55", borderRadius: 16, padding: "4px 18px", background: "#64748b0A" }}>
          {activity === null ? <p role="status" style={{ fontSize: 13 }}>No se pudo consultar la actividad reciente. Intenta actualizar la página.</p>
            : activity.length === 0 ? <p style={{ fontSize: 13 }}>No hay actividad reciente registrada.</p>
            : activity.map((item, index) => {
              const { label, Icon, color } = activityTypes[item.tipo as keyof typeof activityTypes];
              return <div key={`${item.tipo}-${item.id}`} style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 0", borderTop: index ? "1px solid #64748b33" : "none" }}>
                <div style={{ width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: 12, background: `${color}20`, flexShrink: 0 }}><Icon size={24} color={color} aria-hidden="true" /></div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{label}</div>
                  <time dateTime={item.fecha} style={{ fontSize: 12, opacity: 0.8 }}>{new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(item.fecha))}</time>
                </div>
              </div>;
            })}
        </div>
        <p style={{ fontSize: 12, opacity: 0.8 }}>Hasta cinco movimientos recientes. Historial anterior de puntos y canjes pendiente de conciliación. Hora de Colombia.</p>
      </section></div>;
    })}
  </main>;
}
