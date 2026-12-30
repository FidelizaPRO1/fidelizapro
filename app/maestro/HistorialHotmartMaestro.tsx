"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { History, RefreshCw, ShieldCheck, CircleAlert, CheckCircle2, Clock, CreditCard, ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Categoria = "all" | "applied" | "recorded" | "initial" | "review";
type Filtros = { days: 7 | 30 | 90; category: Categoria; offset: number };
type Item = {
  id: string;
  created_at: string;
  event_type: string;
  transaction_ref: string | null;
  business_name: string | null;
  outcome: string;
  category: Exclude<Categoria, "all">;
  sale_status: string | null;
  subscription_status: string | null;
  previous_plan: string | null;
  resulting_plan: string | null;
  previous_status: string | null;
  resulting_status: string | null;
  previous_period_end: string | null;
  resulting_period_end: string | null;
  verified_at: string | null;
  claimed_at: string | null;
  provider_verification_recorded: boolean;
};
type Datos = {
  owner_id: string; days: number; category: Categoria; offset: number;
  event_total: number; applied_total: number; recorded_total: number;
  initial_total: number; review_total: number; rows_total: number;
  page_size: number; window_truncated: boolean;
  activation_enabled: boolean; read_only: true; items: Item[];
};

const INICIAL: Filtros = { days: 30, category: "all", offset: 0 };
const LOCALES = ["es-CO", "en-US", "pt-BR", "fr-FR", "it-IT"];
const CATEGORIAS: Record<Categoria, string> = {
  all: "Todos|All|Todos|Tous|Tutti",
  applied: "Cambios aplicados|Changes applied|Alterações aplicadas|Modifications appliquées|Modifiche applicate",
  recorded: "Registrados sin cambio|Recorded without change|Registrados sem alteração|Enregistrés sans modification|Registrati senza modifica",
  initial: "Primeras compras|First purchases|Primeiras compras|Premiers achats|Primi acquisti",
  review: "Por revisar|Needs review|A revisar|À examiner|Da verificare",
};
const EVENTOS: Record<string, string> = {
  PURCHASE_APPROVED: "Compra aprobada|Purchase approved|Compra aprovada|Achat approuvé|Acquisto approvato",
  PURCHASE_COMPLETE: "Compra completa|Purchase completed|Compra concluída|Achat terminé|Acquisto completato",
  PURCHASE_CANCELED: "Compra cancelada|Purchase canceled|Compra cancelada|Achat annulé|Acquisto annullato",
  PURCHASE_REFUNDED: "Reembolso|Refund|Reembolso|Remboursement|Rimborso",
  PURCHASE_CHARGEBACK: "Contracargo|Chargeback|Chargeback|Rétrofacturation|Storno",
  PURCHASE_PROTEST: "Solicitud de reembolso|Refund request|Pedido de reembolso|Demande de remboursement|Richiesta di rimborso",
  PURCHASE_DELAYED: "Pago atrasado|Overdue payment|Pagamento atrasado|Paiement en retard|Pagamento in ritardo",
  PURCHASE_EXPIRED: "Pago vencido|Expired payment|Pagamento vencido|Paiement expiré|Pagamento scaduto",
  PURCHASE_BILLET_PRINTED: "En espera de pago|Awaiting payment|Aguardando pagamento|En attente de paiement|In attesa di pagamento",
  SUBSCRIPTION_CANCELLATION: "Cancelación de suscripción|Subscription cancellation|Cancelamento de assinatura|Annulation de l’abonnement|Annullamento abbonamento",
  SWITCH_PLAN: "Cambio de plan|Plan change|Mudança de plano|Changement de formule|Cambio piano",
  UPDATE_SUBSCRIPTION_CHARGE_DATE: "Cambio de fecha de cobro|Billing date change|Mudança da data de cobrança|Changement de date de facturation|Cambio data di addebito",
  NOTIFICATION_RECEIVED: "Notificación recibida|Notification received|Notificação recebida|Notification reçue|Notifica ricevuta",
};
const RESULTADOS: Record<string, string> = {
  renewed: "Membresía renovada|Membership renewed|Assinatura renovada|Abonnement renouvelé|Abbonamento rinnovato",
  current_payment_suspended: "Membresía suspendida|Membership suspended|Assinatura suspensa|Abonnement suspendu|Abbonamento sospeso",
  cancellation_recorded_paid_period_preserved: "Cancelación registrada · vigencia conservada|Cancellation recorded · paid access preserved|Cancelamento registrado · acesso preservado|Annulation enregistrée · accès conservé|Annullamento registrato · accesso preservato",
  overdue_recorded_paid_period_preserved: "Atraso registrado · sin ampliar acceso|Delay recorded · no access extension|Atraso registrado · sem extensão|Retard enregistré · sans prolongation|Ritardo registrato · nessuna estensione",
  expired_charge_recorded_paid_period_preserved: "Cobro vencido · sin ampliar acceso|Expired charge · no access extension|Cobrança vencida · sem extensão|Paiement expiré · sans prolongation|Addebito scaduto · nessuna estensione",
  awaiting_payment_recorded: "Pago pendiente registrado|Pending payment recorded|Pagamento pendente registrado|Paiement en attente enregistré|Pagamento in attesa registrato",
  transaction_already_registered: "Transacción ya registrada|Transaction already recorded|Transação já registrada|Transaction déjà enregistrée|Transazione già registrata",
  existing_restriction_preserved: "Restricción existente conservada|Existing restriction preserved|Restrição existente preservada|Restriction existante conservée|Restrizione esistente preservata",
  administrative_review_required: "Restricción administrativa · revisar|Administrative restriction · review|Restrição administrativa · revisar|Restriction administrative · vérifier|Restrizione amministrativa · verificare",
  plan_change_review_required: "Cambio de plan por revisar|Plan change needs review|Mudança de plano a revisar|Changement de formule à vérifier|Cambio piano da verificare",
  period_review_required: "Vigencia por revisar|Paid period needs review|Vigência a revisar|Période à vérifier|Validità da verificare",
  payment_review_required: "Pago por revisar|Payment needs review|Pagamento a revisar|Paiement à vérifier|Pagamento da verificare",
  previous_transaction_review: "Transacción anterior por revisar|Previous transaction needs review|Transação anterior a revisar|Transaction antérieure à vérifier|Transazione precedente da verificare",
  refund_request_review_required: "Solicitud de reembolso por revisar|Refund request needs review|Pedido de reembolso a revisar|Demande de remboursement à vérifier|Richiesta rimborso da verificare",
  initial_pending_claim: "Compra verificada · pendiente de activar|Verified purchase · awaiting activation|Compra verificada · aguardando ativação|Achat vérifié · activation en attente|Acquisto verificato · attivazione in attesa",
  initial_claimed: "Primera compra vinculada|First purchase linked|Primeira compra vinculada|Premier achat associé|Primo acquisto collegato",
  initial_claim_review: "Vinculación por revisar|Link needs review|Vínculo a revisar|Association à vérifier|Collegamento da verificare",
  initial_period_expired: "Vigencia inicial vencida|Initial period expired|Vigência inicial vencida|Période initiale expirée|Periodo iniziale scaduto",
  notification_without_verified_outcome: "Sin resultado verificado registrado|No verified outcome recorded|Sem resultado verificado registrado|Aucun résultat vérifié enregistré|Nessun esito verificato registrato",
  review_required: "Revisión requerida|Review required|Revisão necessária|Vérification nécessaire|Verifica necessaria",
};
const ESTADOS: Record<string, string> = {
  active: "Activa|Active|Ativa|Active|Attivo",
  pending: "Pendiente|Pending|Pendente|En attente|In attesa",
  past_due: "Vencida|Past due|Vencida|Échue|Scaduto",
  cancelled: "Cancelada|Canceled|Cancelada|Annulée|Annullato",
  suspended: "Suspendida|Suspended|Suspensa|Suspendue|Sospeso",
  APPROVED: "Aprobado|Approved|Aprovado|Approuvé|Approvato",
  COMPLETE: "Completo|Complete|Completo|Terminé|Completato",
  ACTIVE: "Activa|Active|Ativa|Active|Attivo",
  INACTIVE: "Inactiva|Inactive|Inativa|Inactive|Inattivo",
  REFUNDED: "Reembolsado|Refunded|Reembolsado|Remboursé|Rimborsato",
  CHARGEBACK: "Contracargo|Chargeback|Chargeback|Rétrofacturation|Storno",
  CANCELLED: "Cancelado|Canceled|Cancelado|Annulé|Annullato",
  CANCELLED_BY_CUSTOMER: "Cancelada por cliente|Canceled by customer|Cancelada pelo cliente|Annulée par le client|Annullato dal cliente",
  CANCELLED_BY_SELLER: "Cancelada por vendedor|Canceled by seller|Cancelada pelo vendedor|Annulée par le vendeur|Annullato dal venditore",
  CANCELLED_BY_ADMIN: "Cancelada por administrador|Canceled by administrator|Cancelada pelo administrador|Annulée par l’administrateur|Annullato dall’amministratore",
  OVERDUE: "Atrasado|Overdue|Atrasado|En retard|In ritardo",
  DELAYED: "Atrasada|Delayed|Atrasada|En retard|In ritardo",
  EXPIRED: "Vencido|Expired|Vencido|Expiré|Scaduto",
  PRINTED_BILLET: "Comprobante emitido|Payment slip issued|Boleto emitido|Bon de paiement émis|Bollettino emesso",
  WAITING_PAYMENT: "En espera de pago|Awaiting payment|Aguardando pagamento|En attente de paiement|In attesa di pagamento",
  PROTESTED: "En disputa|Disputed|Em disputa|Contesté|Contestato",
};

export default function HistorialHotmartMaestro({ idioma }: { idioma: Idioma }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [supabase] = useState(() => createMasterBrowserClient());
  const [filtros, setFiltros] = useState<Filtros>(INICIAL);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const secuencia = useRef(0);
  const cuenta = useRef("");

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true);
    try {
      const u = await supabase.auth.getUser();
      if (u.error || !u.data.user ||
        (cuenta.current && cuenta.current !== u.data.user.id)) throw new Error("denegado");
      const r = await supabase.rpc("fp_master_hotmart_lifecycle_overview_v1", {
        p_days: filtros.days, p_category: filtros.category, p_offset: filtros.offset,
      });
      if (turno !== secuencia.current) return;
      const d = r.data as Datos | null;
      if (r.error || !d || d.owner_id !== u.data.user.id ||
          d.days !== filtros.days || d.category !== filtros.category ||
          d.offset !== filtros.offset || d.read_only !== true ||
          !Array.isArray(d.items) || typeof d.activation_enabled !== "boolean") {
        throw new Error("consulta");
      }
      cuenta.current = u.data.user.id;
      setDatos(d);
      setError(false);
    } catch {
      if (turno === secuencia.current) { setDatos(null); setError(true); }
    } finally {
      if (turno === secuencia.current) setCargando(false);
    }
  }, [supabase, filtros]);

  useEffect(() => {
    void cargar();
    const refrescar = () => { if (document.visibilityState === "visible") void cargar(); };
    const timer = window.setInterval(refrescar, 60000);
    document.addEventListener("visibilitychange", refrescar);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (session?.user?.id && cuenta.current && session.user.id !== cuenta.current)) {
        secuencia.current++;
        setDatos(null);
        setError(true);
        setCargando(false);
      }
    });
    return () => {
      secuencia.current++;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refrescar);
      subscription.unsubscribe();
    };
  }, [cargar, supabase]);

  function cambiar(nuevo: Partial<Filtros>) {
    secuencia.current++;
    setDatos(null);
    setError(false);
    setFiltros(f => ({ ...f, offset: 0, ...nuevo }));
  }
  function fecha(s: string | null) {
    if (!s) return "—";
    try {
      return new Intl.DateTimeFormat(LOCALES[idioma], {
        dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota",
      }).format(new Date(s));
    } catch { return "—"; }
  }
  function numero(n: number) { return new Intl.NumberFormat(LOCALES[idioma]).format(n); }
  function plan(p: string | null) {
    return p === "monthly" ? t("Mensual|Monthly|Mensal|Mensuel|Mensile") :
      p === "annual" ? t("Anual|Annual|Anual|Annuel|Annuale") : "—";
  }
  function estado(s: string | null) {
    return s ? t(ESTADOS[s] || "Por revisar|Needs review|A revisar|À examiner|Da verificare") : "—";
  }

  return (
    <section className="fphm" aria-label={t("Historial de membresías Hotmart|Hotmart membership history|Histórico de assinaturas Hotmart|Historique des abonnements Hotmart|Cronologia abbonamenti Hotmart")}>
      <header className="fphm-top">
        <div className="fphm-title"><History size={23}/><div>
          <h2>{t("Historial de membresías Hotmart|Hotmart membership history|Histórico de assinaturas Hotmart|Historique des abonnements Hotmart|Cronologia abbonamenti Hotmart")}</h2>
          <p>{t("Compras, renovaciones y cambios de vigencia.|Purchases, renewals and access changes.|Compras, renovações e alterações de vigência.|Achats, renouvellements et changements de validité.|Acquisti, rinnovi e modifiche di validità.")}</p>
        </div></div>
        <button type="button" className="fphm-btn" onClick={() => void cargar()} disabled={cargando}><RefreshCw size={17}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button>
      </header>
      <div className="fphm-notice"><ShieldCheck size={22}/><div>
        <strong>{t("Consulta protegida · Solo lectura|Protected view · Read only|Consulta protegida · Somente leitura|Consultation protégée · Lecture seule|Consultazione protetta · Sola lettura")}</strong>
        <p>{t("Las notificaciones de prueba se excluyen. Una notificación sin verificación no confirma un pago.|Test notifications are excluded. An unverified notification does not confirm payment.|Notificações de teste são excluídas. Uma notificação não verificada não confirma pagamento.|Les notifications de test sont exclues. Une notification non vérifiée ne confirme pas un paiement.|Le notifiche di test sono escluse. Una notifica non verificata non conferma un pagamento.")}</p>
        {datos && <span className={"fphm-chip " + (datos.activation_enabled ? "applied" : "review")}>
          {datos.activation_enabled ? t("Activación de compradores habilitada|Buyer activation enabled|Ativação de compradores habilitada|Activation des acheteurs autorisée|Attivazione acquirenti abilitata") : t("Activación de compradores deshabilitada|Buyer activation disabled|Ativação de compradores desabilitada|Activation des acheteurs désactivée|Attivazione acquirenti disabilitata")}
        </span>}
      </div></div>
      {datos && <div className="fphm-stats">
        {[
          { icon: ReceiptText, n: datos.event_total, label: t("Notificaciones|Notifications|Notificações|Notifications|Notifiche") },
          { icon: CheckCircle2, n: datos.applied_total, label: t(CATEGORIAS.applied) },
          { icon: Clock, n: datos.recorded_total, label: t(CATEGORIAS.recorded) },
          { icon: CreditCard, n: datos.initial_total, label: t(CATEGORIAS.initial) },
          { icon: CircleAlert, n: datos.review_total, label: t(CATEGORIAS.review) },
        ].map((x, i) => <div key={i} className="fphm-card fphm-stat"><x.icon size={21}/><strong>{numero(x.n)}</strong><span>{x.label}</span></div>)}
      </div>}
      <div className="fphm-card">
        <div className="fphm-filters">
          <label>{t("Período|Period|Período|Période|Periodo")}<select value={filtros.days} onChange={e => cambiar({ days: Number(e.target.value) as Filtros["days"] })}>
            {[7,30,90].map(n => <option key={n} value={n}>{n} {t("días|days|dias|jours|giorni")}</option>)}
          </select></label>
          <label>{t("Resultado|Outcome|Resultado|Résultat|Esito")}<select value={filtros.category} onChange={e => cambiar({ category: e.target.value as Categoria })}>
            {(Object.keys(CATEGORIAS) as Categoria[]).map(c => <option key={c} value={c}>{t(CATEGORIAS[c])}</option>)}
          </select></label>
        </div>

        {cargando && <p role="status">{t("Consultando historial...|Loading history...|Consultando histórico...|Chargement de l’historique...|Caricamento cronologia...")}</p>}
        {error && <div className="fphm-error" role="alert">{t("No fue posible consultar el historial. Verifica tu sesión y autenticación de dos pasos.|Unable to load history. Check your session and two-step authentication.|Não foi possível consultar. Verifique sua sessão e autenticação em duas etapas.|Consultation impossible. Vérifiez votre session et l’authentification à deux facteurs.|Consultazione impossibile. Verifica sessione e autenticazione a due fattori.")}</div>}
        {datos && <>
          {datos.window_truncated && <div className="fphm-notice"><CircleAlert size={19}/><p>{t("Vista limitada a las 5.000 notificaciones más recientes del período.|Limited to the latest 5,000 notifications in the period.|Limitado às 5.000 notificações mais recentes.|Limité aux 5 000 notifications les plus récentes.|Limitato alle 5.000 notifiche più recenti.")}</p></div>}
          {datos.items.length === 0 ? <div className="fphm-empty"><History size={32}/><h3>{t("Sin movimientos en esta vista|No activity in this view|Sem movimentos nesta vista|Aucun mouvement dans cette vue|Nessun movimento in questa vista")}</h3>
            <p>{t("Los registros aparecerán al recibir notificaciones reales que coincidan con los filtros.|Records appear when real notifications match the filters.|Os registros aparecem quando notificações reais corresponderem aos filtros.|Les données apparaîtront lorsque des notifications réelles correspondent aux filtres.|I record appariranno quando le notifiche reali corrisponderanno ai filtri.")}</p></div> :
            <div className="fphm-list">{datos.items.map(i => (
              <article className="fphm-item" key={i.id}>
                <div>
                  <strong>{t(EVENTOS[i.event_type] || EVENTOS.NOTIFICATION_RECEIVED)}</strong>
                  <span className={"fphm-chip " + (i.outcome === "current_payment_suspended" ? "suspended" : i.category)}>{t(RESULTADOS[i.outcome] || RESULTADOS.review_required)}</span>
                  <span className="fphm-muted">{t(i.provider_verification_recorded ? "Verificación registrada|Verification recorded|Verificação registrada|Vérification enregistrée|Verifica registrata" : "Sin verificación registrada|No recorded verification|Sem verificação registrada|Sans vérification enregistrée|Senza verifica registrata")}</span>
                </div>
                <div>
                  <span className="fphm-muted">{t("Negocio y transacción|Business and transaction|Empresa e transação|Commerce et transaction|Azienda e transazione")}</span>
                  <strong>{i.business_name || t("Negocio no vinculado|Business not linked|Empresa não vinculada|Commerce non associé|Azienda non collegata")}</strong>
                  <span className="fphm-ref">{i.transaction_ref || "—"}</span>
                </div>
                <div>
                  <span className="fphm-muted">{t("Plan y vigencia registrados|Recorded plan and validity|Plano e vigência registrados|Formule et validité enregistrées|Piano e validità registrati")}</span>
                  <strong>{i.previous_plan && i.previous_plan !== i.resulting_plan ? plan(i.previous_plan) + " → " : ""}{plan(i.resulting_plan)}</strong>
                  {i.previous_status && i.resulting_status && <span>{estado(i.previous_status)}{i.previous_status !== i.resulting_status ? " → " + estado(i.resulting_status) : ""}</span>}
                  <span>{t("Vigencia anterior|Previous validity|Vigência anterior|Validité précédente|Validità precedente")}: {fecha(i.previous_period_end)}</span>
                  <span>{t("Vigencia registrada|Recorded validity|Vigência registrada|Validité enregistrée|Validità registrata")}: {fecha(i.resulting_period_end)}</span>
                </div>
                <div>
                  <span className="fphm-muted">{t("Estado verificado y fecha|Verified status and date|Estado verificado e data|Statut vérifié et date|Stato verificato e data")}</span>
                  {i.sale_status && <span>{t("Pago|Payment|Pagamento|Paiement|Pagamento")}: {estado(i.sale_status)}</span>}
                  {i.subscription_status && <span>{t("Suscripción|Subscription|Assinatura|Abonnement|Abbonamento")}: {estado(i.subscription_status)}</span>}
                  <span>{t("Recibido|Received|Recebido|Reçu|Ricevuto")}: {fecha(i.created_at)}</span>
                  {i.verified_at && <span>{t("Verificado|Verified|Verificado|Vérifié|Verificato")}: {fecha(i.verified_at)}</span>}
                  {i.claimed_at && <span>{t("Vinculado|Linked|Vinculado|Associé|Collegato")}: {fecha(i.claimed_at)}</span>}
                  <span className="fphm-muted">Bogotá (UTC−5)</span>
                </div>
              </article>
            ))}</div>
          }
          <div className="fphm-pages"><span>{datos.items.length ? numero(datos.offset+1) + "–" + numero(datos.offset+datos.items.length) + " / " + numero(datos.rows_total) : "0 / " + numero(datos.rows_total)}</span>
            <div><button type="button" className="fphm-btn" disabled={cargando || filtros.offset === 0} onClick={() => cambiar({ offset: Math.max(0, filtros.offset-datos.page_size) })}><ChevronLeft size={17}/>{t("Anterior|Previous|Anterior|Précédent|Precedente")}</button>
              <button type="button" className="fphm-btn" disabled={cargando || filtros.offset+datos.page_size >= datos.rows_total} onClick={() => cambiar({ offset: filtros.offset+datos.page_size })}>{t("Siguiente|Next|Próximo|Suivant|Successivo")}<ChevronRight size={17}/></button></div>
          </div>
        </>}
      </div>
      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
.fphm{display:grid;gap:15px;color:var(--texto);min-width:0;max-width:100%;overflow-wrap:anywhere}
.fphm,.fphm *{box-sizing:border-box}.fphm h2,.fphm h3,.fphm p{margin:0}
.fphm h2{font-size:18px;line-height:1.4}.fphm h3{font-size:16px}.fphm p,.fphm-muted{font-size:13px;line-height:1.5;color:var(--muted)}
.fphm-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}.fphm-title{display:flex;align-items:flex-start;gap:9px;flex:1;min-width:min(210px,100%)}.fphm-title>svg{color:var(--marca);flex-shrink:0}.fphm-title>div{display:grid;gap:5px}
.fphm-card{display:grid;gap:13px;background:var(--superficie);border:1px solid var(--linea);border-radius:14px;padding:15px;min-width:0;max-width:100%}
.fphm-notice{display:flex;align-items:flex-start;gap:10px;background:var(--superficie);border:1px solid var(--linea);border-left:3px solid #14B8A6;border-radius:10px;padding:12px;min-width:0}.fphm-notice>svg{color:var(--marca);flex-shrink:0}.fphm-notice>div{display:grid;gap:6px;min-width:0}
.fphm-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.fphm-stat{gap:6px;align-content:start}.fphm-stat svg{color:var(--marca)}.fphm-stat:last-child svg{color:#D6A127}.fphm-stat strong{font-size:26px;font-variant-numeric:tabular-nums}.fphm-stat span{font-size:12px;line-height:1.4;color:var(--muted)}
.fphm-btn{display:flex;align-items:center;justify-content:center;gap:7px;min-height:42px;padding:9px 12px;border:1px solid var(--linea);border-radius:9px;background:var(--superficie);color:var(--texto);font-size:13px;font-weight:650;cursor:pointer}.fphm-btn:disabled{opacity:.48;cursor:not-allowed}.fphm-btn:focus-visible,.fphm select:focus-visible{outline:2px solid #2563EB;outline-offset:2px}
.fphm-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.fphm .fphm-filters label{display:grid;gap:7px;min-width:0;font-size:13px}.fphm .fphm-filters select{width:100%;min-width:0;max-width:100%;border:1px solid var(--linea);border-radius:9px;background:var(--fondo);color:var(--texto);font:inherit;padding:10px 8px}
.fphm-list{display:grid;gap:8px;min-width:0}.fphm-item{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:12px;border:1px solid var(--linea);border-radius:10px;background:var(--fondo);font-size:13px;line-height:1.45;min-width:0}.fphm-item>div{display:grid;align-content:start;gap:6px;min-width:0}.fphm-item strong{font-size:14px}.fphm-ref{overflow-wrap:anywhere;font-size:12px;color:var(--muted)}
.fphm-chip{display:inline-block;justify-self:start;max-width:100%;font-size:12px;font-weight:650;line-height:1.4;border-radius:10px;padding:5px 8px;background:#CBD5E1;color:#334155}.fphm-chip.applied{background:#DCFCE7;color:#166534}.fphm-chip.recorded{background:#DBEAFE;color:#1D4ED8}.fphm-chip.initial{background:#CCFBF1;color:#115E59}.fphm-chip.review{background:#FEF3C7;color:#92400E}.fphm-chip.suspended{background:#FEE2E2;color:#991B1B}
.fphm-empty{display:grid;justify-items:center;gap:10px;padding:30px 12px;text-align:center;border:1px dashed var(--linea);border-radius:11px}.fphm-empty svg{color:var(--muted)}
.fphm-pages{display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap;color:var(--muted);font-size:13px}.fphm-pages>div{display:flex;gap:8px;flex-wrap:wrap}.fphm-error{padding:12px;border:1px solid #EF4444;border-radius:9px;font-size:13px}
@media(max-width:1150px){.fphm-item{grid-template-columns:repeat(2,minmax(0,1fr))}.fphm-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:650px){.fphm-card{padding:12px}.fphm-filters{grid-template-columns:minmax(0,1fr)}.fphm-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.fphm-top>.fphm-btn{flex:1}.fphm-item{grid-template-columns:minmax(0,1fr);gap:9px}.fphm-item>div:not(:first-child){border-top:1px solid var(--linea);padding-top:8px}.fphm-stat strong{font-size:23px}.fphm-pages>div{width:100%}.fphm-pages>div>.fphm-btn{flex:1}}
`;
