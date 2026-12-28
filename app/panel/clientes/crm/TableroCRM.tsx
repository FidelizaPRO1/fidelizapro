"use client";
import {useIdiomaCRM} from "./IdiomasCRM";
import {useState,useRef} from "react";
import {Users,Phone,CalendarClock,ShoppingBag,MessageCircle,Search,RefreshCw,GripVertical,UserCheck,UserPlus,Mail,CalendarDays,ShoppingCart,Gift,Star,Heart,Clock,ClipboardList,CheckCircle,Package,Truck,Briefcase,Tag,Target,Handshake,FileText,Wrench} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
import {normalizarTelefono} from "@/lib/telefonia";
import GestionSeguimientoCRM from "./GestionSeguimientoCRM";
import GestionContactosCRM from "./GestionContactosCRM";
import GestionColumnasCRM from "./GestionColumnasCRM";
import MovimientosCRM from "./MovimientosCRM";
import PeriodosCRM,{type PeriodoCRM} from "./PeriodosCRM";
import { consultarResumenActividadClientes, type ResumenActividadCliente } from "../ResumenActividadClientes";
type Cliente={id:string;full_name:string;phone:string|null;email:string|null;points_balance:number;contactado:boolean;seguimientos_pendientes:number;seguimiento_id:string|null;seguimiento_motivo:string|null;seguimiento_fecha:string|null;estado_seguimiento:string;tiene_compras_visitas:boolean;columna_personalizada:string|null};
type Columna={id:string;key:string;name:string;color:string;icon:string};
type Tablero={flexible_initialized?:boolean;automation_routes?:Partial<Record<"new_customer"|"purchase_visit"|"contact"|"followup",string>>;clientes:Cliente[];columnas_personalizadas:Columna[];orden:string[];capacidad:{max_personalizadas:number;personalizadas_activas:number;puede_crear:boolean};indicadores:{columnas?:Array<Columna & {total_clientes:number}>;total_clientes:number;sin_contactar:number;seguimiento_pendiente:number;compras_visitas:number;periodo_desde:string;periodo_hasta:string};total_filtrados:number;has_more:boolean;time_zone:string;country_code?:string|null};
const BASE=[{key:"sin_contactar",name:"Sin contactar",color:"#64748B"},{key:"contactados",name:"Contactados",color:"#16A34A"},{key:"seguimiento",name:"Seguimiento pendiente",color:"#D97706"},{key:"compras",name:"Compras y visitas",color:"#0D9488"}];
const ICONOS={users:Users,"user-check":UserCheck,"user-plus":UserPlus,phone:Phone,"message-circle":MessageCircle,mail:Mail,"calendar-days":CalendarDays,"calendar-clock":CalendarClock,"shopping-bag":ShoppingBag,"shopping-cart":ShoppingCart,gift:Gift,star:Star,heart:Heart,clock:Clock,"clipboard-list":ClipboardList,"check-circle":CheckCircle,package:Package,truck:Truck,briefcase:Briefcase,tag:Tag,target:Target,handshake:Handshake,"file-text":FileText,wrench:Wrench};
function iconoColumna(icon:string){return ICONOS[icon as keyof typeof ICONOS]??Users;}
const ESTADOS:Record<string,[string,string]>={vencido:["Vencido","#EF4444"],hoy:["Hoy","#D97706"],proximo:["Próximo","#60A5FA"],completado:["Completado","#16A34A"],sin_fecha:["Sin fecha","#94A3B8"],sin_seguimiento:["Sin seguimiento","#94A3B8"]};
function columnaCliente(c:Cliente,activas:ReadonlySet<string>,flexible=false):string {
 if(flexible)return c.columna_personalizada?`custom:${c.columna_personalizada}`:"";
 if(c.tiene_compras_visitas)return "compras";
 if(c.seguimientos_pendientes>0)return "seguimiento";
 if(c.columna_personalizada){const k=`custom:${c.columna_personalizada}`;if(activas.has(k))return k;}
 return c.contactado?"contactados":"sin_contactar";
}
// Legacy local and international digits may be ambiguous. Never guess between two valid destinations.
function telefonoWhatsApp(phone:string|null,pais:string|null):string {
 const raw=(phone??"").trim();
 if(!raw)return "";
 if(raw.startsWith("+")||raw.startsWith("00"))return normalizarTelefono(raw,pais).whatsapp??"";
 const local=normalizarTelefono(raw,pais);
 const internacional=normalizarTelefono(`+${raw}`,null);
 if(local.valido&&internacional.valido&&local.whatsapp!==internacional.whatsapp)return "";
 return local.whatsapp??internacional.whatsapp??"";
}
type Modal={tipo:"menu"|"seguimiento"|"contactos"|"mover";cliente:Cliente;destino?:string}|{tipo:"columnas"|"orden"};
export default function TableroCRM({
 businessId, datosIniciales, resumenInicial = null, esPropietario = false
}: {
 businessId: string;
 datosIniciales: Tablero | null;
 resumenInicial?: Record<string, ResumenActividadCliente> | null;
 esPropietario?: boolean;
}){
 const {t,locale,idioma}=useIdiomaCRM();
 const extra=(a:string,b:string,c:string,d:string,e:string)=>[a,b,c,d,e][["ES","EN","PT","FR","IT"].indexOf(String(idioma))]??a;
 const [resumen,setResumen]=useState(resumenInicial);
 const [supabase]=useState(()=>createClient());const [datos,setDatos]=useState(datosIniciales);const [busqueda,setBusqueda]=useState("");const [aplicada,setAplicada]=useState("");const [filtro,setFiltro]=useState("todos");const [periodo,setPeriodo]=useState<PeriodoCRM|null>(null);const [ocupado,setOcupado]=useState(false);const [error,setError]=useState(datosIniciales?"":"load");const [modal,setModal]=useState<Modal|null>(null);const [lista,setLista]=useState(false);const [menuMover,setMenuMover]=useState(false);const [destinoArrastre,setDestinoArrastre]=useState<string|null>(null);const bloqueo=useRef(false);const arrastre=useRef<Cliente|null>(null);const offset=useRef(datosIniciales?.clientes.length??0);
 async function consultar(f=filtro,b=aplicada,p=periodo,mas=false){
  if(bloqueo.current)return;
  bloqueo.current=true;setOcupado(true);setError("");
  try{
   // Conservar el intervalo efectivo al paginar el tablero actual.
   const desde=mas?datos?.indicadores.periodo_desde:p?.desde;
   const hasta=mas?datos?.indicadores.periodo_hasta:p?.hasta;
   const {data,error}=await supabase.rpc("crm_consultar_tablero",{
    p_business_id:businessId,p_desde:desde??null,p_hasta:hasta??null,
    p_busqueda:b||null,p_filtro:f,p_limit:100,p_offset:mas?offset.current:0
   });
   if(error||!data||!Array.isArray(data.clientes))throw new Error();
   const r=data as Tablero;
   let actividad: Record<string,ResumenActividadCliente>|null=null;
   try{
    const inicio=r.indicadores?.periodo_desde;
    const fin=r.indicadores?.periodo_hasta;
    if(esPropietario&&typeof inicio==="string"&&typeof fin==="string"&&
       Number.isFinite(Date.parse(inicio))&&Number.isFinite(Date.parse(fin))&&
       Date.parse(inicio)<Date.parse(fin)){
     const respuesta=await consultarResumenActividadClientes(businessId,inicio,fin);
     if(respuesta.success)actividad=respuesta.porCliente;
    }
   }catch{
    // No sustituir una lectura fallida por ceros u otras fechas.
   }
   offset.current=(mas?offset.current:0)+r.clientes.length;
   setDatos(prev=>({...r,clientes:mas&&prev?Array.from(new Map([...prev.clientes,...r.clientes].map(c=>[c.id,c])).values()):r.clientes}));
   setResumen(actividad);
   setFiltro(f);setAplicada(b);setPeriodo(p);
  }catch{
   setResumen(null);
   if(!esPropietario){setDatos(null);setModal(null);offset.current=0;}
   setError("refresh");
  }finally{bloqueo.current=false;setOcupado(false);}
 }
 const flexible=datos?.flexible_initialized===true;
 const disponibles=[...(flexible?[]:BASE.map(c=>({...c,name:t(({sin_contactar:"sinContactar",contactados:"contactados",seguimiento:"seguimientoPendiente",compras:"comprasVisitas"} as const)[c.key as "sin_contactar"|"contactados"|"seguimiento"|"compras"])}))),...(datos?.columnas_personalizadas??[])];const columnas=(datos?.orden??BASE.map(c=>c.key)).map(k=>disponibles.find(c=>c.key===k)).filter((c):c is typeof disponibles[number]=>!!c);const clavesActivas=new Set(columnas.map(c=>c.key));const clientesUnicos=Array.from(new Map((datos?.clientes??[]).map(c=>[c.id,c])).values());const cerrar=()=>{setModal(null);setMenuMover(false);};const actualizar=()=>consultar("todos");const zona=datos?.time_zone??"UTC";
 function puedeMover(c:Cliente){return !ocupado&&(flexible||(!c.tiene_compras_visitas&&c.seguimientos_pendientes===0));}
 function destinoValido(c:Cliente,k:string){
  if(flexible)return !ocupado&&clavesActivas.has(k)&&k.startsWith("custom:")&&columnaCliente(c,clavesActivas,true)!==k;
  if(ocupado||!clavesActivas.has(k)||columnaCliente(c,clavesActivas,flexible)===k||k==="compras")return false;
  if(k==="contactados")return !c.tiene_compras_visitas&&c.seguimientos_pendientes===0&&!c.contactado&&!c.columna_personalizada;
  if(k==="seguimiento")return !c.tiene_compras_visitas&&c.seguimientos_pendientes===0;
  if(k==="sin_contactar")return puedeMover(c)&&!!c.columna_personalizada&&!c.contactado;
  return puedeMover(c)&&k.startsWith("custom:")&&c.columna_personalizada!==k.slice(7);
 }
 function iniciarMovimiento(c:Cliente,k:string){
  if(!(destinoValido(c,k)||(!flexible&&k==="base"&&puedeMover(c)&&c.columna_personalizada)))return;
  setMenuMover(false);
  if(!flexible&&k==="contactados"){setModal({tipo:"contactos",cliente:c});return;}
  if(!flexible&&k==="seguimiento"){setModal({tipo:"seguimiento",cliente:c});return;}
  setModal({tipo:"mover",cliente:c,destino:k==="sin_contactar"?"base":k});
 }
 const actividadDisponible=resumen!==null&&!ocupado;
 const totalesActividad=actividadDisponible&&resumen
  ? Object.values(resumen).reduce((total,c)=>({
      compras:total.compras+c.compras,
      visitas:total.visitas+c.visitas
    }),{compras:0,visitas:0})
  : null;
 const textoCompras=extra("Compras","Purchases","Compras","Achats","Acquisti");
 const textoVisitas=extra("Visitas","Visits","Visitas","Visites","Visite");
 const textoNoDisponible=extra("Actividad no disponible","Activity unavailable","Atividade indisponível","Activité indisponible","Attività non disponibile");
 const textoProgreso=extra("Progreso actual de programas","Current program progress","Progresso atual dos programas","Progression actuelle des programmes","Avanzamento attuale dei programmi");
 function fechaActividad(fecha:string|null){
  if(!fecha)return extra("Sin compras en el período","No purchases in the period","Sem compras no período","Aucun achat sur la période","Nessun acquisto nel periodo");
  try{
   return new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:zona}).format(new Date(fecha));
  }catch{
   return "—";
  }
 }
 function actividadCliente(c:Cliente){
  if(ocupado)return <div className="crm-actividad" aria-busy="true"><small>{extra("Actualizando actividad…","Refreshing activity…","Atualizando atividade…","Actualisation de l’activité…","Aggiornamento attività…")}</small></div>;
  const a=resumen?.[c.id];
  if(!a)return <div className="crm-actividad"><small>{textoNoDisponible}</small></div>;
  return <div className="crm-actividad">
   <div className="crm-actividad-cifras">
    <div><ShoppingBag size={15}/><span><strong>{a.compras.toLocaleString(locale)}</strong><small>{textoCompras}</small></span></div>
    <div><CalendarDays size={15}/><span><strong>{a.visitas.toLocaleString(locale)}</strong><small>{textoVisitas}</small></span></div>
   </div>
   <div className="crm-actividad-fecha"><small>{extra("Última compra del período","Last purchase in period","Última compra do período","Dernier achat de la période","Ultimo acquisto del periodo")}</small><span>{fechaActividad(a.ultima_compra)}</span></div>
   {a.programas.length>0&&<div className="crm-actividad-programas">
    <small>{textoProgreso}</small>
    {a.programas.map(prog=><div key={prog.program_id} className="crm-actividad-programa">
     <div><Gift size={14}/><span>{prog.program_name}</span><strong>{prog.accumulated_quantity.toLocaleString(locale)} / {prog.target_quantity.toLocaleString(locale)}</strong></div>
     <progress aria-label={prog.program_name} value={Math.min(prog.accumulated_quantity,prog.target_quantity)} max={prog.target_quantity}/>
    </div>)}
   </div>}
  </div>;
 }
 function tarjeta(c:Cliente){const estado=ESTADOS[c.estado_seguimiento]??ESTADOS.sin_seguimiento;const tel=telefonoWhatsApp(c.phone,datosIniciales?.country_code??null);return <article className="crm-card" key={c.id} draggable={!ocupado&&columnas.some(col=>destinoValido(c,col.key))} onDragStart={e=>{if(ocupado||!columnas.some(col=>destinoValido(c,col.key))||(e.target instanceof Element&&e.target.closest("button,a,input,select,textarea"))){e.preventDefault();return;}arrastre.current=c;e.dataTransfer.setData("text/plain",c.id);e.dataTransfer.effectAllowed="move";}} onDragEnd={()=>{arrastre.current=null;setDestinoArrastre(null);}}><div className="crm-identidad"><GripVertical size={16} className="crm-grip" aria-hidden="true"/><span className="crm-avatar">{c.full_name.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()).join("")}</span><div className="crm-nombre"><strong>{c.full_name}</strong><small>{t("clienteRegistrado")}</small></div><div className="crm-puntos"><strong>{c.points_balance}</strong><small>{extra("Puntos generales","General points","Pontos gerais","Points généraux","Punti generali")}</small></div></div>{esPropietario&&actividadCliente(c)}<div className="crm-seguimiento"><strong style={{color:estado[1]}}>{t(({vencido:"vencido",hoy:"hoy",proximo:"proximo",completado:"completado",sin_fecha:"sinFecha",sin_seguimiento:"sinSeguimiento"} as const)[c.estado_seguimiento as "vencido"]??"sinSeguimiento")}</strong>{c.seguimiento_id&&<><b>{c.seguimiento_fecha?new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:zona}).format(new Date(c.seguimiento_fecha)):extra("Sin fecha programada","No scheduled date","Sem data agendada","Sans date prévue","Nessuna data prevista")}</b><span>{c.seguimiento_motivo}</span></>}</div><div className="crm-acciones"><button className="crm-azul" onClick={()=>{setMenuMover(false);setModal({tipo:"menu",cliente:c});}}><CalendarClock size={15}/>{t("seguimiento")}</button>{tel?<a className="crm-verde" href={`https://wa.me/${tel}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={15}/>WhatsApp</a>:<button className="crm-verde" disabled title={extra("Se requiere un teléfono válido con indicativo internacional","A valid phone with country code is required","É necessário um telefone válido com código do país","Un numéro valide avec indicatif international est requis","È richiesto un numero valido con prefisso internazionale")}>WhatsApp</button>}</div></article>}
 const indicadoresAnteriores=[{nombre:t("totalClientes"),valor:datos?.indicadores.total_clientes,f:"todos",color:"#2563EB",I:Users},{nombre:t("sinContactar"),valor:datos?.indicadores.sin_contactar,f:"sin_contactar",color:"#64748B",I:Phone},{nombre:t("seguimientoPendiente"),valor:datos?.indicadores.seguimiento_pendiente,f:"seguimiento",color:"#B45309",I:CalendarClock},{nombre:extra("Clientes con compras o visitas","Customers with purchases or visits","Clientes com compras ou visitas","Clients avec achats ou visites","Clienti con acquisti o visite"),valor:datos?.indicadores.compras_visitas,f:"compras",color:"#0F766E",I:ShoppingBag}];
 const indicadores=flexible?[indicadoresAnteriores[0],...columnas.map(col=>({nombre:col.name,valor:datos?.indicadores.columnas?.find(x=>x.key===col.key)?.total_clientes,f:col.key,color:col.color,I:iconoColumna("icon" in col?String(col.icon):"users")}))]:indicadoresAnteriores;
 const filtrosAnteriores=[["todos",t("todos")],["sin_contactar",t("sinContactar")],["contactados",t("contactados")],["seguimiento",t("seguimientoPendiente")],["hoy",t("hoy")],["vencidos",extra("Vencidos","Overdue","Atrasados","En retard","Scaduti")],["proximos",extra("Próximos","Upcoming","Próximos","À venir","In programma")],["compras",t("comprasVisitas")]];
 const filtros=flexible?[filtrosAnteriores[0],...columnas.map(c=>[c.key,c.name]),...filtrosAnteriores.slice(4,7)]:filtrosAnteriores;
 return <section className="crm"><header className="crm-header"><div><h1>{t("titulo")}</h1><p>{extra(extra("Gestiona tus clientes y oportunidades.","Manage your customers and opportunities.","Gerencie seus clientes e oportunidades.","Gérez vos clients et opportunités.","Gestisci clienti e opportunità."),"Manage your customers and opportunities.","Gerencie seus clientes e oportunidades.","Gérez vos clients et opportunités.","Gestisci clienti e opportunità.")}</p></div><button disabled={ocupado} onClick={()=>void actualizar()}><RefreshCw size={16}/>{t("actualizar")}</button></header>{esPropietario&&<div className="crm-indicadores">{indicadores.map(({nombre,valor,f,color,I})=><button key={f} style={{background:color}} aria-pressed={filtro===f} disabled={ocupado} onClick={()=>void consultar(f)}><I size={23}/><strong>{valor??"—"}</strong>{nombre}</button>)}</div>}<div className="crm-herramientas"><form onSubmit={e=>{e.preventDefault();void consultar(filtro,busqueda.trim());}}><input aria-label="Buscar clientes" placeholder={t("nombreTelefonoCorreo")} maxLength={150} value={busqueda} onChange={e=>setBusqueda(e.target.value)}/><button disabled={ocupado} aria-label={t("buscar")}><Search size={17}/></button></form><select aria-label="Filtro" value={filtro} disabled={ocupado} onChange={e=>void consultar(e.target.value)}>{filtros.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select>{esPropietario&&<button disabled={!datos||ocupado} onClick={()=>setModal({tipo:"columnas"})}>{t("gestionarColumnas")}</button>}{esPropietario&&<button disabled={!datos||ocupado} onClick={()=>setModal({tipo:"orden"})}>{t("ordenarColumnas")}</button>}<button onClick={()=>setLista(!lista)}>{lista?t("vistaTablero"):t("vistaLista")}</button></div><PeriodosCRM timeZone={zona} ocupado={ocupado} onAplicar={p=>consultar(filtro,aplicada,p)}/>
  {esPropietario&&<section className="crm-resumen-actividad" aria-busy={ocupado}>
   <div><strong>{extra("Actividad del negocio en el período","Business activity in the period","Atividade da empresa no período","Activité de l’entreprise sur la période","Attività aziendale nel periodo")}</strong><small>{extra("Incluye todos los clientes del negocio","Includes all business customers","Inclui todos os clientes da empresa","Inclut tous les clients de l’entreprise","Include tutti i clienti dell’attività")}</small></div>
   <div><ShoppingBag size={18}/><span><strong>{totalesActividad?.compras.toLocaleString(locale)??"—"}</strong><small>{textoCompras}</small></span></div>
   <div><CalendarDays size={18}/><span><strong>{totalesActividad?.visitas.toLocaleString(locale)??"—"}</strong><small>{textoVisitas}</small></span></div>
   {!ocupado&&!totalesActividad&&<small role="status">{textoNoDisponible}</small>}
  </section>}{error&&<p role="alert">{error==="load"?extra("No se pudo cargar el CRM.","Could not load CRM.","Não foi possível carregar o CRM.","Impossible de charger le CRM.","Impossibile caricare il CRM."):extra("No se pudo actualizar el tablero.","Could not refresh the board.","Não foi possível atualizar o quadro.","Impossible d’actualiser le tableau.","Impossibile aggiornare la bacheca.")}</p>}{ocupado&&<p role="status">{extra(extra("Actualizando...","Refreshing...","Atualizando...","Actualisation…","Aggiornamento…"),"Refreshing...","Atualizando...","Actualisation…","Aggiornamento…")}</p>}{esPropietario&&<p>{clientesUnicos.length} de {datos?.total_filtrados??0} clientes visibles</p>}{lista?<div className="crm-lista">{clientesUnicos.map(tarjeta)}</div>:<div className="crm-tablero" onDragOver={e=>{if(!arrastre.current)return;const el=e.currentTarget,r=el.getBoundingClientRect();if(e.clientX<r.left+48)el.scrollLeft-=18;else if(e.clientX>r.right-48)el.scrollLeft+=18;}}>{columnas.map(col=>{const cs=clientesUnicos.filter(c=>columnaCliente(c,clavesActivas,flexible)===col.key);return <section className="crm-columna" key={col.key} data-destino-activo={destinoArrastre===col.key} onDragOver={e=>{if(arrastre.current&&destinoValido(arrastre.current,col.key)){e.preventDefault();e.dataTransfer.dropEffect="move";setDestinoArrastre(col.key);}else setDestinoArrastre(null);}} onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDestinoArrastre(prev=>prev===col.key?null:prev);}} onDrop={e=>{e.preventDefault();const c=arrastre.current;arrastre.current=null;setDestinoArrastre(null);if(c&&e.dataTransfer.getData("text/plain")===c.id)iniciarMovimiento(c,col.key);}}><header style={{borderTop:`4px solid ${col.color}`}}><strong className="crm-columna-nombre">{(()=>{const I=iconoColumna("icon" in col?String(col.icon):({sin_contactar:"users",contactados:"phone",seguimiento:"calendar-clock",compras:"shopping-bag"}[col.key]??"users"));return <I size={17} style={{color:col.color}}/>;})()}{col.name}</strong><span>{cs.length}</span></header><div className="crm-tarjetas">{cs.map(tarjeta)}{!cs.length&&<small>{t("sinClientes")}</small>}</div></section>})}</div>}{datos?.has_more&&<button disabled={ocupado} onClick={()=>void consultar(filtro,aplicada,periodo,true)}>{t("cargarMas")}</button>}
 {modal?.tipo==="menu"&&<div className="crm-overlay" onClick={cerrar}><section role="dialog" aria-modal="true" aria-label="Acciones del cliente" className="crm-modal" onClick={e=>e.stopPropagation()}><h2>{modal.cliente.full_name}</h2><button onClick={()=>setModal({...modal,tipo:"seguimiento"})}>{t("gestionarSeguimientos")}</button><button onClick={()=>setModal({...modal,tipo:"contactos"})}>{t("contactosHistorial")}</button><button aria-expanded={menuMover} onClick={()=>setMenuMover(v=>!v)}>{t("moverCliente")} {menuMover?"▴":"▾"}</button>{menuMover&&<div className="crm-destinos">{columnas.map(col=><button key={col.key} disabled={!destinoValido(modal.cliente,col.key)} title={!destinoValido(modal.cliente,col.key)?extra("Clasificación automática o destino no disponible","Automatic classification or unavailable destination","Classificação automática ou destino indisponível","Classement automatique ou destination indisponible","Classificazione automatica o destinazione non disponibile"):undefined} onClick={()=>iniciarMovimiento(modal.cliente,col.key)}><span style={{background:col.color}} aria-hidden="true"/>{col.name}</button>)}{!flexible&&puedeMover(modal.cliente)&&modal.cliente.columna_personalizada&&<button onClick={()=>iniciarMovimiento(modal.cliente,"base")}>{extra("Quitar asignación personalizada","Remove custom assignment","Remover atribuição personalizada","Retirer l’affectation personnalisée","Rimuovi assegnazione personalizzata")}</button>}{!columnas.some(col=>destinoValido(modal.cliente,col.key))&&!(!flexible&&puedeMover(modal.cliente)&&modal.cliente.columna_personalizada)&&<small>{extra("No hay destinos disponibles para este cliente.","No destinations available for this customer.","Não há destinos disponíveis para este cliente.","Aucune destination disponible pour ce client.","Nessuna destinazione disponibile per questo cliente.")}</small>}</div>}<button onClick={cerrar}>{t("cerrar")}</button></section></div>}
 {modal?.tipo==="seguimiento"&&<GestionSeguimientoCRM businessId={businessId} customerId={modal.cliente.id} customerName={modal.cliente.full_name} timeZone={zona} onClose={cerrar} onChanged={()=>void actualizar()}/>}
 {modal?.tipo==="contactos"&&<GestionContactosCRM businessId={businessId} customerId={modal.cliente.id} customerName={modal.cliente.full_name} followupId={modal.cliente.seguimiento_id} timeZone={zona} onClose={cerrar} onChanged={()=>void actualizar()}/>}
 {esPropietario&&modal?.tipo==="columnas"&&datos&&<GestionColumnasCRM flexibleInitialized={flexible} automationRoutes={datos.automation_routes} businessId={businessId} columnas={datos.columnas_personalizadas} capacidad={datos.capacidad} onActualizado={actualizar} onCerrar={cerrar}/>}
 {esPropietario&&modal?.tipo==="orden"&&<MovimientosCRM flexibleInitialized={flexible} businessId={businessId} columnas={columnas} onActualizado={actualizar} onCerrar={cerrar}/>}
 {modal?.tipo==="mover"&&<div className="crm-overlay"><section role="dialog" aria-modal="true" aria-label={t("moverCliente")} className="crm-modal"><MovimientosCRM flexibleInitialized={flexible} businessId={businessId} columnas={columnas} cliente={modal.cliente} destinoInicial={modal.destino} onActualizado={actualizar} onCerrar={cerrar}/></section></div>}
 <style jsx global>{` .crm{width:100%;min-width:0;padding:16px;color:var(--fp-text)} .crm-header,.crm-herramientas,.crm-herramientas form{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.crm-header{justify-content:space-between;margin-bottom:18px}.crm-header h1{font-size:24px;font-weight:700}.crm-header p{color:var(--fp-muted)}.crm-indicadores{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:18px}.crm-indicadores button{display:flex;flex-direction:column;align-items:flex-start;color:white;padding:15px;border-radius:10px;border:2px solid transparent;text-align:left}.crm-indicadores strong{font-size:27px}.crm-indicadores button[aria-pressed=true]{border-color:#2dd4bf}.crm-header button,.crm-herramientas button,.crm-herramientas input,.crm-herramientas select,.crm-modal button{min-height:44px;border:1px solid var(--fp-border);background:var(--fp-field);color:var(--fp-text);border-radius:8px;padding:8px 12px}.crm-header button,.crm-herramientas button{display:inline-flex;align-items:center;gap:6px}.crm-herramientas{margin-bottom:12px}.crm-tablero{display:flex;gap:12px;overflow-x:auto;min-height:440px;padding-bottom:14px}.crm-columna{flex:1 0 270px;min-width:270px;border:1px solid var(--fp-border);background:var(--fp-surface);border-radius:10px;overflow:hidden}.crm-columna>header{display:flex;justify-content:space-between;gap:6px;padding:14px 10px;border-bottom:1px solid var(--fp-border);font-size:13px}.crm-tarjetas,.crm-lista{display:flex;flex-direction:column;gap:10px;padding:9px}.crm-card{background:var(--fp-field);border:1px solid var(--fp-border);border-radius:10px;padding:11px}.crm-identidad{display:flex;align-items:center;gap:8px;margin-bottom:12px}.crm-avatar{flex:0 0 36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#2563eb;color:white;font-weight:700}.crm-nombre{flex:1;min-width:0;overflow-wrap:anywhere;font-size:13px}.crm-card small{display:block;color:var(--fp-muted);font-size:10px}.crm-puntos{text-align:right;color:#14b8a6;font-size:18px}.crm-resumen-actividad{display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px;padding:12px;margin:12px 0;border:1px solid var(--fp-border);border-radius:10px;background:var(--fp-surface)}.crm-resumen-actividad>div{display:flex;align-items:center;gap:8px}.crm-resumen-actividad>div:first-child{flex:1 1 180px;display:block}.crm-resumen-actividad small{display:block;color:var(--fp-muted);font-size:12px}.crm-resumen-actividad svg,.crm-actividad svg{color:#14b8a6;flex-shrink:0}.crm-resumen-actividad>div:not(:first-child) strong{font-size:20px;color:var(--fp-text)}.crm-actividad{border:1px solid var(--fp-border);border-radius:8px;padding:9px;margin-bottom:8px;display:grid;gap:8px;font-size:12px;overflow-wrap:anywhere}.crm-actividad-cifras{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.crm-actividad-cifras>div{display:flex;gap:5px;align-items:center}.crm-actividad-cifras strong{font-size:17px;color:var(--fp-text)}.crm-actividad-fecha,.crm-actividad-programas{border-top:1px solid var(--fp-border);padding-top:7px;display:grid;gap:5px}.crm-actividad-programa>div{display:flex;align-items:center;gap:5px}.crm-actividad-programa>div span{flex:1;min-width:0;overflow-wrap:anywhere}.crm-actividad-programa strong{white-space:nowrap;font-size:11px;color:var(--fp-text)}.crm-actividad-programa progress{display:block;width:100%;height:8px;accent-color:#14b8a6;margin-top:4px}.crm-seguimiento{display:flex;flex-direction:column;gap:5px;background:var(--fp-surface-alt);border-radius:7px;padding:10px;min-height:65px;font-size:12px;overflow-wrap:anywhere}.crm-acciones{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}.crm-acciones button,.crm-acciones a{display:flex;align-items:center;justify-content:center;gap:4px;border-radius:6px;min-height:44px;color:white;font-size:11px;text-decoration:none}.crm-azul{background:#2563eb}.crm-verde{background:#15803d}.crm button:disabled{opacity:.5;cursor:not-allowed}.crm-overlay{position:fixed;inset:0;z-index:1000;background:#0009;display:grid;place-items:center;padding:16px}.crm-modal{background:var(--fp-surface);border:1px solid var(--fp-border);border-radius:12px;padding:20px;width:100%;max-width:440px;display:grid;gap:10px}.crm-columna-nombre{display:flex;align-items:center;gap:6px;overflow-wrap:anywhere}.crm-columna-nombre svg{flex:none}.crm-grip{flex:none;color:var(--fp-muted);cursor:inherit}.crm-card[draggable=true]{cursor:grab;user-select:none}.crm-card[draggable=true]:active{cursor:grabbing}.crm-acciones button,.crm-acciones a{cursor:pointer}.crm-columna[data-destino-activo=true]{outline:2px dashed #14b8a6;outline-offset:-3px}.crm-destinos{display:grid;gap:6px;max-height:35vh;overflow:auto}.crm-destinos button{display:flex;align-items:center;gap:8px;text-align:left}.crm-destinos button span{width:10px;height:10px;border-radius:50%;flex:none}.crm :focus-visible{outline:2px solid #14b8a6;outline-offset:2px}@media(max-width:760px){.crm{padding:10px}.crm-indicadores{grid-template-columns:repeat(2,minmax(0,1fr))}.crm-columna{flex:0 0 285px}} `}</style></section>;
}


