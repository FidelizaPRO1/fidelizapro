"use client";
import { useEffect, useState } from "react";
import { Gift, Clock, CheckCircle2, AlertTriangle, X } from "lucide-react";
import type { IdiomaPanel } from "../../IdiomasPanel";
import type { RecompensaEscaner } from "./AccionesRecompensasEscaner";

type Props = { idioma: IdiomaPanel; clienteNombre: string; recompensas: RecompensaEscaner[]; serverTime: string; timeZone: string; bloqueado?: boolean; onConfirmar?: (recompensa: RecompensaEscaner) => void };
const textos: Record<IdiomaPanel,string[]> = {
 ES:["Recompensas del cliente","Todas","Pendientes","Reclamadas","Vencidas","Revertidas","Estado no disponible","Disponible","Próxima a vencer","Obtenida","Fecha límite","Fecha de canje","Días","Horas","Minutos","Canjear recompensa","Confirmar canje","Confirma la entrega del beneficio al cliente.","La recompensa no podrá utilizarse nuevamente tras el canje.","Confirmo que he entregado el beneficio al cliente.","Cancelar","No hay recompensas en esta categoría.","Registro de canje pendiente de conexión","Vigencia final sujeta a comprobación del servidor"],
 EN:["Customer rewards","All","Pending","Redeemed","Expired","Reversed","Status unavailable","Available","Expiring soon","Earned","Deadline","Redemption date","Days","Hours","Minutes","Redeem reward","Confirm redemption","Confirm delivery of the benefit to the customer.","The reward cannot be used again after redemption.","I confirm that I have delivered the benefit to the customer.","Cancel","No rewards in this category.","Redemption connection pending","Final validity subject to server verification"],
 PT:["Recompensas do cliente","Todas","Pendentes","Resgatadas","Expiradas","Revertidas","Estado indisponível","Disponível","Prestes a expirar","Obtida","Prazo","Data de resgate","Dias","Horas","Minutos","Resgatar recompensa","Confirmar resgate","Confirme a entrega do benefício ao cliente.","A recompensa não poderá ser usada novamente após o resgate.","Confirmo que entreguei o benefício ao cliente.","Cancelar","Não há recompensas nesta categoria.","Conexão de resgate pendente","Validade final sujeita à verificação do servidor"],
 FR:["Récompenses du client","Toutes","En attente","Réclamées","Expirées","Annulées","État indisponible","Disponible","Expire bientôt","Obtenue","Échéance","Date de remise","Jours","Heures","Minutes","Remettre la récompense","Confirmer la remise","Confirmez la remise de l’avantage au client.","La récompense ne pourra plus être utilisée après sa remise.","Je confirme avoir remis l’avantage au client.","Annuler","Aucune récompense dans cette catégorie.","Connexion de remise en attente","Validité finale soumise à la vérification du serveur"],
 IT:["Premi del cliente","Tutti","In attesa","Riscattati","Scaduti","Annullati","Stato non disponibile","Disponibile","In scadenza","Ottenuto","Scadenza","Data di riscatto","Giorni","Ore","Minuti","Riscatta premio","Conferma riscatto","Conferma la consegna del beneficio al cliente.","Il premio non potrà essere utilizzato nuovamente dopo il riscatto.","Confermo di aver consegnato il beneficio al cliente.","Annulla","Nessun premio in questa categoria.","Collegamento riscatto in attesa","Validità finale soggetta a verifica del server"]
};
const locales={ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"};
function ImagenRecompensa({url, grande=false}:{url?:string|null;grande?:boolean}) {
 const [fallida,setFallida]=useState<string|null>(null);
 const visible=typeof url==="string" && url.startsWith("https://") && fallida!==url;
 return <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-500/20 bg-slate-500/5 ${grande?"h-24 w-24":"h-16 w-16"}`}>
 {visible ? <img src={url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-contain" onError={()=>setFallida(url)}/> : <Gift aria-hidden="true" className="text-amber-500" size={grande?32:24}/>}
 </div>;
}
export default function RecompensasClienteEscaner({idioma,clienteNombre,recompensas,serverTime,timeZone,bloqueado=false,onConfirmar}:Props){
 const t=textos[idioma]??textos.ES;
 const [filtro,setFiltro]=useState("all");
 const [seleccion,setSeleccion]=useState<string|null>(null);
 const [entregado,setEntregado]=useState(false);
 const [reloj,setReloj]=useState({base:serverTime,elapsed:0});
 useEffect(()=>{const inicio=performance.now();const actualizar=()=>setReloj({base:serverTime,elapsed:Math.max(0,(performance.now()-inicio)/1000)});actualizar();const timer=window.setInterval(actualizar,1000);return()=>window.clearInterval(timer)},[serverTime]);
 const segundos=(r:RecompensaEscaner)=>{const limite=(Date.parse(r.expires_at)-Date.parse(serverTime))/1000;return Number.isFinite(limite)?Math.max(0,Math.floor(Math.min(limite,r.remaining_seconds)-(reloj.base===serverTime?reloj.elapsed:0))):0};
 const estado=(r:RecompensaEscaner)=>r.status==="available"&&segundos(r)<=0?"expired":r.status;
 const elegible=(r:RecompensaEscaner)=>estado(r)==="available"&&r.can_redeem&&segundos(r)>0;
 const fecha=(s:string|null)=>{if(!s)return "—";try{return new Intl.DateTimeFormat(locales[idioma],{dateStyle:"medium",timeStyle:"short",timeZone}).format(new Date(s))}catch{return "—"}};
 const actual=recompensas.find(r=>r.earned_reward_id===seleccion);
 const cancelar=()=>{setSeleccion(null);setEntregado(false)};
 const filtros=["all","available","redeemed","expired","reversed"];
 const etiqueta=(r:RecompensaEscaner)=>{switch(estado(r)){case "available":return elegible(r)?(segundos(r)<=604800?t[8]:t[7]):t[6];case "redeemed":return t[3];case "expired":return t[4];case "reversed":return t[5];default:return t[6]}};
 const color=(r:RecompensaEscaner)=>{if(estado(r)==="redeemed")return "text-blue-600 dark:text-blue-400";if(estado(r)==="expired")return "text-red-600 dark:text-red-400";if(!elegible(r))return "text-slate-500";const s=segundos(r);return s<=259200?"text-red-600 dark:text-red-400":s<=604800?"text-amber-600 dark:text-amber-400":s<=1296000?"text-blue-600 dark:text-blue-400":"text-teal-600 dark:text-teal-400"};
 const visibles=recompensas.filter(r=>filtro==="all"||estado(r)===filtro);
 return <section className="space-y-4 rounded-2xl border border-slate-500/25 p-4">
 <header><h2 className="flex items-center gap-2 text-lg font-bold"><Gift className="text-amber-500"/>{t[0]}</h2><p className="mt-1 break-words text-sm opacity-75">{clienteNombre}</p></header>
 <div className="grid grid-cols-3 gap-2">{filtros.slice(1,4).map((f,i)=><div key={f} className="rounded-xl border border-slate-500/25 p-2 text-center"><p className="text-xl font-bold">{recompensas.filter(r=>estado(r)===f).length}</p><p className="break-words text-xs">{t[i+2]}</p></div>)}</div>
 <select aria-label={t[0]} value={filtro} disabled={bloqueado||!!seleccion} onChange={e=>setFiltro(e.target.value)} className="w-full rounded-xl border border-slate-500/30 bg-white p-2 text-slate-900 dark:bg-slate-900 dark:text-white">{filtros.map((f,i)=><option key={f} value={f}>{t[i+1]}</option>)}</select>
 {visibles.length===0&&<p className="text-sm opacity-75">{t[21]}</p>}
 {visibles.map(r=>{const s=segundos(r);return <article key={r.earned_reward_id} className="space-y-3 rounded-xl border border-slate-500/25 p-3"><div className="flex items-start gap-2"><ImagenRecompensa url={r.reward_image_url}/><div className="min-w-0"><h3 className="break-words font-semibold">{r.reward_name}</h3><p className={`text-sm font-medium ${color(r)}`}>{etiqueta(r)}</p></div></div>
 {elegible(r)&&<div className={`rounded-lg border border-current p-2 ${color(r)}`}><div className="grid grid-cols-3 gap-1 text-center">{[Math.floor(s/86400),Math.floor(s%86400/3600),Math.floor(s%3600/60)].map((n,i)=><div key={i}><p className="text-xl font-bold tabular-nums">{String(n).padStart(2,"0")}</p><p className="text-xs">{t[12+i]}</p></div>)}</div><p className="mt-2 flex items-center gap-1 text-xs"><Clock size={14}/>{t[23]}</p></div>}
 <dl className="space-y-1 text-sm">{[[t[9],fecha(r.earned_at)],[t[10],fecha(r.expires_at)],...(r.redeemed_at?[[t[11],fecha(r.redeemed_at)]]:[])].map(([k,v])=><div key={k} className="flex flex-wrap justify-between gap-2"><dt className="opacity-75">{k}</dt><dd>{v}</dd></div>)}</dl>
 {elegible(r)&&<button type="button" disabled={bloqueado||!!seleccion} onClick={()=>{setSeleccion(r.earned_reward_id);setEntregado(false)}} className="w-full rounded-xl bg-blue-600 p-2 font-semibold text-white disabled:opacity-50">{t[15]}</button>}
 </article>})}
 {actual&&<div role="region" aria-label={t[16]} className="space-y-3 rounded-xl border border-blue-500/40 p-4"><div className="flex items-center justify-between gap-2"><h3 className="font-bold">{t[16]}</h3><button type="button" aria-label={t[20]} disabled={bloqueado} onClick={cancelar}><X/></button></div><p>{t[17]}</p><div className="flex items-center gap-3 rounded-lg bg-slate-500/10 p-3"><ImagenRecompensa url={actual.reward_image_url} grande/><div className="min-w-0"><p className="break-words font-semibold">{actual.reward_name}</p><p className="break-words text-sm">{clienteNombre}</p></div></div><p className="flex gap-2 text-sm"><AlertTriangle className="shrink-0 text-amber-500" size={20}/>{t[18]}</p><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={entregado} disabled={bloqueado||!elegible(actual)} onChange={e=>setEntregado(e.target.checked)}/>{t[19]}</label>{!onConfirmar&&<p className="text-sm opacity-75">{t[22]}</p>}<div className="grid grid-cols-2 gap-2"><button type="button" disabled={bloqueado} onClick={cancelar} className="rounded-lg border border-slate-500/30 p-2">{t[20]}</button><button type="button" disabled={bloqueado||!entregado||!elegible(actual)||!onConfirmar} onClick={()=>{if(!bloqueado&&entregado&&elegible(actual)&&onConfirmar)onConfirmar(actual)}} className="flex items-center justify-center gap-1 rounded-lg bg-blue-600 p-2 text-white disabled:opacity-50"><CheckCircle2 size={16}/>{t[16]}</button></div></div>}
 </section>
}
