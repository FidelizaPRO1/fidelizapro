"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { History, RefreshCw, ShieldCheck, CircleAlert, CheckCircle2, Clock, CreditCard, ChevronLeft, ChevronRight, ReceiptText, Wallet, CalendarDays, Link2, LockKeyhole, Settings2, Copy } from "lucide-react";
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

type VistaHotmart = "resumen" | "planes" | "historial" | "seguridad";

type OfertaHotmart = {
  plan_code: "monthly" | "annual";
  product_id: string;
  offer_code: string;
  checkout_url: string;
  reference_amount_minor: number | null;
  reference_currency: "USD";
};

type PanelHotmart = {
  owner_id: string;
  provider: "hotmart";
  read_only: true;
  draft_url: string;
  publication_enabled: false;
  checkout_redirect_enabled: false;
  external_status_checked_now: false;
  activation_enabled: boolean;
  plans: OfertaHotmart[];
  metrics: {
    scope: "historical_local_records";
    verified_sales: number;
    linked_subscriptions: number;
    applied_renewals: number;
    verified_refunds: number;
  };
};

function ofertaValida(o: OfertaHotmart) {
  return Boolean(
    o &&
    (o.plan_code === "monthly" || o.plan_code === "annual") &&
    typeof o.product_id === "string" &&
    /^[0-9]+$/.test(o.product_id) &&
    typeof o.offer_code === "string" &&
    /^[A-Za-z0-9]+$/.test(o.offer_code) &&
    o.checkout_url === "https://pay.hotmart.com/T108551476W?off=" + o.offer_code &&
    o.reference_currency === "USD" &&
    (o.reference_amount_minor === null ||
      (Number.isSafeInteger(o.reference_amount_minor) && o.reference_amount_minor > 0))
  );
}

export default function HistorialHotmartMaestro({ idioma }: { idioma: Idioma }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [vista, setVista] = useState<VistaHotmart>("resumen");
  const [supabase] = useState(() => createMasterBrowserClient());
  const [datos, setDatos] = useState<PanelHotmart | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const secuencia = useRef(0);
  const cuenta = useRef("");
  const vistaActual = useRef<VistaHotmart>("resumen");

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true);
    setError(false);
    setDatos(null);
    try {
      const usuario = await supabase.auth.getUser();
      if (turno !== secuencia.current) return;
      if (
        usuario.error || !usuario.data.user ||
        (cuenta.current && cuenta.current !== usuario.data.user.id)
      ) throw new Error("Acceso no autorizado");

      cuenta.current = usuario.data.user.id;

      const respuesta = await supabase.rpc("fp_master_hotmart_dashboard_v1");
      if (turno !== secuencia.current) return;

      const d = respuesta.data as PanelHotmart | null;
      if (
        respuesta.error || !d ||
        d.owner_id !== cuenta.current ||
        d.provider !== "hotmart" ||
        d.read_only !== true ||
        d.publication_enabled !== false ||
        d.checkout_redirect_enabled !== false ||
        d.external_status_checked_now !== false ||
        d.draft_url !== "https://fidelizapro.vercel.app/?canal=hotmart" ||
        typeof d.activation_enabled !== "boolean" ||
        !Array.isArray(d.plans) || d.plans.length !== 2 ||
        !d.plans.every(ofertaValida) ||
        new Set(d.plans.map(p => p.plan_code)).size !== 2 ||
        !d.metrics || d.metrics.scope !== "historical_local_records" ||
        ![
          d.metrics.verified_sales,
          d.metrics.linked_subscriptions,
          d.metrics.applied_renewals,
          d.metrics.verified_refunds
        ].every(n => Number.isSafeInteger(n) && n >= 0)
      ) throw new Error("Configuracion Hotmart incompatible");

      const confirmacion = await supabase.auth.getUser();
      if (turno !== secuencia.current) return;
      if (confirmacion.error || confirmacion.data.user?.id !== d.owner_id) {
        throw new Error("Acceso no autorizado");
      }
      setDatos(d);
    } catch {
      if (turno === secuencia.current) {
        setDatos(null);
        setError(true);
      }
    } finally {
      if (turno === secuencia.current) setCargando(false);
    }
  }, [supabase]);

  useEffect(() => {
    void cargar();
    const refrescar = () => {
      // El historial conserva su propio ciclo de consulta y sus filtros.
      if (document.visibilityState === "visible" && vistaActual.current !== "historial") {
        void cargar();
      }
    };
    const timer = window.setInterval(refrescar, 60000);
    document.addEventListener("visibilitychange", refrescar);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_OUT" ||
        (cuenta.current && sesion?.user?.id && sesion.user.id !== cuenta.current)) {
        secuencia.current++;
        setDatos(null);
        setCargando(false);
        setError(true);
      }
    });
    return () => {
      secuencia.current++;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refrescar);
      subscription.unsubscribe();
    };
  }, [cargar, supabase]);

  const pestanas = [
    { id: "resumen", icono: CreditCard, titulo: "Resumen|Overview|Resumo|Résumé|Riepilogo" },
    { id: "planes", icono: Link2, titulo: "Planes y enlaces|Plans and links|Planos e links|Offres et liens|Piani e link" },
    { id: "historial", icono: History, titulo: "Historial|History|Histórico|Historique|Cronologia" },
    { id: "seguridad", icono: ShieldCheck, titulo: "Seguridad|Security|Segurança|Sécurité|Sicurezza" },
  ] as const;

  const indicadores = [
    { icono: Wallet, campo: "verified_sales", titulo: "Ventas verificadas|Verified sales|Vendas verificadas|Ventes vérifiées|Vendite verificate", detalle: "Compras iniciales y renovaciones registradas|Recorded first purchases and renewals|Compras iniciais e renovações registradas|Premiers achats et renouvellements enregistrés|Primi acquisti e rinnovi registrati" },
    { icono: CreditCard, campo: "linked_subscriptions", titulo: "Suscripciones|Subscriptions|Assinaturas|Abonnements|Abbonamenti", detalle: "Vinculadas en FidelizaPRO|Linked in FidelizaPRO|Vinculadas no FidelizaPRO|Associés dans FidelizaPRO|Collegati in FidelizaPRO" },
    { icono: CalendarDays, campo: "applied_renewals", titulo: "Renovaciones|Renewals|Renovações|Renouvellements|Rinnovi", detalle: "Renovaciones aplicadas|Applied renewals|Renovações aplicadas|Renouvellements appliqués|Rinnovi applicati" },
    { icono: ReceiptText, campo: "verified_refunds", titulo: "Reembolsos|Refunds|Reembolsos|Remboursements|Rimborsi", detalle: "Verificados y registrados|Verified and recorded|Verificados e registrados|Vérifiés et enregistrés|Verificati e registrati" },
  ] as const;

  const bloqueado = t("Deshabilitado|Disabled|Desativado|Désactivé|Disabilitato");
  const habilitado = t("Habilitado|Enabled|Ativado|Activé|Abilitato");
  const soloLectura = t("Solo lectura|Read only|Somente leitura|Lecture seule|Sola lettura");
  const conectado = t("Conectada|Connected|Conectada|Connectée|Collegata");

  function cambiarVista(nueva: VistaHotmart) {
    vistaActual.current = nueva;
    setVista(nueva);
    // Actualizar al regresar del historial, sin alterar sus operaciones.
    if (vista === "historial" && nueva !== "historial") void cargar();
  }

  function precio(o: OfertaHotmart) {
    if (o.reference_amount_minor === null) return "—";
    return new Intl.NumberFormat(LOCALES[idioma], {
      style: "currency", currency: o.reference_currency, currencyDisplay: "code",
    }).format(o.reference_amount_minor / 100);
  }

  return (
    <section className="fphdash">
      <header className="fphdash-header">
        <div className="fphdash-titulo">
          <CreditCard size={30} />
          <div>
            <h2>Hotmart</h2>
            <p>{t("Integración independiente de ventas|Independent sales integration|Integração independente de vendas|Intégration indépendante des ventes|Integrazione indipendente delle vendite")}</p>
          </div>
        </div>
        {vista !== "historial" && (
          <button type="button" className="fphdash-btn" disabled={cargando} onClick={() => void cargar()}>
            <RefreshCw size={17} />
            {t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}
          </button>
        )}
      </header>
      {cargando && <div className="fphdash-card" role="status">{t("Consultando configuración protegida...|Loading protected configuration...|Consultando configuração protegida...|Chargement de la configuration protégée...|Caricamento configurazione protetta...")}</div>}
      {!cargando && error && <div className="fphdash-error" role="alert">
        <CircleAlert size={22} />
        <div><strong>{t("Configuración no disponible|Configuration unavailable|Configuração indisponível|Configuration indisponible|Configurazione non disponibile")}</strong>
          <p>{t("Verifica el acceso administrativo y actualiza la consulta.|Verify administrative access and refresh.|Verifique o acesso administrativo e atualize.|Vérifiez l’accès administratif et actualisez.|Verifica l’accesso amministrativo e aggiorna.")}</p>
        </div>
        {vista === "historial" && <button type="button" className="fphdash-btn" onClick={() => void cargar()}><RefreshCw size={17}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button>}
      </div>}
      {!cargando && !error && datos && (
        <>
          <div className="fphdash-aviso">
            <ShieldCheck size={23} />
            <div>
              <strong>{t("Configuración interna protegida|Protected internal configuration|Configuração interna protegida|Configuration interne protégée|Configurazione interna protetta")}</strong>
              <p>{t("Consulta exclusiva de Hotmart. No ejecuta pagos ni verifica el estado externo en tiempo real.|Hotmart-only view. It does not process payments or verify external status in real time.|Consulta exclusiva da Hotmart. Não processa pagamentos nem verifica o estado externo em tempo real.|Consultation réservée à Hotmart. Aucun paiement ni contrôle externe en temps réel.|Consultazione esclusiva Hotmart. Non elabora pagamenti né verifica lo stato esterno in tempo reale.")}</p>
            </div>
          </div>
          <nav className="fphdash-menu">
            {pestanas.map(item => {
              const Icono = item.icono;
              return <button key={item.id} type="button" aria-pressed={vista === item.id} className={vista === item.id ? "activo" : ""} onClick={() => cambiarVista(item.id)}><Icono size={18}/>{t(item.titulo)}</button>;
            })}
          </nav>

          {vista === "resumen" && (
            <>
              <div className="fphdash-indicadores">
                {indicadores.map(indicador => {
                  const Icono = indicador.icono;
                  return <article className="fphdash-card fphdash-indicador" key={indicador.campo}>
                    <Icono size={25}/>
                    <strong>{new Intl.NumberFormat(LOCALES[idioma]).format(datos.metrics[indicador.campo])}</strong>
                    <span>{t(indicador.titulo)}</span>
                    <small>{t(indicador.detalle)}</small>
                  </article>;
                })}
              </div>
              <p>{t("Totales históricos internos. No representan ingresos netos, suscripciones activas actuales ni ventas de toda la cuenta Hotmart.|Internal historical totals. They do not represent net revenue, currently active subscriptions, or all Hotmart account sales.|Totais históricos internos. Não representam receitas líquidas, assinaturas ativas atuais nem todas as vendas Hotmart.|Totaux historiques internes. Ils ne représentent ni les revenus nets, ni les abonnements actifs actuels, ni toutes les ventes Hotmart.|Totali storici interni. Non rappresentano ricavi netti, abbonamenti attivi attuali o tutte le vendite Hotmart.")}</p>
              <article className="fphdash-card">
                <h3>{t("Estado de la integración|Integration status|Estado da integração|État de l’intégration|Stato dell’integrazione")}</h3>
                <div className="fphdash-fila">{t("Configuración interna|Internal configuration|Configuração interna|Configuration interne|Configurazione interna")}<span className="fphdash-listo">{conectado}</span></div>
                <div className="fphdash-fila">{t("Planes preparados|Prepared plans|Planos preparados|Offres préparées|Piani predisposti")}<strong>{datos.plans.length}</strong></div>
                <div className="fphdash-fila">{t("Estado externo actual|Current external status|Estado externo atual|État externe actuel|Stato esterno attuale")}<span className="fphdash-pendiente">{t("No consultado en esta vista|Not checked in this view|Não consultado nesta tela|Non vérifié dans cette vue|Non verificato in questa vista")}</span></div>
                <div className="fphdash-fila">{t("Publicación comercial|Commercial publication|Publicação comercial|Publication commerciale|Pubblicazione commerciale")}<span className="fphdash-bloqueado">{bloqueado}</span></div>
                <div className="fphdash-fila">{t("Activación de membresías|Membership activation|Ativação de assinaturas|Activation des abonnements|Attivazione abbonamenti")}<span className={datos.activation_enabled ? "fphdash-listo" : "fphdash-bloqueado"}>{datos.activation_enabled ? habilitado : bloqueado}</span></div>
              </article>
            </>
          )}

          {vista === "planes" && (
            <>
              <article className="fphdash-card">
                <div className="fphdash-titulo"><Link2 size={24}/><div><h3>{t("Canal comercial Hotmart|Hotmart sales channel|Canal comercial Hotmart|Canal commercial Hotmart|Canale commerciale Hotmart")}</h3><p>{t("Enlace en borrador: no compartir.|Draft link: do not share.|Link em rascunho: não compartilhar.|Lien en brouillon : ne pas partager.|Link in bozza: non condividere.")}</p></div></div>
                <label>{t("Enlace comercial previsto|Planned sales link|Link comercial previsto|Lien commercial prévu|Link commerciale previsto")}<input type="text" readOnly value={datos.draft_url} spellCheck={false}/></label>
                <div className="fphdash-fila">{t("Publicación de enlaces|Link publication|Publicação de links|Publication des liens|Pubblicazione dei link")}<span className="fphdash-bloqueado">{bloqueado}</span></div>
              </article>
              <div className="fphdash-planes">
                {datos.plans.map(plan => (
                  <article className="fphdash-card" key={plan.plan_code}>
                    <div className="fphdash-titulo"><CreditCard size={23}/><h3>{plan.plan_code === "monthly" ? t("Plan mensual|Monthly plan|Plano mensal|Offre mensuelle|Piano mensile") : t("Plan anual|Annual plan|Plano anual|Offre annuelle|Piano annuale")}</h3></div>
                    <span className="fphdash-listo">{t("Oferta registrada|Offer recorded|Oferta registrada|Offre enregistrée|Offerta registrata")}</span>
                    <label>{t("Precio de referencia interno|Internal reference price|Preço de referência interno|Prix de référence interne|Prezzo di riferimento interno")}<input readOnly value={precio(plan)}/></label>
                    <label>{t("Moneda|Currency|Moeda|Devise|Valuta")}<input readOnly value={plan.reference_currency}/></label>
                    <label>{t("Código de producto|Product code|Código do produto|Code produit|Codice prodotto")}<input readOnly value={plan.product_id}/></label>
                    <label>{t("Código de oferta|Offer code|Código da oferta|Code de l’offre|Codice offerta")}<input readOnly value={plan.offer_code}/></label>
                    <CopiarEnlacePago plan={plan} idioma={idioma} key={plan.checkout_url} />
                    <p>{t("El precio de referencia no sustituye el precio del checkout. Copiar no activa las ventas; comparte solo cuando Hotmart y FidelizaPRO estén habilitados para vender.|The reference price does not replace the checkout price. Copying does not enable sales; share only when Hotmart and FidelizaPRO are enabled for sales.|O preço de referência não substitui o preço do checkout. Copiar não ativa vendas; compartilhe somente quando Hotmart e FidelizaPRO estiverem habilitados para vender.|Le prix de référence ne remplace pas le prix du paiement. Copier n’active pas les ventes ; partager uniquement lorsque Hotmart et FidelizaPRO sont autorisés à vendre.|Il prezzo di riferimento non sostituisce il prezzo del checkout. Copiare non attiva le vendite; condividere solo quando Hotmart e FidelizaPRO sono abilitati alle vendite.")}</p>
                  </article>
                ))}
              </div>
            </>
          )}

          {vista === "historial" && <HistorialHotmartDetallado idioma={idioma} ownerId={datos.owner_id} />}

          {vista === "seguridad" && (
            <article className="fphdash-card">
              <div className="fphdash-titulo"><ShieldCheck size={25}/><h3>{t("Seguridad y autorización|Security and authorization|Segurança e autorização|Sécurité et autorisation|Sicurezza e autorizzazione")}</h3></div>
              {[
                ["Consulta protegida|Protected query|Consulta protegida|Consultation protégée|Consultazione protetta", soloLectura, "fphdash-listo"],
                ["Autenticación administrativa|Administrative authentication|Autenticação administrativa|Authentification administrative|Autenticazione amministrativa", "AAL2", "fphdash-listo"],
                ["Proveedor de los registros|Record provider|Provedor dos registros|Fournisseur des enregistrements|Fornitore delle registrazioni", "Hotmart", "fphdash-listo"],
                ["Publicación de enlaces|Link publication|Publicação de links|Publication des liens|Pubblicazione dei link", bloqueado, "fphdash-bloqueado"],
                ["Redirección a pagos|Checkout redirection|Redirecionamento para pagamentos|Redirection vers le paiement|Reindirizzamento ai pagamenti", bloqueado, "fphdash-bloqueado"],
                ["Activación de membresías|Membership activation|Ativação de assinaturas|Activation des abonnements|Attivazione abbonamenti", datos.activation_enabled ? habilitado : bloqueado, datos.activation_enabled ? "fphdash-listo" : "fphdash-bloqueado"],
              ].map(([label, valor, clase]) => <div className="fphdash-fila" key={label}><span>{t(label)}</span><span className={clase}>{valor}</span></div>)}
              <div className="fphdash-aviso"><LockKeyhole size={23}/><div>
                <strong>{t("Acceso administrativo de solo lectura|Read-only administrative access|Acesso administrativo somente leitura|Accès administratif en lecture seule|Accesso amministrativo in sola lettura")}</strong>
                <p>{t("Esta interfaz no muestra credenciales, no modifica pagos y no concede membresías. Las notificaciones sin verificación no acreditan una compra.|This interface does not show credentials, change payments, or grant memberships. Unverified notifications do not prove a purchase.|Esta interface não mostra credenciais, altera pagamentos nem concede assinaturas. Notificações não verificadas não comprovam uma compra.|Cette interface n’affiche pas les identifiants, ne modifie pas les paiements et n’accorde pas d’abonnements. Une notification non vérifiée ne prouve pas un achat.|Questa interfaccia non mostra credenziali, non modifica pagamenti né concede abbonamenti. Le notifiche non verificate non provano un acquisto.")}</p>
              </div></div>
            </article>
          )}
        </>
      )}
      <footer className="fphdash-footer"><Settings2 size={17}/>{t("FidelizaPRO · Configuración interna de proveedores|FidelizaPRO · Internal provider configuration|FidelizaPRO · Configuração interna de provedores|FidelizaPRO · Configuration interne des fournisseurs|FidelizaPRO · Configurazione interna dei fornitori")}</footer>
      <style>{HOTMART_DASH_CSS}</style>
    </section>
  );
}

function CopiarEnlacePago({ plan, idioma }: { plan: OfertaHotmart; idioma: Idioma }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const inputRef = useRef<HTMLInputElement>(null);
  const ocupado = useRef(false);
  const [estado, setEstado] = useState<"listo" | "copiando" | "copiado" | "manual">("listo");

  async function copiar() {
    if (ocupado.current || !ofertaValida(plan)) return;
    ocupado.current = true;
    setEstado("copiando");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(plan.checkout_url);
      setEstado("copiado");
    } catch {
      inputRef.current?.focus();
      inputRef.current?.select();
      setEstado("manual");
    } finally {
      ocupado.current = false;
    }
  }

  const etiqueta = plan.plan_code === "monthly"
    ? t("Copiar enlace mensual|Copy monthly link|Copiar link mensal|Copier le lien mensuel|Copia link mensile")
    : t("Copiar enlace anual|Copy annual link|Copiar link anual|Copier le lien annuel|Copia link annuale");
  return (
    <div className="fphdash-copiar">
      <label>
        {t("Enlace de pago registrado|Recorded payment link|Link de pagamento registrado|Lien de paiement enregistré|Link di pagamento registrato")}
        <input ref={inputRef} type="text" readOnly value={plan.checkout_url} spellCheck={false}/>
      </label>
      <button type="button" className="fphdash-btn fphdash-btn-copiar" disabled={estado === "copiando" || !ofertaValida(plan)} onClick={() => void copiar()}>
        {estado === "copiado" ? <CheckCircle2 size={17}/> : <Copy size={17}/>}
        {etiqueta}
      </button>
      <div role="status" aria-live="polite" className="fphdash-copiar-estado">
        {estado === "copiado" && <span>{t("Enlace copiado|Link copied|Link copiado|Lien copié|Link copiato")}</span>}
        {estado === "manual" && <span>{t("No se pudo copiar automáticamente. Copia el enlace seleccionado manualmente.|Automatic copy failed. Copy the selected link manually.|Não foi possível copiar automaticamente. Copie o link selecionado manualmente.|La copie automatique a échoué. Copiez le lien sélectionné manuellement.|Copia automatica non riuscita. Copia manualmente il link selezionato.")}</span>}
      </div>
    </div>
  );
}

function HistorialHotmartDetallado({ idioma, ownerId }: { idioma: Idioma; ownerId: string }) {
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
      if (turno !== secuencia.current) return;
      if (u.error || !u.data.user || u.data.user.id !== ownerId ||
        (cuenta.current && cuenta.current !== u.data.user.id)) throw new Error("denegado");
      cuenta.current = u.data.user.id;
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
  }, [supabase, filtros, ownerId]);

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

const HOTMART_DASH_CSS = `
.fphdash{
  display:grid;
  gap:16px;
  color:var(--texto,#F8FAFC);
  min-width:0;
  max-width:100%;
}

.fphdash,.fphdash *{
  box-sizing:border-box;
}

.fphdash h2,.fphdash h3,.fphdash p{
  margin:0;
}

.fphdash h2{
  font-size:22px;
}

.fphdash h3{
  font-size:17px;
  line-height:1.4;
}

.fphdash p{
  font-size:13px;
  line-height:1.6;
  color:var(--muted,#94A3B8);
}

.fphdash-header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:12px;
}

.fphdash-titulo{
  display:flex;
  align-items:flex-start;
  gap:10px;
  min-width:0;
}

.fphdash-titulo svg,
.fphdash-indicador svg,
.fphdash-footer svg{
  color:var(--marca,#14B8A6);
  flex-shrink:0;
}

.fphdash-titulo>div{
  display:grid;
  gap:4px;
}

.fphdash-card{
  display:grid;
  gap:14px;
  padding:16px;
  background:var(--superficie,#1D2939);
  border:1px solid var(--linea,#334155);
  border-radius:14px;
  min-width:0;
  max-width:100%;
}

.fphdash-aviso{
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:13px;
  background:var(--superficie,#1D2939);
  border:1px solid var(--linea,#334155);
  border-left:3px solid #14B8A6;
  border-radius:10px;
}

.fphdash-aviso svg{
  color:var(--marca,#14B8A6);
  flex-shrink:0;
}

.fphdash-aviso>div{
  display:grid;
  gap:6px;
  min-width:0;
}

.fphdash-error{
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:14px;
  border:1px solid #EF4444;
  border-radius:10px;
  background:var(--superficie,#1D2939);
}

.fphdash-error svg{
  flex-shrink:0;
  color:#EF4444;
}

.fphdash-menu{
  display:flex;
  flex-wrap:wrap;
  gap:8px;
}

.fphdash-menu button,
.fphdash-btn{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  background:var(--superficie,#1D2939);
  border:1px solid var(--linea,#334155);
  border-radius:9px;
  color:var(--texto,#F8FAFC);
  font:inherit;
  font-size:13px;
  font-weight:600;
  min-height:44px;
  padding:10px 12px;
  cursor:pointer;
}

.fphdash-menu button.activo{
  background:#2563EB;
  border-color:#2563EB;
  color:white;
}

.fphdash-btn:disabled{
  opacity:.5;
  cursor:not-allowed;
}

.fphdash-menu button:focus-visible,
.fphdash-btn:focus-visible{
  outline:2px solid #14B8A6;
  outline-offset:3px;
}

.fphdash-indicadores{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:12px;
}

.fphdash-indicador{
  align-content:start;
  gap:8px;
}

.fphdash-indicador strong{
  font-size:30px;
}

.fphdash-indicador span{
  font-size:13px;
  font-weight:600;
}

.fphdash-indicador small{
  font-size:12px;
  color:var(--muted,#94A3B8);
}

.fphdash-fila{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:10px;
  padding:11px 0;
  border-bottom:1px solid var(--linea,#334155);
  font-size:13px;
}

.fphdash-fila:last-child{
  border-bottom:0;
}

.fphdash-pendiente,
.fphdash-listo,
.fphdash-bloqueado{
  display:inline-flex;
  width:fit-content;
  max-width:100%;
  padding:6px 10px;
  border-radius:8px;
  font-size:12px;
  font-weight:650;
  line-height:1.4;
}

.fphdash-pendiente{
  background:#FEF3C7;
  color:#92400E;
}

.fphdash-listo{
  background:#DCFCE7;
  color:#166534;
}

.fphdash-bloqueado{
  background:#E2E8F0;
  color:#475569;
}

.fphdash-planes{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:14px;
}

.fphdash label{
  display:grid;
  gap:7px;
  min-width:0;
  font-size:13px;
  font-weight:600;
}

.fphdash input{
  width:100%;
  min-width:0;
  border:1px solid var(--linea,#334155);
  border-radius:9px;
  padding:11px;
  background:var(--fondo,#111827);
  color:var(--texto,#F8FAFC);
  font:inherit;
}

.fphdash input:disabled{
  opacity:.62;
  cursor:not-allowed;
}

.fphdash-tabla-contenedor{
  max-width:100%;
  overflow-x:auto;
}

.fphdash table{
  width:100%;
  min-width:550px;
  border-collapse:collapse;
}

.fphdash th{
  text-align:left;
  padding:12px 8px;
  border-bottom:1px solid var(--linea,#334155);
  font-size:12px;
  color:var(--muted,#94A3B8);
}

.fphdash td{
  padding:12px;
}

.fphdash-canal{
  align-content:start;
}

.fphdash-canal input[readonly]{
  font-size:12px;
}

.fphdash-filtros{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:10px;
}

.fphdash td{
  border-bottom:1px solid var(--linea,#334155);
}

.fphdash-id{
  font-size:12px;
  overflow-wrap:anywhere;
  max-width:250px;
}

.fphdash-vacio{
  display:grid;
  justify-items:center;
  text-align:center;
  gap:10px;
  padding:30px 12px;
}

.fphdash-vacio svg{
  color:var(--muted,#94A3B8);
}

.fphdash-footer{
  display:flex;
  align-items:center;
  gap:7px;
  font-size:12px;
  color:var(--muted,#94A3B8);
}

@media(max-width:1100px){
  .fphdash-indicadores{
    grid-template-columns:repeat(2,minmax(0,1fr));
  }
}

@media(max-width:650px){
  .fphdash-planes{
    grid-template-columns:minmax(0,1fr);
  }

  .fphdash-card{
    padding:12px;
  }

  .fphdash-menu button{
    flex:1 1 45%;
  }

  .fphdash-indicador strong{
    font-size:25px;
  }

  .fphdash-btn{
    flex:1;
  }
}

.fphdash input[readonly]{font-size:13px;}
.fphdash-copiar{display:grid;gap:8px;min-width:0;}
.fphdash-btn-copiar{background:#2563EB;border-color:#2563EB;color:#FFFFFF;width:100%;}
.fphdash-btn-copiar:hover:not(:disabled){background:#1D4ED8;border-color:#1D4ED8;}
.fphdash-copiar-estado{font-size:13px;line-height:1.5;color:var(--texto,#F8FAFC);}
.fphdash-copiar-estado:empty{display:none;}

`;
