"use client";

// FidelizaPRO | NEG-36.1.4.2.3
// app/panel/membresia/MiMembresia.tsx
// Pantalla de consulta: datos reales procedentes de la RPC protegida.
import { useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard, Crown, CalendarDays, ShieldCheck, Users, Gift,
  FileText, Images, Tag, CircleCheck, Headset, RefreshCw,
  Info, ExternalLink, Image as ImageIcon
} from "lucide-react";
import { useIdiomaPanel } from "../EstructuraPanel";
import { obtenerLocale } from "../IdiomasPanel";

export type CapacidadClave =
  | "customers" | "active_programs" | "draft_programs"
  | "monthly_creations" | "program_images" | "active_promotions"
  | "promotion_images";
export type Capacidad = { used: number; max: number; scheduled?: number; max_bytes_per_image?: number };
export type PlanComparado = {
  clientes: number; programas_activos: number; borradores: number;
  creaciones_mes: number; imagenes_programas: number;
  bytes_por_imagen_programa: number; promociones_activas: number;
  imagenes_promociones: number; bytes_por_imagen_promocion: number;
};
export type Membresia = {
  business_id: string; business_name: string; time_zone: string;
  plan: "monthly" | "annual" | "lifetime";
  benefits_plan: "monthly" | "annual"; status: "active"; is_lifetime: boolean;
  period_start: string | null; period_end: string | null; server_time: string;
  capacity: Record<CapacidadClave, Capacidad>;
  plan_comparison: Record<"monthly" | "annual", PlanComparado>;
};
export type OpcionNegocio = { id: string; nombre: string };

const textos = {
  ES: {
    title:"Mi membresía",current:"Tu plan actual",monthly:"Plan mensual",annual:"Plan anual",lifetime:"Licencia vitalicia",
    active:"Activa",business:"Negocio",license:"Tipo de licencia",commercial:"Comercial",period:"Vigencia",
    permanent:"Sin vencimiento",until:"Vigente hasta",start:"Inicio del período",renewal:"Renovación",noRenewal:"No requiere renovación de pago",
    everyMonth:"Mensual",everyYear:"Anual",special:"Licencia especial FidelizaPRO",specialHelp:"Incluye los beneficios del plan anual sin pagos de renovación.",
    capacity:"Capacidad y consumo",customers:"Clientes registrados",active_programs:"Programas activos",draft_programs:"Programas en borrador",
    monthly_creations:"Creaciones de programas del mes",program_images:"Imágenes de programas",active_promotions:"Promociones activas",
    promotion_images:"Imágenes de promociones",available:"disponibles",over:"Límite superado",scheduled:"programadas",imageLimit:"Máximo por imagen",
    notePromo:"Las promociones programadas también están sujetas al límite de coincidencia de fechas.",benefits:"Beneficios incluidos",
    basic:["Tarjetas digitales de fidelización","QR comercial permanente","Gestión de clientes y CRM","Promociones y recompensas","Programa de referidos","Personalización comercial","Agenda comercial"],
    advanced:["Estadísticas avanzadas","Exportación de datos a Excel","Funciones avanzadas de agenda"],plans:"Planes FidelizaPRO",
    currentBadge:"Plan actual",monthlyRenew:"Renovación mensual",annualRenew:"Renovación anual",manage:"Gestionar renovación",
    manageHelp:"Si compraste en Hotmart, ingresa con el correo de la compra y abre FidelizaPRO en Mis compras para consultar tu renovación o administrar el pago.",
    support:"¿Necesitas ayuda con tu membresía?",supportTitle:"Soporte FidelizaPRO",consult:"Consultar",
    supportHelp:"No compartas contraseñas ni datos de pago.",
    compare:"Comparar planes",refresh:"Actualizar",updated:"Datos consultados",choose:"Selecciona tu negocio",chooseHelp:"Selecciona el negocio del que quieres consultar la membresía.",
    none:"No encontramos una membresía activa disponible para tu cuenta.",error:"No pudimos consultar tu membresía. Inténtalo nuevamente.",
    noPrice:"Elige el plan disponible dentro de tu suscripción en Hotmart. Si no aparece la opción, consulta al soporte del productor. No compres otra suscripción para cambiar de plan.",planBenefit:"Beneficios del plan",back:"Volver al inicio",
    changePlan:"Cambiar de plan",billingHelp:"Ayuda con pagos",producerContact:"Contacto del productor",directSupport:"Abrir Centro de ayuda",supportPending:"El canal directo de soporte FidelizaPRO aún no está configurado."
  },
  EN: {
    title:"My membership",current:"Your current plan",monthly:"Monthly plan",annual:"Annual plan",lifetime:"Lifetime license",
    active:"Active",business:"Business",license:"License type",commercial:"Commercial",period:"Validity",permanent:"No expiration",until:"Valid until",start:"Period start",renewal:"Renewal",noRenewal:"No paid renewal required",
    everyMonth:"Monthly",everyYear:"Annual",special:"Special FidelizaPRO license",specialHelp:"Includes annual plan benefits without renewal payments.",
    capacity:"Capacity and usage",customers:"Registered customers",active_programs:"Active programs",draft_programs:"Draft programs",monthly_creations:"Program creations this month",program_images:"Program images",active_promotions:"Active promotions",promotion_images:"Promotion images",available:"available",over:"Limit exceeded",scheduled:"scheduled",imageLimit:"Maximum per image",
    notePromo:"Scheduled promotions are also subject to overlapping date limits.",benefits:"Included benefits",
    basic:["Digital loyalty cards","Permanent business QR","Customer management and CRM","Promotions and rewards","Referral program","Business personalization","Commercial agenda"],
    advanced:["Advanced statistics","Excel data export","Advanced agenda features"],plans:"FidelizaPRO plans",currentBadge:"Current plan",monthlyRenew:"Monthly renewal",annualRenew:"Annual renewal",manage:"Manage renewal",manageHelp:"If you purchased through Hotmart, sign in using your purchase email and open FidelizaPRO in My purchases to check renewal or manage payment.",
    support:"Need help with your membership?",supportTitle:"FidelizaPRO support",consult:"Consult",supportHelp:"Never share passwords or payment details.",
    compare:"Compare plans",refresh:"Refresh",updated:"Data retrieved",choose:"Select your business",chooseHelp:"Choose the business whose membership you want to view.",none:"No available active membership was found for your account.",error:"We could not retrieve your membership. Please try again.",noPrice:"Choose an available plan in your Hotmart subscription. If the option is unavailable, contact the producer’s support. Do not buy another subscription to switch plans.",planBenefit:"Plan benefits",back:"Back to home",
    changePlan:"Change plan",billingHelp:"Payment help",producerContact:"Producer contact",directSupport:"Open help center",supportPending:"The direct FidelizaPRO support channel is not configured yet."
  },
  PT: {
    title:"Minha assinatura",current:"Seu plano atual",monthly:"Plano mensal",annual:"Plano anual",lifetime:"Licença vitalícia",active:"Ativa",business:"Negócio",license:"Tipo de licença",commercial:"Comercial",period:"Validade",permanent:"Sem vencimento",until:"Válida até",start:"Início do período",renewal:"Renovação",noRenewal:"Não exige renovação paga",everyMonth:"Mensal",everyYear:"Anual",special:"Licença especial FidelizaPRO",specialHelp:"Inclui os benefícios do plano anual sem pagamentos de renovação.",
    capacity:"Capacidade e consumo",customers:"Clientes cadastrados",active_programs:"Programas ativos",draft_programs:"Programas em rascunho",monthly_creations:"Criações de programas no mês",program_images:"Imagens de programas",active_promotions:"Promoções ativas",promotion_images:"Imagens de promoções",available:"disponíveis",over:"Limite excedido",scheduled:"programadas",imageLimit:"Máximo por imagem",
    notePromo:"As promoções programadas também respeitam o limite de datas coincidentes.",benefits:"Benefícios incluídos",
    basic:["Cartões digitais de fidelidade","QR comercial permanente","Gestão de clientes e CRM","Promoções e recompensas","Programa de indicações","Personalização comercial","Agenda comercial"],advanced:["Estatísticas avançadas","Exportação de dados para Excel","Funções avançadas de agenda"],plans:"Planos FidelizaPRO",currentBadge:"Plano atual",monthlyRenew:"Renovação mensal",annualRenew:"Renovação anual",manage:"Gerenciar renovação",manageHelp:"Se você comprou pela Hotmart, entre com o e-mail da compra e abra FidelizaPRO em Minhas compras para consultar a renovação ou gerenciar o pagamento.",
    support:"Precisa de ajuda com sua assinatura?",supportTitle:"Suporte FidelizaPRO",consult:"Consultar",supportHelp:"Não compartilhe senhas nem dados de pagamento.",compare:"Comparar planos",refresh:"Atualizar",updated:"Dados consultados",choose:"Selecione seu negócio",chooseHelp:"Selecione o negócio cuja assinatura deseja consultar.",none:"Nenhuma assinatura ativa disponível para sua conta.",error:"Não foi possível consultar sua assinatura. Tente novamente.",noPrice:"Escolha um plano disponível na sua assinatura Hotmart. Se a opção não aparecer, consulte o suporte do produtor. Não compre outra assinatura para mudar de plano.",planBenefit:"Benefícios do plano",back:"Voltar ao início",
    changePlan:"Mudar de plano",billingHelp:"Ajuda com pagamentos",producerContact:"Contato do produtor",directSupport:"Abrir central de ajuda",supportPending:"O canal direto de suporte FidelizaPRO ainda não está configurado."
  },
  FR: {
    title:"Mon abonnement",current:"Votre offre actuelle",monthly:"Offre mensuelle",annual:"Offre annuelle",lifetime:"Licence à vie",active:"Active",business:"Commerce",license:"Type de licence",commercial:"Commerciale",period:"Validité",permanent:"Sans expiration",until:"Valide jusqu’au",start:"Début de période",renewal:"Renouvellement",noRenewal:"Aucun renouvellement payant",everyMonth:"Mensuel",everyYear:"Annuel",special:"Licence spéciale FidelizaPRO",specialHelp:"Inclut les avantages de l’offre annuelle sans paiement de renouvellement.",
    capacity:"Capacité et utilisation",customers:"Clients enregistrés",active_programs:"Programmes actifs",draft_programs:"Brouillons des programmes",monthly_creations:"Créations de programmes du mois",program_images:"Images de programmes",active_promotions:"Promotions actives",promotion_images:"Images promotionnelles",available:"disponibles",over:"Limite dépassée",scheduled:"programmées",imageLimit:"Maximum par image",
    notePromo:"Les promotions programmées sont aussi soumises à la limite des dates qui se chevauchent.",benefits:"Avantages inclus",basic:["Cartes de fidélité numériques","QR commercial permanent","Gestion des clients et CRM","Promotions et récompenses","Programme de parrainage","Personnalisation commerciale","Agenda commercial"],advanced:["Statistiques avancées","Exportation Excel","Fonctions avancées de l’agenda"],plans:"Offres FidelizaPRO",currentBadge:"Offre actuelle",monthlyRenew:"Renouvellement mensuel",annualRenew:"Renouvellement annuel",manage:"Gérer le renouvellement",manageHelp:"Si vous avez acheté via Hotmart, connectez-vous avec l’adresse utilisée lors de l’achat et ouvrez FidelizaPRO dans Mes achats pour consulter le renouvellement ou gérer le paiement.",
    support:"Besoin d’aide pour votre abonnement ?",supportTitle:"Assistance FidelizaPRO",consult:"Consulter",supportHelp:"Ne partagez ni mots de passe ni données de paiement.",compare:"Comparer les offres",refresh:"Actualiser",updated:"Données consultées",choose:"Sélectionnez votre commerce",chooseHelp:"Choisissez le commerce dont vous souhaitez consulter l’abonnement.",none:"Aucun abonnement actif disponible pour votre compte.",error:"Impossible de consulter votre abonnement. Réessayez.",noPrice:"Choisissez une offre disponible dans votre abonnement Hotmart. Si l’option n’apparaît pas, contactez l’assistance du producteur. N’achetez pas un autre abonnement pour changer d’offre.",planBenefit:"Avantages de l’offre",back:"Retour à l’accueil",
    changePlan:"Changer d’offre",billingHelp:"Aide aux paiements",producerContact:"Contact du producteur",directSupport:"Ouvrir le centre d’aide",supportPending:"Le canal direct d’assistance FidelizaPRO n’est pas encore configuré."
  },
  IT: {
    title:"Il mio abbonamento",current:"Il tuo piano attuale",monthly:"Piano mensile",annual:"Piano annuale",lifetime:"Licenza a vita",active:"Attiva",business:"Attività",license:"Tipo di licenza",commercial:"Commerciale",period:"Validità",permanent:"Senza scadenza",until:"Valido fino al",start:"Inizio periodo",renewal:"Rinnovo",noRenewal:"Nessun rinnovo a pagamento",everyMonth:"Mensile",everyYear:"Annuale",special:"Licenza speciale FidelizaPRO",specialHelp:"Include i vantaggi del piano annuale senza pagamenti di rinnovo.",
    capacity:"Capacità e utilizzo",customers:"Clienti registrati",active_programs:"Programmi attivi",draft_programs:"Bozze dei programmi",monthly_creations:"Creazioni di programmi del mese",program_images:"Immagini dei programmi",active_promotions:"Promozioni attive",promotion_images:"Immagini promozionali",available:"disponibili",over:"Limite superato",scheduled:"programmate",imageLimit:"Massimo per immagine",
    notePromo:"Le promozioni programmate sono soggette al limite di date sovrapposte.",benefits:"Vantaggi inclusi",basic:["Carte fedeltà digitali","QR commerciale permanente","Gestione clienti e CRM","Promozioni e premi","Programma di referral","Personalizzazione commerciale","Agenda commerciale"],advanced:["Statistiche avanzate","Esportazione dati in Excel","Funzioni avanzate agenda"],plans:"Piani FidelizaPRO",currentBadge:"Piano attuale",monthlyRenew:"Rinnovo mensile",annualRenew:"Rinnovo annuale",manage:"Gestisci rinnovo",manageHelp:"Se hai acquistato tramite Hotmart, accedi con l’email dell’acquisto e apri FidelizaPRO in I miei acquisti per consultare il rinnovo o gestire il pagamento.",
    support:"Hai bisogno di aiuto per il tuo abbonamento?",supportTitle:"Assistenza FidelizaPRO",consult:"Consulta",supportHelp:"Non condividere password o dati di pagamento.",compare:"Confronta i piani",refresh:"Aggiorna",updated:"Dati consultati",choose:"Seleziona la tua attività",chooseHelp:"Scegli l’attività di cui vuoi consultare l’abbonamento.",none:"Nessun abbonamento attivo disponibile per il tuo account.",error:"Impossibile consultare l’abbonamento. Riprova.",noPrice:"Scegli un piano disponibile nel tuo abbonamento Hotmart. Se l’opzione non compare, contatta il supporto del produttore. Non acquistare un altro abbonamento per cambiare piano.",planBenefit:"Vantaggi del piano",back:"Torna alla home",
    changePlan:"Cambia piano",billingHelp:"Aiuto con i pagamenti",producerContact:"Contatto del produttore",directSupport:"Apri il centro assistenza",supportPending:"Il canale diretto di assistenza FidelizaPRO non è ancora configurato."
  }
} as const;

// Destinos oficiales; nunca se genera un checkout ni se envía información del cliente.
const PORTAL_PAGOS = "https://consumer.hotmart.com/purchase";
const AYUDA_PAGOS = "https://help.hotmart.com/es/";


const metricas = [
  {key:"customers",Icon:Users,color:"#0D9488"},
  {key:"active_programs",Icon:Gift,color:"#2563EB"},
  {key:"draft_programs",Icon:FileText,color:"#CA8A04"},
  {key:"monthly_creations",Icon:CalendarDays,color:"#7C3AED"},
  {key:"program_images",Icon:Images,color:"#059669"},
  {key:"active_promotions",Icon:Tag,color:"#EA580C"},
  {key:"promotion_images",Icon:ImageIcon,color:"#0D9488"}
] as const;

export default function MiMembresia({
  datos, opciones, error
}: {
  datos: Membresia | null; opciones: OpcionNegocio[];
  error?: boolean;
}) {
  const idioma=useIdiomaPanel();
  const t=textos[idioma]??textos.ES;
  const locale=obtenerLocale(idioma);
  const router=useRouter();
  const [pendiente,iniciar]=useTransition();
  const last=useRef(0);
  const numero=(n:number)=>new Intl.NumberFormat(locale).format(n);
  const fecha=(s:string|null,conHora=false)=>{
    if(!s||!datos)return "—";
    try{return new Intl.DateTimeFormat(locale,{
      dateStyle:"medium", ...(conHora?{timeStyle:"short" as const}:{}),
      timeZone:datos.time_zone
    }).format(new Date(s));}catch{return "—";}
  };
  const actualizar=()=>{last.current=Date.now();iniciar(()=>router.refresh());};
  useEffect(()=>{
    const alVolver=()=>{
      if(document.visibilityState==="visible"&&Date.now()-last.current>30000){
        last.current=Date.now();router.refresh();
      }
    };
    window.addEventListener("focus",alVolver);
    document.addEventListener("visibilitychange",alVolver);
    return()=>{
      window.removeEventListener("focus",alVolver);
      document.removeEventListener("visibilitychange",alVolver);
    };
  },[router]);
  const nombrePlan=datos?.plan==="lifetime"?t.lifetime:datos?.plan==="annual"?t.annual:t.monthly;
  const anual=datos?.benefits_plan==="annual";
  const vitalicia=datos?.is_lifetime===true;

  return <section className="fpm" aria-labelledby="fpm-titulo">
    <style>{CSS}</style>
    <header className="fpm-head">
      <div className="fpm-row"><CreditCard size={27} color="#14B8A6" aria-hidden="true"/><h1 id="fpm-titulo">{t.title}</h1></div>
      <button type="button" className="fpm-button fpm-refresh" disabled={pendiente} onClick={actualizar}>
        <RefreshCw size={17} aria-hidden="true"/>{t.refresh}
      </button>
    </header>
    {opciones.length>1&&<div className="fpm-card fpm-picker">
      <label htmlFor="fpm-negocio">{t.choose}</label>
      <select id="fpm-negocio" value={datos?.business_id??""}
        onChange={e=>{if(e.target.value)router.push("/panel/membresia?negocio="+encodeURIComponent(e.target.value));}}>
        <option value="" disabled>{t.choose}</option>
        {opciones.map(o=><option key={o.id} value={o.id}>{o.nombre}</option>)}
      </select>
    </div>}
    {!datos?<div className="fpm-card fpm-notice" role={error?"alert":"status"}>
      <Info size={21}/><span>{error?t.error:opciones.length>1?t.chooseHelp:t.none}</span>
      <a className="fpm-button" href="/panel">{t.back}</a>
    </div>:<>
      <article className="fpm-card fpm-membership" data-premium={anual}>
        <div className="fpm-plan">
          <div className="fpm-plan-icon">{anual?<Crown size={29}/>:<CreditCard size={27}/>}</div>
          <div><small>{t.current}</small><h2>{nombrePlan}</h2></div>
          <span className="fpm-active"><CircleCheck size={15}/>{t.active}</span>
        </div>
        <dl className="fpm-meta">
          <div><dt>{t.business}</dt><dd>{datos.business_name}</dd></div>
          <div><dt>{t.license}</dt><dd>{vitalicia?t.lifetime:t.commercial}</dd></div>
          {vitalicia?<div><dt>{t.period}</dt><dd>{t.permanent}</dd></div>:
            <><div><dt>{t.start}</dt><dd>{fecha(datos.period_start)}</dd></div>
              <div><dt>{t.until}</dt><dd>{fecha(datos.period_end)}</dd></div></>}
          <div><dt>{t.renewal}</dt><dd>{vitalicia?t.noRenewal:anual?t.everyYear:t.everyMonth}</dd></div>
        </dl>
        {vitalicia?<div className="fpm-special"><ShieldCheck size={25}/><div><strong>{t.special}</strong><p>{t.specialHelp}</p></div></div>:
          <div className="fpm-action">
            <a className="fpm-primary" href={PORTAL_PAGOS} target="_blank" rel="noopener noreferrer"><CalendarDays size={19}/>{t.manage}<ExternalLink size={16} aria-hidden="true"/></a>
            <p>{t.manageHelp}</p>
          </div>}
      </article>
      <h2 className="fpm-section">{t.capacity}</h2>
      <div className="fpm-metrics">
        {metricas.map(({key,Icon,color})=>{
          const m=datos.capacity[key];
          const pct=Math.min(100,Math.max(0,m.used/m.max*100));
          return <article key={key} className="fpm-card fpm-metric">
            <div className="fpm-metric-top">
              <div className="fpm-row"><Icon color={color} size={22} aria-hidden="true"/><strong>{t[key]}</strong></div>
              <strong className="fpm-value">{numero(m.used)} / {numero(m.max)}</strong>
            </div>
            <div className="fpm-track" role="progressbar" aria-label={t[key]}
              aria-valuemin={0} aria-valuemax={m.max} aria-valuenow={Math.min(m.used,m.max)}
              aria-valuetext={numero(m.used)+" / "+numero(m.max)}>
              <div style={{width:pct+"%",background:m.used>=m.max?"#DC2626":color}}/>
            </div>
            <div className="fpm-metric-foot">
              <small>{m.used>m.max?t.over:numero(Math.max(0,m.max-m.used))+" "+t.available}</small>
              {m.scheduled!==undefined&&<small>{numero(m.scheduled)} {t.scheduled}</small>}
              {m.max_bytes_per_image!==undefined&&<small>{t.imageLimit}: {numero(m.max_bytes_per_image/1024)} KB</small>}
            </div>
          </article>;
        })}
      </div>
      <small className="fpm-note"><Info size={15}/>{t.notePromo}</small>
      <h2 className="fpm-section">{t.benefits}</h2>
      <div className="fpm-card fpm-benefits">
        {[...t.basic,...(anual?t.advanced:[])].map((b,i)=><div key={b}><CircleCheck size={18} color={i<t.basic.length?"#14B8A6":"#CA8A04"}/>{b}</div>)}
      </div>
      {!vitalicia&&<div className="fpm-card">
        <h2 className="fpm-section">{t.plans}</h2>
        <div className="fpm-comparison">
          {(["monthly","annual"] as const).map(plan=>{
            const p=datos.plan_comparison[plan];const actual=datos.plan===plan;
            return <div key={plan} className="fpm-compare" data-current={actual} data-premium={plan==="annual"}>
              <div className="fpm-row"><h3>{plan==="annual"?t.annual:t.monthly}</h3>{actual&&<span className="fpm-active">{t.currentBadge}</span>}</div>
              <small>{plan==="annual"?t.annualRenew:t.monthlyRenew}</small>
              <dl>
                <div><dt>{t.customers}</dt><dd>{numero(p.clientes)}</dd></div>
                <div><dt>{t.active_programs}</dt><dd>{numero(p.programas_activos)}</dd></div>
                <div><dt>{t.active_promotions}</dt><dd>{numero(p.promociones_activas)}</dd></div>
                <div><dt>{t.program_images}</dt><dd>{numero(p.imagenes_programas)}</dd></div>
              </dl>
            </div>;
          })}
        </div>
        <div className="fpm-action">
          <a className="fpm-button fpm-change" href={PORTAL_PAGOS} target="_blank" rel="noopener noreferrer">{t.changePlan}<ExternalLink size={16} aria-hidden="true"/></a>
          <p>{t.noPrice}</p>
        </div>
      </div>}
      <aside className="fpm-card fpm-support">
        <div className="fpm-row"><Headset size={26} color="#14B8A6"/><div><strong>{t.support}</strong><small>{t.supportTitle}</small></div></div>
        <a className="fpm-primary" href={"/panel/soporte?negocio="+encodeURIComponent(datos.business_id)}><Headset size={19}/>{t.directSupport}</a>
        {!vitalicia&&<div className="fpm-action">
          <a className="fpm-button" href={PORTAL_PAGOS} target="_blank" rel="noopener noreferrer">{t.producerContact}<ExternalLink size={16} aria-hidden="true"/></a>
          <a className="fpm-button" href={AYUDA_PAGOS} target="_blank" rel="noopener noreferrer">{t.billingHelp}<ExternalLink size={16} aria-hidden="true"/></a>
        </div>}
        <small>{t.supportHelp}</small>
      </aside>
      <small className="fpm-updated">{t.updated}: {fecha(datos.server_time,true)}</small>
    </>}
  </section>;
}

const CSS=`
.fpm{width:100%;max-width:1100px;box-sizing:border-box;margin:0 auto;padding:20px clamp(12px,3vw,24px) 36px;color:var(--fp-text,#F8FAFC);display:grid;gap:16px;min-width:0;overflow-wrap:anywhere}
.fpm *{box-sizing:border-box}.fpm h1,.fpm h2,.fpm h3,.fpm p{margin:0}.fpm h1{font-size:clamp(22px,4vw,30px);font-weight:780}.fpm h2{font-size:22px}.fpm h3{font-size:17px}
.fpm small{font-size:12px;opacity:.8;line-height:1.4}.fpm-head,.fpm-row{display:flex;align-items:center;gap:10px;min-width:0}.fpm-head{justify-content:space-between;flex-wrap:wrap}.fpm-row svg{flex-shrink:0}
.fpm-card{border:1px solid var(--fp-border,#334155);border-radius:16px;padding:17px;background:var(--fp-surface,#1E293B);min-width:0;box-shadow:0 4px 15px #0000000a}
.fpm-membership{border-top:4px solid #2563EB;display:grid;gap:17px;padding:clamp(16px,3vw,24px)}.fpm-membership[data-premium=true]{border-top-color:#F5B942}
.fpm-plan{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.fpm-plan>div:nth-child(2){flex:1;min-width:120px}.fpm-plan-icon{width:54px;height:54px;display:grid;place-items:center;border-radius:15px;background:#DBEAFE;color:#1D4ED8}
.fpm-membership[data-premium=true] .fpm-plan-icon{background:#FEF3C7;color:#92400E}.fpm-plan h2{font-size:clamp(20px,4vw,28px);line-height:1.15;margin-top:3px}
.fpm-active{display:inline-flex;align-items:center;gap:5px;font-weight:720;font-size:12px;white-space:nowrap;background:#D1FAE5;color:#065F46;border-radius:999px;padding:5px 10px}
.fpm-meta{margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:17px;border-top:1px solid var(--fp-border,#334155);padding-top:17px}.fpm-meta dt,.fpm-compare dt{font-size:12px;opacity:.75}.fpm-meta dd,.fpm-compare dd{font-size:15px;font-weight:700;margin:4px 0 0}
.fpm-special{display:flex;align-items:flex-start;gap:12px;padding:14px;border-radius:12px;background:#D1FAE5;color:#065F46}.fpm-special svg{flex-shrink:0}.fpm-special p{font-size:13px;line-height:1.5;margin-top:4px}
.fpm .fpm-section{font-size:19px;font-weight:760}.fpm-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}.fpm-metric{display:grid;gap:12px}.fpm-metric-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.fpm-metric-top strong{font-size:14px}.fpm-value{white-space:nowrap;font-variant-numeric:tabular-nums}.fpm-track{height:8px;background:var(--fp-border,#334155);border-radius:20px;overflow:hidden}.fpm-track>div{height:100%;border-radius:20px}.fpm-metric-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px}
.fpm-note{display:flex;align-items:flex-start;gap:6px;margin-top:-4px}.fpm-note svg{flex-shrink:0}
.fpm-benefits{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:14px}.fpm-benefits>div{display:flex;align-items:center;gap:8px;font-size:14px}.fpm-benefits svg{flex-shrink:0}
.fpm-comparison{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:12px;margin:14px 0}.fpm-compare{padding:15px;border:1px solid var(--fp-border,#334155);border-radius:12px}.fpm-compare[data-premium=true]{border-color:#CA8A04}.fpm-compare[data-current=true]{border-width:2px}.fpm-compare .fpm-row{justify-content:space-between;flex-wrap:wrap}.fpm-compare dl{margin:12px 0 0;display:grid;gap:9px}.fpm-compare dl>div{display:flex;align-items:center;justify-content:space-between;gap:8px}.fpm-compare dd{margin:0}
.fpm-button,.fpm-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:10px 13px;border-radius:10px;border:1px solid var(--fp-border,#334155);color:inherit;background:var(--fp-surface,#1E293B);font:inherit;font-size:13px;font-weight:680;cursor:pointer;text-decoration:none}.fpm-primary{background:#0F766E;color:white;border:none;width:100%}.fpm-disclosure summary{list-style:none}.fpm-disclosure summary::-webkit-details-marker{display:none}.fpm-disclosure p{margin-top:10px;font-size:13px;line-height:1.5}.fpm-disclosure[open] summary svg:last-child{transform:rotate(180deg)}
.fpm-action{display:grid;gap:9px;min-width:0}.fpm-action p{font-size:13px;line-height:1.55;opacity:.9}.fpm-change{background:#2563EB;color:white;border-color:#2563EB;width:fit-content;max-width:100%}.fpm-support-actions{margin-top:12px}.fpm-support-actions .fpm-button{justify-self:start;max-width:100%}.fpm-support-actions p{margin:0}.fpm-button svg,.fpm-primary svg{flex-shrink:0}
.fpm-support{display:grid;gap:12px}.fpm-support small{display:block;margin-top:3px}.fpm-updated{text-align:right}.fpm-notice{display:grid;gap:14px;justify-items:start}.fpm-picker{display:grid;gap:8px}.fpm-picker label{font-size:13px;font-weight:700}.fpm-picker select{width:100%;padding:12px;background:var(--fp-surface,#1E293B);color:var(--fp-text,#F8FAFC);border:1px solid var(--fp-border,#334155);border-radius:10px;font:inherit}.fpm-button:disabled{opacity:.65;cursor:wait}.fpm :is(button,summary,select,a):focus-visible{outline:3px solid #14B8A6;outline-offset:3px}
@media(max-width:420px){.fpm-card{padding:14px}.fpm-metric-top{align-items:flex-start}.fpm-metric-top .fpm-row{align-items:flex-start}.fpm-refresh{min-height:44px}.fpm-value{font-size:13px!important}}
`;
