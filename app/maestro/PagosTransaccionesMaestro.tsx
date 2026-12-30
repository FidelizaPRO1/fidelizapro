"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CreditCard, ReceiptText, CircleAlert, Link2Off, RefreshCw, LockKeyhole, ChevronLeft, ChevronRight, Wallet, ShieldCheck, CheckCircle2, History } from "lucide-react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Proveedor = "all" | "hotmart" | "99tribu" | "unknown";
type Vista = "transactions" | "events";
type Categoria = "all" | "approval" | "pending" | "reversal" | "other";
type Filtros = { provider: Proveedor; days: 7|30|90; mode: Vista; category: Categoria; offset: number };
type Item = {
  id: string; created_at: string; provider: Exclude<Proveedor,"all">; event_type: string;
  transaction_ref: string|null; offer_amount: number|string|null; currency: string|null;
  category: Exclude<Categoria,"all">; event_count: number; business_name: string|null;
  verification_outcome:string;verification_category:"applied"|"recorded"|"initial"|"review"|"not_available";
  provider_verification_recorded:boolean;verified_membership_link:boolean;
  verified_at:string|null;resulting_plan:string|null;resulting_period_end:string|null;
};
type Datos = {
  owner_id:string;mode:Vista;provider:Proveedor;days:number;event_total:number;
  transaction_total:number;review_total:number;unlinked_total:number;rows_total:number;
  window_truncated:boolean;page_size:number;offset:number;reconciliation_enabled:false;
  history_connected:true;read_only:true;verified_event_total:number;applied_event_total:number;items:Item[];
};
const INICIAL: Filtros = {provider:"all",days:30,mode:"transactions",category:"all",offset:0};

const EVENTOS: Record<string,string> = {
  PURCHASE_APPROVED:"Aprobación notificada|Approval notified|Aprovação notificada|Approbation notifiée|Approvazione notificata",
  PURCHASE_COMPLETE:"Compra completada notificada|Completion notified|Compra concluída notificada|Achat terminé notifié|Acquisto completato notificato",
  PURCHASE_BILLET_PRINTED:"Comprobante de pago emitido|Payment slip issued|Boleto emitido|Bon de paiement émis|Bollettino emesso",
  PURCHASE_DELAYED:"Pago atrasado notificado|Payment delay notified|Pagamento atrasado notificado|Retard de paiement notifié|Ritardo di pagamento notificato",
  PURCHASE_CANCELED:"Cancelación notificada|Cancellation notified|Cancelamento notificado|Annulation notifiée|Annullamento notificato",
  PURCHASE_EXPIRED:"Vencimiento notificado|Expiry notified|Expiração notificada|Expiration notifiée|Scadenza notificata",
  PURCHASE_REFUNDED:"Reembolso notificado|Refund notified|Reembolso notificado|Remboursement notifié|Rimborso notificato",
  PURCHASE_CHARGEBACK:"Contracargo notificado|Chargeback notified|Chargeback notificado|Rétrofacturation notifiée|Chargeback notificato",
  PURCHASE_PROTEST:"Objeción notificada|Dispute notified|Contestação notificada|Contestation notifiée|Contestazione notificata",
  SUBSCRIPTION_CANCELLATION:"Cancelación de suscripción notificada|Subscription cancellation notified|Cancelamento de assinatura notificado|Annulation de l’abonnement signalée|Annullamento abbonamento notificato",
  SWITCH_PLAN:"Cambio de plan notificado|Plan change notified|Mudança de plano notificada|Changement de formule signalé|Cambio piano notificato",
  UPDATE_SUBSCRIPTION_CHARGE_DATE:"Cambio de fecha de cobro|Billing date change|Mudança de data de cobrança|Changement de date de facturation|Cambio data di addebito",
  NOTIFICATION_RECEIVED:"Notificación recibida|Notification received|Notificação recebida|Notification reçue|Notifica ricevuta",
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
  not_available: "Verificación no disponible|Verification unavailable|Verificação indisponível|Vérification indisponible|Verifica non disponibile",
  review_required: "Revisión requerida|Review required|Revisão necessária|Vérification nécessaire|Verifica necessaria",
};

export default function PagosTransaccionesMaestro({ idioma, abrirHistorial }: { idioma:Idioma; abrirHistorial?:()=>void }) {
  const t = (s:string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [supabase] = useState(()=>createMasterBrowserClient());
  const [filtros,setFiltros] = useState<Filtros>(INICIAL);
  const [datos,setDatos] = useState<Datos|null>(null);
  const [cargando,setCargando] = useState(true);
  const [error,setError] = useState(false);
  const secuencia = useRef(0);
  const cuenta = useRef("");

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true);
    try {
      const u = await supabase.auth.getUser();
      if (u.error||!u.data.user||(cuenta.current&&cuenta.current!==u.data.user.id)) throw new Error("denegado");
      const r=await supabase.rpc("fp_master_payments_overview_v1",{
        p_provider:filtros.provider,p_days:filtros.days,p_mode:filtros.mode,
        p_category:filtros.category,p_offset:filtros.offset
      });
      if (turno!==secuencia.current) return;
      const d=r.data as Datos|null;
      if(r.error||!d||d.owner_id!==u.data.user.id||d.mode!==filtros.mode||
        d.provider!==filtros.provider||d.days!==filtros.days||d.offset!==filtros.offset||
        d.reconciliation_enabled!==false||d.history_connected!==true||d.read_only!==true||
        !Array.isArray(d.items)||!Number.isFinite(d.verified_event_total)||!Number.isFinite(d.applied_event_total)) throw new Error("consulta");
      cuenta.current=u.data.user.id;setDatos(d);setError(false);
    } catch {
      if(turno===secuencia.current){setDatos(null);setError(true);}
    } finally {if(turno===secuencia.current)setCargando(false);}
  },[supabase,filtros]);

  useEffect(()=>{
    void cargar();
    const refrescar=()=>{if(document.visibilityState==="visible")void cargar();};
    const timer=window.setInterval(refrescar,60000);
    document.addEventListener("visibilitychange",refrescar);
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      if(event==="SIGNED_OUT"||(session?.user?.id&&cuenta.current&&session.user.id!==cuenta.current)){
        secuencia.current++;setDatos(null);setError(true);setCargando(false);
      }
    });
    return ()=>{secuencia.current++;window.clearInterval(timer);document.removeEventListener("visibilitychange",refrescar);subscription.unsubscribe();};
  },[cargar,supabase]);

  function cambiar(nuevo:Partial<Filtros>) {
    secuencia.current++;setDatos(null);setError(false);setFiltros(f=>({...f,offset:0,...nuevo}));
  }
  function proveedor(p:Proveedor) {
    return p==="hotmart"?"Hotmart":p==="99tribu"?"99 Tribu":p==="all"?t("Todas|All|Todas|Toutes|Tutte"):t("Sin identificar|Unidentified|Não identificado|Non identifié|Non identificato");
  }
  function dinero(n:Item["offer_amount"],m:string|null) {
    if(n===null||!m||!/^[A-Z]{3}$/.test(m)||!Number.isFinite(Number(n)))return "—";
    try{return new Intl.NumberFormat(["es-CO","en-US","pt-BR","fr-FR","it-IT"][idioma],{style:"currency",currency:m,currencyDisplay:"code"}).format(Number(n));}
    catch{return String(n)+" "+m;}
  }
  function fecha(s:string|null) {
    if(!s)return "—";
    try{return new Intl.DateTimeFormat(["es-CO","en-US","pt-BR","fr-FR","it-IT"][idioma],{dateStyle:"medium",timeStyle:"short",timeZone:"America/Bogota"}).format(new Date(s));}
    catch{return "—";}
  }
  function numero(n:number) {return new Intl.NumberFormat(["es-CO","en-US","pt-BR","fr-FR","it-IT"][idioma]).format(n);}
  function plan(p:string|null){
    return p==="monthly"?t("Mensual|Monthly|Mensal|Mensuel|Mensile"):
      p==="annual"?t("Anual|Annual|Anual|Annuel|Annuale"):"—";
  }

  return <div className="fppay">
    <div className="fppay-top"><div><h2>{t("Registro central de ventas|Central sales register|Registro central de vendas|Registre central des ventes|Registro centrale vendite")}</h2>
      <p>{t("Consulta protegida de las notificaciones recibidas y sus referencias de transacción.|Protected view of received notifications and transaction references.|Consulta protegida das notificações recebidas e referências de transação.|Consultation protégée des notifications reçues et références de transaction.|Consultazione protetta delle notifiche e riferimenti di transazione.")}</p></div>
      <div className="fppay-actions">
        {abrirHistorial&&<button className="fppay-btn" type="button" onClick={abrirHistorial}><History size={17}/>{t("Historial Hotmart|Hotmart history|Histórico Hotmart|Historique Hotmart|Cronologia Hotmart")}</button>}
        <button className="fppay-btn" type="button" disabled={cargando} onClick={()=>void cargar()}><RefreshCw size={17}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button>
      </div>
    </div>
    <div className="fppay-notice"><LockKeyhole size={22}/><div><strong>{t("Conciliación informativa · Solo lectura|Informational reconciliation · Read only|Conciliação informativa · Somente leitura|Rapprochement informatif · Lecture seule|Riconciliazione informativa · Sola lettura")}</strong><p>{t("Las pruebas se excluyen. Cada resultado corresponde al mismo evento del historial; no certifica abonos bancarios ni ingresos netos.|Tests are excluded. Each result refers to the same history event; it does not certify bank settlement or net income.|Testes são excluídos. Cada resultado corresponde ao mesmo evento do histórico; não certifica repasses bancários ou receitas líquidas.|Les tests sont exclus. Chaque résultat correspond au même événement de l’historique ; il ne certifie ni versement bancaire ni revenu net.|I test sono esclusi. Ogni esito corrisponde allo stesso evento della cronologia; non certifica accrediti bancari o ricavi netti.")}</p></div></div>
    {datos&&<div className="fppay-stats">
      {[
        {icon:ReceiptText,n:datos.event_total,label:t("Eventos recibidos|Events received|Eventos recebidos|Événements reçus|Eventi ricevuti")},
        {icon:CreditCard,n:datos.transaction_total,label:t("Referencias únicas|Unique references|Referências únicas|Références uniques|Riferimenti unici")},
        {icon:ShieldCheck,n:datos.verified_event_total,label:t("Eventos con verificación|Events with verification|Eventos com verificação|Événements vérifiés|Eventi con verifica")},
        {icon:CheckCircle2,n:datos.applied_event_total,label:t("Cambios de membresía aplicados|Membership changes applied|Alterações de assinatura aplicadas|Modifications d’abonnement appliquées|Modifiche abbonamento applicate")},
        {icon:CircleAlert,n:datos.review_total,label:t("Eventos por revisar|Events to review|Eventos a revisar|Événements à examiner|Eventi da verificare")},
        {icon:Link2Off,n:datos.unlinked_total,label:t("Eventos sin negocio vinculado|Events without linked business|Eventos sem empresa vinculada|Événements sans commerce associé|Eventi senza azienda collegata")}
      ].map(x=><div className="fppay-card fppay-stat" key={x.label}><x.icon size={21}/><strong>{numero(x.n)}</strong><span>{x.label}</span></div>)}
    </div>}
    <div className="fppay-card">
      <div className="fppay-tabs" role="group" aria-label={t("Vista|View|Vista|Vue|Vista")}>
        <button type="button" className={"fppay-btn "+(filtros.mode==="transactions"?"selected":"")} aria-pressed={filtros.mode==="transactions"} onClick={()=>cambiar({mode:"transactions"})}><CreditCard size={17}/>{t("Transacciones|Transactions|Transações|Transactions|Transazioni")}</button>
        <button type="button" className={"fppay-btn "+(filtros.mode==="events"?"selected":"")} aria-pressed={filtros.mode==="events"} onClick={()=>cambiar({mode:"events"})}><ReceiptText size={17}/>{t("Notificaciones|Notifications|Notificações|Notifications|Notifiche")}</button>
      </div>
      <div className="fppay-filters">
        <label>{t("Plataforma|Platform|Plataforma|Plateforme|Piattaforma")}<select value={filtros.provider} onChange={e=>cambiar({provider:e.target.value as Proveedor})}>
          {(["all","hotmart","99tribu","unknown"] as Proveedor[]).map(p=><option value={p} key={p}>{proveedor(p)}</option>)}
        </select></label>
        <label>{t("Período|Period|Período|Période|Periodo")}<select value={filtros.days} onChange={e=>cambiar({days:Number(e.target.value) as Filtros["days"]})}>
          {[7,30,90].map(n=><option key={n} value={n}>{n} {t("días|days|dias|jours|giorni")}</option>)}
        </select></label>
        <label>{t("Tipo de evento|Event type|Tipo de evento|Type d'événement|Tipo evento")}<select value={filtros.category} onChange={e=>cambiar({category:e.target.value as Categoria})}>
          <option value="all">{t("Todos|All|Todos|Tous|Tutti")}</option>
          <option value="approval">{t("Aprobación notificada|Approval notified|Aprovação notificada|Approbation notifiée|Approvazione notificata")}</option>
          <option value="pending">{t("Pendientes informados|Pending reported|Pendentes informados|En attente signalés|In attesa segnalati")}</option>
          <option value="reversal">{t("Cancelación, reembolso y revisión|Cancellation, refund and review|Cancelamento, reembolso e revisão|Annulation, remboursement et révision|Annullamento, rimborso e revisione")}</option>
          <option value="other">{t("Otros eventos|Other events|Outros eventos|Autres événements|Altri eventi")}</option>
        </select></label>
      </div>
      <p>{filtros.mode==="transactions"?t("Una fila por plataforma y referencia de transacción identificada. Se muestra el último evento recibido dentro del período, no el estado bancario final.|One row per platform and identified transaction reference. Displays the last received event in the period, not the final banking status.|Uma linha por plataforma e referência identificada. Mostra o último evento recebido no período, não o estado bancário final.|Une ligne par plateforme et référence identifiée. Affiche le dernier événement reçu sur la période, pas le statut bancaire final.|Una riga per piattaforma e riferimento identificato. Mostra l'ultimo evento ricevuto nel periodo, non lo stato bancario finale."):t("Cada notificación recibida, incluyendo eventos sin referencia de transacción.|Every received notification, including events without a transaction reference.|Cada notificação recebida, incluindo eventos sem referência.|Chaque notification reçue, y compris sans référence.|Ogni notifica ricevuta, inclusi eventi senza riferimento.")}</p>
      {cargando&&<p role="status">{t("Consultando registros...|Loading records...|Consultando registros...|Chargement des registres...|Caricamento registri...")}</p>}
      {error&&<div className="fppay-error" role="alert">{t("No se pudo consultar el registro. Verifica tu sesión y vuelve a actualizar.|Unable to read records. Verify your session and refresh.|Não foi possível consultar. Verifique a sessão e atualize.|Consultation impossible. Vérifiez votre session.|Consultazione impossibile. Verifica la sessione.")}</div>}
      {datos&&<>
        {datos.window_truncated&&<div className="fppay-notice"><CircleAlert size={19}/><p>{t("Vista limitada a los 5.000 eventos más recientes del período y plataforma. Reduce los filtros para consultar un intervalo más pequeño.|Limited to the latest 5,000 events for the period and platform. Narrow filters to view a smaller range.|Limitado aos 5.000 eventos mais recentes. Reduza o período ou plataforma.|Limité aux 5 000 derniers événements. Réduisez la période ou plateforme.|Limitato agli ultimi 5.000 eventi. Restringi periodo o piattaforma.")}</p></div>}
        {datos.items.length===0?<div className="fppay-empty"><Wallet size={32}/><h3>{t("Sin registros en esta vista|No records in this view|Sem registros nesta vista|Aucun registre dans cette vue|Nessun registro in questa vista")}</h3><p>{t("No se generan ventas de ejemplo. Los registros aparecerán cuando existan notificaciones que coincidan con los filtros.|No sample sales are created. Records will appear when notifications match the filters.|Nenhuma venda de exemplo é criada. Registros aparecerão quando as notificações corresponderem aos filtros.|Aucune vente fictive. Les registres apparaîtront lorsque les notifications correspondent aux filtres.|Nessuna vendita di esempio. I registri appariranno quando le notifiche corrispondono ai filtri.")}</p>
          {filtros.mode==="transactions"&&datos.event_total>0&&<button type="button" className="fppay-btn" onClick={()=>cambiar({mode:"events",category:"all"})}>{t("Ver notificaciones recibidas|View received notifications|Ver notificações recebidas|Voir les notifications reçues|Vedi notifiche ricevute")}</button>}
        </div>:<div className="fppay-list">
          {datos.items.map(i=><article className="fppay-item" key={i.id}>
            <div className="fppay-item-main"><div className="fppay-provider"><CreditCard size={19}/><strong>{proveedor(i.provider)}</strong></div><strong className="fppay-ref">{i.transaction_ref||t("Sin referencia de transacción|No transaction reference|Sem referência de transação|Sans référence de transaction|Senza riferimento di transazione")}</strong><span className="fppay-small">{i.business_name||t("Negocio no vinculado|Business not linked|Empresa não vinculada|Commerce non associé|Azienda non collegata")}</span>{i.verified_membership_link&&<span className="fppay-small">{t("Vínculo de membresía registrado|Membership link recorded|Vínculo de assinatura registrado|Lien d’abonnement enregistré|Collegamento abbonamento registrato")}</span>}</div>
            <div className="fppay-item-status">
              <span className="fppay-small">{t("Notificación recibida|Notification received|Notificação recebida|Notification reçue|Notifica ricevuta")}</span>
              <span className={"fppay-chip "+i.category}>{t(EVENTOS[i.event_type]||EVENTOS.NOTIFICATION_RECEIVED)}</span>
              <span className="fppay-small">{t("Resultado del mismo evento|Outcome of this event|Resultado do mesmo evento|Résultat du même événement|Esito dello stesso evento")}</span>
              <span className={"fppay-chip "+(i.verification_outcome==="current_payment_suspended"?"reversal":"verification-"+i.verification_category)}>{t(RESULTADOS[i.verification_outcome]||RESULTADOS.review_required)}</span>
              {i.provider==="hotmart"&&<span className="fppay-small">{i.provider_verification_recorded?t("Verificación registrada|Verification recorded|Verificação registrada|Vérification enregistrée|Verifica registrata"):t("Sin verificación registrada|No recorded verification|Sem verificação registrada|Sans vérification enregistrée|Senza verifica registrata")}</span>}
              {datos.mode==="transactions"&&<span className="fppay-small">{numero(i.event_count)} {t("eventos en el período|events in period|eventos no período|événements sur la période|eventi nel periodo")}</span>}
            </div>
            <div className="fppay-item-amount"><strong>{dinero(i.offer_amount,i.currency)}</strong><span className="fppay-small">{t("Importe de oferta informado|Reported offer amount|Valor de oferta informado|Montant d'offre signalé|Importo offerta segnalato")}</span>{i.resulting_plan&&<span>{t("Plan registrado|Recorded plan|Plano registrado|Formule enregistrée|Piano registrato")}: {plan(i.resulting_plan)}</span>}{i.resulting_period_end&&<span className="fppay-small">{t("Vigencia registrada|Recorded validity|Vigência registrada|Validité enregistrée|Validità registrata")}: {fecha(i.resulting_period_end)}</span>}</div>
            <div className="fppay-item-date"><span>{fecha(i.created_at)}</span><span className="fppay-small">{t("Recepción · Bogotá|Received · Bogotá|Recebido · Bogotá|Réception · Bogotá|Ricezione · Bogotá")}</span>{i.verified_at&&<><span>{fecha(i.verified_at)}</span><span className="fppay-small">{t("Verificación · Bogotá|Verification · Bogotá|Verificação · Bogotá|Vérification · Bogotá|Verifica · Bogotá")}</span></>}</div>
          </article>)}
        </div>}
        <div className="fppay-pages"><span>{datos.rows_total===0?"0":(datos.offset+1)+"–"+Math.min(datos.offset+datos.page_size,datos.rows_total)+" / "+numero(datos.rows_total)}</span>
          <div><button className="fppay-btn" type="button" disabled={cargando||filtros.offset===0} onClick={()=>cambiar({offset:Math.max(0,filtros.offset-datos.page_size)})}><ChevronLeft size={17}/>{t("Anterior|Previous|Anterior|Précédent|Precedente")}</button>
          <button className="fppay-btn" type="button" disabled={cargando||filtros.offset+datos.page_size>=datos.rows_total} onClick={()=>cambiar({offset:filtros.offset+datos.page_size})}>{t("Siguiente|Next|Próximo|Suivant|Successivo")}<ChevronRight size={17}/></button></div>
        </div>
      </>}
    </div>
    <div className="fppay-card fppay-bottom"><CircleAlert size={22}/><div><h2>{t("Conexión de plataformas|Platform integration|Conexão de plataformas|Connexion des plateformes|Connessione piattaforme")}</h2><p>{t("Hotmart: historial vinculado por evento. 99 Tribu: conexión pendiente de autorización. No se suman monedas distintas ni se calculan ingresos netos.|Hotmart: history linked by event. 99 Tribu: connection awaiting authorization. Different currencies are not added and net revenue is not calculated.|Hotmart: histórico vinculado por evento. 99 Tribu: conexão pendente de autorização. Moedas distintas não são somadas e receitas líquidas não são calculadas.|Hotmart : historique lié par événement. 99 Tribu : connexion en attente d’autorisation. Les devises ne sont pas additionnées et les revenus nets ne sont pas calculés.|Hotmart: cronologia collegata per evento. 99 Tribu: connessione in attesa di autorizzazione. Non si sommano valute né si calcolano ricavi netti.")}</p></div></div>
    <style>{CSS}</style>
  </div>;
}
const CSS = `
.fppay{display:grid;gap:15px;color:var(--texto);min-width:0;overflow-wrap:anywhere}
.fppay h2,.fppay h3,.fppay p{margin:0}.fppay h2{font-size:18px;line-height:1.4}.fppay h3{font-size:16px}.fppay p,.fppay-small{font-size:13px;line-height:1.5;color:var(--muted)}
.fppay-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px}.fppay-top>div{flex:1;min-width:min(220px,100%);display:grid;gap:5px}
.fppay-card{min-width:0;max-width:100%;box-sizing:border-box;display:grid;gap:14px;border:1px solid var(--linea);border-radius:14px;background:var(--superficie);padding:15px}
.fppay-notice{background:var(--superficie);display:flex;align-items:flex-start;gap:10px;border:1px solid var(--linea);border-left:3px solid #F5B942;border-radius:10px;padding:12px}.fppay-notice>svg{color:#D6A127;flex-shrink:0}.fppay-notice>div{display:grid;gap:5px}
.fppay-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.fppay-stat{gap:6px}.fppay-stat svg{color:var(--marca)}.fppay-stat:nth-child(5) svg{color:#D6A127}.fppay-stat strong{font-size:26px;font-variant-numeric:tabular-nums}.fppay-stat span{font-size:12px;color:var(--muted)}
.fppay-tabs,.fppay-pages>div,.fppay-actions{display:flex;flex-wrap:wrap;gap:8px}.fppay-top>.fppay-actions{flex:0 1 auto;min-width:0;display:flex}.fppay-btn{display:flex;align-items:center;justify-content:center;gap:7px;min-height:42px;padding:9px 12px;border:1px solid var(--linea);border-radius:9px;background:var(--superficie);color:var(--texto);font-size:13px;font-weight:650;cursor:pointer}.fppay-btn.selected{background:#2563EB;color:#fff;border-color:#2563EB}.fppay-btn:disabled{opacity:.48;cursor:not-allowed}
.fppay-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.fppay-filters label{display:grid;gap:7px;font-size:13px;min-width:0}.fppay-filters select{box-sizing:border-box;width:100%;max-width:100%;min-width:0;border:1px solid var(--linea);border-radius:9px;background:var(--fondo);color:var(--texto);font:inherit;padding:10px 8px}
.fppay-list{display:grid;gap:8px;min-width:0}.fppay-item{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,.9fr) minmax(0,.9fr);gap:10px;align-items:start;padding:12px;border:1px solid var(--linea);border-radius:10px;background:var(--fondo);min-width:0}
.fppay-item>div{min-width:0;display:grid;align-content:start;gap:6px}.fppay-ref{font-size:13px;word-break:break-word}.fppay-provider{display:flex;align-items:center;gap:6px}.fppay-provider svg{color:var(--marca);flex-shrink:0}.fppay-item strong{font-size:14px}.fppay-chip{width:max-content;max-width:100%;box-sizing:border-box;border-radius:12px;padding:5px 8px;font-size:12px;background:#CBD5E1;color:#334155;line-height:1.35}.fppay-chip.approval{background:#DCFCE7;color:#166534}.fppay-chip.reversal{background:#FEE2E2;color:#991B1B}.fppay-chip.pending,.fppay-chip.verification-review{background:#FEF3C7;color:#92400E}.fppay-chip.verification-applied{background:#DCFCE7;color:#166534}.fppay-chip.verification-initial{background:#CCFBF1;color:#115E59}.fppay-chip.verification-recorded{background:#DBEAFE;color:#1D4ED8}.fppay-item-amount strong{font-variant-numeric:tabular-nums}.fppay-item-date>span:first-child{font-size:13px}
.fppay-empty{display:grid;justify-items:center;text-align:center;gap:10px;padding:30px 12px;border:1px dashed var(--linea);border-radius:11px}.fppay-empty svg{color:var(--muted)}.fppay-pages{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;color:var(--muted);font-size:13px}.fppay-bottom{display:flex;align-items:flex-start;gap:10px}.fppay-bottom>svg{color:var(--marca);flex-shrink:0}.fppay-bottom>div{display:grid;gap:5px}.fppay-error{border:1px solid #EF4444;padding:12px;border-radius:9px;font-size:13px}
@media(max-width:1100px){.fppay-item{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:950px){.fppay-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.fppay-card{padding:12px}.fppay-filters{grid-template-columns:minmax(0,1fr)}.fppay-top>.fppay-actions{width:100%;flex:1 1 100%}.fppay-actions>.fppay-btn,.fppay-tabs>.fppay-btn{flex:1}.fppay-item{grid-template-columns:minmax(0,1fr);gap:9px}.fppay-item>div:not(:first-child){border-top:1px solid var(--linea);padding-top:7px}.fppay-stat strong{font-size:23px}.fppay-pages>div{width:100%}.fppay-pages>div>.fppay-btn{flex:1}}
`;
