// FidelizaPRO | NEG-38.4.3.2.4.3 | app/panel/page.tsx
import Link from "next/link";
import InicioEquipo from "./InicioEquipo";
import { consultarCuentaPanel } from "./AccionesCuentaPanel";
import { TextoPanel, NumeroPanel, FechaPanel } from "./TextoPanel";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Store, Users, ShoppingBag, Gift, Star, UserPlus, ScanLine } from "lucide-react";
import { consultarResumenActividadClientes } from "./clientes/ResumenActividadClientes";

type Activity = { id: string; tipo: string; fecha: string };
const activityTypes = {
  cliente: { label: "clienteRegistrado", Icon: UserPlus, color: "#60A5FA" },
  operacion: { label: "compraRegistrada", Icon: ShoppingBag, color: "#2DD4BF" },
  canje: { label: "recompensaEntregada", Icon: Gift, color: "#F5B942" },
  programa: { label: "programaPublicado", Icon: Star, color: "#A78BFA" },
};

export const dynamic = "force-dynamic";

function countValue(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function combined(a: unknown, b: unknown): number | null {
  const x = countValue(a), y = countValue(b);
  return x === null || y === null ? null : countValue(x + y);
}

// Misma fuente de actividad válida utilizada en Mis clientes, CRM y Agenda.
// No confundir una compra con los puntos que produce ni con el número de
// programas asociados. Si la consulta falla, mostrar dato no disponible.
async function consultarComprasVisitas(businessId: string): Promise<number | null> {
  const resultado = await consultarResumenActividadClientes(businessId);
  if (!resultado.success) return null;
  let total = 0;
  for (const cliente of Object.values(resultado.porCliente)) {
    const cantidad = combined(cliente.compras, cliente.visitas);
    if (cantidad === null) return null;
    const siguiente = combined(total, cantidad);
    if (siguiente === null) return null;
    total = siguiente;
  }
  return total;
}

export default async function PanelPage() {
  // Seleccion en el servidor, antes de consultar cualquier indicador comercial.
  const cuenta = await consultarCuentaPanel();
  if (!cuenta) redirect("/login");

  const completo = cuenta.negocios.length > 0 &&
    cuenta.negocios.every(n => n.modo === "propietario" || n.modo === "legado");
  if (!completo) {
    return <InicioEquipo cuentaServidor={cuenta} panelCompleto={false} />;
  }

  // Solo propietarios y administradores legados conservan el panel completo.
  // Los colaboradores administradores con permisos individuales no entran aqui.
  const ids = cuenta.negocios.map(n => n.id);
  const supabase = await createClient();
  const container = { maxWidth: 1440, width: "100%", boxSizing: "border-box" as const, margin: "0 auto", padding: "clamp(16px, 3vw, 32px)" };
  const { data: businesses, error: businessError } = await supabase.from("businesses")
    .select("id,name,logo_url,primary_color").in("id", ids).eq("active", true).order("name");
  if (businessError) throw new Error("No se pudo consultar el negocio.");
  if (!businesses?.length || businesses.length !== ids.length) {
    return <InicioEquipo cuentaServidor={cuenta} panelCompleto={false} />;
  }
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
    const [logo, banner, result, activityResult, comprasVisitas] = await Promise.all([
      signed(b.id, "logos", b.logo_url),
      signed(b.id, "banners", s?.banner_path),
      supabase.rpc("consultar_resumen_negocio_seguro", { p_business_id: b.id }),
      supabase.rpc("consultar_actividad_reciente_segura", { p_business_id: b.id }),
      consultarComprasVisitas(b.id),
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
    return { b, s, logo, banner, summary, activity, comprasVisitas };
  }));
  return <InicioEquipo cuentaServidor={cuenta} panelCompleto={true}><main style={container}>
    {cards.map(({ b, s, logo, banner, summary, activity, comprasVisitas }) => {
      const primary = hex(b.primary_color, "#2563EB");
      const background = hex(s?.background_color, "#09090B");
      const text = hex(s?.text_color, "#FFFFFF");
      const metrics = [
        { label: "clientes", Icon: Users, color: "#60A5FA", value: countValue(summary?.clientes) },
        { label: "comprasVisitas", Icon: ShoppingBag, color: "#2DD4BF", value: comprasVisitas },
        { label: "premiosEntregados", Icon: Gift, color: "#F5B942", value: combined(summary?.canjes_motor, summary?.canjes_anteriores) },
        { label: "programasActivos", Icon: Star, color: "#A78BFA", value: countValue(summary?.programas_activos) },
      ];
      return <div key={b.id} style={{ marginBottom: 24 }}><section style={{ marginBottom: 28, borderRadius: 20, overflow: "hidden", background, color: text, border: s?.card_frame === "sin_marco" ? "none" : `1px solid ${primary}66`, textAlign: "center" }}>

        {banner && (
          <div style={{
            height: "clamp(140px, 26vw, 300px)",
            overflow: "hidden",
            background,
            position: "relative",
            lineHeight: 0
          }}>
            <img
              src={banner}
              alt={b.name}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "calc(100% + 12px)",
                objectFit: "cover",
                objectPosition: "center top",
                display: "block"
              }}
            />
          </div>
        )}

        <div style={{ padding: "0 16px 24px", position: "relative", background, marginTop: banner ? -1 : 0, display: "flow-root" }}>
          <div style={{ width: 104, height: 104, borderRadius: "50%", overflow: "hidden", border: `3px solid ${primary}`, background, margin: banner ? "-52px auto 12px" : "20px auto 12px", display: "grid", placeItems: "center", position: "relative" }}>
            {logo ? <img src={logo} alt={b.name} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <Store size={36} color={primary} aria-hidden="true" />}
          </div>
          <h1 style={{ color: primary, fontSize: 28, margin: "0 0 6px", overflowWrap: "anywhere" }}>{b.name}</h1>
          {s?.slogan && <p style={{ margin: "0 0 16px", overflowWrap: "anywhere" }}>{s.slogan}</p>}
          <Link href="/panel/mi-negocio" style={{ display: "inline-block", border: `1px solid ${primary}`, borderRadius: 8, padding: "9px 20px", color: text, textDecoration: "none", marginTop: 8 }}><TextoPanel clave="miNegocio" /></Link>
        </div>
      </section>
      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 14px" }}><TextoPanel clave="resumenMiNegocio" /></h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
          {metrics.map(({ label, Icon, color, value }) => <div key={label} style={{ border: "1px solid #64748b55", borderRadius: 16, padding: "clamp(12px, 2vw, 22px)", minWidth: 0, background: `linear-gradient(135deg, ${color}18, ${color}05)`, boxShadow: "0 4px 14px #0000000D" }}>
            <div style={{ width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: 12, background: `${color}20` }}><Icon size={22} color={color} aria-hidden="true" /></div>
            <div style={{ fontSize: 14, marginTop: 12, overflowWrap: "anywhere" }}><TextoPanel clave={label} /></div>
            <div style={{ fontSize: 32, fontWeight: 700, marginTop: 4, fontVariantNumeric: "tabular-nums" }}><NumeroPanel valor={value} /></div>
          </div>)}
        </div>
        {metrics.some(m => m.value === null) && <p role="status" style={{ fontSize: 13 }}><TextoPanel clave="indicadoresNoDisponibles" /></p>}
        <p style={{ fontSize: 12, opacity: 0.8 }}><TextoPanel clave="conciliacionHistorica" /></p>
      </section>
      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 14px" }}><TextoPanel clave="accionesRapidas" /></h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
          {[
            { label: "registrarCliente", Icon: UserPlus, color: "#60A5FA", href: "/panel/clientes/registrar" },
            { label: "escanearQR", Icon: ScanLine, color: "#2DD4BF", href: "/panel/clientes/escanear-qr" },
            { label: "registrarCompra", Icon: ShoppingBag, color: "#A78BFA", href: "/panel/clientes" },
            { label: "consultarRecompensa", Icon: Gift, color: "#F5B942", href: "/panel/clientes/tarjetas" },
          ].map(({ label, Icon, color, href }) => {
            const estilo = {
              display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", gap: 8, minHeight: 112, minWidth: 0,
              padding: "14px 10px", boxSizing: "border-box",
              border: "1px solid #64748b55", borderRadius: 16,
              background: `${color}0D`, color: "inherit", font: "inherit",
              textDecoration: "none",
            } as const;

            const contenido = <>
              <div style={{ width: 42, height: 42, display: "grid", placeItems: "center", borderRadius: 12, background: `${color}20` }}><Icon size={25} color={color} aria-hidden="true" /></div>
              <span style={{ fontSize: 13, textAlign: "center", overflowWrap: "anywhere" }}><TextoPanel clave={label} /></span>
            </>;

            // Las rutas protegidas actuales exigen una membresía única.
            // No abrir acciones ambiguas para un usuario con varios negocios.
            if (ids.length !== 1) {
              return <button key={label} type="button" disabled style={{ ...estilo, cursor: "not-allowed" }}>{contenido}</button>;
            }

            // Los enlaces solo navegan. Ninguno registra compras ni canjea
            // recompensas hasta la confirmación en la pantalla autorizada.
            return <Link key={label} href={href} prefetch={false} style={{ ...estilo, cursor: "pointer" }}>{contenido}</Link>;
          })}
        </div>
        {ids.length !== 1 && <p style={{ fontSize: 12, opacity: 0.8 }}><TextoPanel clave="accesosPendientes" /></p>}
      </section>
      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 14px" }}><TextoPanel clave="actividadReciente" /></h2>
        <div style={{ border: "1px solid #64748b55", borderRadius: 16, padding: "4px 18px", background: "#64748b0A" }}>
          {activity === null ? <p role="status" style={{ fontSize: 13 }}><TextoPanel clave="errorActividad" /></p>
            : activity.length === 0 ? <p style={{ fontSize: 13 }}><TextoPanel clave="sinActividadRegistrada" /></p>
            : activity.map((item, index) => {
              const { label, Icon, color } = activityTypes[item.tipo as keyof typeof activityTypes];
              return <div key={`${item.tipo}-${item.id}`} style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 0", borderTop: index ? "1px solid #64748b33" : "none" }}>
                <div style={{ width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: 12, background: `${color}20`, flexShrink: 0 }}><Icon size={24} color={color} aria-hidden="true" /></div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}><TextoPanel clave={label} /></div>
                  <FechaPanel fecha={item.fecha} />
                </div>
              </div>;
            })}
        </div>
        <p style={{ fontSize: 12, opacity: 0.8 }}><TextoPanel clave="notaActividadReciente" /></p>
      </section></div>;
    })}
  </main></InicioEquipo>;
}
