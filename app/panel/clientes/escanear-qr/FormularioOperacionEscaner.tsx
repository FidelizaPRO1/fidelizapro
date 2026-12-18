"use client";

// NEG-24.5.3.4.16.12.1 — Captura inicial y funciones de elegibilidad para el escáner QR.

import { useState } from "react";
import { ShoppingBag, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import type { IdiomaPanel } from "../../IdiomasPanel";
import type { ProgramaEscaner, ReglaGeneralEscaner } from "./AccionesProgramasEscaner";
import { validarOperacionPrevia, type DatosOperacionEscaner, type TipoOperacionEscaner, type CodigoValidacion } from "./ValidacionOperacionEscaner";

type Props = {
  idioma: IdiomaPanel;
  programa?: ProgramaEscaner;
  reglaGeneral?: ReglaGeneralEscaner;
  moneda: string;
  bloqueado?: boolean;
  capturaInicial?: boolean;
  onCancelar: () => void;
  onPreparar?: (datos: DatosOperacionEscaner) => void;
};

const textos = {
 ES: ["Registrar compra o visita","Tipo de operación","Compra","Visita","Servicio","Importe","Cantidad de productos","Nombre del servicio","Periodo mensual","Cancelar","Preparar operación","Registro definitivo pendiente de conexión.","La validación definitiva se realizará en el servidor.","Condiciones básicas cumplidas","Tipo de operación incompatible","Importe inválido","Importe inferior al mínimo","Importe superior al máximo","Moneda incompatible","Servicio no elegible","Cantidad inválida","Periodo inválido","Requiere validación del servidor","Programa no disponible","Introduce los datos de la operación.","Datos preparados; todavía no se han registrado puntos."],
 EN: ["Register purchase or visit","Transaction type","Purchase","Visit","Service","Amount","Product quantity","Service name","Monthly period","Cancel","Prepare transaction","Final registration is not connected yet.","Final validation will take place on the server.","Basic conditions met","Incompatible transaction type","Invalid amount","Amount below minimum","Amount above maximum","Incompatible currency","Ineligible service","Invalid quantity","Invalid period","Server validation required","Program unavailable","Enter the transaction details.","Details prepared; no points have been registered."],
 PT: ["Registrar compra ou visita","Tipo de operação","Compra","Visita","Serviço","Valor","Quantidade de produtos","Nome do serviço","Período mensal","Cancelar","Preparar operação","Registro definitivo ainda não conectado.","A validação definitiva será feita no servidor.","Condições básicas atendidas","Tipo de operação incompatível","Valor inválido","Valor abaixo do mínimo","Valor acima do máximo","Moeda incompatível","Serviço não elegível","Quantidade inválida","Período inválido","Validação do servidor necessária","Programa indisponível","Informe os dados da operação.","Dados preparados; nenhum ponto foi registrado."],
 FR: ["Enregistrer un achat ou une visite","Type d’opération","Achat","Visite","Service","Montant","Quantité de produits","Nom du service","Période mensuelle","Annuler","Préparer l’opération","Enregistrement définitif non connecté.","La validation définitive sera effectuée sur le serveur.","Conditions de base remplies","Type d’opération incompatible","Montant invalide","Montant inférieur au minimum","Montant supérieur au maximum","Devise incompatible","Service non admissible","Quantité invalide","Période invalide","Validation du serveur requise","Programme indisponible","Saisissez les données de l’opération.","Données préparées ; aucun point enregistré."],
 IT: ["Registrare acquisto o visita","Tipo di operazione","Acquisto","Visita","Servizio","Importo","Quantità di prodotti","Nome del servizio","Periodo mensile","Annulla","Prepara operazione","Registrazione definitiva non ancora collegata.","La convalida definitiva avverrà sul server.","Condizioni di base soddisfatte","Tipo di operazione incompatibile","Importo non valido","Importo inferiore al minimo","Importo superiore al massimo","Valuta incompatibile","Servizio non idoneo","Quantità non valida","Periodo non valido","Convalida del server necessaria","Programma non disponibile","Inserisci i dati dell’operazione.","Dati preparati; nessun punto registrato."],
} satisfies Record<IdiomaPanel, string[]>;

const mensajes: Record<CodigoValidacion, number> = {
 CONDICIONES_BASICAS_CUMPLIDAS:13, TIPO_OPERACION_INVALIDO:14,
 IMPORTE_INVALIDO:15, IMPORTE_INSUFICIENTE:16, IMPORTE_SUPERIOR:17,
 MONEDA_INVALIDA:18, SERVICIO_INVALIDO:19, CANTIDAD_INVALIDA:20,
 PERIODO_INVALIDO:21, VALIDACION_SERVIDOR_REQUERIDA:22, PROGRAMA_NO_DISPONIBLE:23,
};
const campo = "mt-1 w-full min-h-11 rounded-lg border border-slate-500/40 bg-transparent px-3 py-2 text-sm disabled:opacity-50";

export function validarReglaGeneral(regla: ReglaGeneralEscaner | undefined, datos: DatosOperacionEscaner): {estado: "compatible" | "incompatible" | "requiere_servidor"; codigo: CodigoValidacion} {
 const error = (codigo: CodigoValidacion) => ({estado: "incompatible" as const, codigo});
 if (!regla) return error("PROGRAMA_NO_DISPONIBLE");
 if (datos.currency_code !== (regla.currency_code ?? datos.currency_code)) return error("MONEDA_INVALIDA");
 const importe = datos.purchase_amount;
 if (datos.operation_type === "purchase" && (importe === null || !Number.isFinite(importe) || importe < 0)) return error("IMPORTE_INVALIDO");
 if (datos.product_quantity !== null && (!Number.isInteger(datos.product_quantity) || datos.product_quantity < 1 || datos.product_quantity > 2147483647)) return error("CANTIDAD_INVALIDA");
 if (regla.rule_type === "purchase_amount" || regla.rule_type === "confirmed_purchase") {
  if (datos.operation_type !== "purchase") return error("TIPO_OPERACION_INVALIDO");
  if (importe === null) return error("IMPORTE_INVALIDO");
  if (regla.minimum_amount != null && importe < regla.minimum_amount) return error("IMPORTE_INSUFICIENTE");
  if (regla.maximum_amount != null && importe > regla.maximum_amount) return error("IMPORTE_SUPERIOR");
 }
 if (regla.rule_type === "confirmed_visit" && datos.operation_type !== "visit") return error("TIPO_OPERACION_INVALIDO");
 if (regla.rule_type === "eligible_service" && (datos.operation_type !== "service" || !datos.service_name || datos.service_name.trim().toLowerCase() !== regla.service_name?.trim().toLowerCase())) return error("SERVICIO_INVALIDO");
 return {estado: "requiere_servidor", codigo: "VALIDACION_SERVIDOR_REQUERIDA"};
}

// Evaluación previa: no crea operaciones ni concede puntos. El motor sigue
// siendo la autoridad definitiva sobre vigencia, reglas y acumulación.
export function evaluarProgramaParaOperacion(programa: ProgramaEscaner, datos: DatosOperacionEscaner): { elegible: boolean; codigo: CodigoValidacion } {
 const fallo = (codigo: CodigoValidacion) => ({ elegible: false, codigo });
 if (programa.expires_at && (!Number.isFinite(Date.parse(programa.expires_at)) || Date.parse(programa.expires_at) <= Date.now())) return fallo("PROGRAMA_NO_DISPONIBLE");
 const tipo = programa.rule_type;
 if (tipo === "product_quantity") {
  if (datos.operation_type !== "purchase") return fallo("TIPO_OPERACION_INVALIDO");
  if (datos.product_quantity === null || !Number.isSafeInteger(datos.product_quantity) || datos.product_quantity <= 0 || datos.product_quantity > 2147483647) return fallo("CANTIDAD_INVALIDA");
  return { elegible: true, codigo: "VALIDACION_SERVIDOR_REQUERIDA" };
 }
 // La acción QR existente no admite monthly_renewal. No simular elegibilidad.
 if (!["purchase_amount", "confirmed_purchase", "confirmed_visit", "eligible_service"].includes(tipo)) return fallo("VALIDACION_SERVIDOR_REQUERIDA");
 const r = validarOperacionPrevia(programa, datos);
 if (r.estado === "incompatible") return fallo(r.codigo);
 return { elegible: true, codigo: r.codigo };
}

export function mensajeValidacionOperacion(idioma: IdiomaPanel, codigo: CodigoValidacion): string {
 return (textos[idioma] ?? textos.ES)[mensajes[codigo]];
}

const CAPTURA = {
 ES: ["Introduce los datos de la operación para consultar los programas que aplican.", "Consultar programas", "Datos válidos para evaluar programas."],
 EN: ["Enter the transaction details to find applicable programs.", "Find programs", "Details ready for program evaluation."],
 PT: ["Informe os dados da operação para consultar os programas aplicáveis.", "Consultar programas", "Dados válidos para avaliar programas."],
 FR: ["Saisissez les données de l’opération pour consulter les programmes applicables.", "Consulter les programmes", "Données prêtes pour évaluer les programmes."],
 IT: ["Inserisci i dati dell’operazione per consultare i programmi applicabili.", "Consulta programmi", "Dati validi per valutare i programmi."],
};
function validarCaptura(datos: DatosOperacionEscaner): {estado: "compatible" | "incompatible"; codigo: CodigoValidacion} {
 const fallo = (codigo: CodigoValidacion) => ({estado: "incompatible" as const, codigo});
 if (!/^[A-Z]{3}$/.test(datos.currency_code)) return fallo("MONEDA_INVALIDA");
 if (datos.operation_type === "purchase" && (datos.purchase_amount === null || !Number.isFinite(datos.purchase_amount) || datos.purchase_amount < 0)) return fallo("IMPORTE_INVALIDO");
 if (datos.product_quantity !== null && (!Number.isSafeInteger(datos.product_quantity) || datos.product_quantity < 1 || datos.product_quantity > 2147483647)) return fallo("CANTIDAD_INVALIDA");
 if (datos.operation_type === "service" && (!datos.service_name || datos.service_name.length > 200)) return fallo("SERVICIO_INVALIDO");
 return {estado: "compatible", codigo: "CONDICIONES_BASICAS_CUMPLIDAS"};
}

export default function FormularioOperacionEscaner(props: Props) {
 return <Formulario key={`${props.programa?.program_id ?? props.reglaGeneral?.rule_id}:${props.moneda}`} {...props} />;
}

function Formulario({ idioma, programa, reglaGeneral, moneda, bloqueado = false, capturaInicial = false, onCancelar, onPreparar }: Props) {
 const t = textos[idioma] ?? textos.ES;
 const [tipo,setTipo] = useState<TipoOperacionEscaner>((programa ?? reglaGeneral)?.rule_type === "confirmed_visit" ? "visit" : (programa ?? reglaGeneral)?.rule_type === "eligible_service" ? "service" : "purchase");
 const [importe,setImporte] = useState("");
 const [cantidad,setCantidad] = useState("");
 const [servicio,setServicio] = useState("");
 const [periodo,setPeriodo] = useState("");
 const [preparado,setPreparado] = useState(false);
 const [editado,setEditado] = useState(false);
 const mostrarPeriodo = (programa ?? reglaGeneral)?.rule_type === "consecutive_months" || programa?.required_months != null;
 const datos: DatosOperacionEscaner = {
  operation_type: tipo,
  purchase_amount: tipo === "purchase" && importe.trim() !== "" ? Number(importe) : null,
  currency_code: moneda,
  service_name: tipo === "service" ? servicio.trim() || null : null,
  product_quantity: tipo === "purchase" && cantidad.trim() !== "" ? Number(cantidad) : null,
  monthly_period: mostrarPeriodo && periodo ? `${periodo}-01` : null,
 };
 const resultado = capturaInicial ? validarCaptura(datos) : programa ? validarOperacionPrevia(programa, datos) : validarReglaGeneral(reglaGeneral, datos);
 const faltaImporte = tipo === "purchase" && importe.trim() === "";
 const faltaServicio = tipo === "service" && !servicio.trim();
 const faltaPeriodo = mostrarPeriodo && !periodo;
 const incompleto = faltaImporte || faltaServicio || faltaPeriodo;
 const puedePreparar = !bloqueado && !incompleto && resultado.estado !== "incompatible" && !!onPreparar && !preparado;
 function cambio() { setEditado(true); setPreparado(false); }
 return (
  <section className="fp-form-operacion space-y-4 rounded-2xl border border-slate-500/30 p-4 sm:p-5">
   <h2 className="flex items-center gap-2 text-lg font-bold"><ShoppingBag className="text-blue-500" size={22}/>{t[0]}</h2>
   <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-3">
    <p className="break-words font-semibold">{capturaInicial ? CAPTURA[idioma][0] : programa?.name ?? reglaGeneral?.name}</p>
    {!capturaInicial && <p className="mt-1 break-words text-sm opacity-75">{programa?.rule_name ?? (reglaGeneral?.rule_type === "purchase_amount" ? t[2] : reglaGeneral?.rule_type === "confirmed_visit" ? t[3] : reglaGeneral?.rule_type === "eligible_service" ? t[4] : reglaGeneral?.name)}</p>}
   </div>
   <form className="space-y-4" onSubmit={e=>{e.preventDefault(); if(!puedePreparar || !onPreparar) return; onPreparar(datos); setPreparado(true);}}>
    <fieldset disabled={bloqueado} className="space-y-4">
     <label className="block text-sm font-medium">{t[1]}
      <select className={campo} value={tipo} onChange={e=>{setTipo(e.target.value as TipoOperacionEscaner);setImporte("");setCantidad("");setServicio("");cambio();}}>
       <option value="purchase">{t[2]}</option><option value="visit">{t[3]}</option><option value="service">{t[4]}</option>
      </select>
     </label>
     {tipo === "purchase" && <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-sm font-medium">{t[5]} ({moneda})<input className={campo} type="number" inputMode="decimal" min="0" step="any" required value={importe} onChange={e=>{setImporte(e.target.value);cambio();}}/></label>
      <label className="block text-sm font-medium">{t[6]}<input className={campo} type="number" inputMode="numeric" min="1" max="2147483647" step="1" value={cantidad} onChange={e=>{setCantidad(e.target.value);cambio();}}/></label>
     </div>}
     {tipo === "service" && <label className="block text-sm font-medium">{t[7]}<input className={campo} required maxLength={200} value={servicio} onChange={e=>{setServicio(e.target.value);cambio();}}/></label>}
     {mostrarPeriodo && <label className="block text-sm font-medium">{t[8]}<input className={campo} type="month" required value={periodo} onChange={e=>{setPeriodo(e.target.value);cambio();}}/></label>}
    </fieldset>
    <div role="status" className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${!incompleto && resultado.estado === "compatible" ? "fp-validacion-compatible border-teal-500/40 bg-teal-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
     {!incompleto && resultado.estado === "compatible" ? <CheckCircle2 size={20} className="shrink-0 text-teal-500"/> : <AlertCircle size={20} className="shrink-0 text-amber-500"/>}
     <span>{preparado ? t[25] : !editado || incompleto ? t[24] : capturaInicial && resultado.estado === "compatible" ? CAPTURA[idioma][2] : t[mensajes[resultado.codigo]]}</span>
    </div>
    <p className="flex items-start gap-2 text-xs opacity-75"><ShieldCheck size={18} className="shrink-0 text-teal-500"/>{t[12]}</p>
    <div className="grid gap-2 sm:grid-cols-2">
     <button type="button" disabled={bloqueado} onClick={onCancelar} className="min-h-11 rounded-lg border border-slate-500/40 px-4 py-3 text-sm font-medium disabled:opacity-50">{t[9]}</button>
     <button type="submit" disabled={!puedePreparar} className="min-h-11 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{capturaInicial ? CAPTURA[idioma][1] : t[10]}</button>
    </div>
    
   </form>
   <style jsx>{`
    .fp-form-operacion { display:grid; gap:16px; padding:18px; border:1px solid var(--fp-border,#475569); border-radius:16px; background:var(--fp-surface,#1f2937); color:var(--fp-text,#f9fafb); min-width:0; }
    h2 { display:flex; align-items:center; gap:8px; margin:0; font-size:18px; }
    h2 :global(svg) { color:#60a5fa; flex-shrink:0; }
    .fp-form-operacion > div { padding:12px; border:1px solid #2563eb66; border-radius:12px; background:#2563eb0d; overflow-wrap:anywhere; }
    p { margin:0; line-height:1.5; }
    form, fieldset { display:grid; gap:16px; min-width:0; margin:0; }
    fieldset { border:0; padding:0; }
    label { display:block; font-size:14px; font-weight:500; min-width:0; }
    input, select { display:block; width:100%; min-height:44px; margin-top:6px; padding:9px 12px; border:1px solid var(--fp-border,#64748b); border-radius:9px; background:var(--fp-field,var(--fp-surface,#1f2937)); color:inherit; font:inherit; }
    .grid { display:grid; gap:12px; grid-template-columns:repeat(2,minmax(0,1fr)); }
    [role="status"] { display:flex; align-items:flex-start; gap:8px; padding:12px; border:1px solid #d9770680; border-radius:12px; background:#d977060d; font-size:14px; }
    [role="status"].fp-validacion-compatible { border-color:#14b8a680; background:#14b8a60d; }
    [role="status"] :global(svg), form > p :global(svg) { flex-shrink:0; }
    [role="status"] :global(svg) { color:#d97706; }
    [role="status"].fp-validacion-compatible :global(svg), form > p :global(svg) { color:#14b8a6; }
    form > p { display:flex; align-items:flex-start; gap:8px; font-size:12px; color:var(--fp-muted,#94a3b8); }
    form > p:last-child { justify-content:center; text-align:center; }
    button { min-height:44px; padding:10px 14px; border:1px solid var(--fp-border,#64748b); border-radius:9px; background:var(--fp-surface,#1f2937); color:inherit; font:inherit; font-size:14px; font-weight:600; cursor:pointer; }
    button[type="submit"] { background:#2563eb; border-color:#2563eb; color:white; }
    button:disabled, fieldset:disabled { opacity:.55; cursor:not-allowed; }
    button:focus-visible, input:focus-visible, select:focus-visible { outline:2px solid #14b8a6; outline-offset:2px; }
    @media(max-width:560px) { .grid { grid-template-columns:1fr; } .fp-form-operacion { padding:14px; } }
   `}</style>
  </section>
 );
}



