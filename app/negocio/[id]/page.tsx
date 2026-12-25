// FidelizaPRO | NEG-25.2.5.4.2.3
// app/negocio/[id]/page.tsx
// QR comercial permanente: autorregistro por defecto. Presentación comercial con ?vista=publica.
import { createClient } from '@supabase/supabase-js';
import { notFound, redirect } from 'next/navigation';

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

function whatsappComercial(value:unknown):string|null{
  if(typeof value!=="string")return null;
  let numero=value.trim();
  if(!numero||numero.length>500)return null;

  // Acepta numeros comerciales y enlaces directos de WhatsApp.
  if(/^(?:https:\/\/)?(?:wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(numero)){
    try{
      const u=new URL(numero.toLowerCase().startsWith("https://")?numero:"https://"+numero);
      if(u.protocol!=="https:"||u.username||u.password||u.port)return null;
      if(u.hostname==="wa.me"){
        if(!/^\/[1-9][0-9]{6,14}\/?$/.test(u.pathname))return null;
        numero=u.pathname.slice(1).replace(/\/$/,"");
      }else if((u.hostname==="api.whatsapp.com"||u.hostname==="web.whatsapp.com")&&u.pathname.replace(/\/$/,"")==="/send"){
        if(u.searchParams.getAll("phone").length!==1)return null;
        numero=u.searchParams.get("phone")??"";
      }else return null;
    }catch{return null;}
  }

  // Nunca se toma un telefono del cliente ni se inventa un prefijo.
  if(!/^\+?[0-9\s().-]+$/.test(numero))return null;
  let n=numero.replace(/[\s().-]/g,"");
  if(n.startsWith("+"))n=n.slice(1);
  else if(n.startsWith("00"))n=n.slice(2);
  return /^[1-9][0-9]{6,14}$/.test(n)?n:null;
}
// Únicamente campos comerciales explícitamente publicados por la RPC.
const publicText=(v:unknown,max:number)=>{const t=str(v).trim();return t.length<=max?t:"";};
const validHour=(v:unknown):v is string=>typeof v==="string"&&/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);

export default async function PublicBusinessPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const {id:rawId} = await params;
  const id = str(rawId).toLowerCase();
  if (!UUID.test(id)) notFound();
  const query = await searchParams;
  const ref = typeof query.ref === 'string' ? query.ref.toLowerCase() : '';
  const base = '/negocio/'+encodeURIComponent(id);
  const registro = base+'/registro'+(UUID.test(ref)?'?ref='+encodeURIComponent(ref):'');
  // No hay que reimprimir: la URL que ya contiene el QR no cambia.
  // El formulario de destino verifica el negocio activo y la membresía.
  // Solo una solicitud explícita abre la presentación comercial.
  if (query.vista !== 'publica') redirect(registro);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Servicio público no configurado');
  const client = createClient(url,key,{auth});
  const {data,error} = await client.rpc('consultar_perfil_publico_negocio',{p_business_id:id});
  if(error) throw new Error('No se pudo consultar el negocio');
  if(!data) notFound();
  const p = record(data);
  if(p.id!==id||!str(p.name).trim()) notFound();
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
  const whatsapp = whatsappComercial(p.whatsapp);
  const phoneText = publicText(p.phone,40);
  const phone = phoneText.replace(/[\s().-]/g,'');
  const validPhone = /^\+?[0-9]{5,15}$/.test(phone);
  const email = publicText(p.commercial_email,254);
  const validEmail = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email);
  const mailto = validEmail ? 'mailto:'+encodeURIComponent(email).replace(/%40/g,'@') : '';
  const address = [publicText(p.address,300),publicText(p.city,120)].filter(Boolean).join(', ');
  const publishedHours = days.flatMap(d=>{
    const h=record(hours[d]);
    if(h.open===false)return [{day:d,value:'Cerrado'}];
    if(h.open===true&&validHour(h.from)&&validHour(h.to))return [{day:d,value:h.from+' – '+h.to}];
    return [];
  });
  const linkStyle = {display:'inline-block',padding:'12px 18px',border:'1px solid currentColor',borderRadius:10,textDecoration:'none',color:'inherit'};
  return <main style={{minHeight:'100vh',background:color(p.background_color,'#09090B'),color:color(p.text_color,'#FFFFFF'),padding:'24px 16px',fontFamily:'system-ui,sans-serif'}}>
    <div style={{maxWidth:760,margin:'auto'}}>
      <header style={{textAlign:'center',paddingBottom:24}}><strong>Fideliza<span style={{color:'#14B8A6'}}>PRO</span></strong><p>Tu fidelidad tiene recompensa</p></header>
      <section style={{textAlign:'center',border:`1px solid ${primary}`,borderRadius:20,padding:20}}>
        {banner && <img src={banner} alt="Banner comercial" referrerPolicy="no-referrer" style={{width:'100%',height:190,objectFit:'cover',borderRadius:12}}/>}
        <div style={{width:100,height:100,margin:banner?'-45px auto 0':'0 auto',position:'relative',borderRadius:'50%',overflow:'hidden',background:primary,color:'#fff',display:'grid',placeItems:'center',fontSize:36,border:'3px solid currentColor'}}>{logo?<img src={logo} alt="Logo del negocio" referrerPolicy="no-referrer" style={{width:'100%',height:'100%',objectFit:'contain'}}/>:str(p.name).slice(0,1).toUpperCase()}</div>
        <h1>{str(p.name)}</h1><p>{str(p.category)}</p><h2>{str(p.slogan)}</h2><p style={{whiteSpace:'pre-wrap'}}>{str(p.description)}</p>
        <div style={{display:'flex',justifyContent:'center',flexWrap:'wrap',gap:10}}>
          {whatsapp&&<a style={linkStyle} href={'https://wa.me/'+whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          {validPhone&&<a style={linkStyle} href={'tel:'+phone}>Llamar</a>}
          {validEmail&&<a style={linkStyle} href={mailto}>Correo comercial</a>}
          {socials.map(([k,label])=>{const href=safeUrl(p[k]);return href?<a key={k} href={href} style={linkStyle} target="_blank" rel="noopener noreferrer">{label}</a>:null;})}
        </div>
      </section>
      <section aria-labelledby="fp-tarjeta-publica" style={{marginTop:18,border:`1px solid ${primary}`,borderRadius:18,padding:20,textAlign:'center'}}>
        <h2 id="fp-tarjeta-publica" style={{margin:'0 0 8px',fontSize:23}}>Tu tarjeta de fidelización</h2>
        <p style={{margin:'0 0 18px',lineHeight:1.5}}>Regístrate y descubre los beneficios, recompensas y sorpresas que el negocio tiene disponibles para ti.</p>
        <div style={{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:10}}>
          <a href={registro} style={{...linkStyle,background:'#0f766e',borderColor:'#0f766e',color:'#fff',fontWeight:700,minWidth:180}}>Solicitar mi tarjeta</a>
          <a href={base+'/cliente'} style={{...linkStyle,fontWeight:650,minWidth:180}}>Ya tengo mi tarjeta</a>
        </div>
      </section>
      <section style={{padding:'20px 0',overflowWrap:'anywhere'}}>
        <h2>Información del negocio</h2>
        {address&&<p>Dirección: {address}</p>}
        {validPhone&&<p>Teléfono: <a style={{color:'inherit'}} href={'tel:'+phone}>{phoneText}</a></p>}
        {validEmail&&<p>Correo comercial: <a style={{color:'inherit'}} href={mailto}>{email}</a></p>}
        <h3>Horarios</h3>
        {publishedHours.length>0?publishedHours.map(h=><div key={h.day} style={{display:'flex',justifyContent:'space-between',gap:10,padding:'8px 0',borderBottom:'1px solid #71717A'}}><span style={{textTransform:'capitalize'}}>{h.day}</span><span>{h.value}</span></div>):<p>Horarios aún no publicados.</p>}
      </section>
      <footer style={{textAlign:'center',padding:20}}>Powered by FidelizaPRO</footer>
    </div>
  </main>;
}
