"use client";

import { useState, useRef, useEffect } from "react";
import CartelQRComercial from "./CartelQRComercial";
import BibliotecaIdentidadComercial from "./BibliotecaIdentidadComercial";
import { createClient } from "@/lib/supabase/client";

type Business = { id: string; name: string; category_id: string | null; slug: string; logo_url: string | null; primary_color: string };
type Category = { id: string; name: string };
type Day = { open: boolean; from: string; to: string };
const days = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const links = [["google_maps_url", "Google Maps"], ["facebook_url", "Facebook"], ["instagram_url", "Instagram"], ["tiktok_url", "TikTok"], ["youtube_url", "YouTube"], ["website_url", "Sitio web"], ["google_business_url", "Google Business Profile"]] as const;
const tabs = ["Identidad comercial", "Datos comerciales", "Horarios", "Redes sociales", "Enlace y QR", "Vista previa"];
const fieldStyle = { display: "block", width: "100%", boxSizing: "border-box" as const, padding: 12, border: "1px solid #52525B", borderRadius: 8, background: "#18181B", color: "#fff" };
const buttonStyle = { padding: "10px 16px", borderRadius: 8, border: "1px solid #52525B", background: "#18181B", color: "#fff", cursor: "pointer" };
const hex = (v: string, fallback: string) => /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;

export default function FormularioMiNegocio({ business, categories, settings, userId }: { business: Business; categories: Category[]; settings: Record<string, unknown> | null; userId: string }) {
  const [supabase] = useState(() => createClient());
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [message, setMessage] = useState("");
  const initial = (key: string, fallback = "") => typeof settings?.[key] === "string" ? settings[key] as string : fallback;
  const [images, setImages] = useState({ logo: business.logo_url, banner: initial("banner_path") || null });
  const [preview, setPreview] = useState<{logo: string | null; banner: string | null}>({logo:null,banner:null});
  useEffect(() => {
    let live = true; let generation = 0; let invalid = false;
    const refresh = async () => {
      const token = ++generation;
      try {
        const {data:{user},error} = await supabase.auth.getUser();
        if (error || user?.id !== userId || invalid) throw new Error();
        const sign = async (path: string | null, kind: string) => {
          if (!path || !path.startsWith(`${business.id}/${kind}/`) || !/^[0-9a-f-]{36}\.webp$/.test(path.split('/').pop() ?? '')) return null;
          const {data,error} = await supabase.storage.from('business-brand-images').createSignedUrl(path,300);
          return error ? null : data?.signedUrl ?? null;
        };
        const [logo,banner] = await Promise.all([sign(images.logo,'logos'),sign(images.banner,'banners')]);
        if(live && !invalid && token===generation) setPreview({logo,banner});
      } catch { if(live && token===generation) setPreview({logo:null,banner:null}); }
    };
    setPreview({logo:null,banner:null}); void refresh();
    const timer = window.setInterval(()=>void refresh(),240000);
    const {data:{subscription}} = supabase.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(session && session.user.id!==userId)){invalid=true;generation++;setPreview({logo:null,banner:null});}});
    return ()=>{live=false;window.clearInterval(timer);subscription.unsubscribe();};
  },[images.logo,images.banner,business.id,userId,supabase]);
  const [form, setForm] = useState<Record<string, string>>(() => ({ name: business.name, category_id: business.category_id ?? "", primary_color: business.primary_color, background_color: initial("background_color", "#09090B"), text_color: initial("text_color", "#FFFFFF"), card_frame: initial("card_frame", "elegante"), slogan: initial("slogan"), description: initial("description"), address: initial("address"), phone: initial("phone"), whatsapp: initial("whatsapp"), ...Object.fromEntries(links.map(([key]) => [key, initial(key)])) }));
  const [hours, setHours] = useState<Record<string, Day>>(() => Object.fromEntries(days.map(day => { const raw = settings?.opening_hours as Record<string, Partial<Day>> | undefined; const d = raw?.[day]; return [day, { open: d?.open === true, from: typeof d?.from === "string" ? d.from : "09:00", to: typeof d?.to === "string" ? d.to : "18:00" }]; })));
  const change = (key: string, value: string) => setForm(old => ({ ...old, [key]: value }));
  const field = (key: string, label: string, type = "text", maxLength = 2048) => <label key={key} style={{ display: "block", marginBottom: 16 }}>{label}<input style={fieldStyle} type={type} value={form[key] ?? ""} maxLength={maxLength} disabled={busy} onChange={e => change(key, e.target.value)} /></label>;
  async function save() {
    if (lock.current) return;
    if (!form.name.trim() || form.name.trim().length > 120) { setMessage("Escribe un nombre válido."); return; }
    if (["primary_color", "background_color", "text_color"].some(k => !/^#[0-9a-f]{6}$/i.test(form[k]))) { setMessage("Revisa los colores HEX."); return; }
    if (Object.values(hours).some(d => d.open && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.from) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(d.to) || d.from >= d.to))) { setMessage("Revisa los horarios de apertura y cierre."); return; }
    for (const [key, label] of links) { if (!form[key].trim()) continue; try { const u = new URL(form[key].trim()); if (u.protocol !== "https:" || u.username || u.password) throw new Error(); } catch { setMessage(`Revisa el enlace HTTPS de ${label}.`); return; } }
    lock.current = true; setBusy(true); setMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || user?.id !== userId) throw new Error("La sesión cambió. Actualiza la página.");
      const { data, error } = await supabase.rpc("guardar_identidad_comercial_segura", { p_business_id: business.id, p_expected_user_id: userId, p_datos: { ...form, opening_hours: hours } });
      if (error || data !== true) throw new Error("No se pudo guardar la configuración. Revisa los datos o tu acceso.");
      setMessage("Configuración guardada correctamente."); setTab(5);
    } catch (e) { setMessage(e instanceof Error ? e.message : "No se pudo guardar."); } finally { lock.current = false; setBusy(false); }
  }
  return <section style={{ border: "1px solid #27272A", borderRadius: 16, padding: 20, marginTop: 24 }}>
    <h2>{business.name}</h2>
    <nav aria-label="Configuración comercial" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>{tabs.map((label, i) => <button key={label} type="button" aria-pressed={tab === i} onClick={() => setTab(i)} style={{ ...buttonStyle, background: tab === i ? "#115E59" : "#18181B" }}>{label}</button>)}</nav>
    <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
    {tab === 0 && <>{field("name", "Nombre del negocio", "text", 120)}{field("slogan", "Lema", "text", 160)}<label>Categoría<select style={fieldStyle} value={form.category_id} onChange={e => change("category_id", e.target.value)}><option value="">Sin categoría</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div style={{ marginTop: 16 }}>{[["primary_color", "Color principal"], ["background_color", "Fondo"], ["text_color", "Texto"]].map(([key, label]) => <div key={key} style={{ marginBottom: 16 }}><label>{label}<input aria-label={label} type="color" value={hex(form[key], "#2563EB")} onChange={e => change(key, e.target.value)} /></label><input aria-label={`${label} HEX`} style={fieldStyle} maxLength={7} value={form[key]} onChange={e => change(key, e.target.value)} /></div>)}</div><label>Marco de tarjeta<select style={fieldStyle} value={form.card_frame} onChange={e => change("card_frame", e.target.value)}><option value="elegante">Elegante</option><option value="moderno">Moderno</option><option value="sin_marco">Sin marco</option></select></label></>}
    <div hidden={tab !== 0}><BibliotecaIdentidadComercial key={business.id} businessId={business.id} userId={userId} logo={images.logo} banner={images.banner} onChange={(logo,banner)=>setImages(old=>old.logo===logo && old.banner===banner ? old : {logo,banner})} /></div>
    {tab === 1 && <><label>Descripción<textarea style={fieldStyle} rows={4} maxLength={2000} value={form.description} onChange={e => change("description", e.target.value)} /></label>{field("address", "Dirección", "text", 300)}{field("phone", "Teléfono", "tel", 40)}{field("whatsapp", "WhatsApp", "tel", 40)}{field("google_maps_url", "Google Maps", "url")}</>}
    {tab === 2 && days.map(day => <div key={day} style={{ padding: "12px 0", borderBottom: "1px solid #27272A" }}><label><input type="checkbox" checked={hours[day].open} onChange={e => setHours(old => ({ ...old, [day]: { ...old[day], open: e.target.checked } }))} /> {day}</label>{hours[day].open && <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>{(["from", "to"] as const).map(k => <label key={k}>{k === "from" ? "Apertura" : "Cierre"}<input style={fieldStyle} type="time" value={hours[day][k]} onChange={e => setHours(old => ({ ...old, [day]: { ...old[day], [k]: e.target.value } }))} /></label>)}</div>}</div>)}
    {tab === 3 && links.filter(([key]) => key !== "google_maps_url").map(([key, label]) => field(key, label, "url"))}
    {tab === 4 && <CartelQRComercial businessId={business.id} name={form.name} logoUrl={preview.logo} onUploadLogo={() => setTab(0)} />}
    {tab === 5 && <div style={{ background: hex(form.background_color, "#09090B"), color: hex(form.text_color, "#FFFFFF"), border: form.card_frame === "sin_marco" ? "none" : `2px solid ${hex(form.primary_color, "#2563EB")}`, borderRadius: 20, padding: 24, textAlign: "center" }}>{preview.banner && <img src={preview.banner} alt="Banner del negocio" style={{width:"100%",height:160,objectFit:"cover",borderRadius:12}} />}<div style={{ margin: preview.banner ? "-36px auto 0" : "0 auto", position:"relative", overflow:"hidden", width: 72, height: 72, borderRadius: "50%", display: "grid", placeItems: "center", background: hex(form.primary_color, "#2563EB"), color: "#fff", fontSize: 32 }}>{preview.logo ? <img src={preview.logo} alt="Logo del negocio" style={{width:"100%",height:"100%",objectFit:"cover"}} /> : form.name.slice(0, 1).toUpperCase()}</div><h2>{form.name}</h2><p>{form.slogan}</p><p>{form.description}</p><p>{form.address}</p><p>{form.phone}</p><p>Vista previa de identidad comercial. Los cambios de imágenes se guardan al seleccionarlas.</p></div>}
    </fieldset>
    <button type="button" disabled={busy} onClick={save} style={{ ...buttonStyle, marginTop: 24, background: "#115E59" }}>{busy ? "Guardando…" : "Guardar configuración"}</button><p role="status" aria-live="polite">{message}</p>
  </section>;
}
