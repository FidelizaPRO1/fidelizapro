import { deflateRawSync } from "node:zlib";
import { Buffer } from "node:buffer";
import { createClient } from "@/lib/supabase/server";
import {
  consultarEstadisticasNegocio,
  type PeriodoEstadisticas,
  type ResultadoEstadisticas,
  type ResumenEstadisticas,
  type CoberturaEstadisticas,
} from "@/lib/estadisticas-negocio";

// FidelizaPRO | NEG-33.2.2.4 — Exportación XLSX protegida de Estadísticas.
// Usa el mismo RPC agregado con p_export=true, sin service_role, nuevas tablas,
// dependencias npm, datos personales ni cifras proporcionadas por el navegador.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const LIMIT_BODY = 4096;
const LIMIT_FILE = 3 * 1024 * 1024;
const LIMIT_ROWS = 10000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOCALES = { ES: "es-CO", EN: "en-US", PT: "pt-BR", FR: "fr-FR", IT: "it-IT" } as const;
type Lang = keyof typeof LOCALES;
const LANG_INDEX: Record<Lang, number> = { ES: 0, EN: 1, PT: 2, FR: 3, IT: 4 };
const TEXT = {
  stats: ["Estadísticas","Statistics","Estatísticas","Statistiques","Statistiche"],
  life: ["Vitalicio","Lifetime","Vitalício","À vie","A vita"],
  annual: ["Anual","Annual","Anual","Annuel","Annuale"],
  monthly: ["Mensual","Monthly","Mensal","Mensuel","Mensile"],
  sales: ["Monto registrado","Recorded amount","Valor registrado","Montant enregistré","Importo registrato"],
  buyers: ["Clientes compradores","Buying customers","Clientes compradores","Clients acheteurs","Clienti acquirenti"],
  ticket: ["Ticket promedio","Average ticket","Ticket médio","Panier moyen","Scontrino medio"],
  repeat: ["Tasa de recompra","Repeat purchase rate","Taxa de recompra","Taux de réachat","Tasso di riacquisto"],
  salesNote: ["Solo compras válidas con importe","Valid purchases with an amount","Compras válidas com valor","Achats valides avec montant","Acquisti validi con importo"],
  ticketNote: ["Importe / compras con importe","Amount / purchases with an amount","Valor / compras com valor","Montant / achats avec montant","Importo / acquisti con importo"],
  repeatNote: ["Compradores con 2 o más compras","Buyers with 2 or more purchases","Compradores com 2 ou mais compras","Acheteurs avec 2 achats ou plus","Acquirenti con 2 o più acquisti"],
  ops: ["Compras","Purchases","Compras","Achats","Acquisti"],
  current: ["Período actual","Current period","Período atual","Période actuelle","Periodo attuale"],
  previous: ["Período anterior","Previous period","Período anterior","Période précédente","Periodo precedente"],
  points: ["Puntos generales acreditados","General points credited","Pontos gerais creditados","Points généraux crédités","Punti generali accreditati"],
  redemptions: ["Canjes confirmados","Confirmed redemptions","Resgates confirmados","Échanges confirmés","Riscatti confermati"],
  engaged: ["Clientes con avance","Customers with progress","Clientes com progresso","Clients avec progression","Clienti con progressi"],
  validVisits: ["Visitas válidas","Valid visits","Visitas válidas","Visites valides","Visite valide"],
  newCustomers: ["Clientes nuevos","New customers","Novos clientes","Nouveaux clients","Nuovi clienti"],
  activeCustomers: ["Clientes activos","Active customers","Clientes ativos","Clients actifs","Clienti attivi"],
  activeNote: ["Con una operación o canje confirmado","With a confirmed transaction or redemption","Com operação ou resgate confirmado","Avec une opération ou un échange confirmé","Con operazione o riscatto confermato"],
  newNote: ["Registrados durante el período","Registered during the period","Registrados no período","Inscrits pendant la période","Registrati nel periodo"],
  one: ["Una compra","One purchase","Uma compra","Un achat","Un acquisto"],
  multi: ["2 o más","2 or more","2 ou mais","2 ou plus","2 o più"],
  amountCoverage: ["Compras con importe comparable","Purchases with comparable amounts","Compras com valor comparável","Achats au montant comparable","Acquisti con importo comparabile"],
  noAmount: ["Sin importe válido","Without valid amount","Sem valor válido","Sans montant valide","Senza importo valido"],
  noRecordedCurrency: ["Sin moneda registrada","Without recorded currency","Sem moeda registrada","Sans devise enregistrée","Senza valuta registrata"],
  otherCurrency: ["En otra moneda","In another currency","Em outra moeda","Dans une autre devise","In altra valuta"],
  notComparable: ["No comparables","Not comparable","Não comparáveis","Non comparables","Non comparabili"],
  incomplete: ["Eventos incompletos excluidos de los indicadores","Incomplete events excluded from indicators","Eventos incompletos excluídos dos indicadores","Événements incomplets exclus des indicateurs","Eventi incompleti esclusi dagli indicatori"],
  reversed: ["Originales revertidos excluidos","Reversed originals excluded","Originais estornados excluídos","Originaux annulés exclus","Originali stornati esclusi"],
  partial: ["Importe parcial: faltan compras comparables. No representa todas las ventas.","Partial amount: some purchases lack comparable amounts. This is not total sales.","Valor parcial: há compras sem valores comparáveis. Não representa todas as vendas.","Montant partiel : certains achats ne sont pas comparables. Ce n’est pas le total des ventes.","Importo parziale: mancano acquisti comparabili. Non rappresenta tutte le vendite."],
  noCompare: ["Comparación monetaria no disponible hasta contar con importes completos en ambos períodos.","Monetary comparison unavailable until both periods have complete amounts.","Comparação de valores indisponível até que ambos os períodos tenham valores completos.","Comparaison monétaire indisponible tant que les deux périodes ne sont pas complètes.","Confronto monetario non disponibile finché entrambi i periodi non sono completi."],
  noCurrency: ["Moneda del negocio no disponible. No se calculan importes.","Business currency unavailable. Amounts are not calculated.","Moeda do negócio indisponível. Valores não calculados.","Devise du commerce indisponible. Les montants ne sont pas calculés.","Valuta dell’attività non disponibile. Gli importi non vengono calcolati."],
  coverage: ["Calidad de los datos","Data coverage","Qualidade dos dados","Couverture des données","Copertura dei dati"],
  coverageSub: ["Solo operaciones confirmadas; se excluyen compras revertidas.","Confirmed transactions only; reversed purchases are excluded.","Somente operações confirmadas; compras estornadas são excluídas.","Opérations confirmées uniquement ; achats annulés exclus.","Solo operazioni confermate; gli acquisti stornati sono esclusi."],
  programs: ["Clientes con movimiento por programa","Customers with program activity","Clientes com movimento por programa","Clients actifs par programme","Clienti attivi per programma"],
  overlap: ["Un cliente puede participar en más de un programa.","A customer may take part in multiple programs.","Um cliente pode participar de vários programas.","Un client peut participer à plusieurs programmes.","Un cliente può partecipare a più programmi."],
  unknownProgram: ["Programa sin nombre registrado","Program without a recorded name","Programa sem nome registrado","Programme sans nom enregistré","Programma senza nome registrato"],
  version: ["Versión","Version","Versão","Version","Versione"],
  insight: ["Lectura automática","Automatic insight","Leitura automática","Analyse automatique","Analisi automatica"],
  insightEmpty: ["Aún no hay compras válidas para identificar el día de mayor actividad.","There are not yet valid purchases to identify the busiest day.","Ainda não há compras válidas para identificar o dia mais ativo.","Pas encore d’achats valides pour identifier le jour le plus actif.","Non ci sono ancora acquisti validi per identificare il giorno più attivo."],
  reportNote: ["Informe de datos agregados del período consultado.","Report of aggregate data for the selected period.","Relatório de dados agregados do período consultado.","Rapport de données agrégées pour la période consultée.","Rapporto di dati aggregati per il periodo consultato."],
  allAggregate: ["Datos agregados, sin información personal de clientes","Aggregated data, without customer personal information","Dados agregados, sem informações pessoais de clientes","Données agrégées, sans informations personnelles des clients","Dati aggregati, senza informazioni personali dei clienti"],
  noBaseline: ["Sin base de comparación","No comparison baseline","Sem base de comparação","Aucune base de comparaison","Nessuna base di confronto"],
  noData: ["Sin datos suficientes","Insufficient data","Dados insuficientes","Données insuffisantes","Dati insufficienti"],
  plan: ["Membresía","Membership","Assinatura","Abonnement","Abbonamento"],
  from: ["Desde","From","De","Du","Da"],
  to: ["Hasta","To","Até","Au","A"],
  visits: ["Visitas","Visits","Visitas","Visites","Visite"],
  summarySheet: ["Resumen","Summary","Resumo","Synthèse","Riepilogo"],
  trendSheet: ["Evolución","Trends","Evolução","Évolution","Andamento"],
  daysSheet: ["Días de la semana","Weekdays","Dias da semana","Jours de la semaine","Giorni della settimana"],
  programsSheet: ["Programas","Programs","Programas","Programmes","Programmi"],
  coverageSheet: ["Cobertura","Coverage","Cobertura","Couverture","Copertura"],
  metric: ["Indicador","Metric","Indicador","Indicateur","Indicatore"],
  change: ["Variación % / pp","Change % / pp","Variação % / pp","Variation % / pp","Variazione % / pp"],
  note: ["Interpretación","Interpretation","Interpretação","Interprétation","Interpretazione"],
  period: ["Período","Period","Período","Période","Periodo"],
  days: ["Días","Days","Dias","Jours","Giorni"],
  timezone: ["Zona horaria","Time zone","Fuso horário","Fuseau horaire","Fuso orario"],
  generated: ["Generado","Generated","Gerado","Généré","Generato"],
  currency: ["Moneda","Currency","Moeda","Devise","Valuta"],
  operations: ["Operaciones confirmadas","Confirmed transactions","Operações confirmadas","Opérations confirmées","Operazioni confermate"],
  otherOperations: ["Otras operaciones","Other transactions","Outras operações","Autres opérations","Altre operazioni"],
  isoDay: ["Día ISO","ISO weekday","Dia ISO","Jour ISO","Giorno ISO"],
  weekday: ["Día","Weekday","Dia","Jour","Giorno"],
  dayShare: ["Proporción de compras","Share of purchases","Proporção de compras","Part des achats","Quota di acquisti"],
  program: ["Programa","Program","Programa","Programme","Programma"],
  programCount: ["Clientes con avance","Customers with progress","Clientes com progresso","Clients avec progression","Clienti con progressi"],
  events: ["Eventos de origen","Source events","Eventos de origem","Événements source","Eventi di origine"],
  unknownOrigin: ["Operaciones sin origen registrado","Transactions without recorded source","Operações sem origem registrada","Opérations sans origine renseignée","Operazioni senza origine registrata"],
  reversalEvents: ["Eventos de reversión excluidos","Reversal events excluded","Eventos de estorno excluídos","Événements d’annulation exclus","Eventi di storno esclusi"],
  unloggedPoints: ["Operaciones con puntos positivos sin asiento","Transactions with positive points without ledger entry","Operações com pontos positivos sem registro","Opérations avec points positifs sans écriture","Operazioni con punti positivi senza registrazione"],
  duplicates: ["Duplicados de origen","Source duplicates","Duplicados de origem","Doublons source","Duplicati di origine"],
  comparable: ["Compras con importe comparable","Purchases with comparable amounts","Compras com valor comparável","Achats au montant comparable","Acquisti con importo comparabile"],
  complete: ["Cobertura monetaria completa","Complete monetary coverage","Cobertura monetária completa","Couverture monétaire complète","Copertura monetaria completa"],
  yes: ["Sí","Yes","Sim","Oui","Sì"],
  no: ["No","No","Não","Non","No"],
  blank: ["Celdas vacías = dato no disponible. Un cero corresponde a un valor real de cero.","Blank cells = unavailable data. Zero is a real zero value.","Células vazias = dado indisponível. Zero é um valor real de zero.","Cellules vides = donnée indisponible. Zéro correspond à une valeur réelle de zéro.","Celle vuote = dato non disponibile. Zero corrisponde a un valore reale pari a zero."],
  dataPolicy: ["Solo datos agregados; no contiene nombres, teléfonos ni correos de clientes.","Aggregate data only; does not contain customer names, phone numbers or email addresses.","Somente dados agregados; não contém nomes, telefones nem e-mails de clientes.","Données agrégées uniquement ; aucun nom, téléphone ni e-mail de client.","Solo dati aggregati; non contiene nomi, telefoni o e-mail dei clienti."],
  partialShort: ["Parcial","Partial","Parcial","Partiel","Parziale"],
  moneyCompleteNote: ["Se excluyen los importes no comparables. Las cifras no son un cierre contable.","Non-comparable amounts are excluded. Figures are not an accounting statement.","Valores não comparáveis são excluídos. Os números não são um fechamento contábil.","Les montants non comparables sont exclus. Ces chiffres ne sont pas un arrêté comptable.","Gli importi non comparabili sono esclusi. Le cifre non costituiscono un rendiconto contabile."],
  repeatPP: ["La variación de la tasa de recompra se expresa en puntos porcentuales (pp).","Repeat rate change is expressed in percentage points (pp).","A variação da taxa de recompra é expressa em pontos percentuais (pp).","La variation du taux de réachat s’exprime en points de pourcentage (pp).","La variazione del tasso di riacquisto è espressa in punti percentuali (pp)."],
  compareInfo: ["El período anterior tiene la misma duración.","The prior period has the same duration.","O período anterior tem a mesma duração.","La période précédente est de même durée.","Il periodo precedente ha la stessa durata."],
  peak: ["Día con más compras","Day with most purchases","Dia com mais compras","Jour avec le plus d’achats","Giorno con più acquisti"],
  actual: ["Actual","Current","Atual","Actuel","Attuale"],
  previousShort: ["Anterior","Prior","Anterior","Précédent","Precedente"],
} as const;

type Key = keyof typeof TEXT;
type T = (key: Key) => string;
type ExportRequest = {
  negocioId: string;
  usuarioEsperadoId: string;
  periodo: PeriodoEstadisticas;
  desde?: string;
  hasta?: string;
  rangoEsperadoDesde: string;
  rangoEsperadoHasta: string;
  idioma: Lang;
};
type Cell = { value: string | number | null; style: number };
type Sheet = { name: string; title: string; subtitle: string; context: string;
  headers: string[]; rows: Cell[][]; widths: number[]; filter?: boolean };

const HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Vary": "Cookie",
};
const jsonError = (status: number, error: string) => new Response(
  JSON.stringify({ ok: false, error }),
  { status, headers: { ...HEADERS, "Content-Type": "application/json; charset=utf-8" } },
);

class RequestError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}
function dateValid(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}
function dateDays(a: string, b: string) {
  return (Date.parse(b+"T00:00:00Z")-Date.parse(a+"T00:00:00Z"))/86400000+1;
}
function record(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
async function requestData(request: Request): Promise<ExportRequest> {
  const origin=request.headers.get("origin");
  // No CORS a otros sitios. La solicitud del panel es JSON del mismo origen.
  if ((origin !== null && origin !== new URL(request.url).origin) ||
      request.headers.get("sec-fetch-site")==="cross-site") {
    throw new RequestError(403,"ORIGIN_DENIED");
  }
  const media=(request.headers.get("content-type")??"").split(";")[0].trim().toLowerCase();
  if(media!=="application/json")throw new RequestError(415,"JSON_REQUIRED");
  const length=request.headers.get("content-length");
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>LIMIT_BODY))
    throw new RequestError(413,"REQUEST_TOO_LARGE");
  if(!request.body)throw new RequestError(400,"INVALID_REQUEST");
  const reader=request.body.getReader();
  const chunks:Uint8Array[]=[];
  let size=0;
  try {
    for(;;){
      const part=await reader.read();if(part.done)break;
      size+=part.value.byteLength;
      if(size>LIMIT_BODY){await reader.cancel();throw new RequestError(413,"REQUEST_TOO_LARGE");}
      chunks.push(part.value);
    }
  } finally {reader.releaseLock();}
  let v:unknown;
  try {v=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));}
  catch {throw new RequestError(400,"INVALID_REQUEST");}
  const fields=["negocioId","usuarioEsperadoId","periodo","desde","hasta","rangoEsperadoDesde","rangoEsperadoHasta","idioma"];
  if(!record(v)||Object.keys(v).some(k=>!fields.includes(k))||
     typeof v.negocioId!=="string"||!UUID.test(v.negocioId)||
     typeof v.usuarioEsperadoId!=="string"||!UUID.test(v.usuarioEsperadoId)||
     !(v.periodo==="7"||v.periodo==="30"||v.periodo==="90"||v.periodo==="custom")||
     typeof v.idioma!=="string"||!Object.prototype.hasOwnProperty.call(LOCALES,v.idioma)||
     !dateValid(v.rangoEsperadoDesde)||!dateValid(v.rangoEsperadoHasta)||
     v.rangoEsperadoDesde>v.rangoEsperadoHasta)
    throw new RequestError(400,"INVALID_REQUEST");
  const dates=dateDays(v.rangoEsperadoDesde,v.rangoEsperadoHasta);
  if(v.periodo==="custom"){
    if(!dateValid(v.desde)||!dateValid(v.hasta)||
       v.desde!==v.rangoEsperadoDesde||v.hasta!==v.rangoEsperadoHasta||
       v.desde<"1900-01-01"||dates<1||dates>366)
      throw new RequestError(400,"INVALID_DATE_RANGE");
  } else if(v.desde!==undefined||v.hasta!==undefined||dates!==Number(v.periodo))
    throw new RequestError(400,"INVALID_DATE_RANGE");
  return {
    negocioId:v.negocioId.toLowerCase(),usuarioEsperadoId:v.usuarioEsperadoId.toLowerCase(),
    periodo:v.periodo,desde:v.periodo==="custom"?v.rangoEsperadoDesde:undefined,
    hasta:v.periodo==="custom"?v.rangoEsperadoHasta:undefined,
    rangoEsperadoDesde:v.rangoEsperadoDesde,rangoEsperadoHasta:v.rangoEsperadoHasta,idioma:v.idioma as Lang,
  };
}

// Los textos ajenos al código siempre son celdas inlineStr, nunca fórmulas.
// Valores nulos se guardan vacíos, no convertidos a cero ni a textos numéricos.
const txt = (value: string | null, style=4):Cell => ({value,style});
const num = (value: number | null):Cell => ({value,style:5});
const money = (value: number | null):Cell => ({value,style:6});
const pct = (value: number | null):Cell => ({value:value===null?null:value/100,style:7});
const pp = (value: number | null):Cell => ({value,style:8});
const note = (value: string|null):Cell => txt(value,9);
function variation(c:number|null,p:number|null,allowed=true):Cell {
  if(!allowed||c===null||p===null||p===0)return {value:null,style:7};
  const v=(c-p)/p;
  return {value:Number.isFinite(v)?v:null,style:7};
}
function isoWeekday(day:number,locale:string){
  return new Intl.DateTimeFormat(locale,{timeZone:"UTC",weekday:"long"})
    .format(new Date(Date.UTC(2026,0,4+day)));
}
function timeText(timestamp:string,locale:string,zone:string){
  return new Intl.DateTimeFormat(locale,{timeZone:zone,year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(new Date(timestamp));
}
function buildSheets(r:ResultadoEstadisticas,lang:Lang):Sheet[] {
  const t:T=k=>TEXT[k][LANG_INDEX[lang]], locale=LOCALES[lang];
  const c=r.current,p=r.previous;
  const unit=r.currency_code??"—";
  const currencyLabel=(key:Key)=>t(key)+" ("+unit+")";
  const range=`${r.range.from} – ${r.range.to}`;
  const prior=`${r.previous_range.from} – ${r.previous_range.to}`;
  const subtitle=`${t("current")}: ${range} | ${t("previous")}: ${prior} | ${r.range.days} ${t("days")}`;
  const context=`${t("plan")}: ${t(r.plan==="annual"?"annual":r.plan==="lifetime"?"life":"monthly")} | ${t("currency")}: ${unit} | ${t("generated")}: ${timeText(r.server_time,locale,r.time_zone)} (${r.time_zone})`;
  const summaryRows:Cell[][]=[];
  function metric(k:Key,key:keyof ResumenEstadisticas,description="",kind:"count"|"money"|"rate"="count") {
    // Solo campos numéricos del resumen, nunca los objetos de cobertura.
    const a=c[key],b=p[key];
    const cv=typeof a==="number"?a:null,pv=typeof b==="number"?b:null;
    const allowed=kind!=="money"||r.can_compare_amount;
    const valueCell=kind==="money"?money:kind==="rate"?pct:num;
    const delta=kind==="rate"?pp(cv!==null&&pv!==null?cv-pv:null):variation(cv,pv,allowed);
    const n=kind==="money"&&!allowed?[description,t("noCompare")].filter(Boolean).join(" "):description;
    summaryRows.push([txt(kind==="money"?currencyLabel(k):t(k)),valueCell(cv),valueCell(pv),delta,note(n)]);
  }
  metric("sales","recorded_amount",c.coverage.amount_complete?t("salesNote"):r.currency_code?t("partial"):t("noCurrency"),"money");
  metric("buyers","buyers",t("compareInfo"));
  metric("ticket","average_ticket",t("ticketNote"),"money");
  metric("repeat","repeat_rate",t("repeatNote")+" "+t("repeatPP"),"rate");
  metric("ops","purchases");
  metric("validVisits","visits");
  metric("operations","operations");
  metric("otherOperations","other_operations");
  metric("newCustomers","new_customers",t("newNote"));
  metric("activeCustomers","active_customers",t("activeNote"));
  metric("one","one_purchase");
  metric("multi","repeat_buyers");
  metric("points","points_credited");
  metric("redemptions","redemptions");
  metric("engaged","engaged_customers");
  summaryRows.push([txt(t("amountCoverage")),pct(c.coverage.amount_coverage_percent),pct(p.coverage.amount_coverage_percent),
    pp(c.coverage.amount_coverage_percent!==null&&p.coverage.amount_coverage_percent!==null?
      c.coverage.amount_coverage_percent-p.coverage.amount_coverage_percent:null),note(t("coverageSub"))]);
  summaryRows.push([txt(t("peak")),txt(r.insight?isoWeekday(r.insight.iso_day,locale):null),txt(null),txt(null),
    note(r.insight?`${r.insight.purchases} ${t("ops")} · ${new Intl.NumberFormat(locale,{style:"percent",maximumFractionDigits:1}).format(r.insight.share_percent/100)}`:t("insightEmpty"))]);
  summaryRows.push([txt(t("note")),txt(null),txt(null),txt(null),note(t("blank"))]);
  summaryRows.push([txt(t("coverage")),txt(null),txt(null),txt(null),note(t("moneyCompleteNote"))]);
  summaryRows.push([txt(t("stats")),txt(null),txt(null),txt(null),note(t("dataPolicy"))]);

  const trendHeaders=[
    t("current")+" · "+t("from"),t("current")+" · "+t("to"),t("previous")+" · "+t("from"),t("previous")+" · "+t("to"),
    t("current")+" · "+t("ops"),t("previous")+" · "+t("ops"),t("current")+" · "+t("visits"),t("previous")+" · "+t("visits"),
    t("current")+" · "+currencyLabel("sales"),t("previous")+" · "+currencyLabel("sales"),
    t("current")+" · "+t("comparable"),t("previous")+" · "+t("comparable"),
    t("current")+" · "+t("complete"),t("previous")+" · "+t("complete"),
  ];
  const trendRows=r.series.map(({current:a,previous:b})=>[
    txt(a.from),txt(a.to),txt(b.from),txt(b.to),num(a.purchases),num(b.purchases),num(a.visits),num(b.visits),
    money(a.recorded_amount),money(b.recorded_amount),num(a.purchases_with_amount),num(b.purchases_with_amount),
    txt(t(a.amount_complete?"yes":"no")),txt(t(b.amount_complete?"yes":"no")),
  ]);
  const weekdayRows=[...r.weekdays].sort((a,b)=>a.iso_day-b.iso_day).map(d=>[
    num(d.iso_day),txt(isoWeekday(d.iso_day,locale)),num(d.purchases),num(d.visits),
    pct(c.purchases?100*d.purchases/c.purchases:null),
  ]);
  const programRows=r.programs.map(program=>[txt(program.name??t("unknownProgram")),txt(program.version),num(program.customers)]);
  const coverageFields:[Key,keyof CoberturaEstadisticas][]=[
    ["events","events"],["comparable","purchases_with_amount"],["notComparable","purchases_not_comparable"],
    ["noAmount","purchases_without_amount"],["noRecordedCurrency","purchases_without_currency"],["otherCurrency","purchases_other_currency"],
    ["amountCoverage","amount_coverage_percent"],["complete","amount_complete"],["incomplete","incomplete_events"],
    ["reversed","reversed_originals_excluded"],["reversalEvents","reversal_events_excluded"],
    ["unknownOrigin","unknown_origin"],["unloggedPoints","positive_points_without_log"],["duplicates","duplicates"],
  ];
  const coverCell=(v:number|boolean|null,key:keyof CoberturaEstadisticas)=>{
    if(typeof v==="boolean")return txt(t(v?"yes":"no"));
    return key==="amount_coverage_percent"?pct(v):num(v);
  };
  const coverRows=coverageFields.map(([label,key])=>[txt(t(label)),coverCell(c.coverage[key],key),coverCell(p.coverage[key],key)]);
  return [
    {name:t("summarySheet"),title:"FidelizaPRO | "+t("stats"),subtitle,context,headers:[t("metric"),t("current"),t("previous"),t("change"),t("note")],rows:summaryRows,widths:[37,25,25,24,72]},
    {name:t("trendSheet"),title:"FidelizaPRO | "+t("trendSheet"),subtitle,
      context:r.can_compare_amount?t("compareInfo")+" "+t("blank"):t("noCompare")+" "+t("blank"),
      headers:trendHeaders,rows:trendRows,widths:[18,18,18,18,18,18,18,18,29,29,26,26,28,28],filter:true},
    {name:t("daysSheet"),title:"FidelizaPRO | "+t("daysSheet"),subtitle:`${t("current")}: ${range}`,context:t("coverageSub"),
      headers:[t("isoDay"),t("weekday"),t("ops"),t("visits"),t("dayShare")],rows:weekdayRows,widths:[15,25,20,20,28],filter:true},
    {name:t("programsSheet"),title:"FidelizaPRO | "+t("programsSheet"),subtitle:`${t("current")}: ${range}`,context:t("programs")+". "+t("overlap"),
      headers:[t("program"),t("version"),t("programCount")],rows:programRows,widths:[52,17,30],filter:true},
    {name:t("coverageSheet"),title:"FidelizaPRO | "+t("coverage"),subtitle,context:t("moneyCompleteNote"),
      headers:[t("metric"),t("current"),t("previous")],rows:coverRows,widths:[53,26,26],filter:true},
  ];
}

// OOXML mínimo y interoperable con Excel / LibreOffice.
// El ZIP usa deflate y CRC32; no se añade una dependencia npm a producción.
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const SS="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG="http://schemas.openxmlformats.org/package/2006/relationships";
const escapeXml=(s:string)=>{
  if(s.length>32767)throw new RequestError(422,"EXPORT_CELL_TOO_LARGE");
  // XML 1.0: sustituir caracteres no representables por U+FFFD.
  const valid=Array.from(s).map(ch=>{
    const n=ch.codePointAt(0)!;
    return n===9||n===10||n===13||(n>=32&&n<=0xd7ff)||(n>=0xe000&&n<=0xfffd)||(n>=0x10000&&n<=0x10ffff)?ch:"\ufffd";
  }).join("");
  return valid.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
};
function column(index:number):string{
  let n=index+1,out="";
  while(n>0){n--;out=String.fromCharCode(65+n%26)+out;n=Math.floor(n/26);}
  return out;
}
function cellXml(cell:Cell,index:number,row:number){
  const ref=column(index)+row;
  if(cell.value===null)return `<c r="${ref}" s="${cell.style}"/>`;
  if(typeof cell.value==="number"){
    if(!Number.isFinite(cell.value))throw new RequestError(422,"INVALID_EXPORT_DATA");
    return `<c r="${ref}" s="${cell.style}" t="n"><v>${cell.value}</v></c>`;
  }
  return `<c r="${ref}" s="${cell.style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.value)}</t></is></c>`;
}
function sheetXml(s:Sheet){
  if(s.rows.length>LIMIT_ROWS||s.headers.length<1||s.headers.length!==s.widths.length)
    throw new RequestError(413,"EXPORT_TOO_LARGE");
  const count=s.headers.length,end=column(count-1),last=4+s.rows.length;
  const row=(cells:Cell[],n:number,height:number)=>`<row r="${n}" ht="${height}" customHeight="1">${cells.map((cell,i)=>cellXml(cell,i,n)).join("")}</row>`;
  const titleRow=(value:string,style:number,n:number,height:number)=>
    row([txt(value,style),...Array.from({length:count-1},()=>txt(null,style))],n,height);
  const dataRows=s.rows.map((cells,i)=>{
    if(cells.length!==count)throw new RequestError(422,"INVALID_EXPORT_DATA");
    const height=cells.some(c=>c.style===9&&typeof c.value==="string"&&c.value.length>115)?49:
      cells.some(c=>c.style===9&&typeof c.value==="string"&&c.value.length>55)?33:25;
    return row(cells,i+5,height);
  }).join("");
  return XML+`<worksheet xmlns="${SS}" xmlns:r="${REL}">
    <dimension ref="A1:${end}${last}"/>
    <sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A5" sqref="A5"/></sheetView></sheetViews>
    <sheetFormatPr defaultRowHeight="21"/>
    <cols>${s.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols>
    <sheetData>${titleRow(s.title,1,1,34)}${titleRow(s.subtitle,2,2,33)}${titleRow(s.context,2,3,34)}
      ${row(s.headers.map(h=>txt(h,3)),4,43)}${dataRows}</sheetData>
    ${s.filter&&s.rows.length>0?`<autoFilter ref="A4:${end}${last}"/>`:""}
    ${count>1?`<mergeCells count="3"><mergeCell ref="A1:${end}1"/><mergeCell ref="A2:${end}2"/><mergeCell ref="A3:${end}3"/></mergeCells>`:""}
  </worksheet>`;
}
function stylesXml(){
  const font=(color:string,size:number,bold=false)=>`<font>${bold?"<b/>":""}<sz val="${size}"/><color rgb="FF${color}"/><name val="Calibri"/><family val="2"/></font>`;
  const xf=(fontId:number,fillId:number,borderId:number,numFmtId:number,horizontal:string,wrap=false)=>
    `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="${horizontal}" vertical="center" wrapText="${wrap?1:0}"/></xf>`;
  const fill=(color:string)=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`;
  const noBorder='<border><left/><right/><top/><bottom/><diagonal/></border>';
  const lineBorder='<border><left/><right/><top/><bottom style="hair"><color rgb="FFD9E2EC"/></bottom><diagonal/></border>';
  return XML+`<styleSheet xmlns="${SS}">
    <numFmts count="1"><numFmt numFmtId="164" formatCode="0.0&quot; pp&quot;"/></numFmts>
    <fonts count="5">${font("111827",11)}${font("FFFFFF",18,true)}${font("FFFFFF",11,true)}${font("475569",10)}${font("0F766E",11,true)}</fonts>
    <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("111827")}${fill("2563EB")}${fill("E6F7F4")}</fills>
    <borders count="2">${noBorder}${lineBorder}</borders>
    <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="10">
      ${xf(0,0,0,0,"general")}${xf(1,2,0,0,"left",true)}${xf(3,4,0,0,"left",true)}${xf(2,3,0,0,"center",true)}
      ${xf(0,0,1,0,"left",true)}${xf(0,0,1,3,"right")}${xf(4,0,1,4,"right")}
      ${xf(0,0,1,10,"right")}${xf(0,0,1,164,"right")}${xf(3,0,1,0,"left",true)}
    </cellXfs>
    <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  </styleSheet>`;
}

const crcTable=Uint32Array.from({length:256},(_,i)=>{
  let c=i;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;
});
function crc32(data:Buffer){
  let c=0xffffffff;
  for(const byte of data)c=(c>>>8)^crcTable[(c^byte)&255];
  return (c^0xffffffff)>>>0;
}
function zip(entries:{name:string;xml:string}[]) {
  const locals:Buffer[]=[],central:Buffer[]=[];
  let offset=0,centralSize=0,uncompressed=0;
  for(const item of entries){
    const name=Buffer.from(item.name,"utf8"),raw=Buffer.from(item.xml,"utf8");
    uncompressed+=raw.length;
    if(uncompressed>16*1024*1024)throw new RequestError(413,"EXPORT_TOO_LARGE");
    const data=deflateRawSync(raw,{level:6}),crc=crc32(raw);
    const local=Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(8,8);
    local.writeUInt16LE(0x21,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(name.length,26);
    const dir=Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50,0);dir.writeUInt16LE(20,4);dir.writeUInt16LE(20,6);dir.writeUInt16LE(0x800,8);dir.writeUInt16LE(8,10);
    dir.writeUInt16LE(0x21,14);dir.writeUInt32LE(crc,16);dir.writeUInt32LE(data.length,20);dir.writeUInt32LE(raw.length,24);dir.writeUInt16LE(name.length,28);dir.writeUInt32LE(offset,42);
    locals.push(local,name,data);central.push(dir,name);
    offset+=local.length+name.length+data.length;
    centralSize+=dir.length+name.length;
    if(offset+centralSize+22>LIMIT_FILE)throw new RequestError(413,"EXPORT_TOO_LARGE");
  }
  const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);
  end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);
  end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...locals,...central,end],offset+centralSize+end.length);
}
function workbook(sheets:Sheet[]){
  // Nombres de hojas controlados por el diccionario, no por datos de clientes.
  if(sheets.some(s=>s.name.length>31||/[\\/\[\]*?:]/.test(s.name))||
     new Set(sheets.map(s=>s.name)).size!==sheets.length)throw new RequestError(422,"INVALID_WORKBOOK");
  const types="http://schemas.openxmlformats.org/package/2006/content-types";
  const base="application/vnd.openxmlformats-officedocument.spreadsheetml";
  const entries=[
    {name:"[Content_Types].xml",xml:XML+`<Types xmlns="${types}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${base}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${base}.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${base}.worksheet+xml"/>`).join("")}</Types>`},
    {name:"_rels/.rels",xml:XML+`<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:"xl/workbook.xml",xml:XML+`<workbook xmlns="${SS}" xmlns:r="${REL}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${escapeXml(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets></workbook>`},
    {name:"xl/_rels/workbook.xml.rels",xml:XML+`<Relationships xmlns="${PKG}">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${REL}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length+1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`},
    {name:"xl/styles.xml",xml:stylesXml()},
    ...sheets.map((s,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,xml:sheetXml(s)})),
  ];
  return zip(entries);
}

export async function POST(request:Request):Promise<Response>{
  try {
    const input=await requestData(request);
    const supabase=await createClient();
    // El adaptador obtiene la identidad mediante auth.getUser().
    // El RPC verifica autorización, licencia, período y exportación en Supabase.
    const report=await consultarEstadisticasNegocio(supabase,{
      negocioId:input.negocioId,
      usuarioEsperadoId:input.usuarioEsperadoId,
      periodo:input.periodo,desde:input.desde,hasta:input.hasta,exportar:true,
    });
    if(!report.export_authorized||!report.capabilities.excel_export||
        !(report.plan==="annual"||report.plan==="lifetime"))
      return jsonError(403,"EXPORT_DENIED");
    // Si cruzó la medianoche local desde que se abrió el informe, no se
    // descarga un período distinto bajo un nombre de archivo anterior.
    if(report.range.from!==input.rangoEsperadoDesde||report.range.to!==input.rangoEsperadoHasta)
      return jsonError(409,"REPORT_RANGE_CHANGED");
    if(report.programs.length>LIMIT_ROWS)return jsonError(413,"EXPORT_TOO_LARGE");
    const bytes=workbook(buildSheets(report,input.idioma));

    // Verificación final de sesión antes de devolver el documento.
    const {data:{user},error}=await supabase.auth.getUser();
    if(error||!user||user.id!==input.usuarioEsperadoId)
      return jsonError(401,"SESSION_REQUIRED");
    const name=`FidelizaPRO-Estadisticas-${report.range.from}-${report.range.to}.xlsx`;
    return new Response(Uint8Array.from(bytes),{
      status:200,headers:{...HEADERS,"Content-Type":MIME,
        "Content-Disposition":`attachment; filename="${name}"`,"Content-Length":String(bytes.length)},
    });
  }catch(e){
    if(e instanceof RequestError)return jsonError(e.status,e.code);
    const code=e instanceof Error?e.message:"";
    if(code==="SESSION_REQUIRED")return jsonError(401,"SESSION_REQUIRED");
    if(code==="ACCESS_DENIED")return jsonError(403,"EXPORT_DENIED");
    if(["INVALID_DATE_RANGE","INVALID_FILTERS","BUSINESS_REQUIRED","INVALID_STATISTICS_REQUEST"].includes(code))
      return jsonError(400,"INVALID_REQUEST");
    // No registrar el informe, el cuerpo de solicitud, tokens o datos privados.
    return jsonError(500,"EXPORT_FAILED");
  }
}
