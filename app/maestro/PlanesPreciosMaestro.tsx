"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, CalendarRange, ShieldCheck, LockKeyhole, Pencil, RefreshCw, History, CheckCircle2, CircleAlert } from "lucide-react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";

type Idioma = 0 | 1 | 2 | 3 | 4;
type PlanCode = "monthly" | "annual";
type Limites = { active_programs: number; draft_programs: number; monthly_creations: number; program_images: number; program_image_bytes: number; active_promotions: number };
type Plan = { plan_code: PlanCode; currency_code: "USD"; amount_minor: number | null; revision: number; updated_at: string; updated_by: string | null; status: "draft" | "unconfigured"; limits: Limites };
type Cambio = { id: string; plan_code: PlanCode; actor_user_id: string | null; source: "initial_configuration" | "owner"; old_amount_minor: number | null; new_amount_minor: number | null; revision: number; created_at: string };
type Datos = { owner_id: string; publication_enabled: false; plans: Plan[]; history: Cambio[] };
type Factor = { id: string; nombre: string };
type Editor = { plan: PlanCode; revision: number; modo: "set" | "clear"; precio: string };

function centavos(s: string): number | null {
  const limpio = s.trim().replace(",", ".");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(limpio)) return null;
  const [entero, fraccion = ""] = limpio.split(".");
  const n = Number(entero) * 100 + Number(fraccion.padEnd(2,"0"));
  return Number.isSafeInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

export default function PlanesPreciosMaestro({ idioma }: { idioma: Idioma }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [supabase] = useState(() => createMasterBrowserClient());
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [factores, setFactores] = useState<Factor[]>([]);
  const [factor, setFactor] = useState("");
  const [codigo, setCodigo] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [mensaje,setMensaje] = useState<{ok:boolean;estado:string} | null>(null);
  const [historial,setHistorial] = useState(false);
  const secuencia = useRef(0);
  const bloqueado = useRef(false);
  const cuenta = useRef("");
  const formulario = useRef<HTMLFormElement>(null);

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true);
    try {
      const u = await supabase.auth.getUser();
      if (u.error || !u.data.user || (cuenta.current && cuenta.current !== u.data.user.id)) throw new Error("denegado");
      const r = await supabase.rpc("fp_master_plan_prices_overview_v1");
      const f = await supabase.auth.mfa.listFactors();
      if (turno !== secuencia.current) return;
      const d = r.data as Datos | null;
      if (r.error || !d || d.owner_id !== u.data.user.id || d.publication_enabled !== false ||
        !Array.isArray(d.plans) || d.plans.length !== 2 ||
        !d.plans.some(p=>p.plan_code==="monthly") || !d.plans.some(p=>p.plan_code==="annual") ||
        !Array.isArray(d.history) || f.error) throw new Error("no_disponible");
      cuenta.current = u.data.user.id;
      setDatos(d);
      const lista = f.data.totp.filter(x=>x.status==="verified").map((x,i)=>({id:x.id,nombre:x.friendly_name||"TOTP "+(i+1)}));
      setFactores(lista); setFactor(lista[0]?.id ?? "");
    } catch {
      if (turno===secuencia.current) { setDatos(null); setFactores([]); setMensaje({ok:false,estado:"no_disponible"}); }
    } finally { if (turno===secuencia.current) setCargando(false); }
  }, [supabase]);

  useEffect(() => {
    void cargar();
    return () => { secuencia.current++; };
  }, [cargar]);
  useEffect(()=>{
    if (editor) formulario.current?.scrollIntoView({block:"nearest",behavior:"smooth"});
  }, [editor?.plan,editor?.modo]);

  const nombre = (p:PlanCode) => p==="monthly" ?
    t("Plan mensual|Monthly plan|Plano mensal|Offre mensuelle|Piano mensile") :
    t("Plan anual|Annual plan|Plano anual|Offre annuelle|Piano annuale");

  const periodicidad = (p:PlanCode) => p==="monthly" ?
    t("por mes|per month|por mês|par mois|al mese") :
    t("por año|per year|por ano|par an|all'anno");

  function dinero(n:number|null) {
    if (n===null) return t("Sin definir|Not set|Não definido|Non défini|Non definito");
    return new Intl.NumberFormat(["es-CO","en-US","pt-BR","fr-FR","it-IT"][idioma],
      {style:"currency",currency:"USD",currencyDisplay:"code"}).format(n/100);
  }
  const precioMensual = datos?.plans.find(p=>p.plan_code==="monthly")?.amount_minor ?? null;
  const precioAnual = datos?.plans.find(p=>p.plan_code==="annual")?.amount_minor ?? null;
  const totalMeses = precioMensual===null ? null : precioMensual*12;
  const ahorro = totalMeses!==null && precioAnual!==null && totalMeses>precioAnual ? totalMeses-precioAnual : null;
  const porcentaje = ahorro!==null && totalMeses!==null && totalMeses>0 ? Math.round(100*ahorro/totalMeses) : null;

  function fecha(s:string) {
    try { return new Intl.DateTimeFormat(["es-CO","en-US","pt-BR","fr-FR","it-IT"][idioma],
      {dateStyle:"medium",timeStyle:"short",timeZone:"America/Bogota"}).format(new Date(s)); }
    catch { return s; }
  }
  function texto(s:string) {
    switch(s) {
      case "saved": return t("Precio de referencia guardado como borrador. No se modificaron cobros.|Reference price saved as draft. No charges changed.|Preço de referência salvo como rascunho. Cobranças intactas.|Tarif de référence enregistré en brouillon. Aucun paiement modifié.|Prezzo di riferimento salvato come bozza. Addebiti invariati.");
      case "cleared": return t("Borrador de precio retirado.|Price draft cleared.|Rascunho de preço removido.|Brouillon de tarif retiré.|Bozza di prezzo rimossa.");
      case "conflict": return t("El precio cambió en otra sesión. Actualiza y vuelve a editar.|Price changed in another session. Refresh and edit again.|Preço alterado em outra sessão. Atualize e edite novamente.|Tarif modifié dans une autre session. Actualisez et modifiez.|Prezzo modificato in un'altra sessione. Aggiorna e modifica.");
      case "totp": return t("Código del autenticador incorrecto o vencido.|Invalid or expired authenticator code.|Código do autenticador inválido ou expirado.|Code authentificateur incorrect ou expiré.|Codice autenticatore errato o scaduto.");
      case "invalid": return t("Introduce un precio válido mayor que cero, con máximo dos decimales.|Enter a valid price above zero with at most two decimals.|Informe um preço positivo com até duas casas decimais.|Saisissez un prix positif avec deux décimales au maximum.|Inserisci un prezzo positivo con al massimo due decimali.");
      default: return t("No se pudo completar la operación. Verifica tu sesión y actualiza.|Operation unavailable. Verify your session and refresh.|Operação indisponível. Verifique a sessão.|Opération indisponible. Vérifiez votre session.|Operazione non disponibile. Verifica la sessione.");
    }
  }
  function abrir(p:Plan,modo:Editor["modo"]) {
    setEditor({plan:p.plan_code,revision:p.revision,modo,precio:p.amount_minor===null?"":(p.amount_minor/100).toFixed(2)});
    setCodigo("");setConfirmar(false);setMensaje(null);
  }
  function cerrar() { setEditor(null);setCodigo("");setConfirmar(false); }

  async function guardar(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor || !datos || bloqueado.current || codigo.length!==6 || !factor || (editor.modo==="clear"&&!confirmar)) return;
    const monto = editor.modo==="clear" ? null : centavos(editor.precio);
    if (editor.modo==="set"&&monto===null) {setMensaje({ok:false,estado:"invalid"});return;}
    bloqueado.current=true;setOcupado(true);setMensaje(null);
    try {
      const u=await supabase.auth.getUser();
      if (u.error||!u.data.user||u.data.user.id!==cuenta.current) throw new Error();
      const v=await supabase.auth.mfa.challengeAndVerify({factorId:factor,code:codigo});
      setCodigo("");
      if(v.error){setMensaje({ok:false,estado:"totp"});return;}
      const r=await supabase.rpc("fp_master_plan_price_save_v1",{p_plan_code:editor.plan,p_expected_revision:editor.revision,p_amount_minor:monto});
      if(r.error){
        setMensaje({ok:false,estado:r.error.code==="40001"?"conflict":r.error.code==="22023"?"invalid":"no_disponible"});
        if(r.error.code==="40001"){cerrar();await cargar();}
        return;
      }
      setMensaje({ok:true,estado:editor.modo==="clear"?"cleared":"saved"});
      cerrar();await cargar();
    }catch{setMensaje({ok:false,estado:"no_disponible"});}
    finally{bloqueado.current=false;setOcupado(false);}
  }

  return <div className="fpprice">
    <div className="fpprice-top"><div><h2>{t("Configuración comercial de precios|Commercial price settings|Configuração comercial de preços|Configuration commerciale des tarifs|Configurazione commerciale prezzi")}</h2><p>{t("Precios en dólares estadounidenses (USD) para los dos planes de venta.|US dollar (USD) reference prices for the two sales plans.|Preços em dólares dos EUA (USD) para os dois planos de venda.|Tarifs en dollars américains (USD) pour les deux offres.|Prezzi in dollari USA (USD) per i due piani di vendita.")}</p></div>
      <button className="fpprice-btn" type="button" disabled={ocupado||cargando} onClick={()=>{cerrar();setMensaje(null);void cargar();}}><RefreshCw size={17}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button>
    </div>
    <div className="fpprice-notice"><LockKeyhole size={22}/><div><strong>{t("Publicación y cobros deshabilitados|Publication and charges disabled|Publicação e cobranças desativadas|Publication et paiements désactivés|Pubblicazione e addebiti disattivati")}</strong><p>{t("Los importes son borradores de referencia. No cambian las suscripciones existentes, el acceso vitalicio ni los precios de las pasarelas.|Amounts are reference drafts. They do not change existing subscriptions, lifetime access or checkout prices.|Os valores são rascunhos de referência. Não alteram assinaturas, acesso vitalício ou preços das plataformas.|Les montants sont des brouillons. Ils ne modifient ni abonnements, ni accès à vie, ni tarifs de paiement.|Gli importi sono bozze. Non modificano abbonamenti, accessi a vita o prezzi delle piattaforme.")}</p></div></div>
    {mensaje&&<div className={"fpprice-msg "+(mensaje.ok?"ok":"error")} role={mensaje.ok?"status":"alert"}>{texto(mensaje.estado)}</div>}
    {cargando&&<p role="status">{t("Consultando planes...|Loading plans...|Consultando planos...|Chargement des offres...|Caricamento piani...")}</p>}
    {!cargando&&!datos&&<button className="fpprice-btn" type="button" onClick={()=>void cargar()}><RefreshCw size={17}/>{t("Reintentar|Retry|Tentar novamente|Réessayer|Riprova")}</button>}
    {datos&&<>
      <div className="fpprice-grid">
        {datos.plans.map(p=><article key={p.plan_code} className={"fpprice-card "+(p.plan_code==="annual"?"annual":"monthly")}>
          <div className="fpprice-plan-head">{p.plan_code==="monthly"?<CalendarDays size={27}/>:<CalendarRange size={27}/>}<div><h2>{nombre(p.plan_code)}</h2><span>{periodicidad(p.plan_code)}</span></div><span className="fpprice-badge">{p.amount_minor===null?t("Sin configurar|Not set|Não configurado|Non configuré|Non configurato"):t("Borrador|Draft|Rascunho|Brouillon|Bozza")}</span></div>
          <div className="fpprice-amount"><strong>{dinero(p.amount_minor)}</strong><small>{t("Precio de referencia|Reference price|Preço de referência|Tarif de référence|Prezzo di riferimento")}</small>
            {p.plan_code==="annual" && ahorro!==null && totalMeses!==null && porcentaje!==null && <div className="fpprice-saving">
              <small className="fpprice-before">{dinero(totalMeses)} · {t("12 mensualidades|12 monthly payments|12 mensalidades|12 mensualités|12 mensilità")}</small>
              <span>{t("Ahorra|Save|Economize|Économisez|Risparmia")} {porcentaje}% · {dinero(ahorro)}</span>
            </div>}
          </div>
          <div className="fpprice-limits">
            <h3>{t("Capacidad vigente del plan|Current plan capacity|Capacidade vigente do plano|Capacité actuelle de l'offre|Capacità attuale del piano")}</h3>
            {[
              [t("Programas activos|Active programs|Programas ativos|Programmes actifs|Programmi attivi"),p.limits.active_programs],
              [t("Borradores|Drafts|Rascunhos|Brouillons|Bozze"),p.limits.draft_programs],
              [t("Creaciones mensuales|Monthly creations|Criações mensais|Créations mensuelles|Creazioni mensili"),p.limits.monthly_creations],
              [t("Imágenes de programas|Program images|Imagens de programas|Images des programmes|Immagini programmi"),p.limits.program_images],
              [t("Promociones activas|Active promotions|Promoções ativas|Promotions actives|Promozioni attive"),p.limits.active_promotions]
            ].map(([label,num])=><div className="fpprice-limit" key={label}><span><CheckCircle2 size={16}/>{label}</span><strong>{num}</strong></div>)}
            <small>{t("Límites de las reglas existentes; no editables aquí.|Existing rule limits; not editable here.|Limites das regras existentes; não editáveis aqui.|Limites des règles existantes; non modifiables ici.|Limiti delle regole esistenti; non modificabili qui.")}</small>
          </div>
          <div className="fpprice-actions"><button className="fpprice-btn primary" type="button" disabled={ocupado||cargando||!!editor||!factores.length} onClick={()=>abrir(p,"set")}><Pencil size={16}/>{p.amount_minor===null?t("Configurar precio|Set price|Configurar preço|Définir le tarif|Imposta prezzo"):t("Editar borrador|Edit draft|Editar rascunho|Modifier le brouillon|Modifica bozza")}</button>
            {p.amount_minor!==null&&<button className="fpprice-btn" type="button" disabled={ocupado||cargando||!!editor||!factores.length} onClick={()=>abrir(p,"clear")}>{t("Retirar borrador|Clear draft|Remover rascunho|Retirer le brouillon|Rimuovi bozza")}</button>}
          </div>
        </article>)}
      </div>
      {editor&&<form className="fpprice-card fpprice-editor" ref={formulario} onSubmit={guardar}>
        <h2>{nombre(editor.plan)} · {t("Confirmar borrador|Confirm draft|Confirmar rascunho|Confirmer le brouillon|Conferma bozza")}</h2>
        {editor.modo==="set"?<label>{t("Precio total del período (USD)|Total period price (USD)|Preço total do período (USD)|Prix total de la période (USD)|Prezzo totale del periodo (USD)")}<input type="text" inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={11} value={editor.precio} onChange={e=>setEditor({...editor,precio:e.target.value})} disabled={ocupado} required/></label>:
          <label className="fpprice-check"><input type="checkbox" required checked={confirmar} onChange={e=>setConfirmar(e.target.checked)} disabled={ocupado}/><span>{t("Confirmo retirar solo el borrador de precio. No se afecta a ningún negocio.|I confirm clearing only the draft price. No business is affected.|Confirmo remover apenas o preço em rascunho. Nenhuma empresa é afetada.|Je confirme retirer uniquement le brouillon. Aucune entreprise n'est affectée.|Confermo di rimuovere solo la bozza. Nessuna azienda è interessata.")}</span></label>}
        <p>{t("Verifica tu identidad para guardar un cambio de precio.|Verify your identity to save a price change.|Verifique sua identidade para salvar a alteração.|Vérifiez votre identité pour enregistrer le tarif.|Verifica la tua identità per salvare il prezzo.")}</p>
        <label>{t("Autenticador verificado|Verified authenticator|Autenticador verificado|Authentificateur vérifié|Autenticatore verificato")}<select value={factor} disabled={ocupado} onChange={e=>{setFactor(e.target.value);setCodigo("");}}>{factores.map(f=><option value={f.id} key={f.id}>{f.nombre}</option>)}</select></label>
        <label>{t("Código del autenticador (6 dígitos)|Authenticator code (6 digits)|Código do autenticador (6 dígitos)|Code authentificateur (6 chiffres)|Codice autenticatore (6 cifre)")}<input className="fpprice-code" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={codigo} disabled={ocupado} onChange={e=>setCodigo(e.target.value.replace(/\D/g,"").slice(0,6))}/></label>
        <div className="fpprice-actions"><button className="fpprice-btn" type="button" disabled={ocupado} onClick={cerrar}>{t("Cancelar|Cancel|Cancelar|Annuler|Annulla")}</button><button className="fpprice-btn primary" type="submit" disabled={ocupado||cargando||!factor||codigo.length!==6||(editor.modo==="clear"&&!confirmar)||(editor.modo==="set"&&centavos(editor.precio)===null)}><ShieldCheck size={17}/>{t("Confirmar y guardar|Confirm and save|Confirmar e salvar|Confirmer et enregistrer|Conferma e salva")}</button></div>
      </form>}
      <div className="fpprice-card fpprice-lifetime"><ShieldCheck size={24}/><div><h2>{t("Licencias vitalicias|Lifetime licenses|Licenças vitalícias|Licences à vie|Licenze a vita")}</h2><p>{t("No se comercializan en esta edición. Las licencias existentes conservan sus beneficios y no se modifican desde esta pantalla.|Not sold in this edition. Existing licenses retain their benefits and are not modified here.|Não comercializadas nesta edição. Licenças existentes preservam benefícios e não são alteradas aqui.|Non commercialisées dans cette édition. Les licences existantes gardent leurs avantages.|Non commercializzate in questa edizione. Le licenze esistenti mantengono i loro vantaggi.")}</p></div></div>
      <div className="fpprice-card"><button className="fpprice-history-toggle" type="button" onClick={()=>setHistorial(!historial)} aria-expanded={historial}><History size={20}/><strong>{t("Historial de cambios de precio|Price change history|Histórico de preços|Historique des tarifs|Cronologia prezzi")}</strong><span>{historial?"−":"+"}</span></button>
        {historial&&<div className="fpprice-history">{datos.history.length===0?<p>{t("Todavía no se han realizado cambios.|No changes yet.|Nenhuma alteração até agora.|Aucune modification pour le moment.|Nessuna modifica per ora.")}</p>:datos.history.map(h=><div className="fpprice-event" key={h.id}><strong>{nombre(h.plan_code)}</strong><span>{dinero(h.old_amount_minor)} → {dinero(h.new_amount_minor)}</span><small>{fecha(h.created_at)} · {t("Hora Bogotá|Bogotá time|Horário de Bogotá|Heure de Bogotá|Ora di Bogotá")} · {t("Responsable|Actor|Responsável|Responsable|Responsabile")}: {h.source==="initial_configuration"?t("Configuración inicial|Initial configuration|Configuração inicial|Configuration initiale|Configurazione iniziale"):h.actor_user_id?h.actor_user_id.slice(0,8)+"…":t("No disponible|Unavailable|Indisponível|Indisponible|Non disponibile")}</small></div>)}</div>}
      </div>
    </>}
    <div className="fpprice-card fpprice-lifetime"><CircleAlert size={23}/><div><h2>{t("Integración de ventas|Sales integration|Integração de vendas|Intégration commerciale|Integrazione vendite")}</h2><p>{t("Hotmart y 99 Tribu se configurarán por separado. La página comercial utilizará los precios publicados únicamente cuando se complete la conexión y validación del checkout.|Hotmart and 99 Tribu will be configured separately. The sales website will use published prices only after checkout integration and verification.|Hotmart e 99 Tribu serão configurados separadamente. A página comercial usará preços publicados após integração e validação.|Hotmart et 99 Tribu seront configurés séparément. Le site utilisera les tarifs publiés seulement après validation du paiement.|Hotmart e 99 Tribu saranno configurati separatamente. Il sito userà i prezzi pubblicati solo dopo la verifica del checkout.")}</p></div></div>
    <style>{CSS}</style>
  </div>;
}
const CSS = `
.fpprice{display:grid;gap:16px;min-width:0;color:var(--texto);overflow-wrap:break-word}
.fpprice h2,.fpprice h3,.fpprice p{margin:0}.fpprice h2{font-size:18px;line-height:1.4}.fpprice h3{font-size:14px}.fpprice p,.fpprice small,.fpprice-plan-head div span{color:var(--muted);line-height:1.5;font-size:13px}
.fpprice-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}.fpprice-top>div{display:grid;gap:5px;flex:1;min-width:min(220px,100%)}
.fpprice-notice{display:flex;align-items:flex-start;gap:10px;padding:12px;border:1px solid var(--linea);border-left:3px solid #F5B942;border-radius:10px;background:var(--superficie)}.fpprice-notice>svg{color:#D6A127;flex-shrink:0}.fpprice-notice>div{display:grid;gap:4px}
.fpprice-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;min-width:0}
.fpprice-card{display:grid;gap:15px;background:var(--superficie);border:1px solid var(--linea);border-radius:15px;padding:16px;min-width:0;max-width:100%;box-sizing:border-box}
.fpprice-card.monthly{border-top:3px solid #14B8A6}.fpprice-card.annual{border-top:3px solid #F5B942}
.fpprice-plan-head{display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap;min-width:0}.fpprice-plan-head>svg{color:var(--marca);flex-shrink:0}.fpprice-card.annual .fpprice-plan-head>svg{color:#D6A127}.fpprice-plan-head>div{flex:1;min-width:0;display:grid;gap:2px}.fpprice-badge{padding:5px 8px;border-radius:20px;font-size:11px;background:#FEF3C7;color:#92400E;white-space:nowrap}
.fpprice-amount{display:grid;gap:4px;padding:14px 0;border-block:1px solid var(--linea);min-width:0}.fpprice-amount strong{font-size:clamp(22px,3vw,32px);line-height:1.25;font-variant-numeric:tabular-nums}
.fpprice-saving{display:grid;gap:6px;justify-items:start;padding-top:5px}.fpprice-saving .fpprice-before{text-decoration:line-through}.fpprice-saving span{background:#DCFCE7;color:#166534;border-radius:18px;padding:5px 10px;font-size:12px;font-weight:700}
.fpprice-limits{display:grid;gap:10px;min-width:0}.fpprice-limit{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.fpprice-limit>span{display:flex;gap:7px;align-items:flex-start;min-width:0}.fpprice-limit>span svg{color:var(--marca);flex-shrink:0}.fpprice-limit strong{font-variant-numeric:tabular-nums}
.fpprice-btn{display:flex;justify-content:center;align-items:center;gap:7px;border:1px solid var(--linea);background:var(--superficie);color:var(--texto);min-height:42px;padding:10px 12px;border-radius:9px;font-weight:650;font-size:13px;cursor:pointer}.fpprice-btn.primary{background:#14B8A6;color:#111827;border-color:#14B8A6}.fpprice-btn:disabled{opacity:.48;cursor:not-allowed}.fpprice-actions{display:flex;gap:8px;flex-wrap:wrap}.fpprice-actions>.primary{flex:1}
.fpprice-editor label{display:grid;gap:7px;font-size:14px}.fpprice-editor input:not([type=checkbox]),.fpprice-editor select{box-sizing:border-box;width:100%;min-width:0;max-width:100%;padding:11px;border-radius:9px;border:1px solid var(--linea);background:var(--fondo);color:var(--texto);font:inherit}
.fpprice-editor input.fpprice-code{text-align:center;font-size:20px;letter-spacing:6px}.fpprice-editor label.fpprice-check{display:grid;grid-template-columns:20px minmax(0,1fr);align-items:start;gap:8px}.fpprice-check>input[type=checkbox]{margin:2px 0 0;width:18px;min-width:18px;max-width:18px;height:18px;padding:0;accent-color:#14B8A6}
.fpprice-lifetime{display:flex;align-items:flex-start;gap:12px}.fpprice-lifetime>svg{color:var(--marca);flex-shrink:0}.fpprice-lifetime>div{display:grid;gap:5px;min-width:0}
.fpprice-history-toggle{background:none;border:0;padding:0;color:var(--texto);display:flex;gap:9px;align-items:center;text-align:left;width:100%;cursor:pointer}.fpprice-history-toggle>svg{color:var(--marca);flex-shrink:0}.fpprice-history-toggle>strong{flex:1}.fpprice-history{display:grid;gap:10px}.fpprice-event{border-top:1px solid var(--linea);padding-top:10px;display:grid;gap:5px;font-size:14px}
.fpprice-msg{padding:12px;border:1px solid var(--linea);background:var(--superficie);border-radius:10px;font-size:14px}.fpprice-msg.ok{border-color:#14B8A6}.fpprice-msg.error{border-color:#EF4444}
@media(max-width:950px){.fpprice-grid{grid-template-columns:minmax(0,1fr)}}@media(max-width:560px){.fpprice-card{padding:12px}.fpprice-actions>*{flex:1}.fpprice-top>.fpprice-btn{width:100%}}
`;
