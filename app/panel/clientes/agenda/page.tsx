import { cookies } from 'next/headers';
import { normalizarIdiomaAgenda, traducirAgenda, localesAgenda, type ClaveAgenda } from './IdiomasAgenda';
import SincronizarIdioma from './SincronizarIdioma';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const RUTA = '/panel/clientes/agenda';
async function contextoAgenda() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login');
  const { data: miembros, error: acceso } = await supabase.from('business_members').select('business_id').eq('user_id', user.id).eq('is_active', true).in('role', ['owner','admin']);
  if (acceso || !miembros) redirect('/panel');
  const negocios = Array.from(new Set(miembros.map(m => m.business_id)));
  if (negocios.length !== 1) redirect('/panel');
  const businessId = negocios[0];
  const { data: negocio, error: en } = await supabase.from('businesses').select('id').eq('id',businessId).eq('active',true).maybeSingle();
  if (en || !negocio) redirect('/panel');
  const { data: capacidad, error: ec } = await supabase.rpc('agenda_consultar_capacidad',{p_business_id:businessId});
  if (ec || !capacidad) redirect('/panel');
  return {supabase,businessId,capacidad};
}
const valor = (f:FormData,k:string) => String(f.get(k) ?? '').trim();
async function guardar(f:FormData) {
  'use server';
  const {supabase,businessId,capacidad}=await contextoAgenda();
  const datos={p_business_id:businessId,p_title:valor(f,'title'),p_category_id:valor(f,'category')||null,p_notes:valor(f,'notes'),p_scheduled_date:valor(f,'date')||null,p_scheduled_time:valor(f,'time')||null,p_priority:valor(f,'priority')||'normal',p_contact_name:valor(f,'contact')||null,p_contact_phone:valor(f,'phone')||null,p_visibility:capacidad.funciones?.privacidad_configurable && valor(f,'visibility')==='team'?'team':'private'};
  const id=valor(f,'id');
  const result=id?await supabase.rpc('agenda_editar_actividad',{...datos,p_activity_id:id}):await supabase.rpc('agenda_crear_actividad',{...datos,p_request_id:valor(f,'request_id')});
  if(result.error) redirect(RUTA+'?error=guardar');
  revalidatePath(RUTA); redirect(RUTA);
}
async function estado(f:FormData){
  'use server';
  const {supabase,businessId}=await contextoAgenda();
  const action=valor(f,'action');
  if(!['complete','cancel','reopen','reactivate'].includes(action)) redirect(RUTA+'?error=estado');
  const {error}=await supabase.rpc('agenda_gestionar_estado',{p_business_id:businessId,p_activity_id:valor(f,'id'),p_action:action,p_reason:null});
  if(error) redirect(RUTA+'?error=estado'); revalidatePath(RUTA); redirect(RUTA);
}
async function eliminar(f:FormData){
  'use server';
  const {supabase,businessId,capacidad}=await contextoAgenda();
  if(valor(f,'confirm')!=='yes') redirect(RUTA+'?error=confirmar');
  const {error}=await supabase.rpc('agenda_eliminar_actividad',{p_business_id:businessId,p_activity_id:valor(f,'id'),p_definitiva:!capacidad.funciones?.papelera,p_confirmada:true});
  if(error) redirect(RUTA+'?error=eliminar'); revalidatePath(RUTA); redirect(RUTA);
}
async function avanzada(f:FormData){
  'use server';
  const {supabase,businessId,capacidad}=await contextoAgenda();
  const id=valor(f,'id'), op=valor(f,'op'), flags=capacidad.funciones;
  const base={p_business_id:businessId,p_activity_id:id};
  if(!/^[0-9a-f-]{36}$/i.test(id)) redirect(RUTA+'?error=avanzada');
  let result;
  if(op==='duplicar'&&flags?.duplicar) result=await supabase.rpc('agenda_duplicar_actividad',{...base,p_request_id:valor(f,'request_id')});
  else if(op==='recuperar'&&flags?.papelera) result=await supabase.rpc('agenda_recuperar_actividad',base);
  else if(op==='purgar'&&flags?.papelera&&valor(f,'confirm')==='yes') result=await supabase.rpc('agenda_eliminar_actividad',{...base,p_definitiva:true,p_confirmada:true});
  else if(op==='recordatorio'&&flags?.recordatorios){
    const raw=valor(f,'minutes'); const n=raw===''?null:Number(raw);
    if(n!==null&&![0,5,15,30,60,1440,2880,10080].includes(n)) redirect(RUTA+'?error=avanzada');
    result=await supabase.rpc('agenda_configurar_recordatorio',{...base,p_minutes_before:n});
  }else if(op==='recurrencia'&&flags?.recurrencias){
    const frequency=valor(f,'frequency'), interval=Number(valor(f,'interval'));
    if(!['daily','weekly','monthly','yearly'].includes(frequency)||!Number.isInteger(interval)||interval<1||interval>365) redirect(RUTA+'?error=avanzada');
    result=await supabase.rpc('agenda_configurar_recurrencia',{...base,p_frequency:frequency,p_interval:interval,p_end_date:valor(f,'end')||null});
  }else if(op==='finalizar'&&flags?.recurrencias&&valor(f,'confirm')==='yes'){
    const r=await supabase.rpc('agenda_consultar_recurrencia',base);
    if(r.error||!r.data?.recurrencia?.id||r.data.recurrencia.source_activity_id!==id) redirect(RUTA+'?error=avanzada');
    result=await supabase.rpc('agenda_finalizar_recurrencia',{p_business_id:businessId,p_recurrence_id:r.data.recurrencia.id});
  }else redirect(RUTA+'?error=avanzada');
  if(result.error) redirect(RUTA+'?error=avanzada');
  revalidatePath(RUTA); redirect(RUTA);
}
type Actividad={recurrence_id?:string|null;id:string;title:string;notes:string;status:string;priority:string;scheduled_date:string|null;scheduled_time:string|null;category_id:string|null;category_name:string|null;category_color:string|null;category_icon:string|null;contact_name:string|null;contact_phone:string|null;visibility:string};
type Categoria={id:string;name:string;color:string;icon:string};
const borde='rounded-lg border border-slate-300/60 dark:border-white/15';
const campo=borde+' w-full bg-transparent px-3 py-2 text-sm';
const boton=borde+' px-3 py-1.5 text-xs font-medium';
const fecha=(d:Date)=>`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
const color=(s:string|null)=>s && /^#[0-9a-f]{6}$/i.test(s)?s:'#2563eb';
export default async function AgendaPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const idioma=normalizarIdiomaAgenda((await cookies()).get('fp-idioma-agenda')?.value);
  const t=(clave:ClaveAgenda,n?:number)=>traducirAgenda(idioma,clave,n);
  const locale=localesAgenda[idioma];
  const extra=idioma==='EN'?['Daily tasks','High priority']:idioma==='PT'?['Tarefas do dia','Prioridade alta']:idioma==='FR'?['Tâches du jour','Priorité élevée']:idioma==='IT'?['Attività del giorno','Priorità alta']:['Tareas del día','Prioridad alta'];
  const q=await searchParams;
  const {supabase,businessId,capacidad}=await contextoAgenda();
  const hoy=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const raw=typeof q.fecha==='string'?q.fecha:hoy;
  const selected=/^\d{4}-\d{2}-\d{2}$/.test(raw)&&!isNaN(Date.parse(raw))?raw:hoy;
  const vista=q.vista==='dia'||q.vista==='todas'?q.vista:'calendario';
  const filtro=typeof q.filtro==='string'?q.filtro:'';
  const d=new Date(selected+'T00:00:00Z');
  const inicio=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1));
  const fin=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0));
  const anterior=fecha(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-1,1)));
  const siguiente=fecha(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)));
  const link=(v:string,f=selected,fi=filtro)=>RUTA+'?'+new URLSearchParams({vista:v,fecha:f,filtro:fi}).toString();
  const cat=await supabase.rpc('agenda_consultar_categorias',{p_business_id:businessId});
  const categorias:Categoria[]=cat.data?.categorias??[];
  const actividades:Actividad[]=[];
  let fallo=!!cat.error;
  // Paginar resultados autorizados, sin contar registros invisibles.
  for(let offset=0;offset<10000;offset+=200){
    const r=await supabase.rpc('agenda_consultar_actividades',{p_business_id:businessId,p_incluir_sin_fecha:true,p_limit:200,p_offset:offset});
    if(r.error){fallo=true;break;}
    actividades.push(...(r.data?.actividades??[]));
    if(!r.data?.hay_mas) break;
    if(offset===9800) fallo=true;
  }
  if(fallo)return <main className="p-5"><SincronizarIdioma/><h1>{t('titulo')}</h1><p>{t('errorCarga')}</p><a href={RUTA}>{t('reintentar')}</a></main>;
  // CRM: lectura por las mismas RPC autorizadas que utiliza su interfaz.
  type ClienteCRM={id:string;full_name:string;seguimientos_pendientes:number};
  type SeguimientoCRM={id:string;reason:string;notes:string|null;scheduled_at:string|null;status:string};
  const crmItems:Actividad[]=[];
  let crmError=false;
  const clientesCRM=new Map<string,ClienteCRM>();
  let zonaCRM='America/Bogota';
  for(let offset=0;offset<10000;offset+=100){
    const r=await supabase.rpc('crm_consultar_tablero',{p_business_id:businessId,p_desde:null,p_hasta:null,p_busqueda:null,p_filtro:'todos',p_limit:100,p_offset:offset});
    if(r.error||!Array.isArray(r.data?.clientes)){crmError=true;break;}
    zonaCRM=r.data.time_zone||zonaCRM;
    for(const c of r.data.clientes as ClienteCRM[])if(c.seguimientos_pendientes>0)clientesCRM.set(c.id,c);
    if(!r.data.has_more)break;
    if(!r.data.clientes.length||offset===9900){crmError=true;break;}
  }
  const vistosCRM=new Set<string>();
  const clientes=Array.from(clientesCRM.values());
  for(let i=0;i<clientes.length;i+=8){
    await Promise.all(clientes.slice(i,i+8).map(async c=>{
      for(let offset=0;offset<10000;offset+=50){
        const r=await supabase.rpc('crm_consultar_seguimientos',{p_business_id:businessId,p_customer_id:c.id,p_status:'pending',p_limit:50,p_offset:offset});
        if(r.error||!Array.isArray(r.data?.items)){crmError=true;break;}
        for(const item of r.data.items as SeguimientoCRM[]){
          if(item.status!=='pending'||vistosCRM.has(item.id))continue;
          vistosCRM.add(item.id);
          const instante=item.scheduled_at?new Date(item.scheduled_at):null;
          const valido=instante&&!isNaN(instante.getTime());
          const fechaCRM=valido?new Intl.DateTimeFormat('sv-SE',{timeZone:zonaCRM,year:'numeric',month:'2-digit',day:'2-digit'}).format(instante):null;
          const horaCRM=valido?new Intl.DateTimeFormat('en-GB',{timeZone:zonaCRM,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(instante):null;
          crmItems.push({id:'crm:'+item.id,title:item.reason,notes:item.notes??'',status:'pending',priority:'normal',scheduled_date:fechaCRM,scheduled_time:horaCRM,category_id:'crm',category_name:t('crm'),category_color:'#14B8A6',category_icon:null,contact_name:c.full_name,contact_phone:null,visibility:'private'});
        }
        if(!(r.data.has_more??(offset+r.data.items.length<Number(r.data.total))))break;
        if(!r.data.items.length||offset===9950){crmError=true;break;}
      }
    }));
  }
  actividades.push(...crmItems);
  actividades.sort((a,b)=>(a.scheduled_date??'9999').localeCompare(b.scheduled_date??'9999')||(a.scheduled_time??'99').localeCompare(b.scheduled_time??'99')||a.id.localeCompare(b.id));
  const delDia=actividades.filter(a=>a.scheduled_date===hoy&&a.status!=='cancelled');
  const pendientes=actividades.filter(a=>a.status==='pending');
  const completadas=delDia.filter(a=>a.status==='completed').length;
  const productividad=delDia.length?Math.round(completadas/delDia.length*100):0;
  const indicadores=[[extra[0],delDia.length,'bg-blue-600'],[t('pendientes'),pendientes.length,'bg-amber-500'],[extra[1],pendientes.filter(a=>a.priority==='high').length,'bg-red-600'],[t('completadas'),completadas,'bg-green-600']] as const;
  const filtradas=actividades.filter(a=>(!filtro||a.status===filtro||a.category_id===filtro)&&(vista==='todas'||(vista==='dia'?a.scheduled_date===selected:!!a.scheduled_date&&a.scheduled_date>=fecha(inicio)&&a.scheduled_date<=fecha(fin))));
  const flags=capacidad.funciones;
  const trashOffset=typeof q.papelera==='string'&&/^\d+$/.test(q.papelera)?Math.min(Number(q.papelera),1000000):0;
  const trash=flags?.papelera&&q.papelera!==undefined?await supabase.rpc('agenda_consultar_papelera',{p_business_id:businessId,p_limit:50,p_offset:trashOffset}):null;
  const opcionesAvanzadas=(a:Actividad)=><div className="mt-2 space-y-2">
    {flags?.duplicar&&<form action={avanzada}><input type="hidden" name="id" value={a.id}/><input type="hidden" name="request_id" value={crypto.randomUUID()}/><button className={boton} name="op" value="duplicar">{t('duplicar')}</button></form>}
    {flags?.recordatorios&&a.status==='pending'&&a.scheduled_date&&a.scheduled_time&&<details><summary className="text-xs cursor-pointer">{t('recordatorio')}</summary><form action={avanzada} className="space-y-2 mt-2"><input type="hidden" name="id" value={a.id}/><select name="minutes" className={campo} defaultValue="15">{[['',t('desactivar')],['0',t('aLaHora')],['5',t('minutosAntes',5)],['15',t('minutosAntes',15)],['30',t('minutosAntes',30)],['60',t('horaAntes')],['1440',t('diaAntes')],['2880',t('diasAntes',2)],['10080',t('diasAntes',7)]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button className={boton} name="op" value="recordatorio">{t('guardarRecordatorio')}</button><p className="text-xs opacity-70">{t('avisoRecordatorio')}</p></form></details>}
    {flags?.recurrencias&&a.status==='pending'&&a.scheduled_date&&<details><summary className="text-xs cursor-pointer">{t('repeticion')}</summary><form action={avanzada} className="space-y-2 mt-2"><input type="hidden" name="id" value={a.id}/><select name="frequency" className={campo}><option value="daily">{t('diaria')}</option><option value="weekly">{t('semanal')}</option><option value="monthly">{t('mensual')}</option><option value="yearly">{t('anual')}</option></select><label className="text-xs">{t('intervalo')}<input name="interval" type="number" min={1} max={365} defaultValue={1} required className={campo}/></label><label className="text-xs">{t('fechaFinal')}<input name="end" type="date" className={campo}/></label><button className={boton} name="op" value="recurrencia">{t('guardarRepeticion')}</button><p className="text-xs opacity-70">{t('avisoRecurrencia')}</p></form></details>}
    {flags?.recurrencias&&a.recurrence_id&&<form action={avanzada} className="space-y-1"><input type="hidden" name="id" value={a.id}/><label className="text-xs flex gap-2"><input type="checkbox" name="confirm" value="yes" required/>{t('confirmarSerie')}</label><button className={boton} name="op" value="finalizar">{t('finalizar')}</button></form>}
  </div>;
  const espacios=(inicio.getUTCDay()+6)%7;
  const formulario=(a?:Actividad)=><form action={guardar} className="grid gap-3 sm:grid-cols-2 mt-3">
    <input type="hidden" name="id" value={a?.id??''}/><input type="hidden" name="request_id" value={crypto.randomUUID()}/>
    <label className="sm:col-span-2 text-xs">{t('nombre')}<input className={campo} name="title" required maxLength={capacidad.max_caracteres_titulo} defaultValue={a?.title}/></label>
    <label className="text-xs">{t('categoria')}<select className={campo} name="category" defaultValue={a?.category_id??''}><option value="">{t('sinCategoria')}</option>{categorias.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label className="text-xs">{t('prioridad')}<select className={campo} name="priority" defaultValue={a?.priority??'normal'}><option value="low">{t('baja')}</option><option value="normal">{t('normal')}</option><option value="high">{t('alta')}</option></select></label>
    <label className="text-xs">{t('fecha')}<input className={campo} type="date" name="date" defaultValue={a?a.scheduled_date??'':selected}/></label>
    <label className="text-xs">{t('hora')}<input className={campo} type="time" name="time" defaultValue={a?.scheduled_time?.slice(0,5)??''}/></label>
    <label className="text-xs">{t('contacto')}<input className={campo} name="contact" maxLength={150} defaultValue={a?.contact_name??''}/></label>
    <label className="text-xs">{t('telefono')}<input className={campo} name="phone" type="tel" placeholder="+57" defaultValue={a?.contact_phone??''}/></label>
    {capacidad.funciones?.privacidad_configurable&&<label className="text-xs">{t('visibilidad')}<select className={campo} name="visibility" defaultValue={a?.visibility??'private'}><option value="private">{t('privada')}</option><option value="team">{t('equipo')}</option></select></label>}
    <label className="sm:col-span-2 text-xs">{t('notas')}<textarea className={campo} name="notes" rows={3} maxLength={capacidad.max_caracteres_notas} defaultValue={a?.notes??''}/></label>
    <button disabled={!a&&!capacidad.puede_crear_actividad} className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm disabled:opacity-50">{a?t('cambios'):t('guardar')}</button>
  </form>;
  return <main className="mx-auto max-w-3xl p-3 sm:p-5 space-y-3"><SincronizarIdioma/>
    <a href="/panel" className="text-xs text-blue-500">← {t('inicio')}</a>
    <div className="flex items-start justify-between gap-2"><div><h1 className="text-lg font-bold">{t('titulo')}</h1><p className="text-xs opacity-70">{t('subtitulo')}</p></div><a href="#nueva" className="rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-3 py-1.5 text-xs whitespace-nowrap">+ {t('nueva')}</a></div>
    {crmError&&<p role="alert" className="text-xs text-amber-600">{t('errorCRM')}</p>}
    {q.error&&<p role="alert" className="rounded-lg border border-red-500 p-2 text-sm text-red-500">{t('errorOperacion')}</p>}
    <div className="grid grid-cols-2 gap-2">{indicadores.map(([label,n,c])=><div key={label} className={c+' rounded-lg p-3 text-white'}><div className="text-xl font-bold">{n}</div><div className="text-xs mt-1">{label}</div></div>)}</div>
    <div><div className="flex justify-between text-xs mb-1"><span>{t('productividad')}</span><span>{productividad}%</span></div><div className="h-2 rounded-full bg-slate-500/15 overflow-hidden"><div className="h-full bg-green-600" style={{width:productividad+'%'}}/></div></div>
    <nav className="flex gap-1 text-xs">{[['dia',t('miDia')],['calendario',t('calendario')],['todas',t('todas')]].map(([v,l])=><a key={v} href={link(v)} className={'rounded-full px-3 py-2 '+(vista===v?'bg-slate-500/15 font-semibold':'opacity-70')}>{l}</a>)}</nav>
    <form className="flex gap-2 items-center" method="get"><input type="hidden" name="vista" value={vista}/><input type="hidden" name="filtro" value={filtro}/><input aria-label={t('fecha')} type="date" name="fecha" defaultValue={selected} className={campo}/><button className={boton}>{t('ir')}</button><a className={boton} href={link(vista,hoy)}>{t('hoy')}</a></form>
    <form method="get" className="flex gap-2"><input type="hidden" name="vista" value={vista}/><input type="hidden" name="fecha" value={selected}/><select aria-label={t('filtro')} className={campo} name="filtro" defaultValue={filtro}><option value="">{t('todasActividades')}</option><option value="pending">{t('pendientes')}</option><option value="completed">{t('completadas')}</option><option value="cancelled">{t('canceladas')}</option>{categorias.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}<option value="crm">{t('crm')}</option></select><button className={boton}>{t('filtrar')}</button></form>
    {vista==='calendario'&&<section className="space-y-1"><div className="flex justify-between items-center text-xs"><a className={boton} href={link(vista,anterior)}>‹</a><span className="capitalize">{new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(d)}</span><a className={boton} href={link(vista,siguiente)}>›</a></div><div className="grid grid-cols-7 gap-1 text-center">{Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(locale,{weekday:'narrow',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+i)))).map((x,i)=><span key={i} className="text-xs opacity-60">{x}</span>)}{Array.from({length:espacios},(_,i)=><span key={'e'+i}/>)}{Array.from({length:fin.getUTCDate()},(_,i)=>{const f=fecha(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),i+1)));const items=filtradas.filter(a=>a.scheduled_date===f);return <a key={f} href={link(vista,f)} aria-label={`${f}: ${items.length} ${t('actividades')}`} className={borde+' min-h-9 flex flex-col items-center justify-center text-xs '+(f===selected?'bg-blue-600 text-white':'')}><span>{i+1}</span><span className="flex gap-0.5">{items.slice(0,5).map(a=><span key={a.id} className="w-1 h-1 rounded-full" style={{backgroundColor:color(a.category_color)}}/>)}</span></a>;})}</div></section>}
    <section className="border-t border-slate-500/25 pt-3 space-y-2"><h2 className="text-sm font-semibold">{vista==='calendario'?t('mes'):vista==='dia'?t('dia'):t('todasActividades')}</h2>
    {!filtradas.length&&<p className={borde+' p-3 text-xs opacity-70'}>{t('vacio')}</p>}
    {filtradas.map(a=>a.id.startsWith('crm:')?<article key={a.id} className={borde+' p-2.5 border-teal-500/60'}><div className="flex items-center gap-2"><span className="rounded-lg bg-teal-600 text-white p-2 text-xs">CRM</span><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold break-words">{a.title}</h3><p className="text-xs opacity-70">{a.contact_name} · {a.scheduled_date??t('sinFecha')} {a.scheduled_time}</p></div><a href="/panel/clientes/crm" className="text-xs text-teal-500">{t('gestionarCRM')} →</a></div>{a.notes&&<p className="mt-2 text-xs whitespace-pre-wrap">{a.notes}</p>}</article>:<article key={a.id} className={borde+' p-2.5'}><div className="flex items-center gap-2"><form action={estado}><input type="hidden" name="id" value={a.id}/><button name="action" value={a.status==='pending'?'complete':a.status==='completed'?'reopen':'reactivate'} aria-label={a.status==='pending'?t('completar'):t('reabrir')} className="w-5 h-5 rounded-full border border-slate-500 text-xs">{a.status==='completed'?'✓':a.status==='cancelled'?'×':''}</button></form><span className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs shrink-0" style={{backgroundColor:color(a.category_color)}}>{a.category_name?.slice(0,1).toUpperCase()??'•'}</span><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold break-words">{a.title}</h3><p className="text-xs opacity-70">{a.category_name??t('sinCategoria')} · {a.scheduled_date??t('sinFecha')} {a.scheduled_time?.slice(0,5)}</p></div>{a.priority==='high'&&<span className="rounded-full bg-red-500/15 text-red-500 text-xs px-2">{t('alta')}</span>}</div><details className="mt-1"><summary className="cursor-pointer text-right text-xs opacity-70">⋮ {t('opciones')}</summary>{a.notes&&<p className="text-xs whitespace-pre-wrap">{a.notes}</p>}{a.contact_name&&<p className="text-xs">{a.contact_name} {a.contact_phone}</p>}<details className="mt-2"><summary className="text-xs cursor-pointer">{t('editar')}</summary>{formulario(a)}</details>{a.status==='pending'&&<form action={estado} className="mt-2"><input type="hidden" name="id" value={a.id}/><button className={boton} name="action" value="cancel">{t('cancelar')}</button></form>}{opcionesAvanzadas(a)}<form action={eliminar} className="mt-3 space-y-2"><input type="hidden" name="id" value={a.id}/><label className="flex gap-2 text-xs"><input type="checkbox" name="confirm" value="yes" required/>{capacidad.funciones?.papelera?t('confirmarPapelera'):t('confirmarEliminar')}</label><button className="text-xs text-red-500">{t('eliminar')}</button></form></details></article>)}
    </section>
    <a href="/panel/clientes/crm" className="block rounded-lg border border-teal-500/50 p-3 text-sm text-teal-500 font-medium">{t('crm')} →</a>
    <details id="nueva" open={true} className={borde+' p-3'}><summary className="font-semibold text-sm cursor-pointer">{t('nueva')}</summary>{formulario()}</details>
    {flags?.papelera&&<section className={borde+' p-3 space-y-2'}><a className="text-sm font-semibold" href={RUTA+'?papelera=0'}>{t('papelera')}</a>{trash&&<><a className="block text-xs text-blue-500" href={RUTA}>{t('cerrarPapelera')}</a>{trash.error?<p role="alert" className="text-xs text-red-500">{t('errorPapelera')}</p>:<>{(trash.data?.actividades??[]).map((a:Actividad&{purge_at:string})=><article key={a.id} className={borde+' p-2 space-y-2'}><p className="text-sm font-semibold">{a.title}</p><p className="text-xs">{t('eliminacionPrevista')}: {a.purge_at}</p><form action={avanzada}><input type="hidden" name="id" value={a.id}/><button name="op" value="recuperar" className={boton}>{t('recuperar')}</button></form><form action={avanzada} className="space-y-1"><input type="hidden" name="id" value={a.id}/><label className="text-xs flex gap-2"><input type="checkbox" name="confirm" value="yes" required/>{t('confirmarPurgar')}</label><button name="op" value="purgar" className="text-xs text-red-500">{t('purgar')}</button></form></article>)}{!trash.data?.actividades?.length&&<p className="text-xs">{t('papeleraVacia')}</p>}<div className="flex gap-3">{trashOffset>0&&<a className={boton} href={RUTA+'?papelera='+Math.max(0,trashOffset-50)}>{t('anterior')}</a>}{trash.data?.hay_mas&&<a className={boton} href={RUTA+'?papelera='+(trashOffset+50)}>{t('siguiente')}</a>}</div></>}</>}</section>}
    <p className="text-xs opacity-70">{capacidad.plan==='annual'?t('planAnual'):t('planMensual')} · {capacidad.actividades_pendientes}/{capacidad.max_actividades_pendientes} {t('pendientesNegocio')}</p>
  </main>;
}
