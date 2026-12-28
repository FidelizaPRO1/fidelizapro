"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { History, Gift, Undo2, ShieldCheck, AlertCircle, RefreshCw, Search, Eye, ChevronLeft, ChevronRight, X, Info, FileText, Link2, Loader2, CalendarDays } from "lucide-react";
import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";
import { createClient } from "@/lib/supabase/client";
import { consultarHistorialGeneralAutorizado } from "@/app/panel/fidelizacion/historial/AccionesHistorialGeneral";

// NEG-3.4.2.2 / NEG-38.4.3.4.1.2.1 — historial de solo lectura autorizado.
// Mantiene tema e idioma globales del panel; no crea movimientos ni cambia saldos.
// Los datos del negocio y el usuario esperado proceden de la página protegida.
const PAGE_SIZE = 8;
const LOCALES = { ES: "es-CO", EN: "en-US", PT: "pt-BR", FR: "fr-FR", IT: "it-IT" } as const;
type Lang = keyof typeof LOCALES;
const LANG_INDEX: Record<Lang, number> = { ES: 0, EN: 1, PT: 2, FR: 3, IT: 4 };
type Five = readonly [string, string, string, string, string];
const TEXT = {
  title: ["Historial de movimientos y canjes", "Transaction and redemption history", "Histórico de movimentos e resgates", "Historique des transactions et échanges", "Cronologia movimenti e riscatti"],
  subtitle: ["Consulta las operaciones de fidelización y su trazabilidad.", "Review loyalty transactions and their traceability.", "Consulte operações de fidelização e sua rastreabilidade.", "Consultez les opérations de fidélisation et leur traçabilité.", "Consulta le operazioni di fidelizzazione e la loro tracciabilità."],
  refresh: ["Actualizar", "Refresh", "Atualizar", "Actualiser", "Aggiorna"],
  operations: ["Operaciones del período", "Transactions in period", "Operações do período", "Opérations de la période", "Operazioni del periodo"],
  redemptions: ["Canjes registrados", "Recorded redemptions", "Resgates registrados", "Échanges enregistrés", "Riscatti registrati"],
  reversals: ["Reversiones registradas", "Recorded reversals", "Estornos registrados", "Annulations enregistrées", "Storni registrati"],
  notice: ["Los movimientos se registran automáticamente desde sus módulos. El historial conserva los registros originales.", "Transactions are recorded automatically by their modules. The history keeps the original records.", "Os movimentos são registrados automaticamente pelos módulos. O histórico conserva os registros originais.", "Les opérations sont enregistrées automatiquement par leurs modules. L’historique conserve les enregistrements d’origine.", "I movimenti vengono registrati automaticamente dai rispettivi moduli. Lo storico conserva i registri originali."],
  originsNote: ["Si el origen histórico no está registrado, aparecerá como «No registrado».", "If the historical source was not recorded, it appears as “Not recorded”.", "Se a origem histórica não foi registrada, aparece como «Não registrado».", "Si l’origine historique n’a pas été enregistrée, elle apparaît comme « Non renseigné ».", "Se l’origine storica non è stata registrata, appare come «Non registrato»."],
  incompleteNotice: ["Hay operaciones con resultados incompletos en este período. Consulta su detalle; no se reconstruyen saldos sin evidencia.", "Some transactions in this period have incomplete results. Review their details; balances are not reconstructed without evidence.", "Há operações com resultados incompletos neste período. Consulte os detalhes; os saldos não são reconstruídos sem evidência.", "Certaines opérations de cette période ont des résultats incomplets. Consultez leurs détails ; les soldes ne sont pas reconstitués sans preuve.", "Alcune operazioni del periodo hanno risultati incompleti. Consulta i dettagli; i saldi non vengono ricostruiti senza evidenza."],
  records: ["Registro de operaciones", "Transaction log", "Registro de operações", "Registre des opérations", "Registro delle operazioni"],
  recordsCount: ["Registros", "Records", "Registros", "Enregistrements", "Registri"],
  searchLabel: ["Buscar cliente o referencia", "Search customer or reference", "Buscar cliente ou referência", "Rechercher client ou référence", "Cerca cliente o riferimento"],
  searchPlaceholder: ["Nombre o N.º de operación", "Name or transaction ID", "Nome ou n.º da operação", "Nom ou n° d’opération", "Nome o n. operazione"],
  period: ["Período", "Period", "Período", "Période", "Periodo"],
  today: ["Hoy", "Today", "Hoje", "Aujourd’hui", "Oggi"],
  week: ["Últimos 7 días", "Last 7 days", "Últimos 7 dias", "7 derniers jours", "Ultimi 7 giorni"],
  month: ["Este mes", "This month", "Este mês", "Ce mois-ci", "Questo mese"],
  allHistory: ["Todo el historial", "All history", "Todo o histórico", "Tout l’historique", "Tutto lo storico"],
  custom: ["Personalizado", "Custom", "Personalizado", "Personnalisé", "Personalizzato"],
  from: ["Desde", "From", "De", "Du", "Dal"],
  to: ["Hasta", "To", "Até", "Au", "Al"],
  status: ["Estado", "Status", "Status", "État", "Stato"],
  origin: ["Origen", "Source", "Origem", "Origine", "Origine"],
  all: ["Todos", "All", "Todos", "Tous", "Tutti"],
  confirmed: ["Confirmada", "Confirmed", "Confirmada", "Confirmée", "Confermata"],
  reversed: ["Revertida", "Reversed", "Estornada", "Annulée", "Stornata"],
  reversal_applied: ["Reversión aplicada", "Reversal applied", "Estorno aplicado", "Annulation appliquée", "Storno applicato"],
  incomplete: ["Incompleta", "Incomplete", "Incompleta", "Incomplète", "Incompleta"],
  qr: ["QR", "QR", "QR", "QR", "QR"],
  manual: ["Manual", "Manual", "Manual", "Manuel", "Manuale"],
  redemption: ["Canje", "Redemption", "Resgate", "Échange", "Riscatto"],
  reversal: ["Reversión", "Reversal", "Estorno", "Annulation", "Storno"],
  unknown: ["No registrado", "Not recorded", "Não registrado", "Non renseigné", "Non registrato"],
  search: ["Buscar", "Search", "Buscar", "Rechercher", "Cerca"],
  reset: ["Restablecer filtros", "Reset filters", "Redefinir filtros", "Réinitialiser les filtres", "Reimposta filtri"],
  purchasesVisits: ["Compras y visitas", "Purchases and visits", "Compras e visitas", "Achats et visites", "Acquisti e visite"],
  pointAdjustments: ["Ajustes de puntos", "Point adjustments", "Ajustes de pontos", "Ajustements de points", "Rettifiche punti"],
  canjesTab: ["Canjes", "Redemptions", "Resgates", "Échanges", "Riscatti"],
  reversionesTab: ["Reversiones", "Reversals", "Estornos", "Annulations", "Storni"],
  dateTime: ["Fecha / hora", "Date / time", "Data / hora", "Date / heure", "Data / ora"],
  customer: ["Cliente", "Customer", "Cliente", "Client", "Cliente"],
  movement: ["Movimiento / origen", "Transaction / source", "Movimento / origem", "Mouvement / origine", "Movimento / origine"],
  effect: ["Efecto", "Effect", "Efeito", "Effet", "Effetto"],
  actions: ["Acciones", "Actions", "Ações", "Actions", "Azioni"],
  view: ["Ver detalle", "View details", "Ver detalhes", "Voir le détail", "Vedi dettagli"],
  purchase: ["Compra", "Purchase", "Compra", "Achat", "Acquisto"],
  visit: ["Visita", "Visit", "Visita", "Visite", "Visita"],
  service: ["Servicio", "Service", "Serviço", "Service", "Servizio"],
  monthly_renewal: ["Renovación mensual", "Monthly renewal", "Renovação mensal", "Renouvellement mensuel", "Rinnovo mensile"],
  points_movement: ["Movimiento de puntos", "Points transaction", "Movimento de pontos", "Mouvement de points", "Movimento punti"],
  points_reversal: ["Reversión de puntos", "Points reversal", "Estorno de pontos", "Annulation de points", "Storno punti"],
  program_movement: ["Movimiento de programa", "Program transaction", "Movimento de programa", "Mouvement de programme", "Movimento programma"],
  program_reversal: ["Reversión de programa", "Program reversal", "Estorno de programa", "Annulation de programme", "Storno programma"],
  earned_redemption: ["Canje de recompensa", "Reward redemption", "Resgate de recompensa", "Échange de récompense", "Riscatto premio"],
  legacy_redemption: ["Canje por puntos", "Points redemption", "Resgate por pontos", "Échange de points", "Riscatto punti"],
  operation_reversal: ["Reversión de operación", "Transaction reversal", "Estorno de operação", "Annulation d’opération", "Storno operazione"],
  points: ["puntos", "points", "pontos", "points", "punti"],
  point: ["punto", "point", "ponto", "point", "punto"],
  programUnits: ["unidades de progreso", "progress units", "unidades de progresso", "unités de progression", "unità di avanzamento"],
  programUnit: ["unidad de progreso", "progress unit", "unidade de progresso", "unité de progression", "unità di avanzamento"],
  programChanges: ["Movimientos de programas", "Program transactions", "Movimentos de programas", "Mouvements de programmes", "Movimenti dei programmi"],
  noBenefit: ["Sin beneficio registrado", "No benefit recorded", "Sem benefício registrado", "Aucun avantage enregistré", "Nessun vantaggio registrato"],
  noPointsDiscount: ["Recompensa obtenida", "Earned reward", "Recompensa obtida", "Récompense obtenue", "Premio ottenuto"],
  empty: ["No hay operaciones que coincidan con los filtros.", "No transactions match these filters.", "Nenhuma operação corresponde aos filtros.", "Aucune opération ne correspond aux filtres.", "Nessuna operazione corrisponde ai filtri."],
  fetching: ["Consultando historial…", "Loading history…", "Consultando histórico…", "Chargement de l’historique…", "Caricamento storico…"],
  fetchError: ["No se pudo consultar el historial. Inténtalo nuevamente.", "Could not load the history. Please try again.", "Não foi possível consultar o histórico. Tente novamente.", "Impossible de charger l’historique. Veuillez réessayer.", "Impossibile caricare lo storico. Riprova."],
  denied: ["No fue posible autorizar esta consulta. Verifica tu sesión y los permisos del negocio.", "This request could not be authorized. Check your session and business permissions.", "Não foi possível autorizar a consulta. Verifique sua sessão e as permissões da empresa.", "Impossible d’autoriser la consultation. Vérifiez votre session et les autorisations de l’entreprise.", "Impossibile autorizzare la richiesta. Verifica la sessione e i permessi dell’attività."],
  invalidDates: ["Selecciona un intervalo de fechas válido.", "Select a valid date range.", "Selecione um intervalo de datas válido.", "Sélectionnez une période valide.", "Seleziona un intervallo di date valido."],
  retry: ["Reintentar", "Retry", "Tentar novamente", "Réessayer", "Riprova"],
  perPage: ["por página", "per page", "por página", "par page", "per pagina"],
  of: ["de", "of", "de", "sur", "di"],
  previous: ["Página anterior", "Previous page", "Página anterior", "Page précédente", "Pagina precedente"],
  next: ["Página siguiente", "Next page", "Próxima página", "Page suivante", "Pagina successiva"],
  detailTitle: ["Detalle de operación", "Transaction details", "Detalhes da operação", "Détail de l’opération", "Dettaglio operazione"],
  close: ["Cerrar", "Close", "Fechar", "Fermer", "Chiudi"],
  notFound: ["No se encontró el registro solicitado.", "The requested record was not found.", "Registro solicitado não encontrado.", "Enregistrement demandé introuvable.", "Registro richiesto non trovato."],
  reference: ["Referencia de operación", "Transaction reference", "Referência da operação", "Référence de l’opération", "Riferimento operazione"],
  request: ["Identificador de solicitud", "Request ID", "Identificador da solicitação", "Identifiant de demande", "ID richiesta"],
  actor: ["Responsable", "Responsible user", "Responsável", "Responsable", "Responsabile"],
  amount: ["Importe de compra", "Purchase amount", "Valor da compra", "Montant de l’achat", "Importo dell’acquisto"],
  program: ["Programa", "Program", "Programa", "Programme", "Programma"],
  version: ["Versión", "Version", "Versão", "Version", "Versione"],
  reward: ["Recompensa", "Reward", "Recompensa", "Récompense", "Premio"],
  reason: ["Motivo registrado", "Recorded reason", "Motivo registrado", "Motif enregistré", "Motivo registrato"],
  channel: ["Canal de canje", "Redemption channel", "Canal de resgate", "Canal d’échange", "Canale di riscatto"],
  in_person: ["Presencial", "In person", "Presencial", "En personne", "In presenza"],
  remote: ["Remoto", "Remote", "Remoto", "À distance", "Da remoto"],
  earnedAt: ["Recompensa obtenida el", "Reward earned on", "Recompensa obtida em", "Récompense obtenue le", "Premio ottenuto il"],
  expiresAt: ["Vencimiento registrado", "Recorded expiry", "Vencimento registrado", "Échéance enregistrée", "Scadenza registrata"],
  serviceName: ["Servicio registrado", "Recorded service", "Serviço registrado", "Service enregistré", "Servizio registrato"],
  productQuantity: ["Cantidad de productos", "Product quantity", "Quantidade de produtos", "Quantité de produits", "Quantità di prodotti"],
  monthlyPeriod: ["Período mensual", "Monthly period", "Período mensal", "Période mensuelle", "Periodo mensile"],
  generalPoints: ["Puntos generales", "General points", "Pontos gerais", "Points généraux", "Punti generali"],
  balanceBefore: ["Saldo anterior", "Previous balance", "Saldo anterior", "Solde précédent", "Saldo precedente"],
  balanceAfter: ["Saldo resultante en ese momento", "Resulting balance at that time", "Saldo resultante naquele momento", "Solde obtenu à ce moment-là", "Saldo risultante in quel momento"],
  progressChange: ["Cambio de progreso", "Progress change", "Alteração do progresso", "Variation de progression", "Variazione avanzamento"],
  progressAfter: ["Progreso resultante", "Resulting progress", "Progresso resultante", "Progression obtenue", "Avanzamento risultante"],
  linkedRecord: ["Ver operación vinculada", "View linked transaction", "Ver operação vinculada", "Voir l’opération liée", "Vedi operazione collegata"],
  linkedOriginal: ["Ver operación original", "View original transaction", "Ver operação original", "Voir l’opération d’origine", "Vedi operazione originale"],
  linkedReversal: ["Ver reversión vinculada", "View linked reversal", "Ver estorno vinculado", "Voir l’annulation liée", "Vedi storno collegato"],
  detailBack: ["Volver al detalle anterior", "Back to previous detail", "Voltar ao detalhe anterior", "Retour au détail précédent", "Torna al dettaglio precedente"],
  reversalNotice: ["Se conserva el registro original. Consulta la reversión asociada para conocer el efecto compensatorio.", "The original record is preserved. Review the linked reversal to see the compensating effect.", "O registro original é conservado. Consulte o estorno associado para verificar o efeito compensatório.", "L’enregistrement d’origine est conservé. Consultez l’annulation associée pour connaître l’effet compensatoire.", "Il registro originale è conservato. Consulta lo storno associato per conoscere l’effetto compensativo."],
  historicalValues: ["Los saldos y progresos corresponden al momento de la operación, no al saldo actual.", "Balances and progress refer to the time of the transaction, not the current balance.", "Os saldos e progressos referem-se ao momento da operação, não ao saldo atual.", "Les soldes et progressions correspondent au moment de l’opération, pas au solde actuel.", "I saldi e gli avanzamenti si riferiscono al momento dell’operazione, non al saldo attuale."],
  noRecordedEffect: ["No existe un efecto numérico registrado.", "No numerical effect was recorded.", "Não há efeito numérico registrado.", "Aucun effet chiffré n’a été enregistré.", "Non risulta alcun effetto numerico registrato."],
  noResult: ["Resultado pendiente de conciliación", "Result pending reconciliation", "Resultado pendente de reconciliação", "Résultat à rapprocher", "Risultato da riconciliare"],
  programNameUnavailable: ["Nombre de programa no registrado", "Program name not recorded", "Nome do programa não registrado", "Nom du programme non renseigné", "Nome del programma non registrato"],
  earned: ["Obtenida", "Earned", "Obtida", "Obtenue", "Ottenuto"],
  redeemed: ["Canjeada", "Redeemed", "Resgatada", "Échangée", "Riscattato"],
  expired: ["Vencida", "Expired", "Vencida", "Expirée", "Scaduto"],
  rewardRecordedStatus: ["Estado registrado de recompensa", "Recorded reward status", "Estado registrado da recompensa", "État enregistré de la récompense", "Stato registrato del premio"],
} satisfies Record<string, Five>;
type Key = keyof typeof TEXT;
type T = (key: Key) => string;
const translate = (lang: Lang, key: Key) => TEXT[key][LANG_INDEX[lang]];
const keyFrom = (value: string, fallback: Key): Key => Object.prototype.hasOwnProperty.call(TEXT, value) ? value as Key : fallback;

const CATEGORIES = ["all", "operation", "adjustment", "redemption", "reversal"] as const;
const STATES = ["all", "confirmed", "reversed", "reversal_applied", "incomplete"] as const;
const ORIGINS = ["all", "qr", "manual", "redemption", "reversal", "unknown"] as const;
type Category = typeof CATEGORIES[number];
type Status = typeof STATES[number];
type Origin = typeof ORIGINS[number];
type Period = "today" | "week" | "month" | "all" | "custom";
type FilterForm = { period: Period; from: string; to: string; search: string; state: Status; origin: Origin };
type Filters = { from: string | null; to: string | null; search: string; state: Status; origin: Origin; category: Category };
type DataRow = Record<string, unknown>;
type HistoryRow = DataRow & {
  event_id: string; source_id: string; customer_id: string; event_at: string; category: string;
  event_type: string; origin: string; event_status: string; program_effects: DataRow[];
};
type HistoryResponse = {
  business_id: string; time_zone: string; server_time: string; page: number; page_size: number;
  total_pages: number; total_records: number; summary: { operations: number; redemptions: number; reversals: number; incomplete: number };
  records: HistoryRow[];
};
type Props = { businessId: string; expectedUserId: string; businessTimeZone: string; initialServerTime?: string };
type Detail = { eventId: string; record: HistoryRow | null; error: Key | null; loading: boolean };

const isObject = (v: unknown): v is DataRow => !!v && typeof v === "object" && !Array.isArray(v);
function text(v: unknown): string | null { return typeof v === "string" && v.trim() ? v.trim() : null; }
function num(v: unknown): number | null {
  if (typeof v !== "number" && (typeof v !== "string" || !v.trim())) return null;
  const n = Number(v); return Number.isFinite(n) ? n : null;
}
function count(v: unknown): number | null { const n = num(v); return n !== null && Number.isSafeInteger(n) && n >= 0 ? n : null; }
function dateOk(v: unknown): v is string { return typeof v === "string" && Number.isFinite(Date.parse(v)); }
function validZone(zone: unknown): zone is string {
  if (typeof zone !== "string" || !zone) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: zone }).format(0); return true; } catch { return false; }
}
function zoneDay(zone: string, now: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(now));
  const pick = (type: string) => parts.find(p => p.type === type)?.value || "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}
function shiftDay(day: string, by: number) { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + by); return d.toISOString().slice(0, 10); }
function validDay(day: string) { return /^\d{4}-\d{2}-\d{2}$/.test(day) && dateOk(`${day}T00:00:00Z`) && new Date(`${day}T00:00:00Z`).toISOString().slice(0,10) === day; }
function defaultForm(day: string): FilterForm { return { period:"month", from:day.slice(0,7)+"-01", to:day, search:"", state:"all", origin:"all" }; }
function buildFilters(form: FilterForm, category: Category, day: string): Filters | null {
  let from: string | null = null, to: string | null = null;
  if (form.period === "month") { from = day.slice(0,7)+"-01"; to = day; }
  else if (form.period === "today") { from = day; to = day; }
  else if (form.period === "week") { from = shiftDay(day,-6); to = day; }
  else if (form.period === "custom") { from = form.from; to = form.to; if (!validDay(from) || !validDay(to) || from > to) return null; }
  return { from, to, search:form.search.trim().slice(0,120), state:form.state, origin:form.origin, category };
}
function parseResponse(raw: unknown, business: string): HistoryResponse {
  if (!isObject(raw) || raw.ok !== true || raw.business_id !== business || !validZone(raw.time_zone) || !dateOk(raw.server_time) || !isObject(raw.summary) || !Array.isArray(raw.records)) throw new Error("invalid_response");
  const values = [count(raw.page),count(raw.page_size),count(raw.total_pages),count(raw.total_records),count(raw.summary.operations),count(raw.summary.redemptions),count(raw.summary.reversals),count(raw.summary.incomplete)];
  if (values.some(v=>v===null) || values[1]!==PAGE_SIZE || values[0]!<1 || values[2]!<1 || values[0]!>values[2]! || raw.records.length>PAGE_SIZE) throw new Error("invalid_response");
  const records: HistoryRow[] = raw.records.map((item: unknown) => {
    if (!isObject(item) || !text(item.event_id) || !text(item.source_id) || !text(item.customer_id) || !dateOk(item.event_at) || !text(item.category) || !text(item.event_type) || !text(item.origin) || !text(item.event_status) || !Array.isArray(item.program_effects) || !item.program_effects.every(isObject)) throw new Error("invalid_row");
    return item as HistoryRow;
  });
  if (new Set(records.map(r=>r.event_id)).size!==records.length) throw new Error("duplicate_response");
  const [page,size,pages,total,operations,redemptions,reversals,incomplete] = values as number[];
  return { business_id:business, time_zone:raw.time_zone, server_time:raw.server_time, page, page_size:size, total_pages:pages, total_records:total, summary:{operations,redemptions,reversals,incomplete},records };
}
function errorKey(error: unknown): Key {
  const code=isObject(error) ? text(error.code) : null;
  const message=error instanceof Error?error.message:null;
  return code==="42501" || code==="PGRST301" || code==="PGRST303" || message==="ACCESS_DENIED" || message==="SESSION_REQUIRED" ? "denied" : "fetchError";
}
function formatNum(n: number, locale: string, signed = false) {
  return new Intl.NumberFormat(locale,{maximumFractionDigits:4,signDisplay:signed?"exceptZero":"auto"}).format(n);
}
function formatDate(value: unknown, locale: string, zone: string, t: T, time = false) {
  if (!dateOk(value)) return t("unknown");
  try { return new Intl.DateTimeFormat(locale, time?{timeZone:zone,hour:"2-digit",minute:"2-digit"}:{timeZone:zone,day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date(value)); } catch { return t("unknown"); }
}
function formatMoney(amount: unknown, currency: unknown, locale: string, t: T) {
  const n=num(amount), code=text(currency);
  if(n===null || !code || !/^[A-Z]{3}$/.test(code)) return t("unknown");
  try { return new Intl.NumberFormat(locale,{style:"currency",currency:code,currencyDisplay:"narrowSymbol",maximumFractionDigits:4}).format(n)+" "+code; } catch { return `${formatNum(n,locale)} ${code}`; }
}
function pointText(n: number, locale: string, t: T, signed = false) { return `${formatNum(n,locale,signed)} ${t(Math.abs(n)===1?"point":"points")}`; }
function unitText(n: number, locale: string, t: T, signed = false) { return `${formatNum(n,locale,signed)} ${t(Math.abs(n)===1?"programUnit":"programUnits")}`; }
function tone(n: number | null) { return n!==null&&n>0?"positive":n!==null&&n<0?"negative":""; }
function shortRef(row: HistoryRow) { return row.source_id.slice(-8).toUpperCase(); }
function stateClass(s: string) { return s==="confirmed"?"confirmed":s==="reversed"?"reversed":s==="reversal_applied"?"reversal":s==="incomplete"?"incomplete":"unknown"; }
function StatusPill({row,t}:{row:HistoryRow;t:T}) { return <span className={`fp-hist-chip ${stateClass(row.event_status)}`}>{t(keyFrom(row.event_status,"unknown"))}</span>; }
function Effect({row,t,locale}:{row:HistoryRow;t:T;locale:string}) {
  const n=num(row.points_delta), effects=row.program_effects.filter(e=>num(e.quantity_change)!==null);
  const amount=num(row.amount); const noResult=row.event_status==="incomplete";
  return <div className="fp-hist-effect">
    {n!==null && <strong className={tone(n)}>{pointText(n,locale,t,true)}</strong>}
    {effects.length===1 && <small className={tone(num(effects[0].quantity_change))}>{unitText(num(effects[0].quantity_change)!,locale,t,true)}</small>}
    {effects.length>1 && <small>{formatNum(effects.length,locale)} {t("programChanges")}</small>}
    {row.event_type==="earned_redemption" && <strong>{t("noPointsDiscount")}</strong>}
    {n===null && !effects.length && row.event_type!=="earned_redemption" && <strong>{t(noResult?"noResult":"unknown")}</strong>}
    {n===0 && !effects.length && row.category==="operation" && <small>{t("noBenefit")}</small>}
    {amount!==null && <small>{formatMoney(amount,row.currency_code,locale,t)}</small>}
  </div>;
}
function Field({name,children,wide=false}:{name:string;children:ReactNode;wide?:boolean}) { return <div className={`fp-hist-field${wide?" wide":""}`}><small>{name}</small><strong>{children}</strong></div>; }

export default function HistorialMovimientosPanel(props: Props) {
  // La clave obliga un montaje independiente si cambia el negocio o la sesión.
  return <HistorialContent key={`${props.businessId}:${props.expectedUserId}:${props.businessTimeZone}`} {...props}/>;
}

function HistorialContent({businessId,expectedUserId,businessTimeZone,initialServerTime}:Props) {
  const idioma = useIdiomaPanel();
  const lang:Lang = Object.prototype.hasOwnProperty.call(LOCALES,idioma) ? idioma as Lang : "ES";
  const t:T = useCallback((key:Key)=>translate(lang,key),[lang]);
  const locale=LOCALES[lang];
  const initialZone=validZone(businessTimeZone)?businessTimeZone:"America/Bogota";
  const initialTime=dateOk(initialServerTime)?initialServerTime:new Date().toISOString();
  const [zone,setZone]=useState(initialZone);
  const clockRef=useRef({server:Date.parse(initialTime),local:Date.now()});
  const [supabase] = useState(()=>createClient());
  const [draft,setDraft]=useState<FilterForm>(()=>defaultForm(zoneDay(initialZone,initialTime)));
  const [filters,setFilters]=useState<Filters>(()=>buildFilters(defaultForm(zoneDay(initialZone,initialTime)),"all",zoneDay(initialZone,initialTime))!);
  const [page,setPage]=useState(1);
  const [reload,setReload]=useState(0);
  const [response,setResponse]=useState<HistoryResponse|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<Key|null>(null);
  const [formError,setFormError]=useState<Key|null>(null);
  const [detail,setDetail]=useState<Detail|null>(null);
  const [stack,setStack]=useState<string[]>([]);
  const listSeq=useRef(0), detailSeq=useRef(0);
  const detailAbort=useRef<AbortController|null>(null);
  const dialogRef=useRef<HTMLDialogElement|null>(null);
  const closeRef=useRef<HTMLButtonElement|null>(null);
  const triggerRef=useRef<HTMLElement|null>(null);
  const mounted=useRef(false);

  useEffect(()=>{ mounted.current=true; return()=>{mounted.current=false; listSeq.current++;detailSeq.current++;detailAbort.current?.abort();}; },[]);

  const rpc = useCallback(async (active:Filters, requestedPage:number, eventId:string|null, signal:AbortSignal) => {
    // La acción de servidor verifica nuevamente identidad, negocio y permiso.
    // La sesión local solo comprueba que esta vista corresponde al usuario esperado.
    if(signal.aborted)throw new Error("REQUEST_CANCELLED");
    const { data:before, error:beforeError }=await supabase.auth.getSession();
    if(beforeError||before.session?.user.id!==expectedUserId)throw new Error("SESSION_REQUIRED");
    if(signal.aborted)throw new Error("REQUEST_CANCELLED");
    const result=await consultarHistorialGeneralAutorizado(expectedUserId,{
      negocioId:businessId, desde:active.from??undefined, hasta:active.to??undefined,
      busqueda:active.search, tipo:active.category, estado:active.state, origen:active.origin,
      pagina:requestedPage, eventoId:eventId??undefined,
    });
    if(signal.aborted)throw new Error("REQUEST_CANCELLED");
    const {data:after,error:afterError}=await supabase.auth.getSession();
    if(afterError||after.session?.user.id!==expectedUserId)throw new Error("SESSION_REQUIRED");
    if(!result.success)throw new Error(result.code);
    return parseResponse(result.data,businessId);
  },[supabase,businessId,expectedUserId]);

  useEffect(()=>{
    const seq=++listSeq.current, controller=new AbortController();
    setLoading(true); setError(null); setResponse(null);
    void (async()=>{
      try {
        const result=await rpc(filters,page,null,controller.signal);
        if(!mounted.current||controller.signal.aborted||seq!==listSeq.current)return;
        setZone(result.time_zone);clockRef.current={server:Date.parse(result.server_time),local:Date.now()};setResponse(result);
      } catch(e) {
        if(!mounted.current||controller.signal.aborted||seq!==listSeq.current)return;
        const key=errorKey(e);
        setError(key);
        if(key==="denied"){
          detailAbort.current?.abort(); detailSeq.current++;
          dialogRef.current?.close(); setDetail(null); setStack([]);
        }
      } finally {
        if(mounted.current&&!controller.signal.aborted&&seq===listSeq.current)setLoading(false);
      }
    })();
    return()=>controller.abort();
  },[rpc,filters,page,reload]);

  function apply(category:Category=filters.category) {
    const nowDay=zoneDay(zone,new Date(clockRef.current.server+Date.now()-clockRef.current.local).toISOString());
    const f=buildFilters(draft,category,nowDay);
    if(!f){setFormError("invalidDates");return;}
    setFormError(null);setFilters(f);setPage(1);
  }
  function reset() {
    const nowDay=zoneDay(zone,new Date(clockRef.current.server+Date.now()-clockRef.current.local).toISOString());
    const f=defaultForm(nowDay);setDraft(f);setFormError(null);setFilters(buildFilters(f,"all",nowDay)!);setPage(1);
  }
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();apply();}
  function updateDraft<K extends keyof FilterForm>(key:K,value:FilterForm[K]) { setDraft(previous=>({...previous,[key]:value}));setFormError(null); }
  function refresh(){setReload(v=>v+1);}

  const fetchDetail=useCallback((eventId:string)=>{
    detailAbort.current?.abort(); const seq=++detailSeq.current;const controller=new AbortController();detailAbort.current=controller;
    const unfiltered:Filters={from:null,to:null,search:"",category:"all",state:"all",origin:"all"};
    setDetail({eventId,record:null,error:null,loading:true});
    void (async()=>{
      try {
        const result=await rpc(unfiltered,1,eventId,controller.signal);
        if(!mounted.current||controller.signal.aborted||seq!==detailSeq.current)return;
        const record=result.records.find(r=>r.event_id===eventId)||null;
        setDetail({eventId,record,error:record?null:"notFound",loading:false});
      }catch(e){
        if(!mounted.current||controller.signal.aborted||seq!==detailSeq.current)return;
        const key=errorKey(e);
        setDetail({eventId,record:null,error:key,loading:false});
        if(key==="denied"){
          listSeq.current++; setResponse(null); setLoading(false); setError(key);
        }
      }
    })();
  },[rpc]);
  function openDetail(row:HistoryRow,trigger:HTMLElement){triggerRef.current=trigger;setStack([]);fetchDetail(row.event_id);}
  function related(eventId:string){if(!detail||eventId===detail.eventId)return;setStack(old=>[...old.slice(-19),detail.eventId]);fetchDetail(eventId);}
  function backDetail(){if(!stack.length)return;const target=stack[stack.length-1];setStack(old=>old.slice(0,-1));fetchDetail(target);}
  function closeDetail(){detailAbort.current?.abort();detailSeq.current++;dialogRef.current?.close();setDetail(null);setStack([]);triggerRef.current?.focus();}
  useEffect(()=>{
    if(detail&&dialogRef.current&&!dialogRef.current.open){dialogRef.current.showModal();closeRef.current?.focus();}
  },[detail]);

  const categories: {key:Category;label:Key}[] = [{key:"all",label:"all"},{key:"operation",label:"purchasesVisits"},{key:"adjustment",label:"pointAdjustments"},{key:"redemption",label:"canjesTab"},{key:"reversal",label:"reversionesTab"}];
  const metrics=[{label:"operations" as Key,value:response?.summary.operations,Icon:History,theme:"teal"},{label:"redemptions" as Key,value:response?.summary.redemptions,Icon:Gift,theme:"blue"},{label:"reversals" as Key,value:response?.summary.reversals,Icon:Undo2,theme:"red"}];
  const displayPage=response?.page??page, total=response?.total_records??0, pages=response?.total_pages??1;
  const rangeStart=total?(displayPage-1)*PAGE_SIZE+1:0, rangeEnd=total?Math.min(displayPage*PAGE_SIZE,total):0;
  const currentRows=response?.records??[];
  const record=detail?.record??null;
  const metadata=record&&isObject(record.metadata)?record.metadata:{};
  const detPoints=record?num(record.points_delta):null, detBalance=record?num(record.points_balance_after):null;
  // Solo se deriva el saldo previo de los asientos que conservan ambos valores.
  const before=detBalance!==null&&detPoints!==null&&Number.isSafeInteger(detBalance-detPoints)?detBalance-detPoints:null;
  const relation=record?text(record.related_event_id):null;
  const metadataChannel=text(metadata.redemption_channel);

  return <section className="fp-hist" lang={lang.toLowerCase()} aria-labelledby="fp-hist-title">
    <style>{CSS}</style>
    <header className="fp-hist-header">
      <div><h1 id="fp-hist-title"><History size={28} aria-hidden="true"/>{t("title")}</h1><p>{t("subtitle")}</p></div>
      <button type="button" className="fp-hist-btn" disabled={loading} onClick={refresh}><RefreshCw size={17} aria-hidden="true"/>{t("refresh")}</button>
    </header>
    <div className="fp-hist-kpis" aria-label={t("operations")} aria-live="polite">
      {metrics.map(({label,value,Icon,theme})=><div className="fp-hist-kpi" key={label}><span className={`fp-hist-kpi-icon ${theme}`}><Icon size={21} aria-hidden="true"/></span><small>{t(label)}</small><strong>{value===undefined?"—":formatNum(value,locale)}</strong></div>)}
    </div>
    <div className="fp-hist-notice"><ShieldCheck size={20} aria-hidden="true"/><div>{t("notice")}<small>{t("originsNote")}</small></div></div>
    {!!response?.summary.incomplete && <div className="fp-hist-warning" role="status"><AlertCircle size={19} aria-hidden="true"/>{t("incompleteNotice")}</div>}
    <section className="fp-hist-surface" aria-labelledby="fp-hist-records">
      <div className="fp-hist-section-head"><h2 id="fp-hist-records"><FileText size={18} aria-hidden="true"/>{t("records")}</h2><small aria-live="polite">{response?`${t("recordsCount")}: ${formatNum(total,locale)}`:"—"}</small></div>
      <form onSubmit={submit}>
        <div className="fp-hist-filters">
          <label className="fp-hist-search"><span>{t("searchLabel")}</span><input type="search" value={draft.search} maxLength={120} placeholder={t("searchPlaceholder")} onChange={e=>updateDraft("search",e.target.value)}/></label>
          <label><span>{t("period")}</span><select value={draft.period} onChange={e=>updateDraft("period",e.target.value as Period)}><option value="month">{t("month")}</option><option value="today">{t("today")}</option><option value="week">{t("week")}</option><option value="all">{t("allHistory")}</option><option value="custom">{t("custom")}</option></select></label>
          <label><span>{t("status")}</span><select value={draft.state} onChange={e=>updateDraft("state",e.target.value as Status)}>{STATES.map(s=><option key={s} value={s}>{t(s)}</option>)}</select></label>
          <label><span>{t("origin")}</span><select value={draft.origin} onChange={e=>updateDraft("origin",e.target.value as Origin)}>{ORIGINS.map(o=><option key={o} value={o}>{t(o)}</option>)}</select></label>
        </div>
        {draft.period==="custom"&&<div className="fp-hist-custom"><label><span>{t("from")}</span><input type="date" value={draft.from} max={draft.to||undefined} required onChange={e=>updateDraft("from",e.target.value)}/></label><label><span>{t("to")}</span><input type="date" value={draft.to} min={draft.from||undefined} required onChange={e=>updateDraft("to",e.target.value)}/></label></div>}
        {formError&&<div className="fp-hist-warning" role="alert"><AlertCircle size={18}/>{t(formError)}</div>}
        <div className="fp-hist-filter-actions"><button className="fp-hist-btn primary" type="submit"><Search size={17}/>{t("search")}</button><button className="fp-hist-btn" type="button" onClick={reset}>{t("reset")}</button></div>
      </form>
      <div className="fp-hist-tabs" role="group" aria-label={t("movement")}>
        {categories.map(({key,label})=><button key={key} type="button" className={`fp-hist-btn${filters.category===key?" primary":""}`} aria-pressed={filters.category===key} onClick={()=>apply(key)}>{t(label)}</button>)}
      </div>
      {loading?<div className="fp-hist-empty" role="status"><Loader2 size={22} className="fp-hist-spin"/>{t("fetching")}</div>:
        error?<div className="fp-hist-empty" role="alert"><AlertCircle size={24}/><span>{t(error)}</span><button className="fp-hist-btn" type="button" onClick={refresh}><RefreshCw size={16}/>{t("retry")}</button></div>:
        !currentRows.length?<div className="fp-hist-empty"><History size={25}/>{t("empty")}</div>:
        <table className="fp-hist-table" aria-label={t("records")}><colgroup><col style={{width:"16%"}}/><col style={{width:"18%"}}/><col style={{width:"22%"}}/><col style={{width:"18%"}}/><col style={{width:"14%"}}/><col style={{width:"12%"}}/></colgroup>
          <thead><tr>{(["dateTime","customer","movement","effect","status","actions"] as Key[]).map(k=><th key={k} scope="col">{t(k)}</th>)}</tr></thead>
          <tbody>{currentRows.map(row=><tr key={row.event_id}>
            <td data-label={t("dateTime")}><strong>{formatDate(row.event_at,locale,zone,t)}</strong><small>{formatDate(row.event_at,locale,zone,t,true)}</small></td>
            <td data-label={t("customer")}><strong>{text(row.customer_name)||t("unknown")}</strong><small>{shortRef(row)}</small></td>
            <td data-label={t("movement")}><strong>{t(keyFrom(row.event_type,"unknown"))}</strong><small>{t(keyFrom(row.origin,"unknown"))}</small></td>
            <td data-label={t("effect")}><Effect row={row} t={t} locale={locale}/></td>
            <td data-label={t("status")}><StatusPill row={row} t={t}/></td>
            <td><button className="fp-hist-btn detail" type="button" onClick={e=>openDetail(row,e.currentTarget)} aria-label={`${t("view")} ${shortRef(row)}`}><Eye size={15}/>{t("view")}</button></td>
          </tr>)}</tbody>
        </table>}
      <footer className="fp-hist-pagination"><small aria-live="polite">{response?`${t("recordsCount")}: ${formatNum(rangeStart,locale)}–${formatNum(rangeEnd,locale)} ${t("of")} ${formatNum(total,locale)} · ${PAGE_SIZE} ${t("perPage")}`:"—"}</small><div><button type="button" className="fp-hist-btn icon" disabled={loading||!response||displayPage<=1} onClick={()=>setPage(Math.max(1,displayPage-1))} aria-label={t("previous")}><ChevronLeft size={19}/></button><strong>{response?`${displayPage} / ${pages}`:"—"}</strong><button type="button" className="fp-hist-btn icon" disabled={loading||!response||displayPage>=pages} onClick={()=>setPage(displayPage+1)} aria-label={t("next")}><ChevronRight size={19}/></button></div></footer>
    </section>
    <dialog ref={dialogRef} className="fp-hist-dialog" aria-labelledby="fp-hist-detail-title" onCancel={e=>{e.preventDefault();closeDetail();}} onClick={e=>{if(e.target===e.currentTarget)closeDetail();}}>
      <div className="fp-hist-dialog-inner">
        <header className="fp-hist-dialog-head"><div><h2 id="fp-hist-detail-title">{t("detailTitle")}</h2>{record&&<small><CalendarDays size={14}/>{formatDate(record.event_at,locale,zone,t)} · {formatDate(record.event_at,locale,zone,t,true)}</small>}</div><button type="button" ref={closeRef} className="fp-hist-btn icon" onClick={closeDetail} aria-label={t("close")}><X size={20}/></button></header>
        {detail?.loading?<div className="fp-hist-empty" role="status"><Loader2 className="fp-hist-spin" size={22}/>{t("fetching")}</div>:
          detail?.error?<div className="fp-hist-empty" role="alert"><AlertCircle size={23}/>{t(detail.error)}<button type="button" className="fp-hist-btn" onClick={()=>fetchDetail(detail.eventId)}>{t("retry")}</button></div>:
          record?<>
            <StatusPill row={record} t={t}/>
            <div className="fp-hist-fields">
              <Field name={t("reference")} wide>{record.event_id}</Field>
              {text(record.request_id)&&<Field name={t("request")} wide>{text(record.request_id)}</Field>}
              <Field name={t("customer")}>{text(record.customer_name)||t("unknown")}</Field>
              <Field name={t("actor")}>{text(record.actor_name)||t("unknown")}</Field>
              <Field name={t("movement")}>{t(keyFrom(record.event_type,"unknown"))}</Field>
              <Field name={t("origin")}>{t(keyFrom(record.origin,"unknown"))}</Field>
              {num(record.amount)!==null&&<Field name={t("amount")}>{formatMoney(record.amount,record.currency_code,locale,t)}</Field>}
              {text(record.reward_name)&&<Field name={t("reward")}>{text(record.reward_name)}</Field>}
              {metadataChannel&&<Field name={t("channel")}>{t(keyFrom(metadataChannel,"unknown"))}</Field>}
              {text(metadata.reward_status)&&<Field name={t("rewardRecordedStatus")}>{t(keyFrom(text(metadata.reward_status)!,"unknown"))}</Field>}
              {dateOk(metadata.earned_at)&&<Field name={t("earnedAt")}>{formatDate(metadata.earned_at,locale,zone,t)}</Field>}
              {dateOk(metadata.expires_at)&&<Field name={t("expiresAt")}>{formatDate(metadata.expires_at,locale,zone,t)}</Field>}
              {text(metadata.service_name)&&<Field name={t("serviceName")}>{text(metadata.service_name)}</Field>}
              {num(metadata.product_quantity)!==null&&<Field name={t("productQuantity")}>{formatNum(num(metadata.product_quantity)!,locale)}</Field>}
              {text(metadata.monthly_period)&&<Field name={t("monthlyPeriod")}>{text(metadata.monthly_period)}</Field>}
              {text(record.reason)&&<Field name={t("reason")} wide>{text(record.reason)}</Field>}
            </div>
            <h3>{t("generalPoints")}</h3>
            <div className="fp-hist-detail-box">
              {detPoints!==null?<div className="fp-hist-effect-line"><span>{t("effect")}</span><strong className={tone(detPoints)}>{pointText(detPoints,locale,t,true)}</strong></div>:<small>{t("noRecordedEffect")}</small>}
              {before!==null&&<div className="fp-hist-effect-line"><span>{t("balanceBefore")}</span><strong>{pointText(before,locale,t)}</strong></div>}
              {detBalance!==null&&<div className="fp-hist-effect-line"><span>{t("balanceAfter")}</span><strong>{pointText(detBalance,locale,t)}</strong></div>}
            </div>
            {!!record.program_effects.length&&<><h3>{t("programChanges")}</h3><div className="fp-hist-programs">
              {record.program_effects.map((p,i)=>{const delta=num(p.quantity_change),balance=num(p.balance_after),version=num(p.program_version);return <div className="fp-hist-detail-box" key={`${text(p.movement_id)||text(p.program_id)||"program"}:${i}`}><strong>{text(p.program_name)||t("programNameUnavailable")}</strong>{version!==null&&<small> {t("version")} {formatNum(version,locale)}</small>}{delta!==null&&<div className="fp-hist-effect-line"><span>{t("progressChange")}</span><strong className={tone(delta)}>{unitText(delta,locale,t,true)}</strong></div>}{balance!==null&&<div className="fp-hist-effect-line"><span>{t("progressAfter")}</span><strong>{unitText(balance,locale,t)}</strong></div>}{text(p.reason)&&<small>{t("reason")}: {text(p.reason)}</small>}</div>})}
            </div></>}
            <div className="fp-hist-notice compact"><Info size={17}/>{t(record.event_status==="reversed"?"reversalNotice":"historicalValues")}</div>
          </>:null}
        <footer className="fp-hist-dialog-footer">{stack.length>0&&<button type="button" className="fp-hist-btn" onClick={backDetail}><ChevronLeft size={17}/>{t("detailBack")}</button>}{relation&&relation!==record?.event_id&&<button type="button" className="fp-hist-btn" onClick={()=>related(relation)}><Link2 size={17}/>{t(record?.category==="reversal"?"linkedOriginal":record?.event_status==="reversed"?"linkedReversal":"linkedRecord")}</button>}<button type="button" className="fp-hist-btn primary" onClick={closeDetail}>{t("close")}</button></footer>
      </div>
    </dialog>
  </section>;
}

// El contenedor comparte las variables de tema de EstructuraPanel; no duplica
// encabezado, botón Volver, selección de idioma ni navegación inferior.
const CSS = `
.fp-hist{width:100%;max-width:1450px;min-width:0;margin:0 auto;padding:20px 16px 40px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;color:var(--fp-text,#f1f5f9);font-size:14px;line-height:1.4;container-type:inline-size;container-name:fp-historial;--hist-positive:#087e75;--hist-negative:#b91c1c;--hist-warning:#92400e;--hist-blue:#2563eb}
[data-tema="oscuro"] .fp-hist{--hist-positive:#5eead4;--hist-negative:#fca5a5;--hist-warning:#fcd34d;--hist-blue:#93c5fd}
.fp-hist *, .fp-hist *::before,.fp-hist *::after{box-sizing:border-box;min-width:0}
.fp-hist h1,.fp-hist h2,.fp-hist h3,.fp-hist p{margin:0;overflow-wrap:anywhere}
.fp-hist h1{font-size:27px;font-weight:750;line-height:1.22;display:flex;gap:10px;align-items:flex-start}.fp-hist h1 svg{color:#14b8a6;flex-shrink:0;margin-top:2px}
.fp-hist h2{font-size:17px;font-weight:700;display:flex;align-items:center;gap:7px}.fp-hist h2 svg{flex-shrink:0}
.fp-hist h3{font-size:15px;font-weight:700;margin:14px 0 8px}.fp-hist small,.fp-hist p{color:var(--fp-muted,#a3adbd);font-size:12px;overflow-wrap:anywhere}
.fp-hist-header{display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px}.fp-hist-header p{font-size:14px;margin-top:5px}
.fp-hist-btn{font:inherit;color:var(--fp-text,#f1f5f9);background:var(--fp-surface,#111827);border:1px solid var(--fp-border,#374151);border-radius:9px;padding:9px 13px;min-height:42px;display:inline-flex;gap:7px;align-items:center;justify-content:center;text-align:center;line-height:1.25;font-size:13px;font-weight:650;overflow-wrap:anywhere;cursor:pointer}
.fp-hist-btn svg{flex-shrink:0}.fp-hist-btn:hover:not(:disabled){border-color:#60a5fa}.fp-hist-btn:focus-visible,.fp-hist input:focus-visible,.fp-hist select:focus-visible{outline:2px solid #2563eb;outline-offset:2px}.fp-hist-btn:disabled{opacity:.5;cursor:not-allowed}.fp-hist-btn.primary{background:#2563eb;color:#fff;border-color:#2563eb}.fp-hist-btn.primary:hover:not(:disabled){background:#1d4ed8;color:#fff}.fp-hist-btn.icon{width:44px;height:44px;padding:8px;flex-shrink:0}
.fp-hist-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.fp-hist-kpi{display:flex;flex-direction:column;gap:7px;background:var(--fp-surface,#111827);border:1px solid var(--fp-border,#374151);border-radius:11px;padding:14px}.fp-hist-kpi-icon{color:var(--hist-positive);background:rgba(20,184,166,.12);border-radius:8px;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px}.fp-hist-kpi-icon.blue{color:var(--hist-blue);background:rgba(37,99,235,.12)}.fp-hist-kpi-icon.red{color:var(--hist-negative);background:rgba(239,68,68,.12)}.fp-hist-kpi strong{font-size:27px;font-variant-numeric:tabular-nums;line-height:1.2}.fp-hist-kpi small{font-size:13px}
.fp-hist-notice,.fp-hist-warning{display:flex;align-items:flex-start;gap:8px;border-radius:9px;padding:11px 13px;font-size:13px;overflow-wrap:anywhere}.fp-hist-notice{background:rgba(20,184,166,.075);border:1px solid rgba(20,184,166,.33)}.fp-hist-notice>svg{flex-shrink:0;color:var(--hist-positive)}.fp-hist-notice small{display:block;margin-top:3px}.fp-hist-warning{color:var(--hist-warning);border:1px solid rgba(217,119,6,.35);background:rgba(245,158,11,.08)}.fp-hist-warning>svg{flex-shrink:0}.fp-hist-notice.compact{margin-top:12px;font-size:12px}
.fp-hist-surface{background:var(--fp-surface,#111827);border:1px solid var(--fp-border,#374151);border-radius:11px;padding:14px;min-width:0}.fp-hist-section-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:13px}.fp-hist-filters{display:grid;grid-template-columns:minmax(0,2.4fr) repeat(3,minmax(0,1fr));gap:8px;align-items:end}.fp-hist-filters label,.fp-hist-custom label{display:flex;flex-direction:column;gap:5px;min-width:0;font-size:12px;font-weight:600;color:var(--fp-muted,#a3adbd)}.fp-hist input,.fp-hist select{font:inherit;font-size:14px;font-weight:400;min-height:42px;background:var(--fp-surface,#111827);color:var(--fp-text,#f1f5f9);border:1px solid var(--fp-border,#374151);border-radius:8px;padding:8px 9px;width:100%;max-width:100%;box-sizing:border-box}.fp-hist input::placeholder{color:var(--fp-muted,#a3adbd)}.fp-hist input[type=date]{color-scheme:light}.fidelizapro-panel[data-tema="oscuro"] .fp-hist input[type=date]{color-scheme:dark}.fp-hist-custom{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}.fp-hist-filter-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin:10px 0 13px}.fp-hist-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;border-bottom:1px solid var(--fp-border,#374151);padding-bottom:11px;margin-bottom:3px}.fp-hist-tabs .fp-hist-btn{padding:9px 7px;font-size:12px}
.fp-hist-table{width:100%;table-layout:fixed;border-collapse:collapse;text-align:left}.fp-hist-table th{font-size:11px;font-weight:650;color:var(--fp-muted,#a3adbd);padding:9px 6px;border-bottom:1px solid var(--fp-border,#374151);overflow-wrap:anywhere}.fp-hist-table td{padding:11px 6px;border-bottom:1px solid var(--fp-border,#374151);vertical-align:middle;overflow-wrap:anywhere;font-size:13px}.fp-hist-table tr:last-child td{border-bottom:0}.fp-hist-table td>strong,.fp-hist-table td>small,.fp-hist-effect strong,.fp-hist-effect small{display:block;overflow-wrap:anywhere}.fp-hist-table td>small,.fp-hist-effect small{margin-top:3px;font-size:11px}.fp-hist-table td .fp-hist-btn{width:100%;font-size:11px;padding:7px 5px;min-height:38px}.fp-hist-table td .fp-hist-btn svg{width:14px}.fp-hist-effect strong{font-size:13px}.fp-hist .positive{color:var(--hist-positive)}.fp-hist .negative{color:var(--hist-negative)}
.fp-hist-chip{display:inline-flex;max-width:100%;font-size:11px;font-weight:650;border-radius:999px;padding:4px 8px;background:var(--fp-surface-alt,#1e293b);color:var(--fp-muted,#a3adbd);line-height:1.25;overflow-wrap:anywhere}.fp-hist-chip.confirmed{color:var(--hist-positive);background:rgba(20,184,166,.12)}.fp-hist-chip.reversed,.fp-hist-chip.incomplete{color:var(--hist-warning);background:rgba(245,158,11,.13)}.fp-hist-chip.reversal{color:var(--hist-negative);background:rgba(239,68,68,.12)}
.fp-hist-empty{min-height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:22px 8px;gap:10px;color:var(--fp-muted,#a3adbd)}.fp-hist-spin{animation:fp-hist-spin 1s linear infinite}@keyframes fp-hist-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.fp-hist-spin{animation:none}}
.fp-hist-pagination{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;border-top:1px solid var(--fp-border,#374151);margin-top:5px;padding-top:11px;gap:9px}.fp-hist-pagination>div{display:flex;gap:7px;align-items:center}.fp-hist-pagination strong{font-size:12px;min-width:42px;text-align:center}
.fp-hist-dialog{color:var(--fp-text,#f1f5f9);background:var(--fp-surface,#111827);border:1px solid var(--fp-border,#374151);border-radius:12px;width:min(560px,calc(100% - 32px));max-width:calc(100% - 32px);max-height:calc(100dvh - 32px);padding:0;margin:auto;overflow:auto;overscroll-behavior:contain;box-shadow:0 15px 45px #0004}.fp-hist-dialog::backdrop{background:#050b1477}.fp-hist-dialog-inner{padding:18px;min-width:0}.fp-hist-dialog-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:14px}.fp-hist-dialog-head h2{font-size:20px}.fp-hist-dialog-head small{display:flex;align-items:center;gap:5px;margin-top:5px}.fp-hist-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;border-top:1px solid var(--fp-border,#374151);border-bottom:1px solid var(--fp-border,#374151);padding:12px 0;margin:12px 0}.fp-hist-field{overflow-wrap:anywhere}.fp-hist-field.wide{grid-column:1/-1}.fp-hist-field small,.fp-hist-field strong{display:block}.fp-hist-field strong{font-size:13px;margin-top:3px}.fp-hist-detail-box{border:1px solid var(--fp-border,#374151);border-radius:8px;padding:10px;background:var(--fp-surface-alt,#1e293b);overflow-wrap:anywhere}.fp-hist-effect-line{display:flex;justify-content:space-between;align-items:center;gap:7px;padding:6px 0;font-size:13px}.fp-hist-effect-line strong{text-align:right}.fp-hist-effect-line+.fp-hist-effect-line{border-top:1px solid var(--fp-border,#374151)}.fp-hist-programs{display:grid;gap:7px}.fp-hist-dialog-footer{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:15px}
@media(max-width:900px){.fp-hist-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.fp-hist-table td .fp-hist-btn{flex-wrap:wrap}.fp-hist-surface{padding:12px}}
@media(max-width:680px){.fp-hist{padding:16px 16px 30px;gap:11px}.fp-hist h1{font-size:23px;line-height:1.23}.fp-hist h1 svg{width:24px;height:24px}.fp-hist-header p{font-size:13px;line-height:1.4}.fp-hist-header>.fp-hist-btn{width:100%;min-height:44px}.fp-hist-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.fp-hist-kpi{padding:10px;gap:6px}.fp-hist-kpi:first-child{grid-column:1/-1;display:grid;grid-template-columns:38px minmax(0,1fr) auto;align-items:center}.fp-hist-kpi:first-child strong{margin:0}.fp-hist-kpi-icon{width:32px;height:32px}.fp-hist-kpi-icon svg{width:18px;height:18px}.fp-hist-kpi strong{font-size:23px}.fp-hist-kpi small{font-size:12px}.fp-hist-notice,.fp-hist-warning{font-size:12px;padding:10px}.fp-hist-surface{padding:10px}.fp-hist-search{grid-column:1/-1}.fp-hist input,.fp-hist select{font-size:16px;min-height:44px}.fp-hist-filters{gap:8px}.fp-hist-filter-actions>.fp-hist-btn{flex:1;min-height:44px}.fp-hist-tabs{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.fp-hist-tabs>.fp-hist-btn:first-child{grid-column:1/-1}.fp-hist-tabs>.fp-hist-btn{min-height:44px;font-size:12px}.fp-hist-table,.fp-hist-table tbody{display:block;width:100%}.fp-hist-table thead,.fp-hist-table colgroup{display:none}.fp-hist-table tbody tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 8px;padding:12px 0;border-bottom:1px solid var(--fp-border,#374151)}.fp-hist-table tbody tr:last-child{border-bottom:0}.fp-hist-table td{padding:0;border:0;min-width:0}.fp-hist-table td:nth-child(2){grid-column:1;grid-row:1}.fp-hist-table td:nth-child(1){grid-column:2;grid-row:1;text-align:right}.fp-hist-table td:nth-child(3){grid-column:1;grid-row:2}.fp-hist-table td:nth-child(4){grid-column:2;grid-row:2;text-align:right}.fp-hist-table td:nth-child(5){grid-column:1;grid-row:3;align-self:center}.fp-hist-table td:nth-child(6){grid-column:2;grid-row:3}.fp-hist-table td .fp-hist-btn{min-height:44px;font-size:12px}.fp-hist-dialog-inner{padding:14px}.fp-hist-dialog-footer>.fp-hist-btn{flex:1;min-height:44px}.fp-hist-pagination{gap:6px}.fp-hist-pagination>small{font-size:11px}}
@container fp-historial (max-width:780px){.fp-hist-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.fp-hist-table td .fp-hist-btn{flex-wrap:wrap}.fp-hist-surface{padding:12px}}
@container fp-historial (max-width:620px){.fp-hist-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.fp-hist-tabs>.fp-hist-btn:first-child{grid-column:1/-1}.fp-hist-table,.fp-hist-table tbody{display:block;width:100%}.fp-hist-table thead,.fp-hist-table colgroup{display:none}.fp-hist-table tbody tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 8px;padding:12px 0;border-bottom:1px solid var(--fp-border,#374151)}.fp-hist-table tbody tr:last-child{border-bottom:0}.fp-hist-table td{padding:0;border:0;min-width:0}.fp-hist-table td:nth-child(2){grid-column:1;grid-row:1}.fp-hist-table td:nth-child(1){grid-column:2;grid-row:1;text-align:right}.fp-hist-table td:nth-child(3){grid-column:1;grid-row:2}.fp-hist-table td:nth-child(4){grid-column:2;grid-row:2;text-align:right}.fp-hist-table td:nth-child(5){grid-column:1;grid-row:3;align-self:center}.fp-hist-table td:nth-child(6){grid-column:2;grid-row:3}.fp-hist-table td .fp-hist-btn{min-height:44px;font-size:12px}.fp-hist-search{grid-column:1/-1}}
@media(max-width:360px){.fp-hist .fp-hist-filters,.fp-hist .fp-hist-custom{grid-template-columns:minmax(0,1fr)}.fp-hist-dialog .fp-hist-fields{grid-template-columns:minmax(0,1fr)}.fp-hist-header h1{font-size:21px}.fp-hist-kpi small{font-size:11px}.fp-hist-kpi strong{font-size:22px}}
`;
