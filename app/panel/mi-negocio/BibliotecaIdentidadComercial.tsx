"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Upload, Check, Trash2, RefreshCw, ImageOff, Images } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Kind = "logos" | "banners";
type Picture = { path: string; url: string; kind: Kind };
type Pending = { request_id: string; image_path: string };
type Props = { businessId: string; userId: string; logo: string | null; banner: string | null; onChange?: (logo: string | null, banner: string | null) => void };
const BUCKET = "business-brand-images";
const MAX = 2097152;
const FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
const kinds: Kind[] = ["logos", "banners"];
// La API permanece deshabilitada hasta la aprobación de las pruebas.
const DELETE_ENABLED: boolean = false;
async function compress(file: File, kind: Kind): Promise<Blob> {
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
      if (blob?.type === 'image/webp' && blob.size <= MAX) return blob;
    }
    throw new Error('No se pudo comprimir a 2 MB. Selecciona otra imagen.');
  } finally { bitmap.close(); }
}
export default function BibliotecaIdentidadComercial({ businessId, userId, logo, banner, onChange }: Props) {
  const [supabase] = useState(() => createClient());
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [active, setActive] = useState<Record<Kind, string | null>>({ logos: logo, banners: banner });
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const [invalid, setInvalid] = useState(false);
  const lock = useRef(false);
  const generation = useRef(0);
  const retries = useRef<Record<string,string>>({});
  async function checkUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || user?.id !== userId) throw new Error('La sesión cambió. Actualiza la página.');
  }
  async function refresh() {
    const token = ++generation.current;
    await checkUser();
    const { data: requests, error: requestError } = await supabase.rpc('consultar_eliminaciones_identidad_comercial', { p_business_id: businessId });
    if (requestError) throw new Error('No se pudieron consultar las eliminaciones pendientes.');
    const rows = (requests ?? []) as Pending[];
    const result: Picture[] = [];
    for (const kind of kinds) {
      const { data, error } = await supabase.storage.from(BUCKET).list(`${businessId}/${kind}`, { limit: 100 });
      if (error) throw new Error('No se pudo consultar la biblioteca.');
      for (const file of data ?? []) {
        if (!FILE.test(file.name)) continue;
        const path = `${businessId}/${kind}/${file.name}`;
        const { data: signed, error: signError } = await supabase.storage.from(BUCKET).createSignedUrl(path, 300);
        if (signError || !signed) throw new Error('No se pudo cargar una imagen privada.');
        result.push({ path, url: signed.signedUrl, kind });
      }
    }
    const [b,s] = await Promise.all([supabase.from('businesses').select('logo_url').eq('id',businessId).single(),supabase.from('business_brand_settings').select('banner_path').eq('business_id',businessId).maybeSingle()]);
    if (b.error || s.error) throw new Error('No se pudo consultar la identidad activa.');
    await checkUser();
    if (token !== generation.current) return;
    setPictures(result); setPending(rows); setActive({logos:b.data.logo_url ?? null,banners:s.data?.banner_path ?? null}); setReady(true);
    onChange?.(b.data.logo_url ?? null,s.data?.banner_path ?? null);
  }
  useEffect(() => {
    let live = true;
    const load = () => { if (!lock.current) refresh().catch(e => { if(live) {setReady(false);setPictures([]);setMessage(e instanceof Error ? e.message : 'Error de biblioteca.');} }); };
    load(); const timer = window.setInterval(load,240000);
    const {data:{subscription}} = supabase.auth.onAuthStateChange((event,session) => { if(event === 'SIGNED_OUT' || (session && session.user.id !== userId)) {generation.current++;setInvalid(true);setReady(false);setPictures([]);setPending([]);} });
    return () => {live=false;generation.current++;window.clearInterval(timer);subscription.unsubscribe();};
    // La identidad del negocio se fija mediante key en el componente padre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[businessId,userId,supabase]);
  async function run(action: () => Promise<void>) {
    if(lock.current || invalid || !ready) return;
    lock.current=true;setBusy(true);setMessage('');generation.current++;
    try {await checkUser();await action();await refresh();setMessage('Operación completada.');}
    catch(e){setMessage(e instanceof Error ? e.message : 'No se pudo completar la operación.');try{await refresh();}catch{setReady(false);setPictures([]);}}
    finally{lock.current=false;setBusy(false);}
  }
  function upload(file: File, kind: Kind) {void run(async()=>{
    if(pictures.filter(p=>p.kind===kind).length>=2) throw new Error('Elimina una imagen antes de cargar otra.');
    const blob=await compress(file,kind);await checkUser();
    const path=`${businessId}/${kind}/${crypto.randomUUID()}.webp`;
    const {error}=await supabase.storage.from(BUCKET).upload(path,blob,{contentType:'image/webp',upsert:false});
    if(error) throw new Error('No se pudo cargar la imagen. Revisa el límite o los permisos.');
  });}
  function select(kind:Kind,path:string|null){void run(async()=>{
    const {data,error}=await supabase.rpc('seleccionar_imagen_identidad_segura',{p_business_id:businessId,p_expected_user_id:userId,p_tipo:kind,p_ruta:path});
    if(error||data!==true)throw new Error('No se pudo cambiar la imagen activa.');
  });}
  function remove(path:string,existing?:string){if(!DELETE_ENABLED)return;if(!existing&&!window.confirm('¿Eliminar definitivamente esta imagen? Si está activa, se retirará del negocio.'))return;void run(async()=>{
    const requestId=existing??retries.current[path]??crypto.randomUUID();retries.current[path]=requestId;
    const response=await fetch('/api/mi-negocio/imagenes/eliminar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({businessId,imagePath:path,requestId})});
    const data=await response.json();if(!response.ok||data.status!=='completed')throw new Error('Eliminación no confirmada. Reintenta desde la biblioteca.');delete retries.current[path];
  });}
  const disabled=busy||!ready||invalid;
  const buttonStyle = { display:'inline-flex', alignItems:'center', justifyContent:'center', gap:7, padding:'9px 12px', borderRadius:9, border:'1px solid var(--fp-border, #475569)', background:'var(--fp-surface-alt, #1e293b)', color:'var(--fp-text, #f8fafc)', fontSize:13, fontWeight:600, cursor:'pointer' } as const;
  return <section className="fp-brand-library" style={{marginTop:24,border:'1px solid var(--fp-border, #334155)',borderRadius:16,padding:20,background:'var(--fp-field, #111827)',color:'var(--fp-text, #f8fafc)'}}>
    <style>{`
      .fp-brand-library { --fp-library-accent: #5EEAD4; --fp-library-danger: #FCA5A5; --fp-library-warning: #FCD34D; }
      .fidelizapro-panel[data-tema=claro] .fp-brand-library { --fp-library-accent: #0F766E; --fp-library-danger: #B91C1C; --fp-library-warning: #92400E; }
    `}</style>
    <h3 style={{display:'flex',alignItems:'center',gap:10,margin:'0 0 8px',fontSize:19}}><Images size={22} color="#14B8A6"/> Biblioteca de identidad comercial</h3>
    <p style={{color:'var(--fp-muted, #cbd5e1)',fontSize:13,marginBottom:24}}>Hasta 2 logos y 2 banners. Máximo 2 MB por imagen después de comprimir.</p>
    {kinds.map(kind=>{const items=pictures.filter(p=>p.kind===kind);const noun=kind==='logos'?'logo':'banner';return <div key={kind} style={{marginBottom:24}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}><h4 style={{margin:0,fontSize:16}}>{kind==='logos'?'Logos':'Banners'}</h4><span style={{color:'var(--fp-library-accent, #99f6e4)',fontSize:13}}>{ready?items.length:'—'}/2 utilizados</span></div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:12}}>
        {items.map(p=><div key={p.path} style={{border:active[kind]===p.path?'1px solid #14B8A6':'1px solid var(--fp-border, #475569)',borderRadius:12,padding:12,background:'var(--fp-surface, #0f172a)'}}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt={kind==='logos'?'Logo del negocio':'Banner del negocio'} style={{width:'100%',height:120,objectFit:'contain',borderRadius:kind==='logos'?12:8,background:'var(--fp-surface-alt, #1e293b)'}}/>
          <p style={{fontSize:13,color:active[kind]===p.path?'var(--fp-library-accent, #5eead4)':'var(--fp-muted, #cbd5e1)'}}>{active[kind]===p.path?'Imagen activa':'Disponible'}</p>
          <div style={{display:'flex',flexWrap:'wrap',gap:8}}><button style={buttonStyle} type="button" disabled={disabled||active[kind]===p.path||pending.some(r=>r.image_path===p.path)} onClick={()=>select(kind,p.path)}><Check size={15}/> Usar imagen</button><button style={{...buttonStyle,color:'var(--fp-library-danger, #fca5a5)'}} type="button" disabled={disabled||!DELETE_ENABLED} onClick={()=>remove(p.path)}><Trash2 size={15}/> Eliminar</button></div>
        </div>)}
        {ready&&Array.from({length:Math.max(0,2-items.length)},(_,i)=><label key={`empty-${i}`} style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:10,minHeight:185,border:'1px dashed #64748b',borderRadius:12,padding:12,background:'var(--fp-surface, #0f172a)',cursor:disabled?'not-allowed':'pointer'}}>
          <span style={{display:'grid',placeItems:'center',width:kind==='logos'?64:'100%',height:64,borderRadius:kind==='logos'?'50%':8,background:'var(--fp-surface-alt, #1e293b)',color:'var(--fp-muted, #94a3b8)'}}><ImagePlus size={28}/></span>
          <span style={{fontSize:13,color:'var(--fp-muted, #cbd5e1)'}}>{kind==='logos'?'Logo':'Banner'} {items.length+i+1}</span><span style={{...buttonStyle,background:'#115e59',borderColor:'#0d9488',color:'#FFFFFF'}}><Upload size={15}/> Cargar {noun}</span>
          <input aria-label={`Cargar ${noun} ${items.length+i+1}`} type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled||items.length>=2} style={{width:'100%',fontSize:11,color:'var(--fp-muted, #cbd5e1)'}} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)upload(f,kind);}} />
        </label>)}
      </div>
      <button style={{...buttonStyle,marginTop:12}} type="button" disabled={disabled||!active[kind]} onClick={()=>select(kind,null)}><ImageOff size={15}/> Dejar sin {noun}</button>
    </div>;})}
    {pending.map(p=><p key={p.request_id}>Eliminación pendiente <button style={buttonStyle} type="button" disabled={disabled||!DELETE_ENABLED} onClick={()=>remove(p.image_path,p.request_id)}>Reintentar</button></p>)}
    {!DELETE_ENABLED&&<p style={{fontSize:13,color:'var(--fp-library-warning, #fcd34d)'}}>La eliminación definitiva se habilitará después de las pruebas.</p>}
    <p role="status" style={{fontSize:13,color:'var(--fp-muted, #cbd5e1)'}}>{busy?'Procesando…':message||(!ready?'Cargando biblioteca…':'')}</p>
    <button style={buttonStyle} type="button" disabled={busy||invalid} onClick={()=>{void refresh().catch(()=>{setReady(false);setPictures([]);setMessage('No se pudo actualizar la biblioteca.');});}}><RefreshCw size={15}/> Actualizar biblioteca</button>
    
  </section>;
}
