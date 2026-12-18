"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CreditCard, Search, Eye, RefreshCw, Store, Scissors, Coffee, Croissant,
  Dumbbell, ShoppingBag, Utensils, Check, Gift, CalendarDays, ShieldCheck, X,
  ChevronLeft, ChevronRight, AlertCircle, UserRound,
} from "lucide-react";
import { useIdiomaPanel } from "../../EstructuraPanel";
import QRPersonalCliente from "../QRPersonalCliente";
import { consultarProgramasEscaner, type ConfiguracionEscaner } from "../escanear-qr/AccionesProgramasEscaner";
import { consultarRecompensasEscaner, type RecompensaEscaner } from "../escanear-qr/AccionesRecompensasEscaner";

export type ClienteTarjeta = { id: string; full_name: string; phone: string | null; points_balance: number };
export type MarcaTarjeta = {
  name: string; category: string; primary: string; background: string; text: string;
  logo: string | null; banner: string | null; slogan: string | null; frame: string | null;
};
type Props = { clientes: ClienteTarjeta[]; marca: MarcaTarjeta | null; estado: "ok" | "error" | "acceso" };
type Vista = {
  id: string; version: number; cargando: boolean;
  configuracion: ConfiguracionEscaner | null; premios: RecompensaEscaner[] | null;
  serverTime: string; errorProgramas: boolean; errorPremios: boolean;
};

// Estilos exclusivos del módulo. No dependen de que Tailwind esté instalado
// y respetan las variables de tema del panel. No modifican el QR ni el motor.
const ESTILOS_TARJETAS = `
.fp-tarjetas { width:100%; max-width:1440px; margin:0 auto; padding:18px 16px 28px; color:var(--fp-text,inherit); font-size:14px; line-height:1.45; }
.fp-tarjetas, .fp-tarjetas *, .fp-tarjetas *::before, .fp-tarjetas *::after { box-sizing:border-box; }
.fp-tarjetas h1,.fp-tarjetas h2,.fp-tarjetas h3,.fp-tarjetas h4,.fp-tarjetas p { margin:0; }
.fp-tarjetas .fp-td-panel { border:1px solid var(--fp-border,rgba(128,128,128,.35)); border-radius:16px; padding:16px; background:var(--fp-surface,transparent); min-width:0; }
.fp-tarjetas .fp-td-boton { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:44px; border:1px solid var(--fp-border,rgba(128,128,128,.45)); border-radius:9px; padding:9px 13px; background:transparent; color:inherit; font:inherit; font-weight:600; font-size:14px; text-decoration:none; cursor:pointer; text-align:center; }
.fp-tarjetas .fp-td-boton svg,.fp-tarjetas .fp-td-boton [class~="shrink-0"] { flex-shrink:0; }
.fp-tarjetas .fp-td-boton:hover:not(:disabled) { background:rgba(128,128,128,.12); }
.fp-tarjetas .fp-td-boton[aria-pressed="true"] { border-color:#2563EB; background:#2563EB; color:#fff; }
.fp-tarjetas .fp-td-boton[aria-pressed="true"]:hover { background:#1d4ed8; }
.fp-tarjetas .fp-td-boton:disabled,.fp-tarjetas .fp-td-slot-nav:disabled { opacity:.4; cursor:not-allowed; }
.fp-tarjetas .fp-td-slot-nav { display:inline-flex; align-items:center; justify-content:center; min-width:36px; min-height:36px; background:transparent; color:inherit; font:inherit; cursor:pointer; }
.fp-tarjetas :is(.fp-td-boton,.fp-td-slot-nav,input):focus-visible { outline:2px solid #14B8A6; outline-offset:3px; }
.fp-tarjetas .fp-td-search { color:inherit; width:100%; }
.fp-tarjetas .fp-td-search input { color:inherit; font:inherit; width:100%; min-width:0; border:0; padding:5px 2px; background:transparent; outline-offset:2px; }
.fp-tarjetas .fp-td-search input::placeholder { color:inherit; opacity:.65; }
.fp-tarjetas .fp-td-marca { isolation:isolate; }
.fp-tarjetas .fp-td-banner { display:block; }
.fp-tarjetas .fp-td-qr { min-width:0; overflow-wrap:anywhere; }
.fp-tarjetas .fp-td-qr img,.fp-tarjetas .fp-td-qr canvas { max-width:100%; height:auto; }
.fp-tarjetas [class~="flex"] { display:flex; }
.fp-tarjetas [class~="grid"] { display:grid; }
.fp-tarjetas [class~="inline"] { display:inline; vertical-align:middle; }
.fp-tarjetas [class~="hidden"] { display:none; }
.fp-tarjetas [class~="items-center"] { align-items:center; }
.fp-tarjetas [class~="items-start"] { align-items:flex-start; }
.fp-tarjetas [class~="place-items-center"] { place-items:center; }
.fp-tarjetas [class~="justify-center"] { justify-content:center; }
.fp-tarjetas [class~="justify-between"] { justify-content:space-between; }
.fp-tarjetas [class~="flex-wrap"] { flex-wrap:wrap; }
.fp-tarjetas [class~="flex-1"] { flex:1 1 0%; }
.fp-tarjetas [class~="shrink-0"] { flex-shrink:0; }
.fp-tarjetas [class~="min-w-0"] { min-width:0; }
.fp-tarjetas [class~="gap-1"] { gap:4px; }
.fp-tarjetas [class~="gap-1.5"] { gap:6px; }
.fp-tarjetas [class~="gap-2"] { gap:8px; }
.fp-tarjetas [class~="gap-3"] { gap:12px; }
.fp-tarjetas [class~="gap-5"] { gap:20px; }
.fp-tarjetas[class~="space-y-5"] > :not(style) ~ :not(style) { margin-top:20px; }
.fp-tarjetas [class~="space-y-2"] > * + * { margin-top:8px; }
.fp-tarjetas [class~="space-y-3"] > * + * { margin-top:12px; }
.fp-tarjetas [class~="space-y-4"] > * + * { margin-top:16px; }
.fp-tarjetas [class~="w-full"] { width:100%; }
.fp-tarjetas [class~="h-full"] { height:100%; }
.fp-tarjetas [class~="h-8"] { height:32px; }
.fp-tarjetas [class~="w-8"] { width:32px; }
.fp-tarjetas [class~="h-10"] { height:40px; }
.fp-tarjetas [class~="w-10"] { width:40px; }
.fp-tarjetas [class~="h-14"] { height:56px; }
.fp-tarjetas [class~="w-14"] { width:56px; }
.fp-tarjetas [class~="h-24"] { height:96px; }
.fp-tarjetas [class~="min-h-9"] { min-height:36px; }
.fp-tarjetas [class~="min-h-48"] { min-height:192px; }
.fp-tarjetas [class~="object-cover"] { object-fit:cover; }
.fp-tarjetas [class~="overflow-hidden"] { overflow:hidden; }
.fp-tarjetas [class~="rounded"] { border-radius:6px; }
.fp-tarjetas [class~="rounded-lg"] { border-radius:9px; }
.fp-tarjetas [class~="rounded-xl"] { border-radius:12px; }
.fp-tarjetas [class~="rounded-2xl"] { border-radius:16px; }
.fp-tarjetas [class~="rounded-full"] { border-radius:999px; }
.fp-tarjetas [class~="border"] { border:1px solid var(--fp-border,rgba(128,128,128,.35)); }
.fp-tarjetas [class~="border-2"] { border:2px solid var(--fp-border,rgba(128,128,128,.35)); }
.fp-tarjetas [class~="border-t"] { border-top:1px solid var(--fp-border,rgba(128,128,128,.35)); }
.fp-tarjetas [class~="border-blue-500"] { border-color:#3b82f6; }
.fp-tarjetas [class~="border-slate-500/30"] { border-color:var(--fp-border,rgba(128,128,128,.35)); }
.fp-tarjetas [class~="border-slate-500/40"] { border-color:var(--fp-border,rgba(128,128,128,.45)); }
.fp-tarjetas [class~="bg-blue-500/5"] { background:rgba(59,130,246,.06); }
.fp-tarjetas [class~="bg-blue-500/15"] { background:rgba(59,130,246,.15); }
.fp-tarjetas [class~="bg-transparent"] { background:transparent; }
.fp-tarjetas [class~="text-blue-500"] { color:#3b82f6; }
.fp-tarjetas [class~="text-teal-500"] { color:#14b8a6; }
.fp-tarjetas [class~="text-amber-500"] { color:#f59e0b; }
.fp-tarjetas [class~="font-bold"] { font-weight:700; }
.fp-tarjetas [class~="font-semibold"] { font-weight:600; }
.fp-tarjetas [class~="text-xs"] { font-size:12px; line-height:1.45; }
.fp-tarjetas [class~="text-sm"] { font-size:14px; line-height:1.45; }
.fp-tarjetas [class~="text-lg"] { font-size:18px; line-height:1.35; }
.fp-tarjetas [class~="text-xl"] { font-size:20px; line-height:1.3; }
.fp-tarjetas [class~="text-2xl"] { font-size:24px; line-height:1.3; }
.fp-tarjetas [class~="text-3xl"] { font-size:30px; line-height:1.2; }
.fp-tarjetas [class~="text-[11px]"] { font-size:11px; line-height:1.4; }
.fp-tarjetas [class~="opacity-75"] { opacity:.75; }
.fp-tarjetas [class~="opacity-80"] { opacity:.8; }
.fp-tarjetas [class~="opacity-85"] { opacity:.85; }
.fp-tarjetas [class~="break-words"] { overflow-wrap:anywhere; }
.fp-tarjetas [class~="whitespace-pre-wrap"] { white-space:pre-wrap; }
.fp-tarjetas [class~="text-center"] { text-align:center; }
.fp-tarjetas [class~="text-right"] { text-align:right; }
.fp-tarjetas [class~="p-1"] { padding:4px; }
.fp-tarjetas [class~="p-2"] { padding:8px; }
.fp-tarjetas [class~="p-3"] { padding:12px; }
.fp-tarjetas [class~="p-4"] { padding:16px; }
.fp-tarjetas [class~="pt-2"] { padding-top:8px; }
.fp-tarjetas [class~="pt-3"] { padding-top:12px; }
.fp-tarjetas [class~="py-5"] { padding-top:20px; padding-bottom:20px; }
.fp-tarjetas [class~="mt-1"] { margin-top:4px; }
.fp-tarjetas [class~="mt-3"] { margin-top:12px; }
.fp-tarjetas [class~="mb-3"] { margin-bottom:12px; }
.fp-tarjetas [class~="mr-1"] { margin-right:4px; }
.fp-tarjetas [class~="mx-auto"] { display:block; margin-left:auto; margin-right:auto; }
.fp-tarjetas [class~="scroll-mt-24"] { scroll-margin-top:96px; }
.fp-tarjetas [class~="animate-spin"] { animation:fp-td-giro 1s linear infinite; }
@keyframes fp-td-giro { to { transform:rotate(360deg); } }
@media (min-width:640px) {
  .fp-tarjetas { padding:24px; }
  .fp-tarjetas .fp-td-panel { padding:20px; }
  .fp-tarjetas [class~="sm:text-3xl"] { font-size:30px; line-height:1.25; }
  .fp-tarjetas [class~="sm:h-28"] { height:112px; }
}
@media (min-width:1024px) {
  .fp-tarjetas .fp-td-columnas { grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
  .fp-tarjetas [class~="lg:flex"] { display:flex; }
}
@media (prefers-reduced-motion:reduce) {
  .fp-tarjetas [class~="animate-spin"] { animation:none; }
}
`;

const TEXTOS = {
  ES: { title:"Tarjetas digitales", subtitle:"Consulta las tarjetas de tus clientes. Su progreso se actualiza con las operaciones registradas.", back:"Volver al inicio", count:"Tarjetas de clientes", search:"Buscar por nombre o teléfono", view:"Vista previa", close:"Cerrar vista previa", refresh:"Actualizar", noClients:"No hay clientes registrados.", noResults:"No se encontraron clientes.", access:"No tienes acceso autorizado a un negocio activo.", error:"No pudimos consultar los datos. Intenta nuevamente.", preview:"Vista previa de la tarjeta", general:"Saldo general de puntos", programs:"Programas de fidelización", empty:"No hay programas vigentes disponibles.", reward:"Recompensas disponibles", until:"Reclamar hasta", progress:"Progreso del ciclo", cycles:"Ciclos completados", valid:"Vigente hasta", noEnd:"Sin fecha de finalización", transition:"Programas en transición", inactive:"La acumulación de este programa no está disponible.", transitionEnd:"Fin de transición", stored:"Progreso registrado; la operación definitiva se valida en el servidor.", disabled:"La acumulación no está habilitada actualmente.", loading:"Consultando progreso y recompensas…", rewardsError:"No se pudo comprobar la disponibilidad de recompensas.", programsError:"No se pudieron consultar los programas.", personal:"QR personal del cliente", accessPending:"El enlace privado y el acceso del consumidor se habilitarán en su fase de desarrollo.", noReward:"No hay recompensas disponibles para reclamar.", previous:"Anterior", next:"Siguiente", slots:"Casillas", invalidGoal:"Meta no disponible", client:"Cliente", points:"puntos", noPhone:"Sin teléfono", by:"Con tecnología FidelizaPRO", profile:"Gestionar puntos", list:"Clientes" },
  EN: { title:"Digital cards", subtitle:"View your customers’ cards. Progress updates from recorded transactions.", back:"Back to home", count:"Customer cards", search:"Search by name or phone", view:"Preview", close:"Close preview", refresh:"Refresh", noClients:"No registered customers.", noResults:"No customers found.", access:"You do not have authorized access to an active business.", error:"We could not retrieve the data. Try again.", preview:"Card preview", general:"General points balance", programs:"Loyalty programs", empty:"No current programs available.", reward:"Available rewards", until:"Claim by", progress:"Cycle progress", cycles:"Completed cycles", valid:"Valid until", noEnd:"No end date", transition:"Programs in transition", inactive:"Accumulation for this program is unavailable.", transitionEnd:"Transition ends", stored:"Recorded progress; final transactions are validated by the server.", disabled:"Accumulation is currently disabled.", loading:"Checking progress and rewards…", rewardsError:"Could not verify reward availability.", programsError:"Could not retrieve programs.", personal:"Customer personal QR", accessPending:"Private links and consumer access will be enabled in their development phase.", noReward:"No rewards available to claim.", previous:"Previous", next:"Next", slots:"Stamps", invalidGoal:"Target unavailable", client:"Customer", points:"points", noPhone:"No phone", by:"Powered by FidelizaPRO", profile:"Manage points", list:"Customers" },
  PT: { title:"Cartões digitais", subtitle:"Consulte os cartões dos clientes. O progresso é atualizado pelas operações registradas.", back:"Voltar ao início", count:"Cartões de clientes", search:"Buscar por nome ou telefone", view:"Prévia", close:"Fechar prévia", refresh:"Atualizar", noClients:"Nenhum cliente cadastrado.", noResults:"Nenhum cliente encontrado.", access:"Você não tem acesso autorizado a um negócio ativo.", error:"Não foi possível consultar os dados. Tente novamente.", preview:"Prévia do cartão", general:"Saldo geral de pontos", programs:"Programas de fidelidade", empty:"Não há programas vigentes disponíveis.", reward:"Recompensas disponíveis", until:"Resgatar até", progress:"Progresso do ciclo", cycles:"Ciclos concluídos", valid:"Válido até", noEnd:"Sem data de término", transition:"Programas em transição", inactive:"O acúmulo deste programa não está disponível.", transitionEnd:"Fim da transição", stored:"Progresso registrado; a operação final é validada pelo servidor.", disabled:"O acúmulo não está habilitado no momento.", loading:"Consultando progresso e recompensas…", rewardsError:"Não foi possível verificar as recompensas.", programsError:"Não foi possível consultar os programas.", personal:"QR pessoal do cliente", accessPending:"O link privado e o acesso do consumidor serão habilitados em sua fase de desenvolvimento.", noReward:"Nenhuma recompensa disponível para resgate.", previous:"Anterior", next:"Próximo", slots:"Selos", invalidGoal:"Meta indisponível", client:"Cliente", points:"pontos", noPhone:"Sem telefone", by:"Tecnologia FidelizaPRO", profile:"Gerenciar pontos", list:"Clientes" },
  FR: { title:"Cartes numériques", subtitle:"Consultez les cartes de vos clients. La progression suit les opérations enregistrées.", back:"Retour à l’accueil", count:"Cartes clients", search:"Rechercher par nom ou téléphone", view:"Aperçu", close:"Fermer l’aperçu", refresh:"Actualiser", noClients:"Aucun client enregistré.", noResults:"Aucun client trouvé.", access:"Vous n’avez pas accès à une entreprise active.", error:"Impossible de consulter les données. Réessayez.", preview:"Aperçu de la carte", general:"Solde général de points", programs:"Programmes de fidélité", empty:"Aucun programme en cours disponible.", reward:"Récompenses disponibles", until:"À réclamer avant", progress:"Progression du cycle", cycles:"Cycles terminés", valid:"Valable jusqu’au", noEnd:"Sans date de fin", transition:"Programmes en transition", inactive:"Le cumul de ce programme est indisponible.", transitionEnd:"Fin de la transition", stored:"Progression enregistrée ; les opérations finales sont validées sur le serveur.", disabled:"Le cumul est actuellement désactivé.", loading:"Consultation de la progression et des récompenses…", rewardsError:"Impossible de vérifier les récompenses.", programsError:"Impossible de consulter les programmes.", personal:"QR personnel du client", accessPending:"Le lien privé et l’accès client seront activés lors de leur phase de développement.", noReward:"Aucune récompense disponible.", previous:"Précédent", next:"Suivant", slots:"Tampons", invalidGoal:"Objectif indisponible", client:"Client", points:"points", noPhone:"Sans téléphone", by:"Propulsé par FidelizaPRO", profile:"Gérer les points", list:"Clients" },
  IT: { title:"Carte digitali", subtitle:"Consulta le carte dei clienti. Il progresso si aggiorna dalle operazioni registrate.", back:"Torna all’inizio", count:"Carte clienti", search:"Cerca per nome o telefono", view:"Anteprima", close:"Chiudi anteprima", refresh:"Aggiorna", noClients:"Nessun cliente registrato.", noResults:"Nessun cliente trovato.", access:"Non hai accesso autorizzato a un’attività attiva.", error:"Impossibile consultare i dati. Riprova.", preview:"Anteprima della carta", general:"Saldo generale punti", programs:"Programmi fedeltà", empty:"Nessun programma in corso disponibile.", reward:"Premi disponibili", until:"Riscatta entro", progress:"Progresso del ciclo", cycles:"Cicli completati", valid:"Valido fino al", noEnd:"Senza data di fine", transition:"Programmi in transizione", inactive:"L’accumulo di questo programma non è disponibile.", transitionEnd:"Fine transizione", stored:"Progresso registrato; le operazioni finali sono convalidate dal server.", disabled:"L’accumulo non è attualmente abilitato.", loading:"Consultazione di progressi e premi…", rewardsError:"Impossibile verificare i premi.", programsError:"Impossibile consultare i programmi.", personal:"QR personale del cliente", accessPending:"Il link privato e l’accesso del cliente saranno abilitati nella fase di sviluppo prevista.", noReward:"Nessun premio disponibile da riscattare.", previous:"Precedente", next:"Successivo", slots:"Timbri", invalidGoal:"Obiettivo non disponibile", client:"Cliente", points:"punti", noPhone:"Senza telefono", by:"Tecnologia FidelizaPRO", profile:"Gestisci punti", list:"Clienti" },
};
const CONDICIONES = {
  ES:{min:"Importe mínimo",max:"Importe máximo",service:"Servicio elegible"},
  EN:{min:"Minimum amount",max:"Maximum amount",service:"Eligible service"},
  PT:{min:"Valor mínimo",max:"Valor máximo",service:"Serviço elegível"},
  FR:{min:"Montant minimum",max:"Montant maximum",service:"Service admissible"},
  IT:{min:"Importo minimo",max:"Importo massimo",service:"Servizio idoneo"}
};
const LOCALES = { ES:"es-CO", EN:"en-US", PT:"pt-BR", FR:"fr-FR", IT:"it-IT" };
type Textos = typeof TEXTOS.ES;
const normalizar = (valor: string) => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function iconoSector(categoria: string, nombre: string) {
  const valor = normalizar(categoria + " " + nombre);
  if (/barber|peluquer|hair|salon|belleza|beauty/.test(valor)) return Scissors;
  if (/caf[eé]|coffee|cafeter/.test(valor)) return Coffee;
  if (/panader|bakery|pasteler|reposter/.test(valor)) return Croissant;
  if (/gimnas|fitness|gym|deporte/.test(valor)) return Dumbbell;
  if (/restaurant|comida|alimenta|food|gastronom/.test(valor)) return Utensils;
  if (/tienda|comercio|retail|shop|supermerc|insumo/.test(valor)) return ShoppingBag;
  return Store;
}
function luminancia(hex: string) {
  const canales = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return canales[0]*0.2126 + canales[1]*0.7152 + canales[2]*0.0722;
}
function contraste(a:string,b:string) {
  const x=luminancia(a), y=luminancia(b);
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}
function colorLegible(fondo:string) { return contraste("#FFFFFF",fondo) >= contraste("#111827",fondo) ? "#FFFFFF" : "#111827"; }
const fechaOrden = (f: string | null | undefined) => f && Number.isFinite(Date.parse(f)) ? Date.parse(f) : Number.MAX_SAFE_INTEGER;

// Las casillas representan el progreso real. Para metas grandes se paginan
// sin reducir la meta ni fabricar casillas de más.
function Casillas({ meta, acumuladas, marca, t, locale }:{ meta:number; acumuladas:number; marca:MarcaTarjeta; t:Textos; locale:string }) {
  const [pagina,setPagina]=useState(0);
  const Icono = iconoSector(marca.category, marca.name);
  const numero = (v:number) => new Intl.NumberFormat(locale).format(v);
  if (!Number.isSafeInteger(meta) || meta <= 0 || !Number.isSafeInteger(acumuladas) || acumuladas < 0) return <p className="text-sm">{t.invalidGoal}</p>;
  const porPagina=48, paginas=Math.ceil(meta/porPagina), actual=Math.min(pagina,paginas-1);
  const desde=actual*porPagina, hasta=Math.min(meta,desde+porPagina);
  const hechas=Math.min(acumuladas, meta);
  return <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-1.5" role="img" aria-label={t.progress+": "+numero(hechas)+"/"+numero(meta)}>
      {Array.from({length:hasta-desde},(_,i)=>{
        const completada=desde+i<hechas;
        return <span key={desde+i} aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border" style={{background:completada?marca.primary:"transparent",borderColor:marca.primary,color:completada?colorLegible(marca.primary):(contraste(marca.primary,marca.background)>=3?marca.primary:colorLegible(marca.background))}}>
          {completada?<Check size={17} strokeWidth={3}/>:<Icono size={16}/>}
        </span>;
      })}
    </div>
    {paginas>1&&<div className="flex flex-wrap items-center gap-2 text-xs">
      <button type="button" aria-label={t.previous} disabled={actual===0} onClick={()=>setPagina(actual-1)} className="fp-td-slot-nav rounded border p-1 disabled:opacity-40"><ChevronLeft size={16}/></button>
      <span>{t.slots} {numero(desde+1)}–{numero(hasta)} / {numero(meta)}</span>
      <button type="button" aria-label={t.next} disabled={actual>=paginas-1} onClick={()=>setPagina(actual+1)} className="fp-td-slot-nav rounded border p-1 disabled:opacity-40"><ChevronRight size={16}/></button>
    </div>}
  </div>;
}

export default function TarjetasDigitales({ clientes, marca, estado }:Props) {
  const idioma=useIdiomaPanel();
  const t=TEXTOS[idioma] ?? TEXTOS.ES;
  const locale=LOCALES[idioma] ?? LOCALES.ES;
  const tc=CONDICIONES[idioma] ?? CONDICIONES.ES;
  const router=useRouter();
  const [busqueda,setBusqueda]=useState("");
  const [paginaClientes,setPaginaClientes]=useState(0);
  const refVista=useRef<HTMLElement>(null);
  const [seleccion,setSeleccion]=useState<string|null>(null);
  const [version,setVersion]=useState(0);
  const [vista,setVista]=useState<Vista|null>(null);
  const seleccionado=estado==="ok"?clientes.find(c=>c.id===seleccion):undefined;
  const id=seleccionado?.id ?? null;

  useEffect(()=>{
    if(id && window.matchMedia("(max-width: 1023px)").matches) refVista.current?.scrollIntoView({block:"start"});
  },[id]);

  useEffect(()=>{
    if(!id) return;
    let cancelado=false;
    setVista({id,version,cargando:true,configuracion:null,premios:null,serverTime:"",errorProgramas:false,errorPremios:false});
    void (async()=>{
      const [p,r]=await Promise.allSettled([consultarProgramasEscaner(id),consultarRecompensasEscaner(id)]);
      if(cancelado) return;
      const configuracion=p.status==="fulfilled"&&p.value.success===true&&p.value.configuracion.customer_id===id?p.value.configuracion:null;
      const recompensa=r.status==="fulfilled"&&r.value.success===true&&Number.isFinite(Date.parse(r.value.server_time))?r.value:null;
      setVista({id,version,cargando:false,configuracion,premios:recompensa?.recompensas??null,serverTime:recompensa?.server_time??"",errorProgramas:!configuracion,errorPremios:!recompensa});
    })();
    return ()=>{cancelado=true;};
  },[id,version]);

  const vigente=vista&&vista.id===id&&vista.version===version?vista:null;
  const configuracion=vigente?.configuracion;
  const zona=configuracion?.time_zone||"UTC";
  const numero=(v:number)=>new Intl.NumberFormat(locale).format(v);
  const moneda=(v:number,c:string|null|undefined)=>{
    const divisa=c||configuracion?.currency_code;
    try{return new Intl.NumberFormat(locale,{style:"currency",currency:divisa,currencyDisplay:"code"}).format(v);}
    catch{return numero(v)+(divisa?" "+divisa:"");}
  };
  const fecha=(v:string)=>{
    try {
      const dia=/^\d{4}-\d{2}-\d{2}$/.test(v);
      return new Intl.DateTimeFormat(locale,dia?{dateStyle:"medium",timeZone:"UTC"}:{dateStyle:"medium",timeStyle:"short",timeZone:zona}).format(new Date(dia?v+"T00:00:00Z":v));
    } catch {return "—";}
  };
  const premios=(vigente?.premios??[]).filter(r=>r.status==="available"&&r.can_redeem&&Date.parse(r.expires_at)>Date.parse(vigente?.serverTime??"")).sort((a,b)=>fechaOrden(a.expires_at)-fechaOrden(b.expires_at));
  const programas=[...(configuracion?.programs??[])].sort((a,b)=>
    Number(b.accumulated_quantity>0)-Number(a.accumulated_quantity>0)||fechaOrden(a.expires_at)-fechaOrden(b.expires_at));
  const textoBusqueda=normalizar(busqueda.trim());
  const visibles=clientes.filter(c=>normalizar(c.full_name+" "+(c.phone??"")).includes(textoBusqueda));
  const paginasClientes=Math.max(1,Math.ceil(visibles.length/20));
  const paginaActual=Math.min(paginaClientes,paginasClientes-1);
  const cardClass="fp-td-panel";
  const boton="fp-td-boton";
  const colorTexto=marca&&contraste(marca.text,marca.background)>=4.5?marca.text:colorLegible(marca?.background??"#111827");
  const Sector=marca?iconoSector(marca.category,marca.name):Store;

  function actualizar() { setVersion(v=>v+1); router.refresh(); }

  return <main className="fp-tarjetas space-y-5">
    <style>{ESTILOS_TARJETAS}</style>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl"><CreditCard className="shrink-0 text-blue-500"/>{t.title}</h1><p className="mt-1 text-sm opacity-75">{t.subtitle}</p></div>
      <button type="button" onClick={actualizar} className={boton}><RefreshCw size={17}/>{t.refresh}</button>
    </header>
    {estado!=="ok"||!marca?<div role="alert" className={cardClass+" flex gap-2"}><AlertCircle size={20} className="shrink-0 text-amber-500"/>{estado==="acceso"?t.access:t.error}</div>:<>
      <section className={cardClass+" flex items-center justify-between"}>
        <div><p className="text-sm opacity-75">{t.count}</p><p className="mt-1 text-3xl font-bold text-teal-500">{numero(clientes.length)}</p></div><CreditCard size={28} className="text-teal-500"/>
      </section>
      <div className="fp-td-columnas grid items-start gap-5">
        <section className={cardClass+" min-w-0 space-y-3"}>
          <h2 className="text-lg font-bold">{t.list}</h2>
          <label className="fp-td-search flex items-center gap-2 rounded-lg border border-slate-500/40 p-2"><Search size={19} className="shrink-0 opacity-75"/><input aria-label={t.search} placeholder={t.search} value={busqueda} onChange={e=>{setBusqueda(e.target.value);setPaginaClientes(0);}} className="min-h-9 min-w-0 flex-1 bg-transparent text-sm outline-none"/></label>
          {!visibles.length&&<p className="py-5 text-sm opacity-75">{clientes.length?t.noResults:t.noClients}</p>}
          {visibles.slice(paginaActual*20,(paginaActual+1)*20).map(c=><article key={c.id} className={"rounded-xl border p-3 "+(id===c.id?"border-blue-500 bg-blue-500/5":"border-slate-500/30")}>
            <div className="flex items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-500/15 text-blue-500"><UserRound size={22}/></div><div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{c.full_name}</h3><p className="break-words text-xs opacity-75">{c.phone||t.noPhone}</p></div><div className="shrink-0 text-right"><p className="font-bold text-teal-500">{numero(c.points_balance)}</p><p className="text-xs opacity-75">{t.points}</p></div></div>
            <button type="button" aria-pressed={id===c.id} onClick={()=>{setSeleccion(c.id);setVersion(v=>v+1);}} className={boton+" mt-3 w-full"}><Eye size={17}/>{t.view}</button>
          </article>)}
          {paginasClientes>1&&<div className="flex items-center justify-center gap-3">
            <button type="button" className={boton+" disabled:opacity-40"} aria-label={t.previous} disabled={paginaActual===0} onClick={()=>setPaginaClientes(paginaActual-1)}><ChevronLeft size={17}/></button>
            <span className="text-sm">{numero(paginaActual+1)} / {numero(paginasClientes)}</span>
            <button type="button" className={boton+" disabled:opacity-40"} aria-label={t.next} disabled={paginaActual>=paginasClientes-1} onClick={()=>setPaginaClientes(paginaActual+1)}><ChevronRight size={17}/></button>
          </div>}
        </section>
        {seleccionado?<section ref={refVista} className={cardClass+" min-w-0 space-y-4 scroll-mt-24"} aria-label={t.preview}>
          <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold">{t.preview}</h2><button type="button" className={boton} aria-label={t.close} onClick={()=>setSeleccion(null)}><X size={18}/></button></div>
          <div key={seleccionado.id} className="fp-td-marca overflow-hidden rounded-2xl" style={{background:marca.background,color:colorTexto,border:marca.frame==="sin_marco"?"1px solid transparent":"1px solid "+marca.primary}}>
            {marca.banner&&<img src={marca.banner} alt="" className="fp-td-banner h-24 w-full object-cover sm:h-28"/>}
            <div className="space-y-4 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2" style={{borderColor:marca.primary}}>{marca.logo?<img src={marca.logo} alt={marca.name} className="h-full w-full object-cover"/>:<Sector size={25}/>}</div>
                <div className="min-w-0"><h3 className="break-words text-xl font-bold">{marca.name}</h3>{marca.category&&<p className="break-words text-xs opacity-80">{marca.category}</p>}{marca.slogan&&<p className="break-words text-xs opacity-80">{marca.slogan}</p>}</div>
              </div>
              <div className="rounded-xl border p-3" style={{borderColor:marca.primary+"88"}}><p className="text-xs opacity-80">{t.client}</p><p className="break-words font-bold">{seleccionado.full_name}</p><p className="mt-3 text-xs opacity-80">{t.general}</p><p className="text-2xl font-bold">{numero(seleccionado.points_balance)}</p></div>
              {!vigente||vigente.cargando?<p className="flex items-center gap-2 text-sm" role="status"><RefreshCw size={16} className="animate-spin"/>{t.loading}</p>:<>
                <section className="space-y-2">
                  <h4 className="flex items-center gap-2 font-bold"><Gift size={19}/>{t.reward}</h4>
                  {vigente.errorPremios?<p role="alert" className="text-sm">{t.rewardsError}</p>:premios.length?premios.map(r=><article key={r.earned_reward_id} className="rounded-xl border p-3" style={{borderColor:marca.primary,background:marca.primary+"15"}}><p className="break-words font-semibold">{r.reward_name}</p><p className="mt-1 text-xs">{t.until}: {fecha(r.expires_at)}</p></article>):<p className="text-xs opacity-80">{t.noReward}</p>}
                </section>
                <section className="space-y-2">
                  <h4 className="font-bold">{t.programs}</h4>
                  {vigente.errorProgramas?<p role="alert" className="text-sm">{t.programsError}</p>:<>
                    {!configuracion?.loyalty_engine_enabled&&<p className="text-xs">{t.disabled}</p>}
                    {!programas.length&&<p className="text-xs opacity-80">{t.empty}</p>}
                    {programas.map(p=><article key={p.program_id} className="space-y-2 rounded-xl border p-3" style={{borderColor:marca.primary+"88"}}>
                      <p className="break-words font-bold">{p.name}</p>
                      <p className="break-words text-sm"><Gift size={15} className="mr-1 inline"/>{p.reward_name}</p>
                      {p.description&&<p className="whitespace-pre-wrap break-words text-xs opacity-85">{p.description}</p>}
                      {p.minimum_amount!=null&&<p className="text-xs">{tc.min}: {moneda(p.minimum_amount,p.currency_code)}</p>}
                      {p.maximum_amount!=null&&<p className="text-xs">{tc.max}: {moneda(p.maximum_amount,p.currency_code)}</p>}
                      {p.service_name&&<p className="text-xs">{tc.service}: {p.service_name}</p>}
                      <p className="text-xs font-semibold">{t.progress}: {numero(p.accumulated_quantity)}/{numero(p.effective_target_quantity)}</p>
                      <Casillas meta={p.effective_target_quantity} acumuladas={p.accumulated_quantity} marca={marca} t={t} locale={locale}/>
                      <p className="text-xs">{t.cycles}: {numero(p.completed_cycles)}</p>
                      <p className="flex flex-wrap items-center gap-1 text-xs"><CalendarDays size={14}/>{p.expires_at?t.valid+": "+fecha(p.expires_at):t.noEnd}</p>
                    </article>)}
                    {!!configuracion?.transition_programs.length&&<><h4 className="pt-2 text-sm font-semibold">{t.transition}</h4>{configuracion.transition_programs.map(p=><article key={p.program_id} className="space-y-2 rounded-xl border p-3" style={{borderColor:marca.primary+"55"}}><p className="break-words font-semibold">{p.name}</p><p className="text-xs">{p.reward_name}</p><p className="text-xs">{t.inactive}</p><p className="text-xs">{t.progress}: {numero(p.accumulated_quantity)}/{numero(p.effective_target_quantity)}</p><Casillas meta={p.effective_target_quantity} acumuladas={p.accumulated_quantity} marca={marca} t={t} locale={locale}/>{p.closing_deadline_at&&<p className="text-xs">{t.transitionEnd}: {fecha(p.closing_deadline_at)}</p>}</article>)}</>}
                    <p className="text-xs opacity-80">{t.stored}</p>
                  </>}
                </section>
              </>}
              <p className="border-t pt-3 text-center text-[11px] opacity-80" style={{borderColor:marca.primary+"55"}}>{t.by}</p>
            </div>
          </div>
          <div className="fp-td-qr"><h3 className="text-sm font-semibold">{t.personal}</h3><QRPersonalCliente clienteId={seleccionado.id} clienteNombre={seleccionado.full_name} idioma={idioma}/></div>
          <Link href={`/panel/clientes/${seleccionado.id}/puntos`} className={boton+" w-full"}><Gift size={17}/>{t.profile}</Link>
          <div className="flex gap-2 rounded-lg border border-slate-500/30 p-3 text-xs opacity-80"><ShieldCheck size={18} className="shrink-0 text-teal-500"/>{t.accessPending}</div>
        </section>:<section className={cardClass+" hidden min-h-48 items-center justify-center text-center lg:flex"}><div><CreditCard size={36} className="mx-auto mb-3 text-blue-500"/><p className="text-sm opacity-75">{t.view}</p></div></section>}
      </div>
    </>}
  </main>;
}
