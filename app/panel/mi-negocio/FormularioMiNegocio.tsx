"use client";

import { useState, useRef, useEffect } from "react";
import { Palette, Store, Clock, Globe, QrCode, Eye, Save } from "lucide-react";
import CartelQRComercial from "./CartelQRComercial";
import BibliotecaIdentidadComercial from "./BibliotecaIdentidadComercial";
import { createClient } from "@/lib/supabase/client";

type Business = { id: string; name: string; category_id: string | null; slug: string; logo_url: string | null; primary_color: string };
type Category = { id: string; name: string };
type Day = { open: boolean; from: string; to: string };
const days = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const links = [["google_maps_url", "Google Maps"], ["facebook_url", "Facebook"], ["instagram_url", "Instagram"], ["tiktok_url", "TikTok"], ["youtube_url", "YouTube"], ["website_url", "Sitio web"], ["google_business_url", "Google Business Profile"]] as const;
const tabs = ["Identidad comercial", "Datos comerciales", "Horarios", "Redes sociales", "Enlace y QR", "Vista previa"];
const tabIcons = [Palette, Store, Clock, Globe, QrCode, Eye];
const fieldStyle = { display: "block", width: "100%", boxSizing: "border-box" as const, padding: 12, border: "1px solid var(--fp-border, #334155)", borderRadius: 12, background: "var(--fp-field, #111827)", color: "var(--fp-text, #F8FAFC)" };
const buttonStyle = { padding: "10px 16px", borderRadius: 8, border: "1px solid var(--fp-border, #52525B)", background: "var(--fp-surface-alt, #18181B)", color: "var(--fp-text, #F8FAFC)", cursor: "pointer" };
const hex = (v: string, fallback: string) => /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;

async function compress(file: File, kind: "logos" | "banners"): Promise<Blob> {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) throw new Error('Selecciona JPG, PNG o WebP de hasta 20 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 40000000) throw new Error('La resolución de la imagen es demasiado grande.');
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, (kind === 'logos' ? 1024 : 1920) / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('No se pudo procesar la imagen.');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.9, 0.75, 0.6, 0.45, 0.3]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality));
      if (blob?.type === 'image/webp' && blob.size <= 2097152) return blob;
    }
    throw new Error('No se pudo comprimir a 2 MB. Selecciona otra imagen.');
  } finally { bitmap.close(); }
}

export default function FormularioMiNegocio({ business, categories, settings, userId }: { business: Business; categories: Category[]; settings: Record<string, unknown> | null; userId: string }) {
  const [supabase] = useState(() => createClient());
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [message, setMessage] = useState("");
  const logoInput = useRef<HTMLInputElement>(null);
  const [libraryVersion, setLibraryVersion] = useState(0);
  async function uploadQRLogo(file: File) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setMessage("");
    let uploaded = false;
    try {
      const checkUser = async () => {
        const {data:{user},error} = await supabase.auth.getUser();
        if(error || user?.id !== userId) throw new Error("La sesión cambió. Actualiza la página.");
      };
      await checkUser();
      const bucket = supabase.storage.from("business-brand-images");
      const {data:files,error:listError} = await bucket.list(`${business.id}/logos`,{limit:100});
      if(listError) throw new Error("No se pudo consultar la biblioteca.");
      if((files ?? []).filter(f=>/^[0-9a-f-]{36}\.webp$/.test(f.name)).length >= 2) throw new Error("Ya tienes dos logos. Gestiona los espacios en Identidad comercial.");
      const blob = await compress(file,"logos");
      await checkUser();
      const path = `${business.id}/logos/${crypto.randomUUID()}.webp`;
      const {error} = await bucket.upload(path,blob,{contentType:"image/webp",upsert:false});
      if(error) throw new Error("No se pudo subir el logo. Revisa los permisos o la capacidad.");
      uploaded = true;
      await checkUser();
      const result = await supabase.rpc("seleccionar_imagen_identidad_segura",{p_business_id:business.id,p_expected_user_id:userId,p_tipo:"logos",p_ruta:path});
      if(result.error || result.data !== true) throw new Error("Logo cargado en la biblioteca, pero no se pudo activar. Selecciónalo en Identidad comercial.");
      setImages(old=>({...old,logo:path}));
      setMessage("Logo guardado y activado correctamente.");
    } catch(e) {setMessage(e instanceof Error?e.message:"No se pudo cargar el logo.");}
    finally {if(uploaded)setLibraryVersion(v=>v+1);lock.current=false;setBusy(false);}
  }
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
  return <section className="fp-business-editor" style={{ border: "1px solid var(--fp-border, #334155)", borderRadius: 24, padding: "clamp(16px, 3vw, 32px)", marginTop: 24, background: "var(--fp-surface, #0F172A)", color: "var(--fp-text, #F8FAFC)" }}>
    <style>{`
      .fp-business-editor label { font-size: 14px; font-weight: 600; color: var(--fp-text, #E2E8F0); }
      .fp-business-editor input:not([type=checkbox]):not([type=color]):not([type=file]), .fp-business-editor select, .fp-business-editor textarea { margin-top: 8px; font: inherit; min-height: 44px; }
      .fp-business-editor button { font: inherit; font-weight: 600; min-height: 42px; transition: border-color .15s, background .15s; }
      .fp-business-editor button:hover:not(:disabled) { border-color: #2DD4BF !important; }
      .fp-business-editor :focus-visible { outline: 2px solid #2DD4BF; outline-offset: 3px; }
      .fp-business-editor button:disabled { opacity: .55; cursor: not-allowed; }
      .fp-business-editor input[type=checkbox] { accent-color: #14B8A6; }
      .fp-business-editor input[type=color] { width: 52px; height: 44px; padding: 3px; border: 1px solid var(--fp-border, #475569); border-radius: 10px; background: var(--fp-field, #111827); cursor: pointer; }
      .fp-business-editor .fp-tabs { display: grid; grid-template-columns: repeat(auto-fit,minmax(145px,1fr)); gap: 8px; }
      .fp-business-editor .fp-tabs button { display:flex; align-items:center; justify-content:center; gap:8px; font-size:13px; }
      .fp-business-editor .fp-colors { display:grid; grid-template-columns: repeat(auto-fit,minmax(155px,1fr)); gap:12px; }
      .fp-business-editor .fp-colors > div { background:var(--fp-surface-alt, #1E293B); padding:14px; border-radius:14px; border:1px solid var(--fp-border, #334155); }
      .fp-business-editor .fp-colors label { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .fp-business-editor h2 { font-size: 24px; font-weight: 700; margin: 0 0 8px; }
      .fp-business-editor p { line-height:1.6; }
      @media(max-width:480px){ .fp-business-editor .fp-tabs { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    `}</style>
    <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:24}}><div style={{width:48,height:48,borderRadius:14,background:"#134E4A",color:"#5EEAD4",display:"grid",placeItems:"center",flexShrink:0}}><Store size={24}/></div><div><h2>{business.name}</h2><p style={{margin:0,color:"var(--fp-muted, #94A3B8)",fontSize:14}}>Configuración de tu identidad comercial</p></div></div>
    <nav className="fp-tabs" aria-label="Configuración comercial" style={{ marginBottom: 24 }}>{tabs.map((label, i) => { const Icon = tabIcons[i]; return <button key={label} type="button" aria-pressed={tab === i} onClick={() => setTab(i)} style={{ ...buttonStyle, background: tab === i ? "#115E59" : "var(--fp-surface-alt, #1E293B)", color: tab === i ? "#FFFFFF" : "var(--fp-text, #F8FAFC)", borderColor: tab === i ? "#2DD4BF" : "var(--fp-border, #334155)" }}><Icon size={17} aria-hidden="true"/>{label}</button>; })}</nav>
    <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
    {tab === 0 && <>{field("name", "Nombre del negocio", "text", 120)}{field("slogan", "Lema", "text", 160)}<label>Categoría<select style={fieldStyle} value={form.category_id} onChange={e => change("category_id", e.target.value)}><option value="">Sin categoría</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div className="fp-colors" style={{ marginTop: 20 }}>{[["primary_color", "Color principal"], ["background_color", "Fondo"], ["text_color", "Texto"]].map(([key, label]) => <div key={key} style={{ marginBottom: 16 }}><label>{label}<input aria-label={label} type="color" value={hex(form[key], "#2563EB")} onChange={e => change(key, e.target.value)} /></label><div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:12}}>{["#111827","#2563EB","#14B8A6","#F5B942","#FFFFFF","#09090B"].map(color=><button key={color} type="button" aria-label={`${label}: ${color}`} aria-pressed={form[key].toLowerCase()===color.toLowerCase()} onClick={()=>change(key,color)} style={{background:color,width:24,height:24,minHeight:24,padding:0,borderRadius:"50%",border:form[key].toLowerCase()===color.toLowerCase()?"2px solid #2DD4BF":"1px solid #64748B"}}/>)}</div><input aria-label={`${label} HEX`} style={fieldStyle} maxLength={7} value={form[key]} onChange={e => change(key, e.target.value)} /></div>)}</div><label>Marco de tarjeta<select style={fieldStyle} value={form.card_frame} onChange={e => change("card_frame", e.target.value)}><option value="elegante">Elegante</option><option value="moderno">Moderno</option><option value="sin_marco">Sin marco</option></select></label></>}
    <div hidden={tab !== 0}><BibliotecaIdentidadComercial key={`${business.id}-${libraryVersion}`} businessId={business.id} userId={userId} logo={images.logo} banner={images.banner} onChange={(logo,banner)=>setImages(old=>old.logo===logo && old.banner===banner ? old : {logo,banner})} /></div>
    {tab === 1 && <><label>Descripción<textarea style={fieldStyle} rows={4} maxLength={2000} value={form.description} onChange={e => change("description", e.target.value)} /></label>{field("address", "Dirección", "text", 300)}{field("phone", "Teléfono", "tel", 40)}{field("whatsapp", "WhatsApp", "tel", 40)}{field("google_maps_url", "Google Maps", "url")}</>}
    {tab === 2 && days.map(day => <div key={day} style={{ padding: "12px 0", borderBottom: "1px solid var(--fp-border, #27272A)" }}><label><input type="checkbox" checked={hours[day].open} onChange={e => setHours(old => ({ ...old, [day]: { ...old[day], open: e.target.checked } }))} /> {day}</label>{hours[day].open && <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>{(["from", "to"] as const).map(k => <label key={k}>{k === "from" ? "Apertura" : "Cierre"}<input style={fieldStyle} type="time" value={hours[day][k]} onChange={e => setHours(old => ({ ...old, [day]: { ...old[day], [k]: e.target.value } }))} /></label>)}</div>}</div>)}
    {tab === 3 && links.filter(([key]) => key !== "google_maps_url").map(([key, label]) => field(key, label, "url"))}
    {tab === 4 && <><input ref={logoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void uploadQRLogo(file);}} /><CartelQRComercial businessId={business.id} name={form.name} logoUrl={preview.logo} onUploadLogo={() => {if(!lock.current)logoInput.current?.click();}} /><button type="button" style={buttonStyle} onClick={()=>setTab(0)}>Elegir logo existente en la biblioteca</button><p>El logo nuevo se guardará en la biblioteca y se activará también como logo del negocio.</p></>}
    {tab === 5 && <div style={{ background: hex(form.background_color, "#09090B"), color: hex(form.text_color, "#FFFFFF"), border: form.card_frame === "sin_marco" ? "none" : `2px solid ${hex(form.primary_color, "#2563EB")}`, borderRadius: 20, padding: 24, textAlign: "center" }}>{preview.banner && <img src={preview.banner} alt="Banner del negocio" style={{width:"100%",height:160,objectFit:"cover",borderRadius:12}} />}<div style={{ margin: preview.banner ? "-36px auto 0" : "0 auto", position:"relative", overflow:"hidden", width: 72, height: 72, borderRadius: "50%", display: "grid", placeItems: "center", background: hex(form.primary_color, "#2563EB"), color: "#fff", fontSize: 32 }}>{preview.logo ? <img src={preview.logo} alt="Logo del negocio" style={{width:"100%",height:"100%",objectFit:"cover"}} /> : form.name.slice(0, 1).toUpperCase()}</div><h2>{form.name}</h2><p>{form.slogan}</p><p>{form.description}</p><p>{form.address}</p><p>{form.phone}</p><p>Vista previa de identidad comercial. Los cambios de imágenes se guardan al seleccionarlas.</p></div>}
    </fieldset>
    <button type="button" disabled={busy} onClick={save} style={{ ...buttonStyle, marginTop: 24, background: "#0F766E", color: "#FFFFFF", borderColor:"#14B8A6", display:"inline-flex", alignItems:"center", gap:8 }}><Save size={18} aria-hidden="true"/>{busy ? "Guardando…" : "Guardar configuración"}</button><p role="status" aria-live="polite">{message}</p>
  </section>;
}
