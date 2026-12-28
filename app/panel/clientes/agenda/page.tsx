import { cookies } from 'next/headers';
import { normalizarIdiomaAgenda, traducirAgenda, localesAgenda, type ClaveAgenda } from './IdiomasAgenda';
import SincronizarIdioma from './SincronizarIdioma';
import SelectorRecordatorio from './SelectorRecordatorio';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { resolverContextoOperativo, permisoOperativo } from '@/lib/contexto-operativo';
import {
  consultarResumenActividadClientes,
  type ResumenActividadCliente
} from '../ResumenActividadClientes';

const ESTILOS_AGENDA = `
.fp-agenda {max-width: 768px; margin: 0 auto; padding: 16px; color: inherit; font-size:14px; line-height:1.45; box-sizing:border-box;}
.fp-agenda *, .fp-agenda *::before, .fp-agenda *::after {box-sizing:border-box;}
.fp-agenda h1,.fp-agenda h2,.fp-agenda h3,.fp-agenda p {margin:0;}
.fp-agenda a {color:inherit;text-decoration:none;}
.fp-agenda button,.fp-agenda input,.fp-agenda select,.fp-agenda textarea {font:inherit;color:inherit;}
.fp-agenda button,.fp-agenda summary {cursor:pointer;}
.fp-agenda button:disabled {opacity:.5;cursor:not-allowed;}
.fp-agenda input:not([type=hidden]):not([type=checkbox]),.fp-agenda select,.fp-agenda textarea {display:block;min-width:0;max-width:100%;background:transparent;border:1px solid currentColor;border-color:rgba(128,128,128,.4);border-radius:8px;padding:8px;}
.fp-agenda select option {background:Canvas;color:CanvasText;}
.fp-agenda button {background:transparent;border:1px solid rgba(128,128,128,.4);border-radius:8px;padding:6px 12px;}
.fp-agenda :focus-visible {outline:2px solid #2563eb;outline-offset:2px;}
.fp-agenda [class~="grid"]{display:grid;}
.fp-agenda [class~="grid-cols-2"]{grid-template-columns:repeat(2,minmax(0,1fr));}
.fp-agenda [class~="grid-cols-7"]{grid-template-columns:repeat(7,minmax(0,1fr));}
.fp-agenda [class~="flex"]{display:flex;}
.fp-agenda [class~="flex-col"]{flex-direction:column;}
.fp-agenda [class~="flex-1"]{flex:1;}
.fp-agenda [class~="items-center"]{align-items:center;}
.fp-agenda [class~="items-start"]{align-items:flex-start;}
.fp-agenda [class~="justify-between"]{justify-content:space-between;}
.fp-agenda [class~="justify-center"]{justify-content:center;}
.fp-agenda [class~="block"]{display:block;}
.fp-agenda [class~="min-w-0"]{min-width:0;}
.fp-agenda [class~="shrink-0"]{flex-shrink:0;}
.fp-agenda [class~="w-full"]{width:100%;}
.fp-agenda [class~="h-full"]{height:100%;}
.fp-agenda [class~="overflow-hidden"]{overflow:hidden;}
.fp-agenda [class~="whitespace-nowrap"]{white-space:nowrap;}
.fp-agenda [class~="whitespace-pre-wrap"]{white-space:pre-wrap;}
.fp-agenda [class~="break-words"]{overflow-wrap:anywhere;}
.fp-agenda [class~="text-center"]{text-align:center;}
.fp-agenda [class~="text-right"]{text-align:right;}
.fp-agenda [class~="capitalize"]{text-transform:capitalize;}
.fp-agenda [class~="font-bold"]{font-weight:700;}
.fp-agenda [class~="font-semibold"]{font-weight:600;}
.fp-agenda [class~="font-medium"]{font-weight:500;}
.fp-agenda [class~="text-white"]{color:white;}
.fp-agenda [class~="text-blue-500"]{color:#3b82f6;}
.fp-agenda [class~="text-teal-500"]{color:#14b8a6;}
.fp-agenda [class~="text-red-500"]{color:#ef4444;}
.fp-agenda [class~="text-amber-600"]{color:#d97706;}
.fp-agenda [class~="bg-blue-600"]{background:#2563eb;color:white;}
.fp-agenda [class~="bg-amber-500"]{background:#f59e0b;color:white;}
.fp-agenda [class~="bg-red-600"]{background:#dc2626;color:white;}
.fp-agenda [class~="bg-green-600"]{background:#16a34a;color:white;}
.fp-agenda [class~="bg-teal-600"]{background:#0d9488;color:white;}
.fp-agenda [class~="bg-slate-900"]{background:#e5e7eb;color:#111827;}
.fp-agenda [class~="bg-slate-500/15"]{background:rgba(128,128,128,.15);}
.fp-agenda [class~="bg-red-500/15"]{background:rgba(239,68,68,.15);}
.fp-agenda [class~="border"]{border:1px solid rgba(128,128,128,.4);}
.fp-agenda [class~="border-t"]{border-top:1px solid rgba(128,128,128,.4);}
.fp-agenda [class~="border-teal-500/60"],.fp-agenda [class~="border-teal-500/50"]{border-color:rgba(20,184,166,.6);}
.fp-agenda [class~="rounded-lg"]{border-radius:8px;}
.fp-agenda [class~="rounded-full"]{border-radius:999px;}
.fp-agenda [class~="min-h-9"]{min-height:36px;}
.fp-agenda nav a{display:block;}
.fp-agenda form.flex > input:not([type=hidden]),.fp-agenda form.flex > select{flex:1;min-width:0;}
.fp-agenda label:not(.flex){display:block;}
.fp-agenda label.flex{align-items:center;}
.fp-agenda label input:not([type=checkbox]),.fp-agenda label select,.fp-agenda label textarea{margin-top:4px;}
@media(min-width:640px){.fp-agenda{padding:20px;}.fp-agenda [class~="sm:grid-cols-2"]{grid-template-columns:repeat(2,minmax(0,1fr));}.fp-agenda [class~="sm:col-span-2"]{grid-column:span 2;}}
.fp-agenda [class~="text-xs"]{font-size:12px;}
.fp-agenda [class~="text-sm"]{font-size:14px;}
.fp-agenda [class~="text-lg"]{font-size:18px;}
.fp-agenda [class~="text-xl"]{font-size:22px;}
.fp-agenda [class~="p-0.5"]{padding:2px;}
.fp-agenda [class~="px-0.5"]{padding-inline:2px;}
.fp-agenda [class~="py-0.5"]{padding-block:2px;}
.fp-agenda [class~="pt-0.5"]{padding-top:2px;}
.fp-agenda [class~="mt-0.5"]{margin-top:2px;}
.fp-agenda [class~="mb-0.5"]{margin-bottom:2px;}
.fp-agenda [class~="gap-0.5"]{gap:2px;}
.fp-agenda [class~="w-0.5"]{width:2px;}
.fp-agenda [class~="h-0.5"]{height:2px;}
.fp-agenda [class~="space-y-0.5"] > :not([hidden]) ~ :not([hidden]){margin-top:2px;}
.fp-agenda [class~="p-1"]{padding:4px;}
.fp-agenda [class~="px-1"]{padding-inline:4px;}
.fp-agenda [class~="py-1"]{padding-block:4px;}
.fp-agenda [class~="pt-1"]{padding-top:4px;}
.fp-agenda [class~="mt-1"]{margin-top:4px;}
.fp-agenda [class~="mb-1"]{margin-bottom:4px;}
.fp-agenda [class~="gap-1"]{gap:4px;}
.fp-agenda [class~="w-1"]{width:4px;}
.fp-agenda [class~="h-1"]{height:4px;}
.fp-agenda [class~="space-y-1"] > :not([hidden]) ~ :not([hidden]){margin-top:4px;}
.fp-agenda [class~="p-1.5"]{padding:6px;}
.fp-agenda [class~="px-1.5"]{padding-inline:6px;}
.fp-agenda [class~="py-1.5"]{padding-block:6px;}
.fp-agenda [class~="pt-1.5"]{padding-top:6px;}
.fp-agenda [class~="mt-1.5"]{margin-top:6px;}
.fp-agenda [class~="mb-1.5"]{margin-bottom:6px;}
.fp-agenda [class~="gap-1.5"]{gap:6px;}
.fp-agenda [class~="w-1.5"]{width:6px;}
.fp-agenda [class~="h-1.5"]{height:6px;}
.fp-agenda [class~="space-y-1.5"] > :not([hidden]) ~ :not([hidden]){margin-top:6px;}
.fp-agenda [class~="p-2"]{padding:8px;}
.fp-agenda [class~="px-2"]{padding-inline:8px;}
.fp-agenda [class~="py-2"]{padding-block:8px;}
.fp-agenda [class~="pt-2"]{padding-top:8px;}
.fp-agenda [class~="mt-2"]{margin-top:8px;}
.fp-agenda [class~="mb-2"]{margin-bottom:8px;}
.fp-agenda [class~="gap-2"]{gap:8px;}
.fp-agenda [class~="w-2"]{width:8px;}
.fp-agenda [class~="h-2"]{height:8px;}
.fp-agenda [class~="space-y-2"] > :not([hidden]) ~ :not([hidden]){margin-top:8px;}
.fp-agenda [class~="p-2.5"]{padding:10px;}
.fp-agenda [class~="px-2.5"]{padding-inline:10px;}
.fp-agenda [class~="py-2.5"]{padding-block:10px;}
.fp-agenda [class~="pt-2.5"]{padding-top:10px;}
.fp-agenda [class~="mt-2.5"]{margin-top:10px;}
.fp-agenda [class~="mb-2.5"]{margin-bottom:10px;}
.fp-agenda [class~="gap-2.5"]{gap:10px;}
.fp-agenda [class~="w-2.5"]{width:10px;}
.fp-agenda [class~="h-2.5"]{height:10px;}
.fp-agenda [class~="space-y-2.5"] > :not([hidden]) ~ :not([hidden]){margin-top:10px;}
.fp-agenda [class~="p-3"]{padding:12px;}
.fp-agenda [class~="px-3"]{padding-inline:12px;}
.fp-agenda [class~="py-3"]{padding-block:12px;}
.fp-agenda [class~="pt-3"]{padding-top:12px;}
.fp-agenda [class~="mt-3"]{margin-top:12px;}
.fp-agenda [class~="mb-3"]{margin-bottom:12px;}
.fp-agenda [class~="gap-3"]{gap:12px;}
.fp-agenda [class~="w-3"]{width:12px;}
.fp-agenda [class~="h-3"]{height:12px;}
.fp-agenda [class~="space-y-3"] > :not([hidden]) ~ :not([hidden]){margin-top:12px;}
.fp-agenda [class~="p-4"]{padding:16px;}
.fp-agenda [class~="px-4"]{padding-inline:16px;}
.fp-agenda [class~="py-4"]{padding-block:16px;}
.fp-agenda [class~="pt-4"]{padding-top:16px;}
.fp-agenda [class~="mt-4"]{margin-top:16px;}
.fp-agenda [class~="mb-4"]{margin-bottom:16px;}
.fp-agenda [class~="gap-4"]{gap:16px;}
.fp-agenda [class~="w-4"]{width:16px;}
.fp-agenda [class~="h-4"]{height:16px;}
.fp-agenda [class~="space-y-4"] > :not([hidden]) ~ :not([hidden]){margin-top:16px;}
.fp-agenda [class~="p-5"]{padding:20px;}
.fp-agenda [class~="px-5"]{padding-inline:20px;}
.fp-agenda [class~="py-5"]{padding-block:20px;}
.fp-agenda [class~="pt-5"]{padding-top:20px;}
.fp-agenda [class~="mt-5"]{margin-top:20px;}
.fp-agenda [class~="mb-5"]{margin-bottom:20px;}
.fp-agenda [class~="gap-5"]{gap:20px;}
.fp-agenda [class~="w-5"]{width:20px;}
.fp-agenda [class~="h-5"]{height:20px;}
.fp-agenda [class~="space-y-5"] > :not([hidden]) ~ :not([hidden]){margin-top:20px;}
.fp-agenda [class~="p-8"]{padding:32px;}
.fp-agenda [class~="px-8"]{padding-inline:32px;}
.fp-agenda [class~="py-8"]{padding-block:32px;}
.fp-agenda [class~="pt-8"]{padding-top:32px;}
.fp-agenda [class~="mt-8"]{margin-top:32px;}
.fp-agenda [class~="mb-8"]{margin-bottom:32px;}
.fp-agenda [class~="gap-8"]{gap:32px;}
.fp-agenda [class~="w-8"]{width:32px;}
.fp-agenda [class~="h-8"]{height:32px;}
.fp-agenda [class~="space-y-8"] > :not([hidden]) ~ :not([hidden]){margin-top:32px;}
.fp-agenda [class~="opacity-60"]{opacity:0.6;}
.fp-agenda [class~="opacity-70"]{opacity:0.7;}

/* Ajustes de presentación, sin cambios en operaciones. */
.fp-agenda.fp-agenda > :not(style) ~ :not(style) {margin-top:14px;}
.fp-agenda .fp-agenda-heading {align-items:center;flex-wrap:wrap;gap:12px;}
.fp-agenda .fp-agenda-heading h1 {margin-bottom:4px;}
.fp-agenda a.fp-agenda-new {display:inline-flex;align-items:center;justify-content:center;background:#2563eb;color:#fff;border-radius:8px;padding:10px 16px;font-size:14px;font-weight:600;min-height:40px;}
.fp-agenda a.fp-agenda-new:hover {background:#1d4ed8;}
.fp-agenda nav {gap:8px;}
.fp-agenda section.space-y-1 > div + div {margin-top:10px;}
/* Resaltado local de enlaces de navegación existentes. */
body:has(.fp-agenda) :is(aside,nav) a:is([href="/panel/clientes/agenda"],[href="/panel/clientes/agenda/"]) {background:#dbeafe;color:#1e40af;border-radius:8px;font-weight:600;}
`;

export const dynamic = 'force-dynamic';
// Convertir la hora civil del negocio sin depender de la zona del navegador.
function instanteRecordatorio(fecha: string | null, hora: string | null, zona: string | null): number | null {
  if (!fecha || !hora || !zona) return null;
  const objetivo = Date.parse(`${fecha}T${hora.length === 5 ? hora + ':00' : hora}Z`);
  if (!Number.isFinite(objetivo)) return null;
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', {timeZone: zona, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'});
    const civil = (ms: number) => {
      const partes = Object.fromEntries(fmt.formatToParts(new Date(ms)).map(p => [p.type,p.value]));
      return Date.parse(`${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}:${partes.second}Z`);
    };
    const base = Math.floor(objetivo / 1000) * 1000;
    const offsets = new Set([-48,-24,0,24,48].map(h => {const m=base+h*3600000; return civil(m)-m;}));
    const candidatos = [...offsets].map(o=>base-o).filter(m=>civil(m)===base);
    return candidatos.length===1 ? candidatos[0]+(objetivo-base) : null;
  } catch { return null; }
}
const RUTA = '/panel/clientes/agenda';
async function contextoAgenda() {
  const supabase = await createClient();
  const acceso = await resolverContextoOperativo(supabase,['agenda']);
  if (!acceso.success) {
    if (acceso.code === 'SESION_REQUERIDA') redirect('/login');
    redirect('/panel');
  }
  const businessId = acceso.contexto.negocioId;
  const { data: negocio, error: en } = await supabase.from('businesses').select('id').eq('id',businessId).eq('active',true).maybeSingle();
  if (en || !negocio) redirect('/panel');
  const { data: capacidad, error: ec } = await supabase.rpc('agenda_consultar_capacidad',{p_business_id:businessId});
  if (ec || !capacidad) redirect('/panel');
  return {supabase,businessId,capacidad,contexto:acceso.contexto};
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
    if(result.error?.code==='AG012' && result.error.message==='La fecha del recordatorio debe ser futura') redirect(RUTA+'?error=recordatorio_pasado');
  }else if(op==='recurrencia'&&flags?.recurrencias){
    const frequency=valor(f,'frequency'), interval=Number(valor(f,'interval'));
    if(!['daily','weekly','monthly','yearly'].includes(frequency)||!Number.isInteger(interval)||interval<1||interval>365) redirect(RUTA+'?error=avanzada');
    result=await supabase.rpc('agenda_configurar_recurrencia',{...base,p_frequency:frequency,p_interval:interval,p_end_date:valor(f,'end')||null});
  }else if(op==='finalizar'&&flags?.recurrencias&&valor(f,'confirm')==='yes'){
    const r=await supabase.rpc('agenda_consultar_recurrencia',base);
    if(r.error||!r.data?.recurrencia?.id||r.data.recurrencia.source_activity_id!==id) redirect(RUTA+'?error=avanzada');
    result=await supabase.rpc('agenda_finalizar_recurrencia',{p_business_id:businessId,p_recurrence_id:r.data.recurrencia.id});
  }else redirect(RUTA+'?error=avanzada');
  if(result.error) {
    if(op==='duplicar') {
      const codigo = String(result.error.code ?? '');
      console.error('[AGENDA_DUPLICAR_RPC]', {
        code: /^[A-Z0-9]{5}$/.test(codigo) ? codigo : 'UNKNOWN',
      });
    }
    redirect(RUTA+'?error=avanzada');
  }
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
  const {supabase,businessId,capacidad,contexto}=await contextoAgenda();
  const esPropietario=contexto.rol==="owner";
  const puedeCRM=(esPropietario||contexto.enforcement)&&permisoOperativo(contexto,"crm")&&permisoOperativo(contexto,"clientes");
  const {data: zonaNegocio, error: errorZona}=await supabase.from('businesses').select('time_zone').eq('id',businessId).eq('active',true).maybeSingle();
  const zonaRecordatorio=!errorZona && typeof zonaNegocio?.time_zone==='string' ? zonaNegocio.time_zone.trim() : null;
  const textosRecordatorio=({
    ES:['La hora del aviso debe ser futura. Ajusta la actividad o la anticipación.','No se pudo determinar una hora válida en la zona horaria del negocio. Revisa la fecha, hora y zona.','Seleccionar anticipación'],
    EN:['The reminder must be in the future. Adjust the activity or lead time.','Unable to determine a valid time in the business time zone. Check date, time and zone.','Select lead time'],
    PT:['O aviso deve ser futuro. Ajuste a atividade ou a antecedência.','Não foi possível determinar um horário válido no fuso do negócio. Confira data, hora e fuso.','Selecionar antecedência'],
    FR:['Le rappel doit être dans le futur. Ajustez l’activité ou le délai.','Impossible de déterminer une heure valide dans le fuseau du commerce. Vérifiez la date, l’heure et le fuseau.','Choisir le délai'],
    IT:['Il promemoria deve essere futuro. Modifica l’attività o l’anticipo.','Impossibile determinare un orario valido nel fuso aziendale. Controlla data, ora e fuso.','Seleziona anticipo']
  })[idioma];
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
  if(fallo)return <main className="fp-agenda"><style>{ESTILOS_AGENDA}</style><SincronizarIdioma/><h1>{t('titulo')}</h1><p>{t('errorCarga')}</p><a href={RUTA}>{t('reintentar')}</a></main>;
  // CRM: lectura por las mismas RPC autorizadas que utiliza su interfaz.
  type ClienteCRM={id:string;full_name:string;seguimientos_pendientes:number};
  type SeguimientoCRM={id:string;reason:string;notes:string|null;scheduled_at:string|null;status:string};
  const crmItems:Actividad[]=[];
  let crmError=false;
  const clientesCRM=new Map<string,ClienteCRM>();
  let zonaCRM='America/Bogota';
  if(puedeCRM)for(let offset=0;offset<10000;offset+=100){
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
  // Actividad comercial de solo lectura: nunca convierte una compra en tarea.
  // Reutiliza la misma fuente de Mis clientes y CRM.
  const textosActividad=({
    ES:{titulo:'Actividad comercial',compras:'Compras',visitas:'Visitas',clientes:'Clientes con compras o visitas',dia:'Actividad del día seleccionado',mes:'Actividad del mes seleccionado',todas:'Historial completo',noDisponible:'No se pudo consultar la actividad comercial.',detalle:'Consultar clientes en el CRM',nota:'Las compras y visitas no se contabilizan como tareas.'},
    EN:{titulo:'Commercial activity',compras:'Purchases',visitas:'Visits',clientes:'Customers with purchases or visits',dia:'Activity on the selected day',mes:'Activity in the selected month',todas:'Full history',noDisponible:'Could not load commercial activity.',detalle:'View customers in CRM',nota:'Purchases and visits are not counted as tasks.'},
    PT:{titulo:'Atividade comercial',compras:'Compras',visitas:'Visitas',clientes:'Clientes com compras ou visitas',dia:'Atividade do dia selecionado',mes:'Atividade do mês selecionado',todas:'Histórico completo',noDisponible:'Não foi possível consultar a atividade comercial.',detalle:'Consultar clientes no CRM',nota:'Compras e visitas não contam como tarefas.'},
    FR:{titulo:'Activité commerciale',compras:'Achats',visitas:'Visites',clientes:'Clients avec achats ou visites',dia:'Activité du jour sélectionné',mes:'Activité du mois sélectionné',todas:'Historique complet',noDisponible:'Impossible de consulter l’activité commerciale.',detalle:'Consulter les clients dans le CRM',nota:'Les achats et visites ne sont pas comptés comme des tâches.'},
    IT:{titulo:'Attività commerciale',compras:'Acquisti',visitas:'Visite',clientes:'Clienti con acquisti o visite',dia:'Attività del giorno selezionato',mes:'Attività del mese selezionato',todas:'Cronologia completa',noDisponible:'Impossibile consultare l’attività commerciale.',detalle:'Consultare i clienti nel CRM',nota:'Gli acquisti e le visite non vengono conteggiati come attività da svolgere.'},
  })[idioma];
  const zonaActividad=zonaRecordatorio;
  let resumenActividad:Record<string,ResumenActividadCliente>|null=null;
  if(esPropietario)try {
    if(vista==='todas'){
      const resultado=await consultarResumenActividadClientes(businessId);
      if(resultado.success)resumenActividad=resultado.porCliente;
    }else if(zonaActividad){
      const fechaDesde=vista==='dia'?selected:fecha(inicio);
      const fechaHasta=vista==='dia'
        ?fecha(new Date(d.getTime()+86400000))
        :siguiente;
      const desde=instanteRecordatorio(fechaDesde,'00:00',zonaActividad);
      const hasta=instanteRecordatorio(fechaHasta,'00:00',zonaActividad);
      if(desde!==null&&hasta!==null&&desde<hasta){
        const resultado=await consultarResumenActividadClientes(
          businessId,new Date(desde).toISOString(),new Date(hasta).toISOString()
        );
        if(resultado.success)resumenActividad=resultado.porCliente;
      }
    }
  }catch{
    // La indisponibilidad comercial no impide operar la agenda existente.
  }
  const actividadComercial=resumenActividad===null?null:Object.values(resumenActividad).reduce(
    (total,c)=>({
      compras:total.compras+c.compras,
      visitas:total.visitas+c.visitas,
      clientes:total.clientes+(c.compras+c.visitas>0?1:0)
    }),{compras:0,visitas:0,clientes:0}
  );
  const periodoActividad=vista==='todas'
    ?textosActividad.todas
    :vista==='dia'
      ?textosActividad.dia+' · '+selected
      :textosActividad.mes+' · '+new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(d);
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
  // Consultar solo actividades visibles, en grupos limitados y con las RPC autorizadas.
  type Serie={id:string;source_activity_id:string;is_active:boolean;frequency:string;interval_value:number;end_date:string|null};
  const series=new Map<string,Serie|null>();
  const avisos=new Map<string,number|null>();
  const textos=({ES:['Asigna una fecha y hora futuras en Editar tarea.','Serie finalizada','No se pudo cargar la configuración.'],EN:['Set a future date and time in Edit task.','Series ended','Could not load settings.'],PT:['Defina data e hora futuras em Editar tarefa.','Série encerrada','Não foi possível carregar a configuração.'],FR:['Définissez une date et une heure futures dans Modifier la tâche.','Série terminée','Impossible de charger les paramètres.'],IT:['Imposta data e ora future in Modifica attività.','Serie terminata','Impossibile caricare le impostazioni.']} as const)[idioma];
  const visibles=filtradas.filter(a=>!a.id.startsWith('crm:'));
  for(let i=0;i<visibles.length;i+=8){
    await Promise.all(visibles.slice(i,i+8).map(async a=>{
      if(flags?.recurrencias&&a.recurrence_id){const r=await supabase.rpc('agenda_consultar_recurrencia',{p_business_id:businessId,p_activity_id:a.id});if(!r.error)series.set(a.id,r.data?.recurrencia??null);}
      if(flags?.recordatorios&&a.status==='pending'&&a.scheduled_date&&a.scheduled_time){const r=await supabase.rpc('agenda_consultar_recordatorio',{p_business_id:businessId,p_activity_id:a.id});if(!r.error)avisos.set(a.id,r.data?.recordatorio?.minutes_before??null);}
    }));
  }
  const fechaLocal=(v:string)=>{const d=new Date(v);if(!Number.isFinite(d.getTime()))return '—';try{return new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short',timeZone:zonaCRM}).format(d);}catch{return new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short',timeZone:'America/Bogota'}).format(d);}};
  const opcionesAvanzadas=(a:Actividad)=><div className="mt-2 space-y-2">
    {flags?.recordatorios&&a.status==='pending'&&(!a.scheduled_date||!a.scheduled_time)&&<p className="text-xs opacity-70">{t('recordatorio')}: {textos[0]}</p>}
    {flags?.recordatorios&&a.status==='pending'&&a.scheduled_date&&a.scheduled_time&&!avisos.has(a.id)&&<p className="text-xs text-red-500">{textos[2]}</p>}
    {flags?.recurrencias&&a.recurrence_id&&series.get(a.id)?.is_active===false&&<p className="text-xs opacity-70">{textos[1]}</p>}
    {flags?.recurrencias&&a.recurrence_id&&!series.get(a.id)&&<p className="text-xs opacity-70">{textos[2]}</p>}
    {flags?.duplicar&&<form action={avanzada}><input type="hidden" name="id" value={a.id}/><input type="hidden" name="request_id" value={crypto.randomUUID()}/><input type="hidden" name="op" value="duplicar"/><button type="submit" className={boton}>{t('duplicar')}</button></form>}
    {flags?.recordatorios&&a.status==='pending'&&a.scheduled_date&&a.scheduled_time&&avisos.has(a.id)&&<details><summary className="text-xs cursor-pointer">{t('recordatorio')}</summary><form action={avanzada} className="space-y-2 mt-2"><input type="hidden" name="id" value={a.id}/><input type="hidden" name="op" value="recordatorio"/><SelectorRecordatorio opciones={[['',t('desactivar')],['0',t('aLaHora')],['5',t('minutosAntes',5)],['15',t('minutosAntes',15)],['30',t('minutosAntes',30)],['60',t('horaAntes')],['1440',t('diaAntes')],['2880',t('diasAntes',2)],['10080',t('diasAntes',7)]].map(([valor,etiqueta])=>({valor,etiqueta}))} actual={String(avisos.get(a.id)??'')} instante={instanteRecordatorio(a.scheduled_date,a.scheduled_time,zonaRecordatorio)} campo={campo} boton={boton} guardar={t('guardarRecordatorio')} aviso={t('avisoRecordatorio')} incompatible={textosRecordatorio[0]} zonaNoDisponible={textosRecordatorio[1]} seleccionar={textosRecordatorio[2]}/></form></details>}
    {flags?.recurrencias&&a.status==='pending'&&a.scheduled_date&&(!a.recurrence_id||(series.get(a.id)?.is_active===true&&series.get(a.id)?.source_activity_id===a.id))&&<details><summary className="text-xs cursor-pointer">{t('repeticion')}</summary><form action={avanzada} className="space-y-2 mt-2"><input type="hidden" name="id" value={a.id}/><select name="frequency" className={campo} defaultValue={series.get(a.id)?.frequency??'daily'}><option value="daily">{t('diaria')}</option><option value="weekly">{t('semanal')}</option><option value="monthly">{t('mensual')}</option><option value="yearly">{t('anual')}</option></select><label className="text-xs">{t('intervalo')}<input name="interval" type="number" min={1} max={365} defaultValue={series.get(a.id)?.interval_value??1} required className={campo}/></label><label className="text-xs">{t('fechaFinal')}<input name="end" type="date" defaultValue={series.get(a.id)?.end_date??''} className={campo}/></label><input type="hidden" name="op" value="recurrencia"/><button type="submit" className={boton}>{t('guardarRepeticion')}</button><p className="text-xs opacity-70">{t('avisoRecurrencia')}</p></form></details>}
    {flags?.recurrencias&&series.get(a.id)?.is_active===true&&series.get(a.id)?.source_activity_id===a.id&&<form action={avanzada} className="space-y-1"><input type="hidden" name="id" value={a.id}/><label className="text-xs flex gap-2"><input type="checkbox" name="confirm" value="yes" required/>{t('confirmarSerie')}</label><input type="hidden" name="op" value="finalizar"/><button type="submit" className={boton}>{t('finalizar')}</button></form>}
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
  return <main className="fp-agenda space-y-3"><style>{ESTILOS_AGENDA}</style><SincronizarIdioma/>
    <div className="fp-agenda-heading flex items-start justify-between gap-2"><div><h1 className="text-lg font-bold">{t('titulo')}</h1><p className="text-xs opacity-70">{t('subtitulo')}</p></div><a href="#nueva" className="fp-agenda-new whitespace-nowrap">+ {t('nueva')}</a></div>
    {crmError&&<p role="alert" className="text-xs text-amber-600">{t('errorCRM')}</p>}
    {q.error&&<p role="alert" className="rounded-lg border border-red-500 p-2 text-sm text-red-500">{q.error==='recordatorio_pasado'?textosRecordatorio[0]:t('errorOperacion')}</p>}
    <div className="grid grid-cols-2 gap-2">{indicadores.map(([label,n,c])=><div key={label} className={c+' rounded-lg p-3 text-white'}><div className="text-xl font-bold">{n}</div><div className="text-xs mt-1">{label}</div></div>)}</div>
    <div><div className="flex justify-between text-xs mb-1"><span>{t('productividad')}</span><span>{productividad}%</span></div><div className="h-2 rounded-full bg-slate-500/15 overflow-hidden"><div className="h-full bg-green-600" style={{width:productividad+'%'}}/></div></div>
    <nav className="flex gap-1 text-xs">{[['dia',t('miDia')],['calendario',t('calendario')],['todas',t('todas')]].map(([v,l])=><a key={v} href={link(v)} className={'rounded-full px-3 py-2 '+(vista===v?'bg-slate-500/15 font-semibold':'opacity-70')}>{l}</a>)}</nav>
    <form className="flex gap-2 items-center" method="get"><input type="hidden" name="vista" value={vista}/><input type="hidden" name="filtro" value={filtro}/><input aria-label={t('fecha')} type="date" name="fecha" defaultValue={selected} className={campo}/><button className={boton}>{t('ir')}</button><a className={boton} href={link(vista,hoy)}>{t('hoy')}</a></form>
    <form method="get" className="flex gap-2"><input type="hidden" name="vista" value={vista}/><input type="hidden" name="fecha" value={selected}/><select aria-label={t('filtro')} className={campo} name="filtro" defaultValue={filtro}><option value="">{t('todasActividades')}</option><option value="pending">{t('pendientes')}</option><option value="completed">{t('completadas')}</option><option value="cancelled">{t('canceladas')}</option>{categorias.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}{puedeCRM&&<option value="crm">{t('crm')}</option>}</select><button className={boton}>{t('filtrar')}</button></form>
    {esPropietario&&<section className={borde+' p-3 space-y-2'} aria-label={textosActividad.titulo}>
      <div>
        <h2 className="text-sm font-semibold">{textosActividad.titulo}</h2>
        <p className="text-xs opacity-70">{periodoActividad}{vista!=='todas'&&zonaActividad?' · '+zonaActividad:''}</p>
      </div>
      {actividadComercial===null
        ?<p role="status" className="text-xs text-amber-600">{textosActividad.noDisponible}</p>
        :<>
          <div className="grid grid-cols-2 gap-2">
            <div className={borde+' p-2'}>
              <p className="text-xs opacity-70">{textosActividad.compras}</p>
              <strong className="text-lg text-teal-500">{actividadComercial.compras.toLocaleString(locale)}</strong>
            </div>
            <div className={borde+' p-2'}>
              <p className="text-xs opacity-70">{textosActividad.visitas}</p>
              <strong className="text-lg text-teal-500">{actividadComercial.visitas.toLocaleString(locale)}</strong>
            </div>
          </div>
          <p className="text-xs">{textosActividad.clientes}: <strong>{actividadComercial.clientes.toLocaleString(locale)}</strong></p>
        </>}
      <p className="text-xs opacity-70">{textosActividad.nota}</p>
      <a href="/panel/clientes/crm" className="block text-xs text-teal-500 font-medium">{textosActividad.detalle} →</a>
    </section>}
    {vista==='calendario'&&<section className="space-y-1"><div className="flex justify-between items-center text-xs"><a className={boton} href={link(vista,anterior)}>‹</a><span className="capitalize">{new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(d)}</span><a className={boton} href={link(vista,siguiente)}>›</a></div><div className="grid grid-cols-7 gap-1 text-center">{Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(locale,{weekday:'narrow',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+i)))).map((x,i)=><span key={i} className="text-xs opacity-60">{x}</span>)}{Array.from({length:espacios},(_,i)=><span key={'e'+i}/>)}{Array.from({length:fin.getUTCDate()},(_,i)=>{const f=fecha(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),i+1)));const items=filtradas.filter(a=>a.scheduled_date===f);return <a key={f} href={link(vista,f)} aria-label={`${f}: ${items.length} ${t('actividades')}`} className={borde+' min-h-9 flex flex-col items-center justify-center text-xs '+(f===selected?'bg-blue-600 text-white':'')}><span>{i+1}</span><span className="flex gap-0.5">{items.slice(0,5).map(a=><span key={a.id} className="w-1 h-1 rounded-full" style={{backgroundColor:color(a.category_color)}}/>)}</span></a>;})}</div></section>}
    <section className="border-t border-slate-500/25 pt-3 space-y-2"><h2 className="text-sm font-semibold">{vista==='calendario'?t('mes'):vista==='dia'?t('dia'):t('todasActividades')}</h2>
    {!filtradas.length&&<p className={borde+' p-3 text-xs opacity-70'}>{t('vacio')}</p>}
    {filtradas.map(a=>a.id.startsWith('crm:')?<article key={a.id} className={borde+' p-2.5 border-teal-500/60'}><div className="flex items-center gap-2"><span className="rounded-lg bg-teal-600 text-white p-2 text-xs">CRM</span><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold break-words">{a.title}</h3><p className="text-xs opacity-70">{a.contact_name} · {a.scheduled_date??t('sinFecha')} {a.scheduled_time}</p></div><a href="/panel/clientes/crm" className="text-xs text-teal-500">{t('gestionarCRM')} →</a></div>{a.notes&&<p className="mt-2 text-xs whitespace-pre-wrap">{a.notes}</p>}</article>:<article key={a.id} className={borde+' p-2.5'}><div className="flex items-center gap-2"><form action={estado}><input type="hidden" name="id" value={a.id}/><input type="hidden" name="action" value={a.status==='pending'?'complete':a.status==='completed'?'reopen':'reactivate'}/><button type="submit" aria-label={a.status==='pending'?t('completar'):t('reabrir')} className="w-5 h-5 rounded-full border border-slate-500 text-xs">{a.status==='completed'?'✓':a.status==='cancelled'?'×':''}</button></form><span className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs shrink-0" style={{backgroundColor:color(a.category_color)}}>{a.category_name?.slice(0,1).toUpperCase()??'•'}</span><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold break-words">{a.title}</h3><p className="text-xs opacity-70">{a.category_name??t('sinCategoria')} · {a.scheduled_date??t('sinFecha')} {a.scheduled_time?.slice(0,5)}</p></div>{a.priority==='high'&&<span className="rounded-full bg-red-500/15 text-red-500 text-xs px-2">{t('alta')}</span>}</div><details className="mt-1"><summary className="cursor-pointer text-right text-xs opacity-70">⋮ {t('opciones')}</summary>{a.notes&&<p className="text-xs whitespace-pre-wrap">{a.notes}</p>}{a.contact_name&&<p className="text-xs">{a.contact_name} {a.contact_phone}</p>}<details className="mt-2"><summary className="text-xs cursor-pointer">{t('editar')}</summary>{formulario(a)}</details>{a.status==='pending'&&<form action={estado} className="mt-2"><input type="hidden" name="id" value={a.id}/><input type="hidden" name="action" value="cancel"/><button type="submit" className={boton}>{t('cancelar')}</button></form>}{opcionesAvanzadas(a)}<form action={eliminar} className="mt-3 space-y-2"><input type="hidden" name="id" value={a.id}/><label className="flex gap-2 text-xs"><input type="checkbox" name="confirm" value="yes" required/>{capacidad.funciones?.papelera?t('confirmarPapelera'):t('confirmarEliminar')}</label><button className="text-xs text-red-500">{t('eliminar')}</button></form></details></article>)}
    </section>
    {puedeCRM&&<a href="/panel/clientes/crm" className="block rounded-lg border border-teal-500/50 p-3 text-sm text-teal-500 font-medium">{t('crm')} →</a>}
    <details id="nueva" open={true} className={borde+' p-3'}><summary className="font-semibold text-sm cursor-pointer">{t('nueva')}</summary>{formulario()}</details>
    {flags?.papelera&&<section className={borde+' p-3 space-y-2'}><a className="text-sm font-semibold" href={RUTA+'?papelera=0'}>{t('papelera')}</a>{trash&&<><a className="block text-xs text-blue-500" href={RUTA}>{t('cerrarPapelera')}</a>{trash.error?<p role="alert" className="text-xs text-red-500">{t('errorPapelera')}</p>:<>{(trash.data?.actividades??[]).map((a:Actividad&{purge_at:string})=><article key={a.id} className={borde+' p-2 space-y-2'}><p className="text-sm font-semibold">{a.title}</p><p className="text-xs">{t('eliminacionPrevista')}: {fechaLocal(a.purge_at)}</p><form action={avanzada}><input type="hidden" name="id" value={a.id}/><input type="hidden" name="op" value="recuperar"/><button type="submit" className={boton}>{t('recuperar')}</button></form><form action={avanzada} className="space-y-1"><input type="hidden" name="id" value={a.id}/><label className="text-xs flex gap-2"><input type="checkbox" name="confirm" value="yes" required/>{t('confirmarPurgar')}</label><input type="hidden" name="op" value="purgar"/><button type="submit" className="text-xs text-red-500">{t('purgar')}</button></form></article>)}{!trash.data?.actividades?.length&&<p className="text-xs">{t('papeleraVacia')}</p>}<div className="flex gap-3">{trashOffset>0&&<a className={boton} href={RUTA+'?papelera='+Math.max(0,trashOffset-50)}>{t('anterior')}</a>}{trash.data?.hay_mas&&<a className={boton} href={RUTA+'?papelera='+(trashOffset+50)}>{t('siguiente')}</a>}</div></>}</>}</section>}
    {esPropietario&&<p className="text-xs opacity-70">{capacidad.plan==='annual'?t('planAnual'):t('planMensual')} · {capacidad.actividades_pendientes}/{capacidad.max_actividades_pendientes} {t('pendientesNegocio')}</p>}
  </main>;
}


