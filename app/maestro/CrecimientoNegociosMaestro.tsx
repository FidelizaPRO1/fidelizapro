"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Building2, TrendingUp, CheckCircle2, BarChart3, Globe, LayoutGrid, RefreshCw, ShieldCheck, CircleAlert, CalendarDays, Clock } from "lucide-react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Dias = 7 | 30 | 90 | 365;
type Conteo = { registered_total: number; active_now: number; new_current: number };
type Metricas = Conteo & {
  inactive_now: number; new_previous: number; change_count: number;
  change_percent: number | null;
  comparison_status: "no_registrations" | "no_previous_baseline" | "comparable";
};
type Punto = { start_date: string; end_date: string; registrations: number };
type Pais = Conteo & { country_code: string | null };
type Categoria = Conteo & { category_id: string | null; category_name: string | null };
type Crecimiento = {
  owner_id: string; scope: "business_growth_read_only_non_demo"; read_only: true;
  timezone: "America/Bogota"; as_of: string;
  period: { days: Dias; start_date: string; end_date: string; previous_start_date: string;
    previous_end_date: string; bucket: "day" | "week" | "month"; today_partial: true };
  metrics: Metricas; series: Punto[]; countries: Pais[]; categories: Categoria[];
  data_notes: { demo_excluded: true; active_metrics_are_current: true; registrations_not_sales: true };
};
const LOCALES = ["es-CO", "en-US", "pt-BR", "fr-FR", "it-IT"] as const;
const PERIODOS: Dias[] = [7, 30, 90, 365];

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const cantidad = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const fechaISO = (v: unknown): v is string => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
function conteo(v: unknown): v is Record<string, unknown> & Conteo {
  return esObjeto(v) && cantidad(v.registered_total) && cantidad(v.active_now) &&
    cantidad(v.new_current) && v.active_now <= v.registered_total && v.new_current <= v.registered_total;
}
function esCrecimiento(v: unknown, owner: string, dias: Dias): v is Crecimiento {
  if (!esObjeto(v) || v.owner_id !== owner || v.scope !== "business_growth_read_only_non_demo" ||
      v.read_only !== true || v.timezone !== "America/Bogota" ||
      typeof v.as_of !== "string" || !Number.isFinite(Date.parse(v.as_of))) return false;

  const p = v.period; const m = v.metrics; const notas = v.data_notes;
  if (!esObjeto(p) || p.days !== dias || !fechaISO(p.start_date) || !fechaISO(p.end_date) ||
      !fechaISO(p.previous_start_date) || !fechaISO(p.previous_end_date) ||
      p.start_date > p.end_date || p.previous_end_date >= p.start_date ||
      p.previous_start_date > p.previous_end_date || p.today_partial !== true ||
      p.bucket !== (dias <= 30 ? "day" : dias === 90 ? "week" : "month")) return false;
  if (!esObjeto(notas) || notas.demo_excluded !== true || notas.active_metrics_are_current !== true ||
      notas.registrations_not_sales !== true) return false;
  if (!esObjeto(m) || !conteo(m) || !cantidad(m.inactive_now) || !cantidad(m.new_previous) ||
      m.active_now + m.inactive_now !== m.registered_total ||
      m.change_count !== m.new_current - m.new_previous) return false;
  if (m.new_previous === 0) {
    if (m.change_percent !== null || m.comparison_status !==
        (m.new_current === 0 ? "no_registrations" : "no_previous_baseline")) return false;
  } else {
    if (m.comparison_status !== "comparable" || typeof m.change_percent !== "number" ||
        !Number.isFinite(m.change_percent) ||
        Math.abs(m.change_percent - 100 * (m.new_current - m.new_previous) / m.new_previous) > 0.00501) return false;
  }

  if (!Array.isArray(v.series) || !v.series.length || v.series.length > 365) return false;
  let anterior = "";
  let suma = 0;
  for (const punto of v.series) {
    if (!esObjeto(punto) || !fechaISO(punto.start_date) || !fechaISO(punto.end_date) ||
        punto.start_date < p.start_date || punto.end_date > p.end_date ||
        punto.start_date > punto.end_date || punto.start_date <= anterior ||
        !cantidad(punto.registrations)) return false;
    anterior = punto.end_date; suma += punto.registrations;
  }
  if (suma !== m.new_current || v.series[0].start_date !== p.start_date ||
      anterior !== p.end_date) return false;

  if (!Array.isArray(v.countries) || !Array.isArray(v.categories)) return false;
  const paises: Pais[] = [];
  for (const item of v.countries) {
    if (!esObjeto(item) || !conteo(item) ||
        !(item.country_code === null || (typeof item.country_code === "string" &&
          /^[A-Z]{2}$/.test(item.country_code)))) return false;
    paises.push(item as Pais);
  }
  const categorias: Categoria[] = [];
  for (const item of v.categories) {
    if (!esObjeto(item) || !conteo(item) ||
        !(item.category_id === null || typeof item.category_id === "string") ||
        !(item.category_name === null || typeof item.category_name === "string")) return false;
    categorias.push(item as Categoria);
  }
  const sumar = (filas: Conteo[]) =>
    filas.reduce((a,f) => a+f.registered_total,0) === m.registered_total &&
    filas.reduce((a,f) => a+f.active_now,0) === m.active_now &&
    filas.reduce((a,f) => a+f.new_current,0) === m.new_current;
  return sumar(paises) && sumar(categorias) &&
    new Set(paises.map(f=>f.country_code)).size === paises.length &&
    new Set(categorias.map(f=>f.category_id)).size === categorias.length;
}

export default function CrecimientoNegociosMaestro({ idioma }: { idioma: Idioma }) {
  const locale = LOCALES[idioma] ?? LOCALES[0];
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [dias, setDias] = useState<Dias>(30);
  const [supabase] = useState(() => createMasterBrowserClient());
  const [datos, setDatos] = useState<Crecimiento | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const secuencia = useRef(0);
  const cuenta = useRef("");
  const ocupado = useRef(false);
  const periodoRef = useRef<Dias>(30);
  const formatoNumero = new Intl.NumberFormat(locale);
  const numero = (v: number) => formatoNumero.format(v);
  const fecha = (v: string) => new Intl.DateTimeFormat(locale, {
    day:"numeric", month:"short", year:"numeric", timeZone:"UTC"
  }).format(new Date(v+"T00:00:00Z"));
  const fechaCorta = (v: string) => new Intl.DateTimeFormat(locale, {
    day:"numeric", month:"short", timeZone:"UTC"
  }).format(new Date(v+"T00:00:00Z"));
  const actualizado = (v: string) => new Intl.DateTimeFormat(locale, {
    day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", timeZone:"America/Bogota"
  }).format(new Date(v));

  const cargar = useCallback(async (periodo: Dias, reemplazar = false) => {
    if (ocupado.current && !reemplazar) return;
    ocupado.current = true;
    const turno = ++secuencia.current;
    setCargando(true); setError(false);
    if (reemplazar) setDatos(null);
    try {
      const u = await supabase.auth.getUser();
      if (turno !== secuencia.current) return;
      if (u.error || !u.data.user || (cuenta.current && cuenta.current !== u.data.user.id)) {
        throw new Error("Acceso no autorizado");
      }
      cuenta.current = u.data.user.id;
      const r = await supabase.rpc("fp_master_business_growth_v1", { p_days: periodo });
      if (turno !== secuencia.current) return;
      if (r.error || !esCrecimiento(r.data, cuenta.current, periodo)) throw new Error("Respuesta no valida");
      const comprobacion = await supabase.auth.getUser();
      if (turno !== secuencia.current) return;
      if (comprobacion.error || comprobacion.data.user?.id !== cuenta.current) throw new Error("Acceso no autorizado");
      setDatos(r.data);
    } catch {
      if (turno === secuencia.current) { setDatos(null); setError(true); }
    } finally {
      if (turno === secuencia.current) { ocupado.current = false; setCargando(false); }
    }
  }, [supabase]);

  useEffect(() => {
    void cargar(periodoRef.current, true);
    function refrescar() {
      if (document.visibilityState === "visible") void cargar(periodoRef.current);
    }
    const timer = window.setInterval(refrescar, 60000);
    document.addEventListener("visibilitychange", refrescar);
    const { data:{ subscription } } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_OUT" || (cuenta.current && sesion?.user?.id !== cuenta.current)) {
        secuencia.current++; ocupado.current = false; setDatos(null); setError(true); setCargando(false);
      }
    });
    return () => {
      secuencia.current++; ocupado.current = false; window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refrescar); subscription.unsubscribe();
    };
  }, [cargar, supabase]);

  function cambiarPeriodo(nuevo: Dias) {
    if (nuevo === periodoRef.current) return;
    periodoRef.current = nuevo;
    setDias(nuevo);
    void cargar(nuevo, true);
  }
  const etiquetaPeriodo = (d: Dias) => d === 365
    ? t("365 días|365 days|365 dias|365 jours|365 giorni")
    : numero(d) + " " + t("días|days|dias|jours|giorni");
  const m = datos?.metrics;
  const porcentaje = m?.change_percent === null || m?.change_percent === undefined
    ? "—" : new Intl.NumberFormat(locale, { style:"percent", maximumFractionDigits:2,
      signDisplay:"exceptZero" }).format(m.change_percent/100);
  const detalleComparacion = !m ? "—" : m.comparison_status === "no_previous_baseline"
    ? t("Sin base previa para calcular porcentaje|No prior baseline for percentage|Sem base anterior para percentual|Pas de référence précédente|Nessuna base precedente")
    : m.comparison_status === "no_registrations"
      ? t("Sin registros en ambos periodos|No registrations in either period|Sem registros nos dois períodos|Aucune inscription dans les deux périodes|Nessuna iscrizione nei due periodi")
      : t("Frente al periodo anterior|Compared with previous period|Em relação ao período anterior|Par rapport à la période précédente|Rispetto al periodo precedente");
  const paisNombre = (codigo: string | null) => {
    if (!codigo) return t("Sin país registrado|Country not recorded|País não informado|Pays non renseigné|Paese non registrato");
    try { return new Intl.DisplayNames([locale], { type:"region" }).of(codigo) ?? codigo; }
    catch { return codigo; }
  };
  const maximo = Math.max(1,...(datos?.series.map(p=>p.registrations) ?? []));
  const indicadores = [
    { Icono:Building2, color:"teal", titulo:t("Negocios registrados|Registered businesses|Empresas cadastradas|Entreprises inscrites|Attività registrate"), valor:m ? numero(m.registered_total) : "—", detalle:t("Total actual, sin demostraciones|Current total, excluding demos|Total atual, sem demonstrações|Total actuel, hors démonstrations|Totale attuale, escluse demo") },
    { Icono:TrendingUp, color:"blue", titulo:t("Nuevos negocios|New businesses|Novas empresas|Nouvelles entreprises|Nuove attività"), valor:m ? numero(m.new_current) : "—", detalle:t("Altas en el periodo seleccionado|Registrations in selected period|Cadastros no período selecionado|Inscriptions sur la période|Iscrizioni nel periodo") },
    { Icono:CheckCircle2, color:"green", titulo:t("Negocios activos actuales|Currently active businesses|Empresas ativas atualmente|Entreprises actives actuellement|Attività attive ora"), valor:m ? numero(m.active_now) : "—", detalle:t("Estado actual de la membresía|Current membership status|Estado atual da assinatura|État actuel de l’abonnement|Stato attuale dell’abbonamento") },
    { Icono:BarChart3, color:"gold", titulo:t("Variación de registros|Registration change|Variação de cadastros|Variation des inscriptions|Variazione iscrizioni"), valor:porcentaje, detalle:detalleComparacion },
  ];

  function distribucion(titulo: string, filas: {id:string; nombre:string; metricas:Conteo}[], Icono: typeof Globe) {
    const total = m?.new_current ?? 0;
    return <article className="fpg-card">
      <div className="fpg-heading"><Icono size={22}/><h3>{titulo}</h3></div>
      {filas.length === 0 ? <p className="fpg-muted">{t("Sin datos registrados|No recorded data|Sem dados registrados|Aucune donnée enregistrée|Nessun dato registrato")}</p> :
        <div className="fpg-distribucion">
          {filas.map(f => {
            const share = total ? 100*f.metricas.new_current/total : 0;
            return <div className="fpg-fila" key={f.id}>
              <div className="fpg-fila-title"><strong>{f.nombre}</strong><strong>{numero(f.metricas.new_current)}</strong></div>
              <div className="fpg-barra"><span style={{width:share+"%"}}/></div>
              <p className="fpg-muted">{t("Total|Total|Total|Total|Totale")}: {numero(f.metricas.registered_total)} · {t("Activos ahora|Active now|Ativas agora|Actives maintenant|Attive ora")}: {numero(f.metricas.active_now)}</p>
            </div>;
          })}
        </div>}
      <p className="fpg-muted">{t("Las barras representan nuevas altas del periodo.|Bars represent new registrations in the period.|As barras representam novos cadastros do período.|Les barres représentent les nouvelles inscriptions de la période.|Le barre rappresentano le nuove iscrizioni del periodo.")}</p>
    </article>;
  }

  const visible = datos?.period.days === dias ? datos : null;
  return <section className="fpg" aria-busy={cargando}>
    <header className="fpg-header">
      <div className="fpg-heading"><TrendingUp size={29}/><div><h2>{t("Crecimiento de negocios|Business growth|Crescimento de empresas|Croissance des entreprises|Crescita delle attività")}</h2>
        <p className="fpg-muted">{t("Registros, actividad y distribución|Registrations, activity and distribution|Cadastros, atividade e distribuição|Inscriptions, activité et répartition|Iscrizioni, attività e distribuzione")}</p></div></div>
      <button className="fpg-btn" type="button" disabled={cargando} onClick={()=>void cargar(dias,true)}>
        <RefreshCw size={17} className={cargando ? "fpg-girar" : ""}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}
      </button>
    </header>
    <div className="fpg-card fpg-filtros">
      <div className="fpg-heading"><CalendarDays size={20}/><strong>{t("Periodo|Period|Período|Période|Periodo")}</strong></div>
      <div className="fpg-opciones" role="group" aria-label={t("Periodo de análisis|Analysis period|Período de análise|Période d’analyse|Periodo di analisi")}>
        {PERIODOS.map(d=><button type="button" key={d} aria-pressed={dias===d} className={"fpg-btn "+(dias===d?"activo":"")} onClick={()=>cambiarPeriodo(d)}>{etiquetaPeriodo(d)}</button>)}
      </div>
      {visible && <div className="fpg-fechas">
        <span>{fecha(visible.period.start_date)} – {fecha(visible.period.end_date)}</span>
        <span className="fpg-muted"><Clock size={14}/> {t("Actualizado|Updated|Atualizado|Actualisé|Aggiornato")}: {actualizado(visible.as_of)} · Bogotá</span>
      </div>}
    </div>

    {error && <div className="fpg-card fpg-alerta" role="alert"><CircleAlert size={24}/><div>
      <strong>{t("No fue posible consultar las estadísticas|Statistics could not be loaded|Não foi possível consultar as estatísticas|Impossible de charger les statistiques|Impossibile caricare le statistiche")}</strong>
      <p>{t("Verifica tu sesión maestra y vuelve a actualizar. No se muestran cifras sin confirmar.|Check your master session and refresh. Unconfirmed figures are not displayed.|Verifique sua sessão mestre e atualize. Números não confirmados não são exibidos.|Vérifiez votre session maître et actualisez. Aucun chiffre non confirmé n’est affiché.|Verifica la sessione master e aggiorna. I valori non confermati non vengono mostrati.")}</p>
      </div></div>}
    {cargando && !visible && !error && <div className="fpg-card" role="status"><p>{t("Consultando datos autorizados…|Loading authorized data…|Consultando dados autorizados…|Chargement des données autorisées…|Caricamento dati autorizzati…")}</p></div>}
    <div className="fpg-indicadores">
      {indicadores.map(({Icono,color,titulo,valor,detalle})=><article className={"fpg-card fpg-indicador "+color} key={titulo}>
        <div className="fpg-icono"><Icono size={24}/></div><strong className="fpg-valor">{visible ? valor : "—"}</strong>
        <h3>{titulo}</h3><p className="fpg-muted">{visible ? detalle : t("Datos pendientes|Data pending|Dados pendentes|Données en attente|Dati in attesa")}</p>
      </article>)}
    </div>
    {visible && m && <>
      <article className="fpg-card">
        <div className="fpg-heading"><BarChart3 size={24}/><div><h3>{t("Evolución de nuevos negocios|New business trend|Evolução de novas empresas|Évolution des nouvelles entreprises|Andamento nuove attività")}</h3>
          <p className="fpg-muted">{visible.period.bucket==="day"?t("Por día|By day|Por dia|Par jour|Per giorno"):visible.period.bucket==="week"?t("Por semana|By week|Por semana|Par semaine|Per settimana"):t("Por mes|By month|Por mês|Par mois|Per mese")}</p></div></div>
        <div className="fpg-grafica-scroll" tabIndex={0} aria-label={t("Gráfica de registros|Registration chart|Gráfico de cadastros|Graphique des inscriptions|Grafico iscrizioni")}>
          <div className="fpg-grafica" style={{minWidth:Math.max(280,visible.series.length*48)}}>
            {visible.series.map(p=><div className="fpg-columna" key={p.start_date} title={fecha(p.start_date)+" – "+fecha(p.end_date)+": "+numero(p.registrations)}>
              <span className="fpg-col-valor">{numero(p.registrations)}</span>
              <div className="fpg-col-pista"><div className="fpg-col-barra" style={{height:100*p.registrations/maximo+"%"}}/></div>
              <span className="fpg-col-fecha">{fechaCorta(p.start_date)}</span>
            </div>)}
          </div>
        </div>
        {m.new_current === 0 && <p className="fpg-muted">{t("No hay nuevas altas en este periodo.|No new registrations in this period.|Sem novos cadastros neste período.|Aucune nouvelle inscription sur cette période.|Nessuna nuova iscrizione nel periodo.")}</p>}
        <div className="fpg-comparacion">
          <div><span className="fpg-muted">{t("Periodo actual|Current period|Período atual|Période actuelle|Periodo attuale")}</span><strong>{numero(m.new_current)}</strong></div>
          <div><span className="fpg-muted">{t("Periodo anterior|Previous period|Período anterior|Période précédente|Periodo precedente")}</span><strong>{numero(m.new_previous)}</strong><small>{fecha(visible.period.previous_start_date)} – {fecha(visible.period.previous_end_date)}</small></div>
          <div><span className="fpg-muted">{t("Diferencia de altas|Registration difference|Diferença de cadastros|Différence d’inscriptions|Differenza iscrizioni")}</span><strong>{m.change_count>0?"+":""}{numero(m.change_count)}</strong></div>
        </div>
        <p className="fpg-muted">{t("Hoy es parcial. Se compara con el mismo tiempo transcurrido del periodo anterior. Las altas no equivalen a ventas.|Today is partial. Comparison uses the same elapsed time in the previous period. Registrations are not sales.|Hoje é parcial. Comparação com o mesmo tempo decorrido do período anterior. Cadastros não são vendas.|Aujourd’hui est partiel. Comparaison avec le même temps écoulé de la période précédente. Les inscriptions ne sont pas des ventes.|Oggi è parziale. Confronto con lo stesso tempo trascorso nel periodo precedente. Le iscrizioni non sono vendite.")}</p>
      </article>
      <div className="fpg-grid-dos">
        {distribucion(t("Negocios por país|Businesses by country|Empresas por país|Entreprises par pays|Attività per paese"),visible.countries.map(c=>({id:c.country_code??"unknown",nombre:paisNombre(c.country_code),metricas:c})),Globe)}
        {distribucion(t("Categorías comerciales|Business categories|Categorias comerciais|Catégories commerciales|Categorie commerciali"),visible.categories.map(c=>({id:c.category_id??"unknown",nombre:c.category_name??t("Sin categoría registrada|Category not recorded|Categoria não informada|Catégorie non renseignée|Categoria non registrata"),metricas:c})),LayoutGrid)}
      </div>
    </>}
    <footer className="fpg-protegido"><ShieldCheck size={18}/><span>{t("Consulta protegida · Solo datos agregados · Demostraciones excluidas · Actualización cada minuto con la pantalla visible|Protected query · Aggregate data only · Demos excluded · Refresh every minute while visible|Consulta protegida · Somente dados agregados · Demonstrações excluídas · Atualização a cada minuto com tela visível|Consultation protégée · Données agrégées uniquement · Démonstrations exclues · Actualisation chaque minute si visible|Consultazione protetta · Solo dati aggregati · Demo escluse · Aggiornamento ogni minuto se visibile")}</span></footer>
    <style>{CSS}</style>
  </section>;
}
const CSS = `
.fpg{display:grid;gap:16px;min-width:0;max-width:100%;color:var(--texto,#F8FAFC)}
.fpg,.fpg *{box-sizing:border-box}.fpg h2,.fpg h3,.fpg p{margin:0}.fpg h2{font-size:22px}.fpg h3{font-size:16px;line-height:1.35}.fpg p,.fpg-muted,.fpg small{font-size:13px;line-height:1.45}.fpg-muted,.fpg small{color:var(--muted,#94A3B8)}
.fpg-header,.fpg-fechas{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.fpg-heading{display:flex;align-items:center;gap:10px;min-width:0}.fpg-heading svg,.fpg-protegido svg{color:var(--marca,#14B8A6);flex-shrink:0}.fpg-heading>div{display:grid;gap:5px}
.fpg-card{background:var(--superficie,#1D2939);border:1px solid var(--linea,#334155);border-radius:14px;padding:17px;display:grid;gap:13px;min-width:0}
.fpg-btn{display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;border:1px solid var(--linea,#334155);border-radius:9px;background:var(--superficie,#1D2939);color:var(--texto,#F8FAFC);font:inherit;font-size:13px;font-weight:600;cursor:pointer;padding:8px 13px}
.fpg-btn.activo{background:#2563EB;color:#fff;border-color:#2563EB}.fpg-btn:disabled{opacity:.55;cursor:not-allowed}.fpg-btn:focus-visible,.fpg-grafica-scroll:focus-visible{outline:2px solid #14B8A6;outline-offset:3px}
.fpg-filtros{gap:12px}.fpg-opciones{display:flex;gap:8px;flex-wrap:wrap}.fpg-fechas>span{display:flex;align-items:center;gap:5px;font-size:12px}
.fpg-indicadores{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.fpg-indicador{align-content:start;gap:9px;min-height:168px}
.fpg-icono{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:rgba(20,184,166,.10);color:#0D9488}
.fpg-indicador.blue .fpg-icono{color:#2563EB;background:rgba(37,99,235,.10)}.fpg-indicador.green .fpg-icono{color:#16A34A;background:rgba(34,197,94,.10)}.fpg-indicador.gold .fpg-icono{color:#D97706;background:rgba(245,185,66,.14)}
.fpg-valor{font-size:clamp(22px,3vw,32px);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fpg-grafica-scroll{overflow-x:auto;min-width:0;padding:4px 0 8px}
.fpg-grafica{display:flex;gap:9px;align-items:end;padding:10px 4px;min-height:205px}
.fpg-columna{display:grid;grid-template-rows:20px 125px auto;gap:5px;text-align:center;flex:1;min-width:36px;font-variant-numeric:tabular-nums}
.fpg-col-valor{font-weight:600;font-size:11px;overflow:hidden;text-overflow:ellipsis}
.fpg-col-pista{display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid var(--linea,#334155);background:repeating-linear-gradient(to top,transparent 0,transparent 30px,var(--linea,#334155) 30px,var(--linea,#334155) 31px)}
.fpg-col-barra{width:68%;max-width:36px;background:#14B8A6;border-radius:5px 5px 0 0}
.fpg-col-fecha{font-size:10px;color:var(--muted,#94A3B8);line-height:1.3;overflow-wrap:anywhere}
.fpg-comparacion{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.fpg-comparacion>div{display:grid;gap:5px;padding:12px;border-radius:10px;border:1px solid var(--linea,#334155);min-width:0}.fpg-comparacion strong{font-size:20px;overflow-wrap:anywhere}
.fpg-grid-dos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.fpg-distribucion{display:grid;gap:12px;max-height:380px;overflow:auto;padding-right:4px}
.fpg-fila-title{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:13px}.fpg-fila-title strong:first-child{overflow-wrap:anywhere}
.fpg-barra{height:7px;border-radius:8px;background:var(--linea,#334155);overflow:hidden;margin:6px 0}.fpg-barra span{display:block;background:#2563EB;height:100%;border-radius:8px}
.fpg-alerta{display:flex;align-items:flex-start;border-left:3px solid #F5B942}.fpg-alerta svg{flex-shrink:0;color:#D97706}.fpg-alerta p{margin-top:5px}
.fpg-protegido{display:flex;align-items:flex-start;gap:8px;font-size:12px;color:var(--muted,#94A3B8);line-height:1.5}.fpg-girar{animation:fpg-giro 1s linear infinite}@keyframes fpg-giro{to{transform:rotate(360deg)}}
@media(max-width:1050px){.fpg-indicadores{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:650px){.fpg-card{padding:12px}.fpg-indicador{min-height:145px}.fpg-grid-dos{grid-template-columns:minmax(0,1fr)}.fpg-opciones{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.fpg-comparacion{grid-template-columns:1fr}.fpg-header>.fpg-btn{width:100%}}
@media(prefers-reduced-motion:reduce){.fpg-girar{animation:none}}
`;
