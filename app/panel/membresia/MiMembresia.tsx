"use client";

// FidelizaPRO | NEG-36.1.5.2.2 — Separar consumo y ficha visual de beneficios
// app/panel/membresia/MiMembresia.tsx
// Pantalla de consulta: datos reales procedentes de la RPC protegida.
import { useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard, Crown, CalendarDays, CircleCheck, CircleX, Clock, Headset, RefreshCw,
  Info, ExternalLink, ArrowUpRight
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

const ficha = {
  "ES": {
    "lifetime": "Plan vitalicio",
    "title": "Beneficios de tu membresía",
    "yes": "Incluido",
    "no": "No incluido",
    "planned": "Previsto",
    "upgrade": "Mejorar mi plan",
    "upgradeHelp": "Solicita el cambio al plan anual desde tu suscripción en Hotmart. Si no está disponible, contacta con soporte. No compres otra suscripción para cambiar de plan.",
    "usage": "Consumo / límite",
    "basicStats": "Estadísticas básicas",
    "advancedStats": "Estadísticas avanzadas",
    "excel": "Exportación a Excel",
    "vcf": "Respaldo individual VCF",
    "bulk": "Respaldo masivo de contactos",
    "templates": "Modelos de mensajes",
    "categories": "Categorías de agenda",
    "pending": "Actividades pendientes",
    "recur": "Actividades recurrentes",
    "reminders": "Recordatorios internos avanzados",
    "weekly": "Vista semanal y filtros avanzados",
    "duplicate": "Duplicación y orden manual",
    "privacy": "Privacidad configurable",
    "history": "Historial avanzado de agenda",
    "trash": "Papelera de agenda",
    "early": "Acceso anticipado a novedades",
    "days": "días",
    "statsDetail": "Rango personalizado y comparación de períodos; 7, 30 y 90 días.",
    "bulkDetail": "Excel/VCF, historial y recordatorio de 30 días.",
    "agendaDetail": "Agenda comercial incluida.",
    "notesDetail": "Títulos hasta {title} y notas hasta {notes} caracteres.",
    "privacyDetail": "Equipo autorizado según permisos y disponibilidad.",
    "earlyDetail": "Cuando se habiliten nuevas funcionalidades.",
    "disclaimer": "Los indicadores representan beneficios del plan, no la ejecución de cada función; los consumos de programas e imágenes se consultan del servidor."
  },
  "EN": {
    "lifetime": "Lifetime plan",
    "title": "Your membership benefits",
    "yes": "Included",
    "no": "Not included",
    "planned": "Planned",
    "upgrade": "Upgrade my plan",
    "upgradeHelp": "Request a switch to the annual plan through your Hotmart subscription. If unavailable, contact support. Do not purchase a second subscription to switch plans.",
    "usage": "Usage / limit",
    "basicStats": "Basic statistics",
    "advancedStats": "Advanced statistics",
    "excel": "Excel export",
    "vcf": "Individual VCF backup",
    "bulk": "Bulk contact backup",
    "templates": "Message templates",
    "categories": "Agenda categories",
    "pending": "Pending activities",
    "recur": "Recurring activities",
    "reminders": "Advanced internal reminders",
    "weekly": "Weekly view and advanced filters",
    "duplicate": "Duplication and manual ordering",
    "privacy": "Configurable privacy",
    "history": "Advanced agenda history",
    "trash": "Agenda trash",
    "early": "Early access to new features",
    "days": "days",
    "statsDetail": "Custom range and period comparison; 7, 30 and 90 days.",
    "bulkDetail": "Excel/VCF, history and 30-day reminder.",
    "agendaDetail": "Commercial agenda included.",
    "notesDetail": "Titles up to {title} and notes up to {notes} characters.",
    "privacyDetail": "Authorized team subject to permissions and availability.",
    "earlyDetail": "When new features are enabled.",
    "disclaimer": "Indicators represent plan benefits, not individual feature execution; program and image usage is retrieved from the server."
  },
  "PT": {
    "lifetime": "Plano vitalício",
    "title": "Benefícios da sua assinatura",
    "yes": "Incluído",
    "no": "Não incluído",
    "planned": "Previsto",
    "upgrade": "Melhorar meu plano",
    "upgradeHelp": "Solicite a mudança para o plano anual pela sua assinatura Hotmart. Se não estiver disponível, contate o suporte. Não compre outra assinatura para mudar de plano.",
    "usage": "Consumo / limite",
    "basicStats": "Estatísticas básicas",
    "advancedStats": "Estatísticas avançadas",
    "excel": "Exportação para Excel",
    "vcf": "Backup VCF individual",
    "bulk": "Backup em massa de contatos",
    "templates": "Modelos de mensagens",
    "categories": "Categorias da agenda",
    "pending": "Atividades pendentes",
    "recur": "Atividades recorrentes",
    "reminders": "Lembretes internos avançados",
    "weekly": "Vista semanal e filtros avançados",
    "duplicate": "Duplicação e ordem manual",
    "privacy": "Privacidade configurável",
    "history": "Histórico avançado da agenda",
    "trash": "Lixeira da agenda",
    "early": "Acesso antecipado a novidades",
    "days": "dias",
    "statsDetail": "Intervalo personalizado e comparação de períodos; 7, 30 e 90 dias.",
    "bulkDetail": "Excel/VCF, histórico e lembrete de 30 dias.",
    "agendaDetail": "Agenda comercial incluída.",
    "notesDetail": "Títulos de até {title} e notas de até {notes} caracteres.",
    "privacyDetail": "Equipe autorizada conforme permissões e disponibilidade.",
    "earlyDetail": "Quando novas funcionalidades forem habilitadas.",
    "disclaimer": "Os indicadores representam benefícios do plano, não a execução de cada função; o consumo de programas e imagens vem do servidor."
  },
  "FR": {
    "lifetime": "Offre à vie",
    "title": "Avantages de votre abonnement",
    "yes": "Inclus",
    "no": "Non inclus",
    "planned": "Prévu",
    "upgrade": "Améliorer mon offre",
    "upgradeHelp": "Demandez le passage à l’offre annuelle dans votre abonnement Hotmart. Si cette option est indisponible, contactez l’assistance. N’achetez pas un second abonnement pour changer d’offre.",
    "usage": "Utilisation / limite",
    "basicStats": "Statistiques de base",
    "advancedStats": "Statistiques avancées",
    "excel": "Exportation Excel",
    "vcf": "Sauvegarde VCF individuelle",
    "bulk": "Sauvegarde groupée des contacts",
    "templates": "Modèles de messages",
    "categories": "Catégories d’agenda",
    "pending": "Activités en attente",
    "recur": "Activités récurrentes",
    "reminders": "Rappels internes avancés",
    "weekly": "Vue hebdomadaire et filtres avancés",
    "duplicate": "Duplication et ordre manuel",
    "privacy": "Confidentialité configurable",
    "history": "Historique avancé de l’agenda",
    "trash": "Corbeille de l’agenda",
    "early": "Accès anticipé aux nouveautés",
    "days": "jours",
    "statsDetail": "Période personnalisée et comparaison ; 7, 30 et 90 jours.",
    "bulkDetail": "Excel/VCF, historique et rappel à 30 jours.",
    "agendaDetail": "Agenda commercial inclus.",
    "notesDetail": "Titres de {title} et notes de {notes} caractères maximum.",
    "privacyDetail": "Équipe autorisée selon les permissions et la disponibilité.",
    "earlyDetail": "Lorsque les nouvelles fonctionnalités seront activées.",
    "disclaimer": "Les indicateurs représentent les avantages de l’offre, pas l’exécution de chaque fonction ; les compteurs des programmes et images proviennent du serveur."
  },
  "IT": {
    "lifetime": "Piano a vita",
    "title": "Vantaggi del tuo abbonamento",
    "yes": "Incluso",
    "no": "Non incluso",
    "planned": "Previsto",
    "upgrade": "Migliora il mio piano",
    "upgradeHelp": "Richiedi il passaggio al piano annuale dal tuo abbonamento Hotmart. Se non disponibile, contatta l’assistenza. Non acquistare un secondo abbonamento per cambiare piano.",
    "usage": "Utilizzo / limite",
    "basicStats": "Statistiche di base",
    "advancedStats": "Statistiche avanzate",
    "excel": "Esportazione Excel",
    "vcf": "Backup VCF individuale",
    "bulk": "Backup di massa dei contatti",
    "templates": "Modelli di messaggio",
    "categories": "Categorie dell’agenda",
    "pending": "Attività in sospeso",
    "recur": "Attività ricorrenti",
    "reminders": "Promemoria interni avanzati",
    "weekly": "Vista settimanale e filtri avanzati",
    "duplicate": "Duplicazione e ordine manuale",
    "privacy": "Privacy configurabile",
    "history": "Cronologia avanzata dell’agenda",
    "trash": "Cestino dell’agenda",
    "early": "Accesso anticipato alle novità",
    "days": "giorni",
    "statsDetail": "Intervallo personalizzato e confronto dei periodi; 7, 30 e 90 giorni.",
    "bulkDetail": "Excel/VCF, cronologia e promemoria a 30 giorni.",
    "agendaDetail": "Agenda commerciale inclusa.",
    "notesDetail": "Titoli fino a {title} e note fino a {notes} caratteri.",
    "privacyDetail": "Team autorizzato secondo permessi e disponibilità.",
    "earlyDetail": "Quando saranno abilitate nuove funzionalità.",
    "disclaimer": "Gli indicatori rappresentano i vantaggi del piano, non l’esecuzione di ogni funzione; il consumo di programmi e immagini proviene dal server."
  }
} as const;

// Destinos oficiales; nunca se genera un checkout ni se envía información del cliente.
const PORTAL_PAGOS = "https://consumer.hotmart.com/purchase";
const AYUDA_PAGOS = "https://help.hotmart.com/es/";


const cupos: CapacidadClave[] = [
  "customers","active_programs","draft_programs","monthly_creations",
  "program_images","active_promotions","promotion_images"
];
type FilaBeneficio = {
  label:string; value?:string; detail?:string;
  status:"included"|"excluded"|"planned";
  capacity?:Capacidad;
};

export default function MiMembresia({
  datos, opciones, error
}: {
  datos: Membresia | null; opciones: OpcionNegocio[];
  error?: boolean;
}) {
  const idioma=useIdiomaPanel();
  const t=textos[idioma]??textos.ES;
  const f=ficha[idioma]??ficha.ES;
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
  const nombrePlan=datos?.plan==="lifetime"?f.lifetime:datos?.plan==="annual"?t.annual:t.monthly;
  const anual=datos?.benefits_plan==="annual";
  const vitalicia=datos?.is_lifetime===true;

  // Los cupos proceden de la RPC; las cantidades comerciales de agenda y
  // respaldo conservan el alcance acordado, sin modificar permisos.
  const filas:FilaBeneficio[]=datos?[
    ...cupos.map((key):FilaBeneficio=>({
      label:t[key],status:"included",capacity:datos.capacity[key]
    })),
    ...[t.basic[0],t.basic[1],t.basic[2],t.basic[4],t.basic[5]].map((label):FilaBeneficio=>({label,status:"included"})),
    {label:f.basicStats,value:"7 / 30 "+f.days,status:"included"},
    {label:f.advancedStats,value:anual?numero(366)+" "+f.days:undefined,detail:anual?f.statsDetail:undefined,status:anual?"included":"excluded"},
    {label:f.excel,status:anual?"included":"excluded"},
    {label:f.vcf,status:"included"},
    {label:f.bulk,status:anual?"included":"excluded",detail:anual?f.bulkDetail:undefined},
    {label:f.templates,value:numero(anual?10:5),status:"included"},
    {label:f.categories,value:numero(anual?30:15),detail:f.agendaDetail,status:"included"},
    {label:f.pending,value:numero(anual?1000:500),detail:f.notesDetail.replace("{title}",numero(anual?150:75)).replace("{notes}",numero(anual?2000:1000)),status:"included"},
    ...[f.recur,f.reminders,f.weekly,f.duplicate].map((label):FilaBeneficio=>({label,status:anual?"included":"excluded"})),
    {label:f.privacy,detail:anual?f.privacyDetail:undefined,status:anual?"included":"excluded"},
    {label:f.history,status:anual?"included":"excluded"},
    {label:f.trash,value:anual?numero(30)+" "+f.days:undefined,status:anual?"included":"excluded"},
    {label:f.early,detail:anual?f.earlyDetail:undefined,status:anual?"planned":"excluded"}
  ]:[];
  const estado=(r:FilaBeneficio)=>r.status==="included"?f.yes:r.status==="excluded"?f.no:f.planned;
  const consumo=filas.filter(r=>r.capacity!==undefined);
  const derechos=filas.filter(r=>r.capacity===undefined);
  const grupos={
    ES:["Fidelización y negocio","Estadísticas y contactos","Agenda comercial"],
    EN:["Loyalty and business","Statistics and contacts","Commercial agenda"],
    PT:["Fidelização e negócio","Estatísticas e contatos","Agenda comercial"],
    FR:["Fidélité et commerce","Statistiques et contacts","Agenda commercial"],
    IT:["Fidelizzazione e attività","Statistiche e contatti","Agenda commerciale"]
  } as const;
  const titulos=grupos[idioma]??grupos.ES;
  const bloques=[
    {titulo:titulos[0],filas:derechos.slice(0,5)},
    {titulo:titulos[1],filas:derechos.slice(5,11)},
    {titulo:titulos[2],filas:derechos.slice(11,20)}
  ];
  const iconoEstado=(r:FilaBeneficio)=>r.status==="included"?<CircleCheck size={19} aria-hidden="true"/>:
    r.status==="excluded"?<CircleX size={19} aria-hidden="true"/>:<Clock size={19} aria-hidden="true"/>;
  const derecho=(r:FilaBeneficio)=><li className="fpm-right" key={r.label} data-status={r.status}>
    <span className="fpm-status" role="img" aria-label={estado(r)} title={estado(r)}>{iconoEstado(r)}</span>
    <div className="fpm-right-text">
      <div className="fpm-right-title"><strong>{r.label}</strong>{r.value&&<span className="fpm-right-value">{r.value}</span>}</div>
      {r.detail&&<small>{r.detail}</small>}
      {r.status==="planned"&&<small>{f.planned}</small>}
    </div>
  </li>;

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
          {vitalicia?<div><dt>{t.period}</dt><dd>{t.permanent}</dd></div>:
            <><div><dt>{t.start}</dt><dd>{fecha(datos.period_start)}</dd></div>
              <div><dt>{t.until}</dt><dd>{fecha(datos.period_end)}</dd></div></>}
          <div><dt>{t.renewal}</dt><dd>{vitalicia?t.noRenewal:anual?t.everyYear:t.everyMonth}</dd></div>
        </dl>
        <div className="fpm-benefit-heading">
          <h3>{t.capacity}</h3><small>{f.usage}</small>
        </div>
        <ol className="fpm-benefit-list fpm-consumption-list" aria-label={t.capacity}>
          {consumo.map((r,i)=>{
            const m=r.capacity!;
            const pct=Math.min(100,Math.max(0,m.used/m.max*100));
            return <li className="fpm-benefit-line" key={r.label} data-status={r.status}>
              <span className="fpm-num" aria-hidden="true">{String(i+1).padStart(2,"0")}</span>
              <div className="fpm-label">
                <strong>{r.label}</strong>
                <div className="fpm-cap-detail">
                  <div className="fpm-track" role="progressbar" aria-label={r.label}
                    aria-valuemin={0} aria-valuemax={m.max} aria-valuenow={Math.min(m.used,m.max)}
                    aria-valuetext={numero(m.used)+" / "+numero(m.max)}>
                    <div style={{width:pct+"%",background:m.used>=m.max?"#DC2626":"#14B8A6"}}/>
                  </div>
                  <small>{m.used>m.max?t.over:numero(Math.max(0,m.max-m.used))+" "+t.available}</small>
                  {m.scheduled!==undefined&&<small>{numero(m.scheduled)} {t.scheduled}</small>}
                  {m.max_bytes_per_image!==undefined&&<small>{t.imageLimit}: {numero(m.max_bytes_per_image/1024)} KB</small>}
                </div>
              </div>
              <span className="fpm-value">{numero(m.used)+" / "+numero(m.max)}</span>
              <span className="fpm-status" role="img" aria-label={estado(r)} title={estado(r)}>{iconoEstado(r)}</span>
            </li>;
          })}
        </ol>
        <small className="fpm-note"><Info size={15} aria-hidden="true"/>{t.notePromo}</small>
      </article>
      <div className="fpm-separation" aria-hidden="true"><span/><i/><span/></div>
      <article className="fpm-card fpm-rights" aria-labelledby="fpm-rights-title">
        <div className="fpm-rights-head">
          <div className="fpm-rights-icon"><CircleCheck size={25} aria-hidden="true"/></div>
          <h3 id="fpm-rights-title">{f.title}</h3>
        </div>
        <div className="fpm-rights-groups">
          {bloques.map(b=><section className="fpm-right-group" key={b.titulo}>
            <h4>{b.titulo}</h4>
            <ul className="fpm-right-list">{b.filas.map(derecho)}</ul>
          </section>)}
        </div>
        <ul className="fpm-right-list fpm-right-early">{derechos.slice(20).map(derecho)}</ul>
        <div className="fpm-legend">
          <span><CircleCheck size={17} color="#14B8A6" aria-hidden="true"/>{f.yes}</span>
          {!anual&&<span><CircleX size={17} color="#EF4444" aria-hidden="true"/>{f.no}</span>}
          {anual&&<span><Clock size={17} aria-hidden="true"/>{f.planned}</span>}
        </div>
        <small className="fpm-note">{f.disclaimer}</small>
      </article>
      {!vitalicia&&<div className="fpm-card fpm-billing">
          {!anual&&<div className="fpm-action">
            <a className="fpm-button fpm-change" href={PORTAL_PAGOS} target="_blank" rel="noopener noreferrer">
              <ArrowUpRight size={19} aria-hidden="true"/>{f.upgrade}<ExternalLink size={16} aria-hidden="true"/>
            </a>
            <p>{f.upgradeHelp}</p>
          </div>}
          <div className="fpm-action">
            <a className="fpm-primary" href={PORTAL_PAGOS} target="_blank" rel="noopener noreferrer">
              <CalendarDays size={19} aria-hidden="true"/>{t.manage}<ExternalLink size={16} aria-hidden="true"/>
            </a>
            <p>{t.manageHelp}</p>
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
.fpm-benefit-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid var(--fp-border,#334155);padding-top:17px}.fpm-benefit-heading h3{font-size:18px;font-weight:760}
.fpm-benefit-list{list-style:none;padding:0;margin:0;display:grid;min-width:0}.fpm-benefit-line{display:grid;grid-template-columns:25px minmax(0,1fr) auto 20px;gap:9px;align-items:start;border-bottom:1px solid var(--fp-border,#334155);padding:12px 0;min-width:0}.fpm-benefit-line:last-child{border-bottom:none}
.fpm-num{font-size:12px;opacity:.72;font-variant-numeric:tabular-nums;line-height:21px}.fpm-label{display:grid;gap:5px;min-width:0}.fpm-label strong{font-size:14px;font-weight:580;line-height:1.5}.fpm-label small{display:block;overflow-wrap:anywhere}.fpm-value{font-weight:740;font-size:14px;line-height:21px;text-align:right;font-variant-numeric:tabular-nums;max-width:100%;overflow-wrap:normal;white-space:nowrap}
.fpm-status{display:grid;place-items:center;color:#14B8A6;height:21px}.fpm-benefit-line[data-status=excluded] .fpm-status{color:#EF4444}.fpm-benefit-line[data-status=excluded] .fpm-label{opacity:.76}.fpm-benefit-line[data-status=planned] .fpm-status{color:var(--fp-text,#CBD5E1);opacity:.7}
.fpm-cap-detail{display:grid;gap:4px;min-width:0}.fpm-track{height:5px;background:var(--fp-border,#334155);border-radius:20px;overflow:hidden;margin:2px 0}.fpm-track>div{height:100%;border-radius:20px}
.fpm-legend{display:flex;gap:12px 18px;flex-wrap:wrap;font-size:12px;padding:12px;background:var(--fp-surface,#1E293B);border:1px solid var(--fp-border,#334155);border-radius:10px}.fpm-legend span{display:inline-flex;align-items:center;gap:6px}.fpm-note{display:flex;align-items:flex-start;gap:6px}.fpm-note svg{flex-shrink:0}
 
.fpm-separation{display:flex;align-items:center;justify-content:center;gap:11px;height:13px;margin:1px 0}.fpm-separation span{width:min(18%,90px);height:1px;background:var(--fp-border,#334155)}.fpm-separation i{width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:8px solid #14B8A6}
.fpm-rights{display:grid;gap:17px;padding:clamp(16px,3vw,24px);border-top:3px solid #14B8A6}.fpm-rights-head{display:flex;gap:11px;align-items:center}.fpm-rights-head h3{font-size:19px;font-weight:760;line-height:1.25}.fpm-rights-icon{width:42px;height:42px;border-radius:11px;background:#0D94881A;color:#14B8A6;display:grid;place-items:center;flex-shrink:0}
.fpm-rights-groups{display:grid;grid-template-columns:minmax(0,1fr);gap:21px}.fpm-right-group{min-width:0}.fpm-right-group:not(:first-child){padding-top:15px;border-top:1px solid var(--fp-border,#334155)}.fpm-right-group h4{margin:0 0 12px;font-size:13px;line-height:1.35;font-weight:760;color:var(--fp-text,#F8FAFC);border-left:3px solid #14B8A6;padding-left:9px}
.fpm-right-list{display:grid;gap:12px;list-style:none;padding:0;margin:0;min-width:0}.fpm-right{display:grid;grid-template-columns:20px minmax(0,1fr);gap:9px;align-items:start;min-width:0}.fpm-right-text{min-width:0;display:grid;gap:3px}.fpm-right-title{display:flex;align-items:baseline;justify-content:space-between;gap:6px 10px;flex-wrap:wrap}.fpm-right-title strong{font-size:14px;font-weight:600;line-height:1.45;min-width:0;overflow-wrap:anywhere}.fpm-right-value{font-size:13px;font-weight:760;font-variant-numeric:tabular-nums;white-space:nowrap;margin-left:auto}.fpm-right-text small{font-size:12px;line-height:1.45;overflow-wrap:anywhere}.fpm-right[data-status=excluded] .fpm-status{color:#EF4444}.fpm-right[data-status=excluded] .fpm-right-text{opacity:.76}.fpm-right[data-status=planned] .fpm-status{color:var(--fp-text,#CBD5E1);opacity:.7}
.fpm-right-early{padding-top:14px;border-top:1px solid var(--fp-border,#334155)}
@media(min-width:730px){.fpm-rights-groups{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 28px}.fpm-right-group:not(:first-child){padding-top:0;border-top:0}.fpm-right-group:last-child{grid-column:1/-1;border-top:1px solid var(--fp-border,#334155);padding-top:16px}.fpm-right-group:last-child .fpm-right-list{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 28px}}

.fpm-billing{display:grid;gap:18px}
.fpm-plan h2{color:var(--fp-text,#F8FAFC)}
.fpm-button,.fpm-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:10px 13px;border-radius:10px;border:1px solid var(--fp-border,#334155);color:inherit;background:var(--fp-surface,#1E293B);font:inherit;font-size:13px;font-weight:680;cursor:pointer;text-decoration:none}.fpm-primary{background:#0F766E;color:white;border:none;width:100%}.fpm-disclosure summary{list-style:none}.fpm-disclosure summary::-webkit-details-marker{display:none}.fpm-disclosure p{margin-top:10px;font-size:13px;line-height:1.5}.fpm-disclosure[open] summary svg:last-child{transform:rotate(180deg)}
.fpm-action{display:grid;gap:9px;min-width:0}.fpm-action p{font-size:13px;line-height:1.55;opacity:.9}.fpm-change{background:#2563EB;color:white;border-color:#2563EB;width:fit-content;max-width:100%}.fpm-support-actions{margin-top:12px}.fpm-support-actions .fpm-button{justify-self:start;max-width:100%}.fpm-support-actions p{margin:0}.fpm-button svg,.fpm-primary svg{flex-shrink:0}
.fpm-support{display:grid;gap:12px}.fpm-support small{display:block;margin-top:3px}.fpm-updated{text-align:right}.fpm-notice{display:grid;gap:14px;justify-items:start}.fpm-picker{display:grid;gap:8px}.fpm-picker label{font-size:13px;font-weight:700}.fpm-picker select{width:100%;padding:12px;background:var(--fp-surface,#1E293B);color:var(--fp-text,#F8FAFC);border:1px solid var(--fp-border,#334155);border-radius:10px;font:inherit}.fpm-button:disabled{opacity:.65;cursor:wait}.fpm :is(button,summary,select,a):focus-visible{outline:3px solid #14B8A6;outline-offset:3px}
@media(max-width:420px){.fpm-card{padding:14px}.fpm-benefit-line{grid-template-columns:19px minmax(0,1fr) auto 19px;gap:5px}.fpm-label strong{font-size:13px}.fpm-refresh{min-height:44px}.fpm-value{font-size:13px!important}}
`;
