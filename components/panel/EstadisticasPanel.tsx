"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import {
  BarChart3, Wallet, Users, ReceiptText, Repeat, CalendarDays, FileSpreadsheet,
  RefreshCw, LockKeyhole, Lightbulb, ShieldCheck, AlertCircle, Loader2,
  X, TrendingUp, TrendingDown, Minus, UserPlus, UserCheck,
} from "lucide-react";
import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";
import { createClient } from "@/lib/supabase/client";
import {
  consultarEstadisticasNegocio,
  type ResultadoEstadisticas,
  type PeriodoEstadisticas,
  type TramoEstadisticas,
  type RangoEstadisticas,
  type CapacidadesEstadisticas,
  type PlanEstadisticas,
} from "@/lib/estadisticas-negocio";

// NEG-33.2.2.2 — Estadísticas profesionales de FidelizaPRO.
// Única fuente: RPC de agregados NEG-33.2.1 mediante el contrato NEG-33.2.2.1.
// El layout compartido conserva idioma, tema, navegación y márgenes.
// No se consultan clientes individuales ni se construyen ventas ficticias.
const LOCALES = { ES: "es-CO", EN: "en-US", PT: "pt-BR", FR: "fr-FR", IT: "it-IT" } as const;
type Lang = keyof typeof LOCALES;
const LANG_INDEX: Record<Lang, number> = { ES: 0, EN: 1, PT: 2, FR: 3, IT: 4 };
const TEXT = {
  stats: ["Estadísticas","Statistics","Estatísticas","Statistiques","Statistiche"],
  subtitle: ["Analiza resultados y descubre cómo regresan tus clientes.","Analyze results and learn how customers come back.","Analise resultados e descubra como seus clientes voltam.","Analysez les résultats et le retour de vos clients.","Analizza i risultati e scopri come tornano i clienti."],
  life: ["Vitalicio","Lifetime","Vitalício","À vie","A vita"],
  annual: ["Anual","Annual","Anual","Annuel","Annuale"],
  monthly: ["Mensual","Monthly","Mensal","Mensuel","Mensile"],
  d7: ["7 días","7 days","7 dias","7 jours","7 giorni"],
  d30: ["30 días","30 days","30 dias","30 jours","30 giorni"],
  d90: ["90 días","90 days","90 dias","90 jours","90 giorni"],
  custom: ["Personalizado","Custom","Personalizado","Personnalisé","Personalizzato"],
  export: ["Exportar Excel","Export Excel","Exportar Excel","Exporter Excel","Esporta Excel"],
  from: ["Desde","From","De","Du","Da"],
  to: ["Hasta","To","Até","Au","A"],
  apply: ["Aplicar","Apply","Aplicar","Appliquer","Applica"],
  sales: ["Monto registrado","Recorded amount","Valor registrado","Montant enregistré","Importo registrato"],
  buyers: ["Clientes compradores","Buying customers","Clientes compradores","Clients acheteurs","Clienti acquirenti"],
  ticket: ["Ticket promedio","Average ticket","Ticket médio","Panier moyen","Scontrino medio"],
  repeat: ["Tasa de recompra","Repeat purchase rate","Taxa de recompra","Taux de réachat","Tasso di riacquisto"],
  salesNote: ["Solo compras válidas con importe","Valid purchases with an amount","Compras válidas com valor","Achats valides avec montant","Acquisti validi con importo"],
  ticketNote: ["Importe / compras con importe","Amount / purchases with an amount","Valor / compras com valor","Montant / achats avec montant","Importo / acquisti con importo"],
  repeatNote: ["Compradores con 2 o más compras","Buyers with 2 or more purchases","Compradores com 2 ou mais compras","Acheteurs avec 2 achats ou plus","Acquirenti con 2 o più acquisti"],
  activity: ["Evolución comercial","Sales trends","Evolução comercial","Évolution commerciale","Andamento commerciale"],
  activitySub: ["Compara el período con otro de igual duración.","Compare with an equally long prior period.","Compare com o período anterior de mesma duração.","Comparez avec une période précédente de même durée.","Confronta con un periodo precedente della stessa durata."],
  amount: ["Importe","Amount","Valor","Montant","Importo"],
  ops: ["Compras","Purchases","Compras","Achats","Acquisti"],
  current: ["Período actual","Current period","Período atual","Période actuelle","Periodo attuale"],
  previous: ["Período anterior","Previous period","Período anterior","Période précédente","Periodo precedente"],
  compare: ["Comparar","Compare","Comparar","Comparer","Confronta"],
  behavior: ["Comportamiento de compra","Purchase behavior","Comportamento de compra","Comportement d’achat","Comportamento di acquisto"],
  behaviorSub: ["Clientes compradores del período","Purchasing customers in the period","Compradores do período","Acheteurs sur la période","Acquirenti nel periodo"],
  buyersShort: ["compradores","buyers","compradores","acheteurs","acquirenti"],
  one: ["Una compra","One purchase","Uma compra","Un achat","Un acquisto"],
  multi: ["2 o más","2 or more","2 ou mais","2 ou plus","2 o più"],
  days: ["Días de mayor actividad","Busiest weekdays","Dias de maior atividade","Jours les plus actifs","Giorni più attivi"],
  daysSub: ["Compras válidas por día de la semana","Valid purchases by weekday","Compras válidas por dia da semana","Achats valides par jour de la semaine","Acquisti validi per giorno della settimana"],
  impact: ["Impacto de fidelización","Loyalty impact","Impacto da fidelização","Impact fidélité","Impatto fidelizzazione"],
  impactSub: ["Resultados por programa, sin mezclar puntos con visitas.","Program results, without mixing points and visits.","Resultados por programa, sem misturar pontos e visitas.","Résultats par programme, sans mélanger points et visites.","Risultati per programma, senza mescolare punti e visite."],
  points: ["Puntos generales acreditados","General points credited","Pontos gerais creditados","Points généraux crédités","Punti generali accreditati"],
  redemptions: ["Canjes confirmados","Confirmed redemptions","Resgates confirmados","Échanges confirmés","Riscatti confermati"],
  engaged: ["Clientes con avance","Customers with progress","Clientes com progresso","Clients avec progression","Clienti con progressi"],
  programs: ["Clientes con movimiento por programa","Customers with program activity","Clientes com movimento por programa","Clients actifs par programme","Clienti attivi per programma"],
  overlap: ["Un cliente puede participar en más de un programa.","A customer may take part in multiple programs.","Um cliente pode participar de vários programas.","Un client peut participer à plusieurs programmes.","Un cliente può partecipare a più programmi."],
  exportTitle: ["Vista previa de exportación","Export preview","Prévia da exportação","Aperçu de l’export","Anteprima esportazione"],
  close: ["Cerrar","Close","Fechar","Fermer","Chiudi"],
  plan: ["Membresía","Membership","Assinatura","Abonnement","Abbonamento"],
  refresh: ["Actualizar","Refresh","Atualizar","Actualiser","Aggiorna"],
  loading: ["Consultando estadísticas…","Loading statistics…","Consultando estatísticas…","Chargement des statistiques…","Caricamento statistiche…"],
  restrict: ["Disponible en anual y vitalicio","Available on annual and lifetime plans","Disponível no anual e vitalício","Disponible avec les forfaits annuel et à vie","Disponibile nei piani annuale e a vita"],
  period: ["Período analizado","Reporting period","Período analisado","Période analysée","Periodo analizzato"],
  coverage: ["Calidad de los datos","Data coverage","Qualidade dos dados","Couverture des données","Copertura dei dati"],
  coverageSub: ["Solo operaciones confirmadas; se excluyen compras revertidas.","Confirmed transactions only; reversed purchases are excluded.","Somente operações confirmadas; compras estornadas são excluídas.","Opérations confirmées uniquement ; achats annulés exclus.","Solo operazioni confermate; gli acquisti stornati sono esclusi."],
  partial: ["Importe parcial: faltan compras comparables. No representa todas las ventas.","Partial amount: some purchases lack comparable amounts. This is not total sales.","Valor parcial: há compras sem valores comparáveis. Não representa todas as vendas.","Montant partiel : certains achats ne sont pas comparables. Ce n’est pas le total des ventes.","Importo parziale: mancano acquisti comparabili. Non rappresenta tutte le vendite."],
  noCompare: ["Comparación monetaria no disponible hasta contar con importes completos en ambos períodos.","Monetary comparison unavailable until both periods have complete amounts.","Comparação de valores indisponível até que ambos os períodos tenham valores completos.","Comparaison monétaire indisponible tant que les deux périodes ne sont pas complètes.","Confronto monetario non disponibile finché entrambi i periodi non sono completi."],
  noCurrency: ["Moneda del negocio no disponible. No se calculan importes.","Business currency unavailable. Amounts are not calculated.","Moeda do negócio indisponível. Valores não calculados.","Devise du commerce indisponible. Les montants ne sont pas calculés.","Valuta dell’attività non disponibile. Gli importi non vengono calcolati."],
  amountCoverage: ["Compras con importe comparable","Purchases with comparable amounts","Compras com valor comparável","Achats au montant comparable","Acquisti con importo comparabile"],
  noAmount: ["Sin importe válido","Without valid amount","Sem valor válido","Sans montant valide","Senza importo valido"],
  noRecordedCurrency: ["Sin moneda registrada","Without recorded currency","Sem moeda registrada","Sans devise enregistrée","Senza valuta registrata"],
  otherCurrency: ["En otra moneda","In another currency","Em outra moeda","Dans une autre devise","In altra valuta"],
  notComparable: ["No comparables","Not comparable","Não comparáveis","Non comparables","Non comparabili"],
  incomplete: ["Eventos incompletos excluidos de los indicadores","Incomplete events excluded from indicators","Eventos incompletos excluídos dos indicadores","Événements incomplets exclus des indicateurs","Eventi incompleti esclusi dagli indicatori"],
  reversed: ["Originales revertidos excluidos","Reversed originals excluded","Originais estornados excluídos","Originaux annulés exclus","Originali stornati esclusi"],
  newCustomers: ["Clientes nuevos","New customers","Novos clientes","Nouveaux clients","Nuovi clienti"],
  activeCustomers: ["Clientes activos","Active customers","Clientes ativos","Clients actifs","Clienti attivi"],
  activeNote: ["Con una operación o canje confirmado","With a confirmed transaction or redemption","Com operação ou resgate confirmado","Avec une opération ou un échange confirmé","Con operazione o riscatto confermato"],
  newNote: ["Registrados durante el período","Registered during the period","Registrados no período","Inscrits pendant la période","Registrati nel periodo"],
  visits: ["Visitas","Visits","Visitas","Visites","Visite"],
  validVisits: ["Visitas válidas","Valid visits","Visitas válidas","Visites valides","Visite valide"],
  validPurchases: ["compras válidas","valid purchases","compras válidas","achats valides","acquisti validi"],
  vs: ["vs. período anterior","vs. previous period","vs. período anterior","par rapport à la période précédente","rispetto al periodo precedente"],
  noBaseline: ["Sin base de comparación","No comparison baseline","Sem base de comparação","Aucune base de comparaison","Nessuna base di confronto"],
  newActivity: ["Nueva actividad","New activity","Nova atividade","Nouvelle activité","Nuova attività"],
  noData: ["Sin datos suficientes","Insufficient data","Dados insuficientes","Données insuffisantes","Dati insufficienti"],
  empty: ["Sin actividad en este período","No activity in this period","Sem atividade neste período","Aucune activité sur cette période","Nessuna attività in questo periodo"],
  noPrograms: ["Sin movimientos positivos de programas en el período.","No positive program movements in the period.","Sem movimentos positivos de programas no período.","Aucun mouvement positif de programme sur la période.","Nessun movimento positivo di programma nel periodo."],
  unknownProgram: ["Programa sin nombre registrado","Program without a recorded name","Programa sem nome registrado","Programme sans nom enregistré","Programma senza nome registrato"],
  version: ["Versión","Version","Versão","Version","Versione"],
  insight: ["Lectura automática","Automatic insight","Leitura automática","Analyse automatique","Analisi automatica"],
  insightBody: ["{day} concentra el {share} de las compras válidas ({count}). Úsalo para planificar atención y disponibilidad.","{day} accounts for {share} of valid purchases ({count}). Use this to plan availability.","{day} concentra {share} das compras válidas ({count}). Use para planejar o atendimento.","{day} représente {share} des achats valides ({count}). Planifiez vos disponibilités.","{day} rappresenta il {share} degli acquisti validi ({count}). Usalo per pianificare la disponibilità."],
  insightEmpty: ["Aún no hay compras válidas para identificar el día de mayor actividad.","There are not yet valid purchases to identify the busiest day.","Ainda não há compras válidas para identificar o dia mais ativo.","Pas encore d’achats valides pour identifier le jour le plus actif.","Non ci sono ancora acquisti validi per identificare il giorno più attivo."],
  invalid: ["Selecciona fechas válidas, hasta hoy, con máximo 366 días.","Select valid dates through today, up to 366 days.","Selecione datas válidas até hoje, no máximo 366 dias.","Sélectionnez des dates valides jusqu’à aujourd’hui, 366 jours maximum.","Seleziona date valide fino a oggi, per un massimo di 366 giorni."],
  error: ["No se pudieron consultar las estadísticas. Vuelve a intentarlo.","Could not load statistics. Please try again.","Não foi possível consultar as estatísticas. Tente novamente.","Impossible de charger les statistiques. Réessayez.","Impossibile caricare le statistiche. Riprova."],
  denied: ["No se puede consultar este período o tu membresía no está autorizada. Prueba con 30 días.","This period cannot be accessed or your membership is not authorized. Try 30 days.","Este período ou sua assinatura não está autorizado. Tente 30 dias.","Cette période ou votre abonnement n’est pas autorisé. Essayez 30 jours.","Il periodo o l’abbonamento non è autorizzato. Prova 30 giorni."],
  session: ["La sesión cambió o finalizó. Inicia sesión nuevamente.","Your session changed or ended. Sign in again.","A sessão mudou ou terminou. Entre novamente.","La session a changé ou a expiré. Reconnectez-vous.","La sessione è cambiata o terminata. Accedi di nuovo."],
  reportNote: ["Informe de datos agregados del período consultado.","Report of aggregate data for the selected period.","Relatório de dados agregados do período consultado.","Rapport de données agrégées pour la période consultée.","Rapporto di dati aggregati per il periodo consultato."],
  download: ["Descargar Excel","Download Excel","Baixar Excel","Télécharger Excel","Scarica Excel"],
  downloading: ["Preparando Excel…","Preparing Excel…","Preparando Excel…","Préparation Excel…","Preparazione Excel…"],
  exportError: ["No fue posible descargar el informe. Vuelve a intentarlo.","Could not download report. Please try again.","Não foi possível baixar o relatório. Tente novamente.","Impossible de télécharger le rapport. Réessayez.","Impossibile scaricare il rapporto. Riprova."],
  exportDenied: ["La exportación requiere una membresía anual o vitalicia vigente.","Export requires an active annual or lifetime membership.","A exportação exige assinatura anual ou vitalícia ativa.","L’export nécessite un abonnement annuel ou à vie actif.","L’esportazione richiede un abbonamento annuale o a vita attivo."],
  ready: ["Informe preparado","Report ready","Relatório preparado","Rapport prêt","Rapporto pronto"],
  rangeDetail: ["Detalle del gráfico","Chart detail","Detalhe do gráfico","Détail du graphique","Dettaglio del grafico"],
  partialShort: ["Parcial","Partial","Parcial","Partiel","Parziale"],
  allAggregate: ["Datos agregados, sin información personal de clientes","Aggregated data, without customer personal information","Dados agregados, sem informações pessoais de clientes","Données agrégées, sans informations personnelles des clients","Dati aggregati, senza informazioni personali dei clienti"],
  previousRange: ["Rango anterior","Previous range","Intervalo anterior","Période précédente","Intervallo precedente"],
} as const;

type Key = keyof typeof TEXT;
type T = (key: Key) => string;
type Metric = "recorded_amount" | "purchases" | "visits";
type Filter = { periodo: PeriodoEstadisticas; desde?: string; hasta?: string };
type Props = {
  businessId: string;
  expectedUserId: string;
  businessTimeZone: string;
  initialServerTime?: string;
};

const PERIODS: { value: PeriodoEstadisticas; key: Key }[] = [
  { value: "7", key: "d7" }, { value: "30", key: "d30" },
  { value: "90", key: "d90" }, { value: "custom", key: "custom" },
];
const METRICS: { value: Metric; key: Key }[] = [
  { value: "recorded_amount", key: "amount" },
  { value: "purchases", key: "ops" }, { value: "visits", key: "visits" },
];
const DAY = 86400000;
const planKey: Record<PlanEstadisticas, Key> = { monthly: "monthly", annual: "annual", lifetime: "life" };
function dateMs(value: string) { return Date.parse(value + "T00:00:00Z"); }
function validDate(value: string) {
  const n = dateMs(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(n) &&
    new Date(n).toISOString().slice(0, 10) === value;
}
function todayInZone(zone: string, instant: number) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date(instant));
    return ["year", "month", "day"].map(k => parts.find(p => p.type === k)?.value ?? "").join("-");
  } catch { return new Date(instant).toISOString().slice(0, 10); }
}
function validRange(from: string, to: string, today: string) {
  return validDate(from) && validDate(to) && from >= "1900-01-01" && from <= to &&
    to <= today && (dateMs(to) - dateMs(from)) / DAY + 1 <= 366;
}
function numberText(value: number | null, locale: string, maximumFractionDigits = 0) {
  return value === null ? "—" : new Intl.NumberFormat(locale, { maximumFractionDigits }).format(value);
}
function percentText(value: number | null, locale: string) {
  return value === null ? "—" : new Intl.NumberFormat(locale, {
    style: "percent", maximumFractionDigits: 1,
  }).format(value / 100);
}
function moneyText(value: number | null, locale: string, currency: string | null, compact = false) {
  if (value === null || !currency) return "—";
  return new Intl.NumberFormat(locale, {
    style: "currency", currency, currencyDisplay: "code",
    ...(compact ? { notation: "compact", maximumFractionDigits: 1 } : { maximumFractionDigits: 2 }),
  }).format(value);
}
function dayText(value: string, locale: string, short = false) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC", day: "numeric", month: short ? "short" : "long",
    ...(short ? {} : { year: "numeric" }),
  }).format(new Date(dateMs(value)));
}
function rangeText(range: Pick<RangoEstadisticas, "from" | "to">, locale: string, short = false) {
  if (range.from === range.to) return dayText(range.from, locale, short);
  return dayText(range.from, locale, short) + " – " + dayText(range.to, locale, short);
}
function weekdayText(day: number, locale: string, short = false) {
  // 2026-01-05 es lunes; se utiliza solo para nombres locales de días ISO.
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: short ? "short" : "long" })
    .format(new Date(Date.UTC(2026, 0, 4 + day))).replace(/\.$/, "");
}
function errorKey(e: unknown): Key {
  if (e instanceof Error) {
    if (e.message === "SESSION_REQUIRED") return "session";
    if (e.message === "ACCESS_DENIED") return "denied";
    if (e.message === "INVALID_DATE_RANGE") return "invalid";
  }
  return "error";
}
function deltaInfo(
  value: number | null, previous: number | null, allowed: boolean, locale: string, t: T, pp = false,
) {
  if (!allowed || value === null || previous === null)
    return { label: t("noBaseline"), direction: "neutral" as const };
  if (previous === 0 && value !== 0 && !pp)
    return { label: t("newActivity"), direction: "up" as const };
  const change = pp ? value - previous : previous === 0 ? 0 : 100 * (value - previous) / previous;
  const label = pp
    ? (change > 0 ? "+" : "") + numberText(change, locale, 1) + " pp"
    : new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" }).format(change / 100);
  return { label: label + " " + t("vs"), direction: change > 0 ? "up" as const : change < 0 ? "down" as const : "neutral" as const };
}
function metricValue(row: TramoEstadisticas, metric: Metric) { return row[metric]; }

function TrendChart({ report, metric, compare, locale, t }: {
  report: ResultadoEstadisticas; metric: Metric; compare: boolean; locale: string; t: T;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(650);
  const [selected, setSelected] = useState<number | null>(null);
  const gradientId = useId();
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const update = () => setWidth(Math.max(220, Math.round(el.clientWidth || 650)));
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => setSelected(null), [report, metric]);
  const money = metric === "recorded_amount";
  const showPrevious = compare && (!money || report.can_compare_amount);
  const values = report.series.map(row => metricValue(row.current, metric));
  const prior = report.series.map(row => showPrevious ? metricValue(row.previous, metric) : null);
  const valid = [...values, ...prior].filter((v): v is number => v !== null);
  const max = Math.max(0, ...valid);
  const W = width, H = 230, L = money ? (width < 340 ? 70 : 83) : 39, R = 12, Tm = 15, B = 32;
  const plot = W - L - R, plotH = H - Tm - B;
  const rawStep = Math.max(max / 4, money ? 0.01 : 1);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = Math.max(money ? 0.01 : 1, [1, 2, 5, 10].map(n => n * magnitude).find(n => n >= rawStep) ?? 10 * magnitude);
  const ceiling = step * 4;
  const x = (i: number) => L + (values.length === 1 ? plot / 2 : i * plot / (values.length - 1));
  const y = (v: number) => Tm + plotH * (1 - v / ceiling);
  const fmt = (v: number | null, compact = false) => money
    ? moneyText(v, locale, report.currency_code, compact) : numberText(v, locale, compact ? 1 : 0);
  // Las observaciones sin importe no se conectan con valores ficticios.
  function segments(numbers: (number | null)[]) {
    const runs: string[] = [];
    let path = "";
    let start = -1, end = -1;
    const areas: string[] = [];
    const flush = () => {
      if (!path) return;
      runs.push(path);
      if (end > start) areas.push(path + " L" + x(end) + "," + (Tm + plotH) + " L" + x(start) + "," + (Tm + plotH) + " Z");
      path = ""; start = -1; end = -1;
    };
    numbers.forEach((v, i) => {
      if (v === null) { flush(); return; }
      if (start === -1) { start = i; path = "M"; } else path += " L";
      path += x(i) + "," + y(v);
      end = i;
    });
    flush();
    return { line: runs.join(" "), area: areas.join(" ") };
  }
  const currentPath = segments(values), priorPath = segments(prior);
  const selectedIndex = selected === null ? report.series.length - 1 : Math.min(selected, report.series.length - 1);
  const point = report.series[selectedIndex];
  return <>
    <div ref={wrap} className="fp-stat-chart">
      {valid.length === 0 ? <div className="fp-stat-empty"><BarChart3 size={30}/>{t("noData")}</div> :
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} aria-hidden="true">
          <defs><linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#14b8a6" stopOpacity=".19"/>
            <stop offset="100%" stopColor="#14b8a6" stopOpacity=".015"/>
          </linearGradient></defs>
          {[0, 1, 2, 3, 4].map(i => {
            const v = i * step;
            return <g key={i}><line x1={L} y1={y(v)} x2={W-R} y2={y(v)} stroke="var(--fp-border)" strokeOpacity=".7"/>
              <text x={L-7} y={y(v)+3} textAnchor="end" className="fp-stat-axis">{fmt(v, true)}</text></g>;
          })}
          {report.series.map((row, i) => {
            const label = width >= 500 || i === 0 || i === report.series.length-1 || (width >= 375 && i % 2 === 0);
            return label && <text key={row.current.from} x={x(i)} y={H-8}
              textAnchor={report.series.length===1?"middle":i===0?"start":i===report.series.length-1?"end":"middle"}
              className="fp-stat-axis">{dayText(row.current.from, locale, true)}</text>;
          })}
          {currentPath.area && <path d={currentPath.area} fill={`url(#${gradientId})`}/>}
          {showPrevious && <path d={priorPath.line} fill="none" stroke="var(--fp-muted)" strokeDasharray="5 5" strokeWidth="2" strokeLinejoin="round"/>}
          <path d={currentPath.line} fill="none" stroke="#14b8a6" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
          <line x1={x(selectedIndex)} x2={x(selectedIndex)} y1={Tm} y2={Tm+plotH} stroke="#2563eb" strokeDasharray="3 4" strokeOpacity=".55"/>
          {report.series.map((row, i) => <g key={row.current.from} onClick={() => setSelected(i)} style={{ cursor: "pointer" }}>
            <rect x={x(i)-Math.min(17, plot/report.series.length/2)} y={Tm}
              width={Math.min(34, plot/report.series.length)} height={plotH} fill="transparent"/>
            {prior[i] !== null && <circle cx={x(i)} cy={y(prior[i]!)} r="3" fill="var(--fp-muted)"/>}
            {values[i] !== null && <circle cx={x(i)} cy={y(values[i]!)} r={i===selectedIndex?5:3.5} fill="#14b8a6" stroke="var(--fp-surface)" strokeWidth="1.5"/>}
          </g>)}
        </svg>}
    </div>
    <div className="fp-stat-legend">
      <span><i className="fp-stat-line"/> {t("current")}</span>
      {showPrevious && <span><i className="fp-stat-line previous"/> {t("previous")}</span>}
    </div>
    {point && <div className="fp-stat-point">
      <label><span>{t("rangeDetail")}</span>
        <select value={selectedIndex} onChange={e=>setSelected(Number(e.target.value))}>
          {report.series.map((row,i)=><option key={row.current.from} value={i}>{rangeText(row.current, locale, true)}</option>)}
        </select>
      </label>
      <div><b>{t("current")}: {fmt(metricValue(point.current,metric))}</b>
        {money && !point.current.amount_complete && <span className="fp-stat-warn"> · {t("partialShort")}</span>}
        {showPrevious && <span> · {t("previous")}: {fmt(metricValue(point.previous,metric))}</span>}
      </div>
    </div>}
  </>;
}

function Kpi({ label, value, note, delta, Icon }: {
  label: string; value: string; note: string; delta: ReturnType<typeof deltaInfo>;
  Icon: typeof Wallet;
}) {
  const Arrow = delta.direction === "up" ? TrendingUp : delta.direction === "down" ? TrendingDown : Minus;
  return <article className="fp-stat-card fp-stat-kpi">
    <div className="fp-stat-kpi-icon"><Icon size={20} aria-hidden="true"/></div>
    <h2>{label}</h2><strong>{value}</strong>
    <span className={`fp-stat-delta ${delta.direction}`}><Arrow size={14} aria-hidden="true"/>{delta.label}</span>
    <small>{note}</small>
  </article>;
}
function CustomerBehavior({ report, locale, t }: { report: ResultadoEstadisticas; locale: string; t: T }) {
  const c=report.current, share=c.buyers ? c.one_purchase/c.buyers*100 : 0;
  return <section className="fp-stat-card"><h2>{t("behavior")}</h2><p>{t("behaviorSub")}</p>
    <div className="fp-stat-ring-area">
      <div className="fp-stat-ring" style={{background:c.buyers
        ? `conic-gradient(#14b8a6 0% ${share}%, #2563eb ${share}% 100%)`
        : "var(--fp-border)"}} aria-hidden="true">
        <div className="fp-stat-hole"><strong>{numberText(c.buyers, locale)}</strong><small>{t("buyersShort")}</small></div>
      </div>
      <div className="fp-stat-ring-legend">
        <div><i style={{background:"#14b8a6"}}/>{t("one")} <b>{numberText(c.one_purchase,locale)}</b></div>
        <div><i style={{background:"#2563eb"}}/>{t("multi")} <b>{numberText(c.repeat_buyers,locale)}</b></div>
        {!c.buyers && <small>{t("empty")}</small>}
      </div>
    </div>
  </section>;
}

function WeekdayChart({ report, locale, t }: { report: ResultadoEstadisticas; locale: string; t: T }) {
  const [selected, setSelected]=useState<number|null>(null);
  useEffect(()=>setSelected(null),[report]);
  const ordered=[...report.weekdays].sort((a,b)=>a.iso_day-b.iso_day);
  const max=Math.max(1,...ordered.map(d=>d.purchases));
  const day=ordered.find(d=>d.iso_day===selected);
  return <section className="fp-stat-card"><h2>{t("days")}</h2><p>{t("daysSub")}</p>
    <div className="fp-stat-bars">
      {ordered.map(d=><button type="button" className="fp-stat-barcol" key={d.iso_day}
        onClick={()=>setSelected(d.iso_day)} aria-pressed={selected===d.iso_day}
        aria-label={`${weekdayText(d.iso_day,locale)}: ${numberText(d.purchases,locale)} ${t("validPurchases")}`}>
        <b>{numberText(d.purchases,locale)}</b>
        <span style={{height:d.purchases===0?2:`${Math.max(4,d.purchases/max*100)}px`,
          background:d.iso_day===report.insight?.iso_day?"#14b8a6": "#2563eb"}}/>
        <small>{weekdayText(d.iso_day,locale,true)}</small>
      </button>)}
    </div>
    <div className="fp-stat-week-detail" aria-live="polite">
      {day ? <>{weekdayText(day.iso_day,locale)}: {numberText(day.purchases,locale)} {t("validPurchases")}; {numberText(day.visits,locale)} {t("visits").toLocaleLowerCase(locale)}</> :
        !report.current.purchases ? t("empty") : null}
    </div>
  </section>;
}

function Coverage({report,locale,t}:{report:ResultadoEstadisticas;locale:string;t:T}) {
  const c=report.current.coverage;
  const items:[Key,number][]=[
    ["notComparable",c.purchases_not_comparable],["noAmount",c.purchases_without_amount],
    ["noRecordedCurrency",c.purchases_without_currency],["otherCurrency",c.purchases_other_currency],
    ["incomplete",c.incomplete_events],["reversed",c.reversed_originals_excluded],
  ];
  return <section className="fp-stat-card">
    <div className="fp-stat-card-head"><div><h2><ShieldCheck size={18} className="fp-stat-teal" aria-hidden="true"/>{t("coverage")}</h2><p>{t("coverageSub")}</p></div>
      <b className="fp-stat-coverage-value">{percentText(c.amount_coverage_percent,locale)}</b></div>
    <div className="fp-stat-cover-track" role="progressbar" aria-label={t("amountCoverage")}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.amount_coverage_percent??undefined}
      aria-valuetext={c.amount_coverage_percent===null?t("noData"):percentText(c.amount_coverage_percent,locale)}>
      <span style={{width:`${c.amount_coverage_percent??0}%`}}/>
    </div>
    <p>{t("amountCoverage")}: <b>{numberText(c.purchases_with_amount,locale)} / {numberText(report.current.purchases,locale)}</b></p>
    <div className="fp-stat-coverage-grid">
      {items.map(([label,n])=><div key={label}><small>{t(label)}</small><b>{numberText(n,locale)}</b></div>)}
    </div>
    {report.currency_code===null?<div className="fp-stat-notice warning"><AlertCircle size={17}/>{t("noCurrency")}</div>:
      !c.amount_complete && <div className="fp-stat-notice warning"><AlertCircle size={17}/>{t("partial")}</div>}
  </section>;
}

export default function EstadisticasPanel(props: Props) {
  // Si cambia el contexto protegido, se desmonta todo el estado previo.
  return <EstadisticasContenido key={`${props.businessId}:${props.expectedUserId}:${props.businessTimeZone}`} {...props}/>;
}
function EstadisticasContenido({businessId,expectedUserId,businessTimeZone,initialServerTime}:Props) {
  const idioma = useIdiomaPanel();
  const lang:Lang = idioma in LOCALES ? idioma as Lang : "ES";
  const locale=LOCALES[lang];
  const t:T=key=>TEXT[key][LANG_INDEX[lang]];
  const [supabase]=useState(()=>createClient());
  const [filters,setFilters]=useState<Filter>({periodo:"30"});
  const [reload,setReload]=useState(0);
  const [report,setReport]=useState<ResultadoEstadisticas|null>(null);
  const [capabilities,setCapabilities]=useState<CapacidadesEstadisticas|null>(null);
  const [plan,setPlan]=useState<PlanEstadisticas|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<Key|null>(null);
  const [invalid,setInvalid]=useState(false);
  const [custom,setCustom]=useState(false);
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");
  const [metric,setMetric]=useState<Metric>("recorded_amount");
  const [compare,setCompare]=useState(true);
  const [sessionInvalid,setSessionInvalid]=useState(false);
  const [showExport,setShowExport]=useState(false);
  const [exporting,setExporting]=useState(false);
  const [exportMessage,setExportMessage]=useState<Key|null>(null);
  const [zone,setZone]=useState(businessTimeZone);
  const clock=useRef({server:initialServerTime && Number.isFinite(Date.parse(initialServerTime))
    ? Date.parse(initialServerTime):Date.now(),local:Date.now()});
  const sequence=useRef(0);
  const exportSequence=useRef(0);
  const exportAbort=useRef<AbortController|null>(null);
  const mounted=useRef(false);
  const sessionBlocked=useRef(false);
  const exportPanel=useRef<HTMLElement|null>(null);
  const exportTrigger=useRef<HTMLButtonElement|null>(null);
  const actualDate=todayInZone(zone,clock.current.server+Date.now()-clock.current.local);

  const cancelExport=useCallback(()=>{
    exportSequence.current++;
    exportAbort.current?.abort();
    exportAbort.current=null;
    setShowExport(false);setExporting(false);setExportMessage(null);
  },[]);

  useEffect(()=>{
    mounted.current=true;
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      // La sesión puede cambiar mientras hay una respuesta o una descarga en curso.
      // No se realizan nuevas llamadas de Auth dentro de este callback.
      if(event==="SIGNED_OUT"||session?.user.id!==expectedUserId){
        sessionBlocked.current=true;sequence.current++;exportSequence.current++;
        exportAbort.current?.abort();exportAbort.current=null;
        setSessionInvalid(true);setReport(null);setCapabilities(null);setPlan(null);
        setLoading(false);setError("session");setShowExport(false);setExporting(false);setExportMessage(null);
      }
    });
    return ()=>{
      mounted.current=false;sequence.current++;exportSequence.current++;
      exportAbort.current?.abort();subscription.unsubscribe();
    };
  },[supabase,expectedUserId]);

  useEffect(()=>{
    if(sessionInvalid||sessionBlocked.current)return;
    const seq=++sequence.current;
    let live=true;
    setLoading(true);setError(null);setReport(null);
    void(async()=>{
      try{
        const result=await consultarEstadisticasNegocio(supabase,{
          negocioId:businessId,usuarioEsperadoId:expectedUserId,...filters,
        });
        if(!live||!mounted.current||seq!==sequence.current||sessionBlocked.current)return;
        // No mostrar datos de una solicitud cuya sesión haya cambiado al responder.
        const {data:after,error:authError}=await supabase.auth.getSession();
        if(authError||after.session?.user.id!==expectedUserId)throw new Error("SESSION_REQUIRED");
        if(!live||!mounted.current||seq!==sequence.current||sessionBlocked.current)return;
        setReport(result);setCapabilities(result.capabilities);setPlan(result.plan);
        setZone(result.time_zone);
        clock.current={server:Date.parse(result.server_time),local:Date.now()};
      }catch(e){
        if(!live||!mounted.current||seq!==sequence.current||sessionBlocked.current)return;
        const key=errorKey(e);
        setReport(null);setCapabilities(null);setPlan(null);setError(key);
        if(key==="session"){sessionBlocked.current=true;setSessionInvalid(true);}
      }finally{if(live&&mounted.current&&seq===sequence.current)setLoading(false);}
    })();
    return()=>{live=false;};
  },[supabase,businessId,expectedUserId,filters,reload,sessionInvalid]);

  function request(next:Filter){
    if(sessionInvalid)return;
    sequence.current++;cancelExport();setReport(null);setLoading(true);setError(null);setInvalid(false);
    setFilters(next);setReload(n=>n+1);
  }
  function pickPeriod(periodo:PeriodoEstadisticas) {
    if((periodo==="90"&&!capabilities?.preset_90)||(periodo==="custom"&&!capabilities?.custom_dates))return;
    if(periodo==="custom"){
      setCustom(v=>!v);setInvalid(false);
      if(!custom){
        setFrom(report?.range.from??actualDate);setTo(report?.range.to??actualDate);
      }
      return;
    }
    setCustom(false);request({periodo});
  }
  function applyCustom(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!capabilities?.custom_dates||!validRange(from,to,actualDate)){setInvalid(true);return;}
    request({periodo:"custom",desde:from,hasta:to});
  }
  function openExport(){
    if(!report||!report.capabilities.excel_export||sessionInvalid)return;
    setShowExport(true);setExportMessage(null);
  }
  useEffect(()=>{
    if(showExport)exportPanel.current?.scrollIntoView({block:"nearest",behavior:"auto"});
  },[showExport]);
  function closeExport(){cancelExport();exportTrigger.current?.focus();}
  async function download(){
    if(!report||!report.capabilities.excel_export||sessionInvalid||exporting)return;
    const selected=report;
    const seq=++exportSequence.current;
    exportAbort.current?.abort();
    const controller=new AbortController();exportAbort.current=controller;
    const isCurrent=()=>mounted.current&&!sessionBlocked.current&&!controller.signal.aborted&&
      seq===exportSequence.current;
    setExporting(true);setExportMessage(null);
    try {
      // Contrato del siguiente subpaso: generar un XLSX real en servidor, tras
      // comprobar la sesión y fp_estadisticas_consultar(...,p_export=true).
      // No se envían cifras, plan ni permisos desde el navegador.
      const res=await fetch("/api/estadisticas/exportar",{
        method:"POST",credentials:"same-origin",cache:"no-store",signal:controller.signal,
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({negocioId:businessId,usuarioEsperadoId:expectedUserId,
          periodo:selected.period,
          rangoEsperadoDesde:selected.range.from,rangoEsperadoHasta:selected.range.to,
          ...(selected.period==="custom"?{desde:selected.range.from,hasta:selected.range.to}:{}),
          idioma:lang}),
      });
      if(!isCurrent())return;
      if(res.status===401)throw new Error("SESSION_REQUIRED");
      if(res.status===403)throw new Error("EXPORT_DENIED");
      const mime=res.headers.get("content-type")??"";
      if(!res.ok||!mime.toLowerCase().includes("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
        throw new Error("EXPORT_FAILED");
      const blob=await res.blob();
      if(!blob.size)throw new Error("EXPORT_FAILED");
      const {data,error:authError}=await supabase.auth.getSession();
      if(authError||data.session?.user.id!==expectedUserId)throw new Error("SESSION_REQUIRED");
      if(!isCurrent())return;
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=url;link.download=`FidelizaPRO-Estadisticas-${selected.range.from}-${selected.range.to}.xlsx`;
      document.body.appendChild(link);
      try {link.click();} finally {link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);}
      setExportMessage("ready");
    }catch(e){
      if(isCurrent()) {
        const message=e instanceof Error?e.message:"";
        if(message==="SESSION_REQUIRED"){sessionBlocked.current=true;setSessionInvalid(true);setReport(null);setCapabilities(null);setPlan(null);setShowExport(false);setError("session");}
        else setExportMessage(message==="EXPORT_DENIED"?"exportDenied":"exportError");
      }
    }finally {
      if(mounted.current&&seq===exportSequence.current){setExporting(false);exportAbort.current=null;}
    }
  }

  const c=report?.current,p=report?.previous;
  const money=(v:number|null)=>moneyText(v,locale,report?.currency_code??null);
  const num=(v:number|null)=>numberText(v,locale);
  const pct=(v:number|null)=>percentText(v,locale);
  const permitted=(periodo:PeriodoEstadisticas)=>periodo==="90"?!!capabilities?.preset_90:
    periodo==="custom"?!!capabilities?.custom_dates:true;
  const exports=!!report?.capabilities.excel_export&&!sessionInvalid;
  const programMax=useMemo(()=>Math.max(1,...(report?.programs??[]).map(p=>p.customers)),[report]);

  return <section className="fp-stat" aria-labelledby="fp-stat-title" aria-busy={loading}>
    <style>{CSS}</style>
    <header className="fp-stat-header"><div>
      <h1 id="fp-stat-title"><BarChart3 size={27} className="fp-stat-teal" aria-hidden="true"/>{t("stats")}</h1>
      <p>{t("subtitle")}</p>
    </div><div className="fp-stat-actions">
      {plan && <span className="fp-stat-plan">{t("plan")}: <b>{t(planKey[plan])}</b></span>}
      <button type="button" className="fp-stat-btn" onClick={()=>request({...filters})} disabled={loading||sessionInvalid}>
        <RefreshCw size={17} className={loading?"fp-stat-spin":undefined}/>{t("refresh")}
      </button></div></header>

    <section className="fp-stat-card fp-stat-filter" aria-label={t("period")}>
      <div className="fp-stat-filter-row">
        <div className="fp-stat-periods" role="group" aria-label={t("period")}>
          {PERIODS.map(({value,key})=>{
            const allowed=permitted(value);
            const active=value==="custom"?custom||filters.periodo===value:filters.periodo===value&&!custom;
            return <button key={value} type="button" className={`fp-stat-btn ${active?"active":""}`}
              aria-pressed={active} disabled={!allowed||sessionInvalid} title={allowed?undefined:t("restrict")} onClick={()=>pickPeriod(value)}>
              {value==="custom"&&<CalendarDays size={15}/>}<span>{t(key)}</span>
              {!allowed&&<LockKeyhole size={13} aria-label={t("restrict")}/>}
            </button>;
          })}
        </div>
        <button type="button" ref={exportTrigger} className="fp-stat-btn primary fp-stat-export"
          disabled={!exports} title={exports?undefined:t("restrict")} onClick={openExport}>
          <FileSpreadsheet size={18}/>{t("export")}{!exports&&<LockKeyhole size={14} aria-hidden="true"/>}
        </button>
      </div>
      {custom && capabilities?.custom_dates && <form onSubmit={applyCustom} className="fp-stat-custom">
        <label><span>{t("from")}</span><input required type="date" min="1900-01-01" max={to||actualDate} value={from}
          onChange={e=>{setFrom(e.target.value);setInvalid(false);}}/></label>
        <label><span>{t("to")}</span><input required type="date" min={from||"1900-01-01"} max={actualDate} value={to}
          onChange={e=>{setTo(e.target.value);setInvalid(false);}}/></label>
        <button type="submit" className="fp-stat-btn primary" disabled={sessionInvalid}>{t("apply")}</button>
      </form>}
      {invalid&&<div role="alert" className="fp-stat-notice warning"><AlertCircle size={17}/>{t("invalid")}</div>}
      <div className="fp-stat-range">
        {report&&<span><CalendarDays size={15}/><b>{rangeText(report.range,locale)}</b></span>}
        {plan==="monthly"&&<span><LockKeyhole size={14}/>{t("restrict")}: {t("d90")}, {t("custom")}, Excel</span>}
      </div>
      {report&&<small>{t("previousRange")}: {rangeText(report.previous_range,locale)}</small>}
    </section>
    {loading && <div role="status" className="fp-stat-card fp-stat-empty"><Loader2 size={26} className="fp-stat-spin"/>{t("loading")}</div>}
    {!loading&&error&&<div role="alert" className="fp-stat-card fp-stat-notice warning"><AlertCircle size={22}/><div><b>{t(error)}</b></div>
      {!sessionInvalid&&<button type="button" className="fp-stat-btn" onClick={()=>{setCustom(false);request({periodo:"30"});}}>{t("d30")}</button>}
    </div>}
    {report&&c&&p && <>
      <div className="fp-stat-kpis">
        <Kpi Icon={Wallet} label={t("sales")} value={money(c.recorded_amount)}
          note={c.coverage.amount_complete?t("salesNote"):report.currency_code?t("partial"):t("noCurrency")}
          delta={deltaInfo(c.recorded_amount,p.recorded_amount,report.can_compare_amount,locale,t)}/>
        <Kpi Icon={Users} label={t("buyers")} value={num(c.buyers)} note={num(c.purchases)+" "+t("validPurchases")}
          delta={deltaInfo(c.buyers,p.buyers,true,locale,t)}/>
        <Kpi Icon={ReceiptText} label={t("ticket")} value={money(c.average_ticket)}
          note={t("ticketNote")} delta={deltaInfo(c.average_ticket,p.average_ticket,report.can_compare_amount,locale,t)}/>
        <Kpi Icon={Repeat} label={t("repeat")} value={pct(c.repeat_rate)} note={t("repeatNote")}
          delta={deltaInfo(c.repeat_rate,p.repeat_rate,true,locale,t,true)}/>
      </div>
      <section className="fp-stat-card">
        <div className="fp-stat-card-head">
          <div><h2>{t("activity")}</h2><p>{t("activitySub")}</p></div>
          <div className="fp-stat-segments" role="group" aria-label={t("activity")}>
            {METRICS.map(m=><button key={m.value} type="button" className={`fp-stat-btn ${metric===m.value?"active":""}`}
              aria-pressed={metric===m.value} onClick={()=>setMetric(m.value)}>{t(m.key)}</button>)}
          </div>
        </div>
        {metric==="recorded_amount"&&!report.can_compare_amount&&<div className="fp-stat-notice warning"><AlertCircle size={16}/>{t("noCompare")}</div>}
        <TrendChart report={report} metric={metric} compare={compare} locale={locale} t={t}/>
        <label className="fp-stat-compare"><input type="checkbox" checked={compare&&(metric!=="recorded_amount"||report.can_compare_amount)}
          disabled={metric==="recorded_amount"&&!report.can_compare_amount} onChange={e=>setCompare(e.target.checked)}/>{t("compare")}</label>
      </section>
      <div className="fp-stat-two">
        <CustomerBehavior report={report} locale={locale} t={t}/>
        <WeekdayChart report={report} locale={locale} t={t}/>
      </div>
      <div className="fp-stat-two">
        <Kpi Icon={UserPlus} label={t("newCustomers")} value={num(c.new_customers)} note={t("newNote")} delta={deltaInfo(c.new_customers,p.new_customers,true,locale,t)}/>
        <Kpi Icon={UserCheck} label={t("activeCustomers")} value={num(c.active_customers)} note={t("activeNote")} delta={deltaInfo(c.active_customers,p.active_customers,true,locale,t)}/>
      </div>
      <section className="fp-stat-card">
        <h2>{t("impact")}</h2><p>{t("impactSub")}</p>
        <div className="fp-stat-loyalty">
          {([[ "points",c.points_credited ],["redemptions",c.redemptions],["engaged",c.engaged_customers],["validVisits",c.visits]] as [Key,number][]).map(([key,n])=>
            <div key={key}><small>{t(key)}</small><b>{num(n)}</b></div>)}
        </div>
        <h3>{t("programs")}</h3>
        <div className="fp-stat-programs">
          {report.programs.length===0&&<p>{t("noPrograms")}</p>}
          {report.programs.map(r=><div className="fp-stat-program" key={r.program_id}>
            <div><b>{r.name||t("unknownProgram")}</b>{r.version&&<small>{t("version")} {r.version}</small>}</div>
            <div className="fp-stat-program-track"><span style={{width:`${r.customers/programMax*100}%`}}/></div>
            <b>{num(r.customers)}</b>
          </div>)}
        </div><small>{t("overlap")}</small>
      </section>
      <div className="fp-stat-insight"><Lightbulb size={23} className="fp-stat-teal" aria-hidden="true"/><div>
        <h2>{t("insight")}</h2><p>{report.insight
          ? t("insightBody").replace("{day}",weekdayText(report.insight.iso_day,locale))
            .replace("{share}",pct(report.insight.share_percent)).replace("{count}",num(report.insight.purchases))
          :t("insightEmpty")}</p>
      </div></div>
      <Coverage report={report} locale={locale} t={t}/>
      {showExport&&exports&&<section ref={exportPanel} className="fp-stat-card" aria-label={t("exportTitle")}>
        <div className="fp-stat-card-head"><div><h2><FileSpreadsheet size={19} className="fp-stat-teal"/>{t("exportTitle")}</h2><p>{t("reportNote")}</p></div>
          <button type="button" className="fp-stat-btn" onClick={closeExport}><X size={17}/>{t("close")}</button></div>
        <p>{rangeText(report.range,locale)}</p>
        <dl className="fp-stat-preview">
          {([[ "sales",money(c.recorded_amount) ],["buyers",num(c.buyers)],["ticket",money(c.average_ticket)],["repeat",pct(c.repeat_rate)],
            ["ops",num(c.purchases)],["validVisits",num(c.visits)],["newCustomers",num(c.new_customers)],["activeCustomers",num(c.active_customers)],
            ["points",num(c.points_credited)],["redemptions",num(c.redemptions)],["engaged",num(c.engaged_customers)],
            ["amountCoverage",pct(c.coverage.amount_coverage_percent)]] as [Key,string][]).map(([key,value])=>
            <div key={key}><dt>{t(key)}</dt><dd>{value}</dd></div>)}
        </dl>
        {!c.coverage.amount_complete&&<p className="fp-stat-warn">{report.currency_code?t("partial"):t("noCurrency")}</p>}
        <button type="button" className="fp-stat-btn primary" onClick={()=>void download()} disabled={exporting}>
          {exporting?<Loader2 size={17} className="fp-stat-spin"/>:<FileSpreadsheet size={17}/>}
          {t(exporting?"downloading":"download")}
        </button>
        {exportMessage&&<p role="status">{t(exportMessage)}</p>}
      </section>}
      <footer className="fp-stat-foot"><ShieldCheck size={15}/>{t("allAggregate")}</footer>
    </>}
  </section>;
}

const CSS = `
.fp-stat{--stat-teal:#14b8a6;--stat-blue:#2563eb;width:100%;max-width:1450px;min-width:0;margin:0 auto;padding:20px 16px 40px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;color:var(--fp-text,#f8fafc);font-size:14px;line-height:1.43;container-type:inline-size;container-name:fp-estadisticas}
.fp-stat *{box-sizing:border-box;min-width:0}
.fp-stat :is(h1,h2,h3,p){margin:0;overflow-wrap:anywhere}
.fp-stat h1{font-size:27px;line-height:1.25;font-weight:750;display:flex;gap:10px;align-items:center}
.fp-stat h2{font-size:16px;line-height:1.35;font-weight:700;display:flex;align-items:center;gap:7px}
.fp-stat h3{font-size:13px;font-weight:700;margin:0 0 8px}
.fp-stat p,.fp-stat small{font-size:12px;line-height:1.5;color:var(--fp-muted,#94a3b8);overflow-wrap:anywhere}
.fp-stat p{margin-top:4px}
.fp-stat svg:not(.fp-stat-chart svg){flex-shrink:0}
.fp-stat-teal{color:var(--stat-teal)}
.fp-stat-header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}
.fp-stat-header p{font-size:13px;margin-top:5px}
.fp-stat-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap;max-width:100%}
.fp-stat-plan{border:1px solid var(--fp-border,#334155);border-radius:8px;padding:7px 10px;color:var(--fp-muted,#94a3b8);font-size:12px}
.fp-stat-plan b{color:var(--fp-text,#f8fafc)}
.fp-stat-card{background:var(--fp-surface,#0f172a);border:1px solid var(--fp-border,#334155);border-radius:11px;padding:15px;min-width:0}
.fp-stat-btn{font:inherit;border-radius:8px;color:var(--fp-text,#f8fafc);min-height:39px;background:var(--fp-surface,#0f172a);border:1px solid var(--fp-border,#334155);padding:8px 12px;display:inline-flex;align-items:center;justify-content:center;gap:7px;text-align:center;font-weight:650;cursor:pointer;overflow-wrap:anywhere;max-width:100%;line-height:1.25}
.fp-stat-btn.primary,.fp-stat-btn.active{color:#fff;background:var(--stat-blue);border-color:var(--stat-blue)}
.fp-stat button:disabled,.fp-stat input:disabled{opacity:.49;cursor:not-allowed}
.fp-stat button:not(:disabled):hover{border-color:var(--stat-teal);filter:brightness(1.06)}
.fp-stat :is(button,input,select):focus-visible{outline:2px solid var(--stat-teal);outline-offset:3px}
.fp-stat-filter{display:flex;flex-direction:column;gap:9px}
.fp-stat-filter-row{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}
.fp-stat-periods,.fp-stat-segments{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.fp-stat-periods .fp-stat-btn,.fp-stat-segments .fp-stat-btn{font-size:12px;min-height:37px}
.fp-stat-custom{display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap;border-top:1px solid var(--fp-border,#334155);padding-top:9px}
.fp-stat-custom label,.fp-stat-point label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--fp-muted,#94a3b8)}
.fp-stat input[type=date],.fp-stat select{font:inherit;font-size:13px;color:var(--fp-text,#f8fafc);background:var(--fp-field,#111827);border:1px solid var(--fp-border,#334155);border-radius:7px;padding:8px 9px;min-height:38px;max-width:100%;width:100%}
.fp-stat-range{font-size:12px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;color:var(--fp-muted,#94a3b8)}
.fp-stat-range span{display:flex;gap:5px;align-items:center;overflow-wrap:anywhere}
.fp-stat-range b{color:var(--fp-text,#f8fafc)}
.fp-stat-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.fp-stat-kpi{display:flex;flex-direction:column;gap:4px;overflow:hidden;min-height:152px}
.fp-stat-kpi-icon{background:color-mix(in srgb,var(--stat-teal) 14%,transparent);color:var(--stat-teal);width:37px;height:37px;border-radius:9px;display:grid;place-items:center;margin-bottom:4px}
.fp-stat-kpi h2{color:var(--fp-muted,#94a3b8);font-size:12px;font-weight:600}
.fp-stat-kpi strong{font-size:clamp(19px,2vw,28px);font-weight:750;font-variant-numeric:tabular-nums;line-height:1.2;letter-spacing:-.45px;overflow-wrap:anywhere;margin:3px 0}
.fp-stat-delta{display:flex;align-items:center;gap:5px;font-weight:650;font-size:11px;overflow-wrap:anywhere}
.fp-stat-delta.up{color:var(--stat-teal)}
.fp-stat-delta.down{color:#e87979}
.fp-stat-delta.neutral{color:var(--fp-muted,#94a3b8)}
.fp-stat-kpi small{font-size:11px}
.fp-stat-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.fp-stat-chart{width:100%;min-width:0;overflow:hidden;margin-top:5px}
.fp-stat-chart svg{display:block;width:100%;max-width:100%;height:230px}
.fp-stat-axis{fill:var(--fp-muted,#94a3b8);font-size:10px;font-variant-numeric:tabular-nums}
.fp-stat-legend{display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--fp-muted,#94a3b8);margin:7px 0}
.fp-stat-legend span{display:inline-flex;align-items:center;gap:6px}
.fp-stat-line{width:20px;height:3px;background:var(--stat-teal);border-radius:3px;display:inline-block}
.fp-stat-line.previous{background:repeating-linear-gradient(90deg,var(--fp-muted,#94a3b8) 0 6px,transparent 6px 9px)}
.fp-stat-point{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--fp-muted,#94a3b8);margin-top:10px}
.fp-stat-point b{color:var(--fp-text,#f8fafc)}
.fp-stat-point label{width:min(100%,250px)}
.fp-stat-compare{display:inline-flex;align-items:center;gap:7px;font-size:12px;color:var(--fp-muted,#94a3b8);margin-top:9px;cursor:pointer}
.fp-stat-compare input{width:16px;height:16px;accent-color:var(--stat-blue)}
.fp-stat-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.fp-stat-ring-area{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:20px;padding:20px 0 10px}
.fp-stat-ring{width:142px;height:142px;border-radius:50%;flex-shrink:0;display:grid;place-items:center}
.fp-stat-hole{width:103px;height:103px;background:var(--fp-surface,#0f172a);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:8px}
.fp-stat-hole strong{font-size:24px;line-height:1.2;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fp-stat-hole small{font-size:10px}
.fp-stat-ring-legend{display:flex;flex-direction:column;gap:11px;flex:1 1 130px;max-width:220px}
.fp-stat-ring-legend div{display:flex;gap:6px;align-items:center;font-size:12px}
.fp-stat-ring-legend i{height:10px;width:10px;border-radius:3px;flex-shrink:0}
.fp-stat-ring-legend b{margin-left:auto;font-variant-numeric:tabular-nums}
.fp-stat-bars{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;align-items:end;min-height:151px;margin:8px 0 0}
.fp-stat-barcol{background:transparent;color:var(--fp-text,#f8fafc);font:inherit;border:1px solid transparent;border-radius:5px;min-width:0;padding:3px 0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;cursor:pointer;height:144px}
.fp-stat-barcol[aria-pressed=true]{border-color:var(--stat-blue)}
.fp-stat-barcol span{width:70%;max-width:31px;border-radius:5px 5px 0 0;flex-shrink:0;min-height:2px}
.fp-stat-barcol b{font-size:11px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fp-stat-barcol small{font-size:10px;text-align:center;line-height:1.2;overflow-wrap:anywhere}
.fp-stat-week-detail{min-height:19px;font-size:11px;color:var(--fp-muted,#94a3b8);margin-top:4px}
.fp-stat-loyalty{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:14px 0 16px}
.fp-stat-loyalty>div,.fp-stat-coverage-grid>div{background:var(--fp-surface-alt,#1e293b);border-radius:8px;padding:10px;display:flex;flex-direction:column;justify-content:space-between;gap:5px}
.fp-stat-loyalty b,.fp-stat-coverage-grid b{font-size:22px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fp-stat-programs{display:flex;flex-direction:column;gap:10px;margin:10px 0}
.fp-stat-program{display:grid;grid-template-columns:minmax(100px,1.25fr) minmax(65px,1fr) minmax(30px,auto);gap:9px;align-items:center;font-size:12px;overflow-wrap:anywhere}
.fp-stat-program>div:first-child{display:flex;flex-direction:column;gap:1px}
.fp-stat-program>b{text-align:right;font-variant-numeric:tabular-nums}
.fp-stat-program-track,.fp-stat-cover-track{height:9px;overflow:hidden;border-radius:99px;background:var(--fp-border,#334155)}
.fp-stat-program-track span,.fp-stat-cover-track span{display:block;height:100%;border-radius:99px;background:var(--stat-blue)}
.fp-stat-cover-track span{background:var(--stat-teal)}
.fp-stat-insight{border-radius:10px;padding:14px;display:flex;gap:11px;align-items:flex-start;border:1px solid color-mix(in srgb,var(--stat-teal) 36%,var(--fp-border,#334155));background:color-mix(in srgb,var(--stat-teal) 9%,var(--fp-surface,#0f172a))}
.fp-stat-insight p{color:var(--fp-text,#f8fafc)}
.fp-stat-coverage-value{font-size:25px;color:var(--stat-teal);font-variant-numeric:tabular-nums}
.fp-stat-coverage-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.fp-stat-notice{border:1px solid var(--fp-border,#334155);border-radius:8px;padding:10px;display:flex;align-items:flex-start;gap:8px;font-size:12px;overflow-wrap:anywhere;margin:8px 0}
.fp-stat-notice.warning{border-color:color-mix(in srgb,#f5b942 50%,var(--fp-border,#334155));background:color-mix(in srgb,#f5b942 9%,var(--fp-surface,#0f172a));color:var(--fp-text,#f8fafc)}
.fp-stat-notice.warning svg{color:#d89a16}
.fp-stat-notice>.fp-stat-btn{margin-left:auto;flex-shrink:0}
.fp-stat-warn{color:var(--fp-text,#f8fafc);font-size:11px;text-decoration:underline;text-decoration-color:#f5b942;text-underline-offset:3px}
.fp-stat-preview{margin:13px 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 18px}
.fp-stat-preview>div{display:flex;gap:8px;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--fp-border,#334155);padding:7px 0;font-size:12px;overflow-wrap:anywhere}
.fp-stat-preview dd{margin:0;font-weight:700;text-align:right}
.fp-stat-empty{min-height:130px;display:flex;flex-direction:column;gap:9px;justify-content:center;align-items:center;text-align:center;color:var(--fp-muted,#94a3b8)}
.fp-stat-foot{display:flex;gap:6px;font-size:11px;color:var(--fp-muted,#94a3b8);align-items:center}
.fp-stat-spin{animation:fp-stat-spin 1s linear infinite}
@keyframes fp-stat-spin{to{transform:rotate(360deg)}}
@media(max-width:680px){.fp-stat{padding:16px 16px 32px;gap:11px}.fp-stat h1{font-size:23px}.fp-stat-card{padding:12px}.fp-stat-btn{min-height:41px}.fp-stat-header p{font-size:13px}.fp-stat-kpi strong{font-size:21px}.fp-stat-kpi{min-height:145px}}
@container fp-estadisticas (max-width:850px){.fp-stat-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.fp-stat-kpi strong{font-size:24px}.fp-stat-loyalty{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container fp-estadisticas (max-width:570px){.fp-stat-two{grid-template-columns:minmax(0,1fr)}.fp-stat-two:has(>.fp-stat-kpi){grid-template-columns:repeat(2,minmax(0,1fr))}.fp-stat-kpi strong{font-size:20px}.fp-stat-kpis,.fp-stat-two,.fp-stat-loyalty{gap:9px}.fp-stat-filter-row{flex-direction:column;align-items:stretch}.fp-stat-periods{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.fp-stat-export{width:100%}.fp-stat-filter .fp-stat-btn{width:100%;padding:8px 7px;min-height:40px}.fp-stat-custom label{flex:1 1 120px}.fp-stat-custom .fp-stat-btn{flex:1 1 100%}.fp-stat-coverage-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.fp-stat-preview{grid-template-columns:minmax(0,1fr)}.fp-stat-header{align-items:stretch}.fp-stat-actions{width:100%;justify-content:space-between}.fp-stat-notice{flex-wrap:wrap}.fp-stat-program{grid-template-columns:minmax(82px,1.25fr) minmax(45px,1fr) minmax(24px,auto)}}
@container fp-estadisticas (max-width:315px){.fp-stat-kpi strong{font-size:18px}.fp-stat-kpi h2{font-size:11px}.fp-stat-kpi small{font-size:10px}.fp-stat-kpi{padding:10px}.fp-stat-barcol small{font-size:9px}.fp-stat-card-head .fp-stat-segments{width:100%}.fp-stat-segments .fp-stat-btn{flex:1;padding:7px 5px}.fp-stat-range{font-size:11px}.fp-stat-loyalty>div,.fp-stat-coverage-grid>div{padding:8px}}
@media(prefers-reduced-motion:reduce){.fp-stat-spin{animation:none}}
`;
