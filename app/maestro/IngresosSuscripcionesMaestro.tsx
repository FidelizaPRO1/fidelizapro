"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Wallet, CreditCard, CalendarDays, RefreshCw, ReceiptText, ShieldAlert, CheckCircle2, BarChart3, Bell, Clock, ShieldCheck, CircleAlert, TrendingUp } from "lucide-react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";

type Idioma = 0|1|2|3|4;
type Dias = 7|30|90|365;
type Proveedor = "all"|"hotmart"|"99tribu";
type N = number|null;
type Miembros = {monthly_active:N;annual_active:N;lifetime_active:N;active_without_verified_provider:N;renewals_next_7_days:N};
type Metricas = {verified_sales:N;previous_verified_sales:N;first_purchases:N;applied_renewals:N;verified_refunds:N;previous_verified_refunds:N;verified_chargebacks:N;previous_verified_chargebacks:N;reversed_transactions_distinct:N;sales_missing_notified_amount:N;verified_gross_income:null;verified_refund_amount:null;verified_chargeback_amount:null;net_liquidated_income:null};
type Senales = {refund_pending_verification:N;chargeback_pending_verification:N;disputes_recorded_in_period:N;delayed_charge_signals:N;prior_transaction_review:N;verified_refunds_in_period:N;verified_chargebacks_in_period:N;renewals_due_soon:N};
type Punto = {start_date:string;end_date:string;verified_sales:number;verified_refunds:number;verified_chargebacks:number};
type Moneda = {currency:string;sales_with_notified_amount:number;gross_notified_offer_amount:number};
type Panel = {
  owner_id:string;provider:Proveedor;scope:"revenue_subscriptions_read_only_non_demo";timezone:"America/Bogota";as_of:string;read_only:true;
  period:{days:Dias;start_date:string;end_date:string;previous_start_date:string;previous_end_date:string;bucket:"day"|"week"|"month";today_partial:true};
  coverage:{hotmart_local_verified_records:boolean;tribu99_external_connected:false;monetary_amount_verified_by_api:false;net_liquidation_connected:false};
  memberships:Miembros;metrics:Metricas;series:Punto[];notified_amounts_by_currency:Moneda[];attention:Senales;
};
const LOCALES = ["es-CO","en-US","pt-BR","fr-FR","it-IT"] as const;
const PERIODOS:Dias[]=[7,30,90,365];
const MEMBERS=["monthly_active","annual_active","renewals_next_7_days"] as const;
const METRICS=["verified_sales","previous_verified_sales","first_purchases","applied_renewals","verified_refunds","previous_verified_refunds","verified_chargebacks","previous_verified_chargebacks","reversed_transactions_distinct","sales_missing_notified_amount"] as const;
const ATTENTION=["refund_pending_verification","chargeback_pending_verification","disputes_recorded_in_period","delayed_charge_signals","prior_transaction_review","verified_refunds_in_period","verified_chargebacks_in_period","renewals_due_soon"] as const;
const MONEY=["verified_gross_income","verified_refund_amount","verified_chargeback_amount","net_liquidated_income"] as const;
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const count=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const dateISO=(v:unknown):v is string=>{
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
};
function esPanel(v:unknown,actor:string,dias:Dias,provider:Proveedor):v is Panel{
  if(!obj(v)||v.owner_id!==actor||v.provider!==provider||v.scope!=="revenue_subscriptions_read_only_non_demo"||v.read_only!==true||v.timezone!=="America/Bogota"||typeof v.as_of!=="string"||!Number.isFinite(Date.parse(v.as_of)))return false;
  const c=v.coverage,p=v.period,m=v.memberships,stats=v.metrics,a=v.attention,n=v.data_notes;
  const disponible=provider!=="99tribu";
  if(!obj(c)||c.hotmart_local_verified_records!==disponible||c.tribu99_external_connected!==false||c.general_includes_only_verified_hotmart_transactions!==(provider==="all")||c.monetary_amount_verified_by_api!==false||c.net_liquidation_connected!==false||c.historical_timestamp_basis!=="local_event_received_at")return false;
  if(!obj(p)||p.days!==dias||p.today_partial!==true||p.bucket!==(dias<=30?"day":dias===90?"week":"month")||!dateISO(p.start_date)||!dateISO(p.end_date)||!dateISO(p.previous_start_date)||!dateISO(p.previous_end_date)||p.start_date>p.end_date||p.previous_start_date>p.previous_end_date||p.previous_end_date>=p.start_date)return false;
  if(!obj(n)||n.demo_excluded!==true||n.vitalicio_not_recurring_revenue!==true||n.sales_and_reversals_are_separate_events!==true||n.no_cross_currency_totals!==true||n.notified_amounts_not_verified_money!==true||n.reversal_amount_not_available!==true||n.no_bank_reconciliation!==true||n.alerts_are_signals_not_unread_notifications!==true)return false;
  if(!obj(m)||m.basis!=="current_internal_membership_status"||!obj(stats)||!obj(a)||a.mode!=="read_only_attention_signals"||a.push_delivery_connected!==false||a.notification_delivery_connected!==false)return false;
  const validar=(value:unknown)=>disponible?count(value):value===null;
  if(!MEMBERS.every(k=>validar(m[k]))||!METRICS.every(k=>validar(stats[k]))||!ATTENTION.every(k=>validar(a[k]))||!MONEY.every(k=>stats[k]===null))return false;
  if(provider==="all"?(!count(m.lifetime_active)||!count(m.active_without_verified_provider)):(m.lifetime_active!==null||m.active_without_verified_provider!==null))return false;
  if(!Array.isArray(v.series)||!Array.isArray(v.notified_amounts_by_currency))return false;
  if(!disponible)return v.series.length===0&&v.notified_amounts_by_currency.length===0;
  const sm=stats as Metricas;
  if((sm.first_purchases??0)+(sm.applied_renewals??0)!==sm.verified_sales||
      (sm.reversed_transactions_distinct??0)>((sm.verified_refunds??0)+(sm.verified_chargebacks??0))||
      (sm.reversed_transactions_distinct??0)<Math.max(sm.verified_refunds??0,sm.verified_chargebacks??0)||
      a.verified_refunds_in_period!==sm.verified_refunds||a.verified_chargebacks_in_period!==sm.verified_chargebacks||a.renewals_due_soon!==m.renewals_next_7_days)return false;
  if(!v.series.length||v.series.length>365)return false;
  let last="",s=0,r=0,b=0;
  for(const point of v.series){
    if(!obj(point)||!dateISO(point.start_date)||!dateISO(point.end_date)||point.start_date>point.end_date||point.start_date<p.start_date||point.end_date>p.end_date||point.start_date<=last||!count(point.verified_sales)||!count(point.verified_refunds)||!count(point.verified_chargebacks))return false;
    last=point.end_date;s+=point.verified_sales;r+=point.verified_refunds;b+=point.verified_chargebacks;
  }
  if(v.series[0].start_date!==p.start_date||last!==p.end_date||s!==sm.verified_sales||r!==sm.verified_refunds||b!==sm.verified_chargebacks)return false;
  const monedas=new Set<string>();let amountCount=0;
  for(const row of v.notified_amounts_by_currency){
    if(!obj(row)||typeof row.currency!=="string"||!/^[A-Z]{3}$/.test(row.currency)||monedas.has(row.currency)||!count(row.sales_with_notified_amount)||row.sales_with_notified_amount===0||typeof row.gross_notified_offer_amount!=="number"||!Number.isFinite(row.gross_notified_offer_amount)||row.gross_notified_offer_amount<0||row.gross_notified_offer_amount>Number.MAX_SAFE_INTEGER)return false;
    monedas.add(row.currency);amountCount+=row.sales_with_notified_amount;
  }
  return amountCount+(sm.sales_missing_notified_amount??0)===sm.verified_sales;
}

export default function IngresosSuscripcionesMaestro({idioma}:{idioma:Idioma}){
  const locale=LOCALES[idioma]??LOCALES[0];
  const t=(s:string)=>s.split("|")[idioma]??s.split("|")[0];
  const [dias,setDias]=useState<Dias>(30);
  const [proveedor,setProveedor]=useState<Proveedor>("all");
  const [supabase]=useState(()=>createMasterBrowserClient());
  const [datos,setDatos]=useState<Panel|null>(null);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState(false);
  const secuencia=useRef(0),cuenta=useRef(""),ocupado=useRef(false);
  const filtros=useRef<{dias:Dias;proveedor:Proveedor}>({dias:30,proveedor:"all"});
  const nf=new Intl.NumberFormat(locale);
  const numero=(v:N|undefined)=>v===null||v===undefined?"—":nf.format(v);
  const importe=(v:number,moneda:string)=>new Intl.NumberFormat(locale,{style:"currency",currency:moneda,currencyDisplay:"code",maximumFractionDigits:6}).format(v);
  const fecha=(v:string)=>new Intl.DateTimeFormat(locale,{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(v+"T00:00:00Z"));
  const fechaCorta=(v:string)=>new Intl.DateTimeFormat(locale,{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(v+"T00:00:00Z"));
  const actualizado=(v:string)=>new Intl.DateTimeFormat(locale,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"America/Bogota"}).format(new Date(v));

  const cargar=useCallback(async(d:Dias,p:Proveedor,reemplazar=false)=>{
    if(ocupado.current&&!reemplazar)return;
    ocupado.current=true;const turno=++secuencia.current;
    setCargando(true);setError(false);if(reemplazar)setDatos(null);
    try{
      const u=await supabase.auth.getUser();
      if(turno!==secuencia.current)return;
      if(u.error||!u.data.user||(cuenta.current&&cuenta.current!==u.data.user.id))throw new Error("Acceso no autorizado");
      cuenta.current=u.data.user.id;
      const r=await supabase.rpc("fp_master_revenue_subscriptions_v1",{p_days:d,p_provider:p});
      if(turno!==secuencia.current)return;
      if(r.error||!esPanel(r.data,cuenta.current,d,p))throw new Error("Respuesta no valida");
      const u2=await supabase.auth.getUser();
      if(turno!==secuencia.current)return;
      if(u2.error||u2.data.user?.id!==cuenta.current)throw new Error("Acceso no autorizado");
      setDatos(r.data);
    }catch{
      if(turno===secuencia.current){setDatos(null);setError(true);}
    }finally{
      if(turno===secuencia.current){ocupado.current=false;setCargando(false);}
    }
  },[supabase]);

  useEffect(()=>{
    void cargar(filtros.current.dias,filtros.current.proveedor,true);
    function refrescar(){if(document.visibilityState==="visible")void cargar(filtros.current.dias,filtros.current.proveedor);}
    const timer=window.setInterval(refrescar,60000);
    document.addEventListener("visibilitychange",refrescar);
    const {data:{subscription}}=supabase.auth.onAuthStateChange((evento,sesion)=>{
      if(evento==="SIGNED_OUT"||(cuenta.current&&sesion?.user?.id!==cuenta.current)){
        secuencia.current++;ocupado.current=false;setDatos(null);setError(true);setCargando(false);
      }
    });
    return()=>{secuencia.current++;ocupado.current=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",refrescar);subscription.unsubscribe();};
  },[cargar,supabase]);

  function cambiar(d:Dias,p:Proveedor){
    if(filtros.current.dias===d&&filtros.current.proveedor===p)return;
    filtros.current={dias:d,proveedor:p};setDias(d);setProveedor(p);void cargar(d,p,true);
  }
  const visible=datos?.provider===proveedor&&datos.period.days===dias?datos:null;
  const m=visible?.metrics,b=visible?.memberships,a=visible?.attention;
  const etiquetaProveedor=(p:Proveedor)=>p==="all"?t("General|All|Geral|Général|Generale"):p==="hotmart"?"Hotmart":"99 Tribu";
  const pendientes=t("Importe no verificado|Amount not verified|Valor não verificado|Montant non vérifié|Importo non verificato");
  const actual=t("Estado actual interno|Current internal status|Estado interno atual|État interne actuel|Stato interno attuale");
  const periodo=t("En el periodo seleccionado|In the selected period|No período selecionado|Sur la période sélectionnée|Nel periodo selezionato");
  const tarjetas=[
    {I:Wallet,color:"teal",nombre:t("Ingresos verificados|Verified revenue|Receita verificada|Revenus vérifiés|Ricavi verificati"),valor:"—",nota:pendientes},
    {I:CreditCard,color:"blue",nombre:t("Suscripciones mensuales activas|Active monthly subscriptions|Assinaturas mensais ativas|Abonnements mensuels actifs|Abbonamenti mensili attivi"),valor:numero(b?.monthly_active),nota:actual},
    {I:CalendarDays,color:"gold",nombre:t("Suscripciones anuales activas|Active annual subscriptions|Assinaturas anuais ativas|Abonnements annuels actifs|Abbonamenti annuali attivi"),valor:numero(b?.annual_active),nota:actual},
    {I:RefreshCw,color:"green",nombre:t("Renovaciones próximas|Upcoming renewals|Próximas renovações|Renouvellements proches|Rinnovi imminenti"),valor:numero(b?.renewals_next_7_days),nota:t("Próximos 7 días|Next 7 days|Próximos 7 dias|7 prochains jours|Prossimi 7 giorni")},
    {I:CheckCircle2,color:"teal",nombre:t("Ventas verificadas|Verified sales|Vendas verificadas|Ventes vérifiées|Vendite verificate"),valor:numero(m?.verified_sales),nota:periodo},
    {I:ReceiptText,color:"red",nombre:t("Reembolsos verificados|Verified refunds|Reembolsos verificados|Remboursements vérifiés|Rimborsi verificati"),valor:numero(m?.verified_refunds),nota:periodo},
    {I:ShieldAlert,color:"red",nombre:t("Contracargos verificados|Verified chargebacks|Chargebacks verificados|Rétrofacturations vérifiées|Storni verificati"),valor:numero(m?.verified_chargebacks),nota:periodo},
    {I:BarChart3,color:"violet",nombre:t("Transacciones revertidas únicas|Unique reversed transactions|Transações revertidas únicas|Transactions annulées uniques|Transazioni stornate uniche"),valor:numero(m?.reversed_transactions_distinct),nota:t("Sin duplicar por tipo|Without duplicate types|Sem duplicar por tipo|Sans doublons par type|Senza duplicati per tipo")}
  ];
  const senales=[
    [t("Reembolsos por verificar|Refunds to verify|Reembolsos a verificar|Remboursements à vérifier|Rimborsi da verificare"),a?.refund_pending_verification],
    [t("Contracargos por verificar|Chargebacks to verify|Chargebacks a verificar|Rétrofacturations à vérifier|Storni da verificare"),a?.chargeback_pending_verification],
    [t("Disputas registradas|Recorded disputes|Disputas registradas|Litiges enregistrés|Contestazioni registrate"),a?.disputes_recorded_in_period],
    [t("Señales de cobros atrasados|Delayed charge signals|Sinais de cobranças atrasadas|Signaux de paiements en retard|Segnali pagamenti in ritardo"),a?.delayed_charge_signals],
    [t("Transacción anterior por revisar|Prior transaction for review|Transação anterior a revisar|Transaction précédente à examiner|Transazione precedente da esaminare"),a?.prior_transaction_review],
    [t("Reembolsos verificados del periodo|Verified refunds in period|Reembolsos verificados no período|Remboursements vérifiés de la période|Rimborsi verificati nel periodo"),a?.verified_refunds_in_period],
    [t("Contracargos verificados del periodo|Verified chargebacks in period|Chargebacks verificados no período|Rétrofacturations vérifiées de la période|Storni verificati nel periodo"),a?.verified_chargebacks_in_period],
    [t("Renovaciones próximas (7 días)|Upcoming renewals (7 days)|Renovações próximas (7 dias)|Renouvellements proches (7 jours)|Rinnovi imminenti (7 giorni)"),a?.renewals_due_soon]
  ] as const;
  const max=Math.max(1,...(visible?.series.flatMap(s=>[s.verified_sales,s.verified_refunds,s.verified_chargebacks])??[]));
  const tieneSerie=!!visible&&proveedor!=="99tribu";
  const comparaciones=[
    [t("Ventas verificadas|Verified sales|Vendas verificadas|Ventes vérifiées|Vendite verificate"),m?.verified_sales,m?.previous_verified_sales],
    [t("Reembolsos|Refunds|Reembolsos|Remboursements|Rimborsi"),m?.verified_refunds,m?.previous_verified_refunds],
    [t("Contracargos|Chargebacks|Chargebacks|Rétrofacturations|Storni"),m?.verified_chargebacks,m?.previous_verified_chargebacks]
  ] as const;
  return <section className="fpr" aria-busy={cargando}>
    <header className="fpr-header"><div className="fpr-heading"><Wallet size={29}/><div><h2>{t("Ingresos y suscripciones|Revenue and subscriptions|Receita e assinaturas|Revenus et abonnements|Ricavi e abbonamenti")}</h2><p className="fpr-muted">{t("Estadísticas comerciales protegidas|Protected commercial statistics|Estatísticas comerciais protegidas|Statistiques commerciales protégées|Statistiche commerciali protette")}</p></div></div>
      <button type="button" className="fpr-btn" disabled={cargando} onClick={()=>void cargar(dias,proveedor,true)}><RefreshCw size={17} className={cargando?"fpr-spin":""}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button>
    </header>
    <article className="fpr-card">
      <div className="fpr-opciones proveedores" role="group" aria-label={t("Proveedor|Provider|Fornecedor|Fournisseur|Fornitore")}>
        {(["all","hotmart","99tribu"] as Proveedor[]).map(p=><button key={p} type="button" className={"fpr-btn "+(proveedor===p?"activo":"")} aria-pressed={proveedor===p} onClick={()=>cambiar(dias,p)}>{etiquetaProveedor(p)}</button>)}
      </div>
      <div className="fpr-opciones periodos" role="group" aria-label={t("Periodo|Period|Período|Période|Periodo")}>
        {PERIODOS.map(d=><button key={d} type="button" className={"fpr-btn "+(dias===d?"activo":"")} aria-pressed={dias===d} onClick={()=>cambiar(d,proveedor)}>{nf.format(d)} {t("días|days|dias|jours|giorni")}</button>)}
      </div>
      {visible&&<div className="fpr-fechas"><span>{fecha(visible.period.start_date)} – {fecha(visible.period.end_date)}</span><span className="fpr-muted"><Clock size={14}/>{t("Actualizado|Updated|Atualizado|Actualisé|Aggiornato")}: {actualizado(visible.as_of)} · Bogotá</span></div>}
    </article>
    {error&&<div className="fpr-card fpr-alerta" role="alert"><CircleAlert size={24}/><div><strong>{t("No fue posible consultar las estadísticas|Statistics could not be loaded|Não foi possível consultar as estatísticas|Impossible de charger les statistiques|Impossibile caricare le statistiche")}</strong><p>{t("Verifica tu sesión maestra y vuelve a actualizar. No se muestran cifras sin confirmar.|Check your master session and refresh. Unconfirmed figures are not shown.|Verifique a sessão mestre e atualize. Valores não confirmados não são exibidos.|Vérifiez la session maître et actualisez. Aucun chiffre non confirmé n’est affiché.|Verifica la sessione master e aggiorna. I valori non confermati non vengono mostrati.")}</p></div></div>}
    {cargando&&!visible&&!error&&<div className="fpr-card" role="status">{t("Consultando datos autorizados…|Loading authorized data…|Consultando dados autorizados…|Chargement des données autorisées…|Caricamento dati autorizzati…")}</div>}
    {visible&&<div className="fpr-card fpr-aviso"><ShieldCheck size={23}/><div><strong>{proveedor==="99tribu"?t("Conexión externa pendiente de 99 Tribu|99 Tribu external connection pending|Conexão externa 99 Tribu pendente|Connexion externe 99 Tribu en attente|Connessione esterna 99 Tribu in attesa"):t("Registros internos verificados de Hotmart|Verified local Hotmart records|Registros internos verificados Hotmart|Registres locaux vérifiés Hotmart|Registrazioni interne verificate Hotmart")}</strong><p>{proveedor==="99tribu"?t("No hay cifras externas verificadas. El guion indica dato no disponible, no cero.|No verified external figures. A dash means unavailable, not zero.|Sem dados externos verificados. O traço significa indisponível, não zero.|Aucun chiffre externe vérifié. Le tiret signifie indisponible, pas zéro.|Nessun dato esterno verificato. Il trattino indica non disponibile, non zero."):t("Las compras y reversiones se registran por fecha de recepción local del evento; los importes monetarios y liquidaciones aún no están validados por la API.|Purchases and reversals use local event receipt dates; monetary amounts and settlements are not yet API-verified.|Compras e reversões usam a data de recebimento local; valores monetários e liquidações ainda não são validados pela API.|Achats et annulations suivent la date locale de réception ; montants et versements non encore validés par API.|Acquisti e storni usano la data di ricezione locale; importi e accrediti non ancora verificati via API.")}</p>{proveedor==="all"&&<p>{t("General: membresías internas; transacciones verificadas únicamente de Hotmart. 99 Tribu pendiente.|All: internal memberships; verified transactions only from Hotmart. 99 Tribu pending.|Geral: assinaturas internas; transações verificadas somente Hotmart. 99 Tribu pendente.|Général : abonnements internes ; transactions vérifiées Hotmart uniquement. 99 Tribu en attente.|Generale: abbonamenti interni; transazioni verificate solo Hotmart. 99 Tribu in attesa.")}</p>}</div></div>}
    <div className="fpr-indicadores">{tarjetas.map(({I,color,nombre,valor,nota})=><article className={"fpr-card fpr-indicador "+color} key={nombre}><div className="fpr-icono"><I size={22}/></div><strong className="fpr-valor">{valor}</strong><h3>{nombre}</h3><p className="fpr-muted">{visible?nota:t("Datos pendientes|Data pending|Dados pendentes|Données en attente|Dati in attesa")}</p></article>)}</div>
    {visible&&<>
      <article className="fpr-card">
        <div className="fpr-heading"><Wallet size={23}/><h3>{t("Importes comerciales por moneda|Commercial amounts by currency|Valores comerciais por moeda|Montants commerciaux par devise|Importi commerciali per valuta")}</h3></div>
        <div className="fpr-grid-dos">
          {[
            t("Ingresos brutos verificados|Verified gross revenue|Receita bruta verificada|Revenus bruts vérifiés|Ricavi lordi verificati"),
            t("Importes de reembolsos verificados|Verified refund amounts|Valores de reembolsos verificados|Montants remboursés vérifiés|Importi rimborso verificati"),
            t("Importes de contracargos verificados|Verified chargeback amounts|Valores de chargebacks verificados|Montants de rétrofacturation vérifiés|Importi storno verificati"),
            t("Ingresos netos liquidados|Net settled revenue|Receita líquida liquidada|Revenus nets versés|Ricavi netti liquidati")
          ].map(nombre=><div key={nombre} className="fpr-celda"><span className="fpr-muted">{nombre}</span><strong>—</strong><small>{t("Fuente monetaria pendiente de verificación|Monetary source pending verification|Fonte monetária pendente de verificação|Source monétaire à vérifier|Fonte monetaria da verificare")}</small></div>)}
        </div>
        <h4>{t("Valor de ofertas notificado (no certificado como ingreso)|Notified offer value (not certified revenue)|Valor de ofertas notificado (não certificado como receita)|Valeur des offres notifiée (non certifiée comme revenu)|Valore offerte notificato (non certificato come ricavo)")}</h4>
        {visible.notified_amounts_by_currency.length===0?<p className="fpr-muted">{proveedor==="99tribu"?t("Fuente externa no disponible|External source unavailable|Fonte externa indisponível|Source externe indisponible|Fonte esterna non disponibile"):t("Sin valores de oferta notificados asociados a ventas verificadas en este periodo.|No notified offer values associated with verified sales in this period.|Sem valores de oferta notificados associados a vendas verificadas neste período.|Aucune valeur d’offre notifiée associée aux ventes vérifiées sur cette période.|Nessun valore offerta notificato associato alle vendite verificate nel periodo.")}</p>:<div className="fpr-tabla">{visible.notified_amounts_by_currency.map(x=><div className="fpr-linea" key={x.currency}><span>{x.currency} · {numero(x.sales_with_notified_amount)} {t("ventas|sales|vendas|ventes|vendite")}</span><strong>{importe(x.gross_notified_offer_amount,x.currency)}</strong></div>)}</div>}
        {proveedor!=="99tribu"&&<p className="fpr-muted">{t("Ventas verificadas sin valor notificado|Verified sales missing notified value|Vendas verificadas sem valor notificado|Ventes vérifiées sans valeur notifiée|Vendite verificate senza valore notificato")}: {numero(m?.sales_missing_notified_amount)}. {t("No suma monedas ni descuenta devoluciones sin importe verificado.|Currencies are not combined and unverified refund amounts are not deducted.|Não soma moedas nem desconta devoluções sem valor verificado.|Pas de cumul de devises ni de déduction de remboursements non vérifiés.|Non somma valute né deduce rimborsi senza importo verificato.")}</p>}
      </article>
      <article className="fpr-card">
        <div className="fpr-heading"><TrendingUp size={23}/><h3>{t("Evolución de transacciones verificadas|Verified transaction trend|Evolução de transações verificadas|Évolution des transactions vérifiées|Andamento transazioni verificate")}</h3></div>
        {tieneSerie?<>
          <div className="fpr-leyenda"><span><i className="venta"/>{t("Ventas|Sales|Vendas|Ventes|Vendite")}</span><span><i className="reembolso"/>{t("Reembolsos|Refunds|Reembolsos|Remboursements|Rimborsi")}</span><span><i className="contracargo"/>{t("Contracargos|Chargebacks|Chargebacks|Rétrofacturations|Storni")}</span></div>
          <div className="fpr-scroll" tabIndex={0} aria-label={t("Gráfica de cantidades|Count chart|Gráfico de quantidades|Graphique des quantités|Grafico quantità")}>
            <div className="fpr-grafica" style={{minWidth:Math.max(300,visible.series.length*83)}}>
              {visible.series.map(x=><div className="fpr-grupo" key={x.start_date} title={fecha(x.start_date)+" – "+fecha(x.end_date)}>
                <div className="fpr-barras">
                  {([["venta",x.verified_sales],["reembolso",x.verified_refunds],["contracargo",x.verified_chargebacks]] as const).map(([cl,n])=><div key={cl} className="fpr-subbarra"><span>{numero(n)}</span><div className="fpr-pista"><div className={"fpr-barra "+cl} style={{height:100*n/max+"%"}}/></div></div>)}
                </div><span>{fechaCorta(x.start_date)}</span>
              </div>)}
            </div>
          </div>
          <div className="fpr-grid-tres">{comparaciones.map(([nombre,ahora,antes])=><div className="fpr-celda" key={nombre}><strong>{nombre}</strong><div className="fpr-linea"><span>{t("Actual|Current|Atual|Actuel|Attuale")}</span><b>{numero(ahora)}</b></div><div className="fpr-linea"><span>{t("Anterior|Previous|Anterior|Précédent|Precedente")}</span><b>{numero(antes)}</b></div></div>)}</div>
          <p className="fpr-muted">{t("Hoy es parcial. Comparación con el mismo tiempo transcurrido del periodo anterior. Los conteos no son ingresos; los tipos de reversión pueden coincidir en una transacción.|Today is partial. Comparison uses the same elapsed time in the previous period. Counts are not revenue; reversal types may overlap on one transaction.|Hoje é parcial. Comparação com o mesmo tempo decorrido no período anterior. Contagens não são receita; tipos de reversão podem coincidir numa transação.|Aujourd’hui est partiel. Comparaison au même temps écoulé de la période précédente. Les comptes ne sont pas des revenus ; les types d’annulation peuvent coïncider.|Oggi è parziale. Confronto con lo stesso tempo trascorso del periodo precedente. I conteggi non sono ricavi; i tipi di storno possono coincidere.")}</p>
        </>:<p className="fpr-muted">{t("Sin serie externa disponible para este proveedor.|No external series available for this provider.|Sem série externa disponível para este fornecedor.|Aucune série externe disponible pour ce fournisseur.|Serie esterna non disponibile per questo fornitore.")}</p>}
      </article>
      <div className="fpr-grid-dos">
        <article className="fpr-card">
          <div className="fpr-heading"><CreditCard size={23}/><h3>{t("Distribución de membresías|Membership distribution|Distribuição de assinaturas|Répartition des abonnements|Distribuzione abbonamenti")}</h3></div>
          <div className="fpr-linea"><span>{t("Mensual activo|Monthly active|Mensal ativo|Mensuel actif|Mensile attivo")}</span><strong>{numero(b?.monthly_active)}</strong></div>
          <div className="fpr-linea"><span>{t("Anual activo|Annual active|Anual ativo|Annuel actif|Annuale attivo")}</span><strong>{numero(b?.annual_active)}</strong></div>
          {proveedor==="all"&&<>
            <div className="fpr-linea"><span>{t("Vitalicias activas (no recurrentes)|Active lifetime (non-recurring)|Vitalícias ativas (não recorrentes)|À vie actives (non récurrentes)|Vitalizie attive (non ricorrenti)")}</span><strong>{numero(b?.lifetime_active)}</strong></div>
            <div className="fpr-linea"><span>{t("Mensuales/anuales sin proveedor verificado (subconjunto)|Monthly/annual without verified provider (subset)|Mensais/anuais sem fornecedor verificado (subconjunto)|Mensuels/annuels sans fournisseur vérifié (sous-ensemble)|Mensili/annuali senza fornitore verificato (sottoinsieme)")}</span><strong>{numero(b?.active_without_verified_provider)}</strong></div>
          </>}
          <p className="fpr-muted">{t("Estado vigente interno, no facturación del periodo seleccionado.|Current internal status, not billing for the selected period.|Estado interno atual, não faturamento do período selecionado.|État interne actuel, pas la facturation de la période.|Stato interno attuale, non fatturazione del periodo.")}</p>
        </article>
        <article className="fpr-card"><div className="fpr-heading"><CheckCircle2 size={23}/><h3>{t("Actividad comercial verificada|Verified commercial activity|Atividade comercial verificada|Activité commerciale vérifiée|Attività commerciale verificata")}</h3></div>
          <div className="fpr-linea"><span>{t("Compras iniciales|Initial purchases|Compras iniciais|Achats initiaux|Acquisti iniziali")}</span><strong>{numero(m?.first_purchases)}</strong></div>
          <div className="fpr-linea"><span>{t("Renovaciones aplicadas|Applied renewals|Renovações aplicadas|Renouvellements appliqués|Rinnovi applicati")}</span><strong>{numero(m?.applied_renewals)}</strong></div>
          <p className="fpr-muted">{t("Registros deduplicados por transacción. Las notificaciones no verificadas no se cuentan como ventas.|Records deduplicated per transaction. Unverified notifications are not counted as sales.|Registros deduplicados por transação. Notificações não verificadas não contam como vendas.|Registres dédupliqués par transaction. Les notifications non vérifiées ne comptent pas comme ventes.|Registrazioni deduplicate per transazione. Le notifiche non verificate non contano come vendite.")}</p>
        </article>
      </div>
      <article className="fpr-card">
        <div className="fpr-heading"><Bell size={23}/><div><h3>{t("Alertas comerciales|Commercial alerts|Alertas comerciais|Alertes commerciales|Avvisi commerciali")}</h3><p className="fpr-muted">{t("Señales calculadas de revisión; no son mensajes no leídos.|Computed review signals; not unread messages.|Sinais calculados de revisão; não são mensagens não lidas.|Signaux de contrôle calculés ; pas des messages non lus.|Segnali di controllo calcolati; non messaggi non letti.")}</p></div></div>
        <div className="fpr-grid-dos">{senales.map(([nombre,n])=><div className="fpr-senal" key={nombre}><span>{nombre}</span><strong className={typeof n==="number"&&n>0?"atencion":""}>{numero(n)}</strong></div>)}</div>
        <p className="fpr-muted">{t("Entrega de campanita, avisos y Web Push pendiente de integración en Comunicaciones. Esta consulta no envía notificaciones ni procesa reembolsos.|Bell, notifications and Web Push delivery await Communications integration. This query does not send notifications or process refunds.|Entrega de sino, avisos e Web Push pendente de integração em Comunicações. Esta consulta não envia notificações nem processa reembolsos.|Livraison cloche, notifications et Web Push en attente dans Communications. Cette consultation n’envoie pas de notifications ni ne traite les remboursements.|Invio campanella, avvisi e Web Push in attesa di integrazione in Comunicazioni. Questa consultazione non invia notifiche né elabora rimborsi.")}</p>
      </article>
    </>}
    <footer className="fpr-footer"><ShieldCheck size={18}/>{t("Solo lectura · Demostraciones excluidas · Actualización cada minuto con pantalla visible|Read only · Demos excluded · Refresh every minute while visible|Somente leitura · Demonstrações excluídas · Atualização a cada minuto com tela visível|Lecture seule · Démonstrations exclues · Actualisation chaque minute si visible|Sola lettura · Demo escluse · Aggiornamento ogni minuto se visibile")}</footer>
    <style>{CSS}</style>
  </section>;
}
const CSS=`
.fpr{display:grid;gap:16px;min-width:0;color:var(--texto,#F8FAFC)}.fpr,.fpr *{box-sizing:border-box}.fpr h2,.fpr h3,.fpr h4,.fpr p{margin:0}.fpr h2{font-size:22px}.fpr h3{font-size:16px;line-height:1.35}.fpr h4{font-size:14px}.fpr p,.fpr small,.fpr-muted{font-size:13px;line-height:1.5}.fpr small,.fpr-muted{color:var(--muted,#94A3B8)}
.fpr-header,.fpr-fechas{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.fpr-heading{display:flex;align-items:center;gap:10px;min-width:0}.fpr-heading>div{display:grid;gap:4px}.fpr-heading svg,.fpr-footer svg{color:var(--marca,#14B8A6);flex-shrink:0}
.fpr-card{display:grid;gap:14px;min-width:0;padding:16px;border:1px solid var(--linea,#334155);border-radius:14px;background:var(--superficie,#1D2939)}
.fpr-btn{display:flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--linea,#334155);border-radius:9px;background:var(--superficie,#1D2939);color:var(--texto,#F8FAFC);min-height:44px;padding:9px 13px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}.fpr-btn.activo{background:#2563EB;border-color:#2563EB;color:white}.fpr-btn:disabled{opacity:.55;cursor:not-allowed}.fpr-btn:focus-visible,.fpr-scroll:focus-visible{outline:2px solid #14B8A6;outline-offset:3px}
.fpr-opciones{display:flex;gap:8px;flex-wrap:wrap}.fpr-fechas span{display:flex;align-items:center;gap:5px;font-size:12px}.fpr-indicadores{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.fpr-indicador{align-content:start;gap:9px;min-height:158px}.fpr-icono{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:rgba(20,184,166,.12);color:#0D9488}.fpr-indicador.blue .fpr-icono{color:#2563EB;background:rgba(37,99,235,.12)}.fpr-indicador.gold .fpr-icono{color:#D97706;background:rgba(245,185,66,.14)}.fpr-indicador.green .fpr-icono{color:#16A34A;background:rgba(34,197,94,.12)}.fpr-indicador.red .fpr-icono{color:#DC2626;background:rgba(239,68,68,.12)}.fpr-indicador.violet .fpr-icono{color:#8B5CF6;background:rgba(139,92,246,.14)}
.fpr-valor{font-size:clamp(22px,3vw,32px);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.fpr-alerta,.fpr-aviso{display:flex;align-items:flex-start;border-left:3px solid #F5B942;gap:10px}.fpr-aviso{border-left-color:#14B8A6}.fpr-alerta svg,.fpr-aviso svg{flex-shrink:0;color:var(--marca,#14B8A6)}.fpr-alerta svg{color:#D97706}.fpr-alerta p,.fpr-aviso p{margin-top:5px}.fpr-grid-dos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.fpr-grid-tres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.fpr-celda{min-width:0;padding:12px;border:1px solid var(--linea,#334155);border-radius:10px;display:grid;gap:6px}.fpr-celda>strong{font-size:16px;overflow-wrap:anywhere}.fpr-linea{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0;font-size:13px}.fpr-linea span{overflow-wrap:anywhere}.fpr-linea strong,.fpr-linea b{font-variant-numeric:tabular-nums;flex-shrink:0;text-align:right}.fpr-tabla{display:grid;gap:8px}.fpr-tabla .fpr-linea{padding:11px;border:1px solid var(--linea,#334155);border-radius:8px}
.fpr-leyenda{display:flex;flex-wrap:wrap;gap:12px;font-size:12px}.fpr-leyenda span{display:flex;gap:5px;align-items:center}.fpr-leyenda i{width:10px;height:10px;border-radius:3px}.venta{background:#14B8A6}.reembolso{background:#F5B942}.contracargo{background:#EF4444}.fpr-scroll{overflow-x:auto;padding:4px 0 8px;min-width:0}.fpr-grafica{display:flex;gap:12px;align-items:end;padding:8px 4px}.fpr-grupo{display:grid;gap:8px;flex:1;min-width:71px;text-align:center;font-size:10px;color:var(--muted,#94A3B8)}.fpr-barras{display:flex;gap:3px;align-items:end;justify-content:center}.fpr-subbarra{flex:1;min-width:18px;display:grid;grid-template-rows:19px 125px;text-align:center;color:var(--texto,#F8FAFC);font-variant-numeric:tabular-nums}.fpr-subbarra>span{font-size:11px;overflow:hidden;text-overflow:ellipsis}.fpr-pista{border-bottom:1px solid var(--linea,#334155);display:flex;align-items:flex-end;justify-content:center;background:repeating-linear-gradient(to top,transparent 0,transparent 30px,var(--linea,#334155) 30px,var(--linea,#334155) 31px)}.fpr-barra{width:78%;max-width:24px;border-radius:4px 4px 0 0}
.fpr-senal{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px;border:1px solid var(--linea,#334155);border-radius:9px;min-width:0;font-size:13px}.fpr-senal strong{font-variant-numeric:tabular-nums}.fpr-senal strong.atencion{color:#D97706}.fpr-footer{display:flex;align-items:flex-start;gap:8px;color:var(--muted,#94A3B8);font-size:12px;line-height:1.5}.fpr-spin{animation:fpr-spin 1s linear infinite}@keyframes fpr-spin{to{transform:rotate(360deg)}}
@media(max-width:1050px){.fpr-indicadores{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:650px){.fpr-card{padding:12px}.fpr-grid-dos,.fpr-grid-tres{grid-template-columns:1fr}.fpr-indicador{min-height:148px}.fpr-opciones{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.fpr-opciones.proveedores{grid-template-columns:repeat(3,minmax(0,1fr))}.fpr-header>.fpr-btn{width:100%}}
@media(prefers-reduced-motion:reduce){.fpr-spin{animation:none}}
`;
