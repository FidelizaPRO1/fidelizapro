import { createClient } from '@supabase/supabase-js';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const days = ['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const socials = [['facebook_url','Facebook'],['instagram_url','Instagram'],['tiktok_url','TikTok'],['youtube_url','YouTube'],['website_url','Sitio web'],['google_business_url','Google Business'],['google_maps_url','Cómo llegar']];
const str = (v: unknown) => typeof v === 'string' ? v : '';
const color = (v: unknown, fallback: string) => /^#[0-9a-f]{6}$/i.test(str(v)) ? str(v) : fallback;
function safeUrl(v: unknown) { try { const u = new URL(str(v)); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; } }
function record(v: unknown): Record<string, unknown> { return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {}; }
const auth = { autoRefreshToken:false, persistSession:false, detectSessionInUrl:false };

export default async function PublicBusinessPage({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!UUID.test(id)) notFound();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Servicio público no configurado');
  const client = createClient(url,key,{auth});
  const {data,error} = await client.rpc('consultar_perfil_publico_negocio',{p_business_id:id});
  if(error) throw new Error('No se pudo consultar el negocio');
  if(!data) notFound();
  const p = record(data);
  let logo = '', banner = '';
  const secret = process.env.SUPABASE_SECRET_KEY;
  if(secret) {
    const admin = createClient(url,secret,{auth});
    const {data: paths,error: imageError} = await admin.rpc('consultar_imagenes_publicas_negocio',{p_business_id:id});
    if(!imageError && paths) {
      const sign = async (v:unknown,kind:string) => {
        const path = str(v); const parts = path.split('/');
        if(parts.length!==3 || parts[0]!==id || parts[1]!==kind || !parts[2].endsWith('.webp') || !UUID.test(parts[2].slice(0,-5))) return '';
        const {data,error} = await admin.storage.from('business-brand-images').createSignedUrl(path,120);
        return error ? '' : data?.signedUrl ?? '';
      };
      [logo,banner] = await Promise.all([sign(paths.logo_path,'logos'),sign(paths.banner_path,'banners')]);
    }
  }
  const primary = color(p.primary_color,'#2563EB');
  const hours = record(p.opening_hours);
  const whatsapp = str(p.whatsapp).replace(/[\s()+-]/g,'');
  const phone = str(p.phone).replace(/[\s()-]/g,'');
  const linkStyle = {display:'inline-block',padding:'12px 18px',border:'1px solid currentColor',borderRadius:10,textDecoration:'none',color:'inherit'};
  return <main style={{minHeight:'100vh',background:color(p.background_color,'#09090B'),color:color(p.text_color,'#FFFFFF'),padding:'24px 16px',fontFamily:'system-ui,sans-serif'}}>
    <div style={{maxWidth:760,margin:'auto'}}>
      <header style={{textAlign:'center',paddingBottom:24}}><strong>Fideliza<span style={{color:'#14B8A6'}}>PRO</span></strong><p>Tu fidelidad tiene recompensa</p></header>
      <section style={{textAlign:'center',border:`1px solid ${primary}`,borderRadius:20,padding:20}}>
        {banner && <img src={banner} alt="Banner comercial" referrerPolicy="no-referrer" style={{width:'100%',height:190,objectFit:'cover',borderRadius:12}}/>}
        <div style={{width:100,height:100,margin:banner?'-45px auto 0':'0 auto',position:'relative',borderRadius:'50%',overflow:'hidden',background:primary,color:'#fff',display:'grid',placeItems:'center',fontSize:36,border:'3px solid currentColor'}}>{logo?<img src={logo} alt="Logo del negocio" referrerPolicy="no-referrer" style={{width:'100%',height:'100%',objectFit:'contain'}}/>:str(p.name).slice(0,1).toUpperCase()}</div>
        <h1>{str(p.name)}</h1><p>{str(p.category)}</p><h2>{str(p.slogan)}</h2><p style={{whiteSpace:'pre-wrap'}}>{str(p.description)}</p>
        <div style={{display:'flex',justifyContent:'center',flexWrap:'wrap',gap:10}}>{/^\d{7,15}$/.test(whatsapp)&&<a style={linkStyle} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}{/^\+?\d{5,15}$/.test(phone)&&<a style={linkStyle} href={`tel:${phone}`}>Llamar</a>}{socials.map(([k,label])=>{const href=safeUrl(p[k]);return href?<a key={k} href={href} style={linkStyle} target="_blank" rel="noopener noreferrer">{label}</a>:null;})}</div>
      </section>
      <section style={{padding:'20px 0'}}><h2>Información del negocio</h2>{str(p.address)&&<p>Dirección: {str(p.address)}</p>}{str(p.phone)&&<p>Teléfono: {str(p.phone)}</p>}<h3>Horarios</h3>{days.some(d=>Object.keys(record(hours[d])).length>0)?days.map(d=>{const h=record(hours[d]);return <div key={d} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid #71717A'}}><span style={{textTransform:'capitalize'}}>{d}</span><span>{h.open===true?`${str(h.from)} – ${str(h.to)}`:h.open===false?'Cerrado':'Sin configurar'}</span></div>;}):<p>Horarios aún no publicados.</p>}</section>
      <footer style={{textAlign:'center',padding:20}}>Powered by FidelizaPRO</footer>
    </div>
  </main>;
}
