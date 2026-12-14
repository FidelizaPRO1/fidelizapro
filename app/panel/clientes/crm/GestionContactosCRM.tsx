"use client";
import { useEffect, useRef, useState } from "react";
import { useIdiomaCRM } from "./IdiomasCRM";
import { createClient } from "@/lib/supabase/client";

type Props = { businessId: string; customerId: string; customerName: string; timeZone: string; followupId?: string | null; onClose: () => void; onChanged: () => void };
type Evento = { id: string; event_type: string; event_at: string; performed_by: string | null; details: Record<string, unknown> };
const canales = { phone: "Llamada", whatsapp: "WhatsApp", email: "Correo", in_person: "Presencial", other: "Otro" };
const resultados = { contacted: "Contactado", message_sent: "Mensaje enviado", no_answer: "Sin respuesta", interested: "Interesado", not_interested: "No interesado" };
const eventos: Record<string,string> = { followup_created: "Seguimiento creado", followup_event: "Cambio de seguimiento", contact: "Contacto registrado", column_movement: "Movimiento de columna", legacy_operation: "Compra o visita", legacy_reversal: "Reversión de puntos", loyalty_operation: "Operación comercial", loyalty_reversal: "Operación revertida" };
const etiquetas: Record<string,string> = { reason: "Motivo", notes: "Notas", channel: "Canal", result: "Resultado", action: "Acción", previous_status: "Estado anterior", new_status: "Estado nuevo", previous_scheduled_at: "Fecha anterior", new_scheduled_at: "Fecha nueva", previous_column_name: "Columna anterior (nombre actual)", new_column_name: "Columna nueva (nombre actual)", points_change: "Cambio de puntos", balance_after: "Saldo posterior", reversed: "Revertida", original_reason: "Motivo original", operation_type: "Tipo de operación", purchase_amount: "Importe", currency_code: "Moneda", product_quantity: "Cantidad", service_name: "Servicio", monthly_period: "Período" };
const valores: Record<string,string> = { ...canales, ...resultados, complete: "Completar", reschedule: "Reprogramar", cancel: "Cancelar", pending: "Pendiente", completed: "Completado", cancelled: "Cancelado", purchase: "Compra", visit: "Visita", service: "Servicio", monthly_renewal: "Renovación mensual" };
const traducciones: Record<string, readonly string[]> = {
  "Llamada": [
    "Llamada",
    "Call",
    "Ligação",
    "Appel",
    "Chiamata"
  ],
  "Correo": [
    "Correo",
    "Email",
    "E-mail",
    "E-mail",
    "Email"
  ],
  "Presencial": [
    "Presencial",
    "In person",
    "Presencial",
    "En personne",
    "Di persona"
  ],
  "Otro": [
    "Otro",
    "Other",
    "Outro",
    "Autre",
    "Altro"
  ],
  "Contactado": [
    "Contactado",
    "Contacted",
    "Contatado",
    "Contacté",
    "Contattato"
  ],
  "Mensaje enviado": [
    "Mensaje enviado",
    "Message sent",
    "Mensagem enviada",
    "Message envoyé",
    "Messaggio inviato"
  ],
  "Sin respuesta": [
    "Sin respuesta",
    "No answer",
    "Sem resposta",
    "Sans réponse",
    "Nessuna risposta"
  ],
  "Interesado": [
    "Interesado",
    "Interested",
    "Interessado",
    "Intéressé",
    "Interessato"
  ],
  "No interesado": [
    "No interesado",
    "Not interested",
    "Não interessado",
    "Non intéressé",
    "Non interessato"
  ],
  "Seguimiento creado": [
    "Seguimiento creado",
    "Follow-up created",
    "Acompanhamento criado",
    "Suivi créé",
    "Follow-up creato"
  ],
  "Cambio de seguimiento": [
    "Cambio de seguimiento",
    "Follow-up change",
    "Alteração de acompanhamento",
    "Modification du suivi",
    "Modifica del follow-up"
  ],
  "Contacto registrado": [
    "Contacto registrado",
    "Contact recorded",
    "Contato registrado",
    "Contact enregistré",
    "Contatto registrato"
  ],
  "Movimiento de columna": [
    "Movimiento de columna",
    "Column movement",
    "Movimento de coluna",
    "Déplacement de colonne",
    "Spostamento di colonna"
  ],
  "Compra o visita": [
    "Compra o visita",
    "Purchase or visit",
    "Compra ou visita",
    "Achat ou visite",
    "Acquisto o visita"
  ],
  "Reversión de puntos": [
    "Reversión de puntos",
    "Points reversal",
    "Estorno de pontos",
    "Annulation de points",
    "Storno punti"
  ],
  "Operación comercial": [
    "Operación comercial",
    "Commercial transaction",
    "Operação comercial",
    "Opération commerciale",
    "Operazione commerciale"
  ],
  "Operación revertida": [
    "Operación revertida",
    "Reversed transaction",
    "Operação estornada",
    "Opération annulée",
    "Operazione stornata"
  ],
  "Motivo": [
    "Motivo",
    "Reason",
    "Motivo",
    "Motif",
    "Motivo"
  ],
  "Notas": [
    "Notas",
    "Notes",
    "Notas",
    "Notes",
    "Note"
  ],
  "Canal": [
    "Canal",
    "Channel",
    "Canal",
    "Canal",
    "Canale"
  ],
  "Resultado": [
    "Resultado",
    "Result",
    "Resultado",
    "Résultat",
    "Risultato"
  ],
  "Acción": [
    "Acción",
    "Action",
    "Ação",
    "Action",
    "Azione"
  ],
  "Estado anterior": [
    "Estado anterior",
    "Previous status",
    "Estado anterior",
    "État précédent",
    "Stato precedente"
  ],
  "Estado nuevo": [
    "Estado nuevo",
    "New status",
    "Novo estado",
    "Nouvel état",
    "Nuovo stato"
  ],
  "Fecha anterior": [
    "Fecha anterior",
    "Previous date",
    "Data anterior",
    "Date précédente",
    "Data precedente"
  ],
  "Fecha nueva": [
    "Fecha nueva",
    "New date",
    "Nova data",
    "Nouvelle date",
    "Nuova data"
  ],
  "Columna anterior (nombre actual)": [
    "Columna anterior (nombre actual)",
    "Previous column (current name)",
    "Coluna anterior (nome atual)",
    "Colonne précédente (nom actuel)",
    "Colonna precedente (nome attuale)"
  ],
  "Columna nueva (nombre actual)": [
    "Columna nueva (nombre actual)",
    "New column (current name)",
    "Nova coluna (nome atual)",
    "Nouvelle colonne (nom actuel)",
    "Nuova colonna (nome attuale)"
  ],
  "Cambio de puntos": [
    "Cambio de puntos",
    "Points change",
    "Variação de pontos",
    "Variation des points",
    "Variazione punti"
  ],
  "Saldo posterior": [
    "Saldo posterior",
    "Balance after",
    "Saldo posterior",
    "Solde après",
    "Saldo successivo"
  ],
  "Revertida": [
    "Revertida",
    "Reversed",
    "Estornada",
    "Annulée",
    "Stornata"
  ],
  "Motivo original": [
    "Motivo original",
    "Original reason",
    "Motivo original",
    "Motif initial",
    "Motivo originale"
  ],
  "Tipo de operación": [
    "Tipo de operación",
    "Transaction type",
    "Tipo de operação",
    "Type d’opération",
    "Tipo di operazione"
  ],
  "Importe": [
    "Importe",
    "Amount",
    "Valor",
    "Montant",
    "Importo"
  ],
  "Moneda": [
    "Moneda",
    "Currency",
    "Moeda",
    "Devise",
    "Valuta"
  ],
  "Cantidad": [
    "Cantidad",
    "Quantity",
    "Quantidade",
    "Quantité",
    "Quantità"
  ],
  "Servicio": [
    "Servicio",
    "Service",
    "Serviço",
    "Service",
    "Servizio"
  ],
  "Período": [
    "Período",
    "Period",
    "Período",
    "Période",
    "Periodo"
  ],
  "Completar": [
    "Completar",
    "Complete",
    "Concluir",
    "Terminer",
    "Completa"
  ],
  "Reprogramar": [
    "Reprogramar",
    "Reschedule",
    "Reagendar",
    "Reprogrammer",
    "Riprogramma"
  ],
  "Cancelar": [
    "Cancelar",
    "Cancel",
    "Cancelar",
    "Annuler",
    "Annulla"
  ],
  "Pendiente": [
    "Pendiente",
    "Pending",
    "Pendente",
    "En attente",
    "In sospeso"
  ],
  "Completado": [
    "Completado",
    "Completed",
    "Concluído",
    "Terminé",
    "Completato"
  ],
  "Cancelado": [
    "Cancelado",
    "Cancelled",
    "Cancelado",
    "Annulé",
    "Annullato"
  ],
  "Compra": [
    "Compra",
    "Purchase",
    "Compra",
    "Achat",
    "Acquisto"
  ],
  "Visita": [
    "Visita",
    "Visit",
    "Visita",
    "Visite",
    "Visita"
  ],
  "Renovación mensual": [
    "Renovación mensual",
    "Monthly renewal",
    "Renovação mensal",
    "Renouvellement mensuel",
    "Rinnovo mensile"
  ],
  "Historial no disponible": [
    "Historial no disponible",
    "History unavailable",
    "Histórico indisponível",
    "Historique indisponible",
    "Cronologia non disponibile"
  ],
  "No se pudo consultar el historial.": [
    "No se pudo consultar el historial.",
    "Could not load history.",
    "Não foi possível consultar o histórico.",
    "Impossible de consulter l’historique.",
    "Impossibile consultare la cronologia."
  ],
  "Contacto guardado.": [
    "Contacto guardado.",
    "Contact saved.",
    "Contato salvo.",
    "Contact enregistré.",
    "Contatto salvato."
  ],
  "Contacto guardado; no se pudo actualizar el historial.": [
    "Contacto guardado; no se pudo actualizar el historial.",
    "Contact saved; history could not be refreshed.",
    "Contato salvo; não foi possível atualizar o histórico.",
    "Contact enregistré ; actualisation impossible.",
    "Contatto salvato; aggiornamento cronologia non riuscito."
  ],
  "No se confirmó el registro. Reintenta la misma solicitud o consulta el historial antes de crear otra.": [
    "No se confirmó el registro. Reintenta la misma solicitud o consulta el historial antes de crear otra.",
    "Save not confirmed. Retry the same request or check history before creating another.",
    "Registro não confirmado. Tente novamente a mesma solicitação ou consulte o histórico antes de criar outra.",
    "Enregistrement non confirmé. Réessayez la même demande ou consultez l’historique avant d’en créer une autre.",
    "Salvataggio non confermato. Riprova la stessa richiesta o consulta la cronologia prima di crearne un’altra."
  ],
  "Sí": [
    "Sí",
    "Yes",
    "Sim",
    "Oui",
    "Sì"
  ],
  "No": [
    "No",
    "No",
    "Não",
    "Non",
    "No"
  ],
  "Contactos e historial comercial": [
    "Contactos e historial comercial",
    "Contacts and commercial history",
    "Contatos e histórico comercial",
    "Contacts et historique commercial",
    "Contatti e cronologia commerciale"
  ],
  "Cerrar": [
    "Cerrar",
    "Close",
    "Fechar",
    "Fermer",
    "Chiudi"
  ],
  "Reintentar misma solicitud": [
    "Reintentar misma solicitud",
    "Retry same request",
    "Repetir a mesma solicitação",
    "Réessayer la même demande",
    "Riprova la stessa richiesta"
  ],
  "La solicitud podría estar guardada. ¿Consultar el historial y dejar de reintentar?": [
    "La solicitud podría estar guardada. ¿Consultar el historial y dejar de reintentar?",
    "The request may be saved. Check history and stop retrying?",
    "A solicitação pode estar salva. Consultar histórico e parar de tentar?",
    "La demande a peut-être été enregistrée. Consulter l’historique et arrêter les tentatives ?",
    "La richiesta potrebbe essere salvata. Consultare la cronologia e interrompere i tentativi?"
  ],
  "Consultar estado": [
    "Consultar estado",
    "Check status",
    "Consultar estado",
    "Vérifier l’état",
    "Verifica stato"
  ],
  "Registrar contacto": [
    "Registrar contacto",
    "Record contact",
    "Registrar contato",
    "Enregistrer un contact",
    "Registra contatto"
  ],
  "Describe el contacto": [
    "Describe el contacto",
    "Describe the contact",
    "Descreva o contato",
    "Décrivez le contact",
    "Descrivi il contatto"
  ],
  "Asociar al seguimiento seleccionado": [
    "Asociar al seguimiento seleccionado",
    "Link to selected follow-up",
    "Vincular ao acompanhamento selecionado",
    "Associer au suivi sélectionné",
    "Collega al follow-up selezionato"
  ],
  "Registrar un contacto no completa seguimientos ni modifica puntos.": [
    "Registrar un contacto no completa seguimientos ni modifica puntos.",
    "Recording a contact does not complete follow-ups or change points.",
    "Registrar um contato não conclui acompanhamentos nem altera pontos.",
    "Enregistrer un contact ne termine pas les suivis et ne modifie pas les points.",
    "Registrare un contatto non completa i follow-up né modifica i punti."
  ],
  "Guardar contacto": [
    "Guardar contacto",
    "Save contact",
    "Salvar contato",
    "Enregistrer le contact",
    "Salva contatto"
  ],
  "Historial individual": [
    "Historial individual",
    "Individual history",
    "Histórico individual",
    "Historique individuel",
    "Cronologia individual"
  ],
  "Actualizar": [
    "Actualizar",
    "Refresh",
    "Atualizar",
    "Actualiser",
    "Aggiorna"
  ],
  "Consultando...": [
    "Consultando...",
    "Loading...",
    "Consultando...",
    "Chargement...",
    "Caricamento..."
  ],
  "No hay eventos registrados.": [
    "No hay eventos registrados.",
    "No events recorded.",
    "Nenhum evento registrado.",
    "Aucun événement enregistré.",
    "Nessun evento registrato."
  ],
  "Evento comercial": [
    "Evento comercial",
    "Commercial event",
    "Evento comercial",
    "Événement commercial",
    "Evento commerciale"
  ],
  "Responsable (ID):": [
    "Responsable (ID):",
    "Responsible user (ID):",
    "Responsável (ID):",
    "Responsable (ID) :",
    "Responsabile (ID):"
  ],
  "Cargar más eventos": [
    "Cargar más eventos",
    "Load more events",
    "Carregar mais eventos",
    "Charger plus d’événements",
    "Carica altri eventi"
  ]
};
export default function GestionContactosCRM({businessId,customerId,customerName,timeZone,followupId,onClose,onChanged}: Props) {
 const { idioma, locale } = useIdiomaCRM();
 const indice = Math.max(0, ["ES","EN","PT","FR","IT"].indexOf(String(idioma).toUpperCase()));
 const t = (texto:string) => traducciones[texto]?.[indice] ?? texto;
 const [supabase] = useState(() => createClient());
 const [canal,setCanal] = useState("phone");
 const [resultado,setResultado] = useState("contacted");
 const [notas,setNotas] = useState("");
 const [vincular,setVincular] = useState(false);
 const [items,setItems] = useState<Evento[]>([]);
 const [offset,setOffset] = useState(0);
 const [mas,setMas] = useState(false);
 const [ocupado,setOcupado] = useState(false);
 const [error,setError] = useState("");
 const [aviso,setAviso] = useState("");
 const [solicitud,setSolicitud] = useState<Record<string,unknown>|null>(null);
 const bloqueo = useRef(false);
 const dialogo = useRef<HTMLDialogElement>(null);
 async function cargar(desde=0) {
  const {data,error} = await supabase.rpc("crm_consultar_historial",{p_business_id:businessId,p_customer_id:customerId,p_limit:50,p_offset:desde});
  if(error || !data || !Array.isArray(data.items)) throw new Error(t("Historial no disponible"));
  const nuevos = data.items as Evento[];
  setItems(prev => desde ? Array.from(new Map([...prev,...nuevos].map(e=>[`${e.event_type}:${e.id}`,e])).values()) : nuevos);
  setOffset(desde+nuevos.length); setMas(Boolean(data.has_more));
 }
 async function actualizar(desde=0) {
  if(bloqueo.current) return;
  bloqueo.current=true; setOcupado(true); setError("");
  try { await cargar(desde); } catch {setError("No se pudo consultar el historial.");} finally {bloqueo.current=false;setOcupado(false);}
 }
 useEffect(()=>{dialogo.current?.showModal();void actualizar();
 // El padre debe montar este componente con key del cliente.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[businessId,customerId]);
 async function guardar(args: Record<string,unknown>) {
  if(bloqueo.current) return;
  bloqueo.current=true;setOcupado(true);setError("");setAviso("");setSolicitud(args);
  try {
   const {error}=await supabase.rpc("crm_registrar_contacto",args);
   if(error) throw error;
   setSolicitud(null);setNotas("");setAviso("Contacto guardado.");
   onChanged();
   try {await cargar();} catch {setError("Contacto guardado; no se pudo actualizar el historial.");}
  } catch {setError("No se confirmó el registro. Reintenta la misma solicitud o consulta el historial antes de crear otra.");}
  finally {bloqueo.current=false;setOcupado(false);}
 }
 function fecha(v:string) {try{return new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone}).format(new Date(v));}catch{return v;}}
 function mostrar(k:string,v:unknown) {if(typeof v==="boolean")return v?t("Sí"):t("No");if(typeof v!=="string"&&typeof v!=="number")return "";if(k.endsWith("scheduled_at"))return fecha(String(v));return ["channel","result","action","previous_status","new_status","operation_type"].includes(k) ? t(valores[String(v)]??String(v)) : String(v);}
 const bloqueado=ocupado||!!solicitud;
 return <dialog ref={dialogo} className="crm-contactos" aria-label={t("Contactos e historial comercial")} onCancel={e=>{e.preventDefault();if(!bloqueado)onClose();}}>
 <header><div><h2>{customerName}</h2><p>{t("Contactos e historial comercial")}</p></div><button disabled={bloqueado} onClick={onClose}>{t("Cerrar")}</button></header>
 {error&&<p role="alert" className="crm-contactos-error">{t(error)}</p>}{aviso&&<p role="status">{t(aviso)}</p>}
 {solicitud&&<div><button disabled={ocupado} onClick={()=>void guardar(solicitud)}>{t("Reintentar misma solicitud")}</button> <button disabled={ocupado} onClick={()=>{if(window.confirm(t("La solicitud podría estar guardada. ¿Consultar el historial y dejar de reintentar?"))){setSolicitud(null);void actualizar();onChanged();}}}>{t("Consultar estado")}</button></div>}
 <form onSubmit={e=>{e.preventDefault();if(bloqueado)return;void guardar({p_business_id:businessId,p_customer_id:customerId,p_request_id:crypto.randomUUID(),p_channel:canal,p_result:resultado,p_notes:notas.trim()||null,p_followup_id:vincular?followupId??null:null});}}>
 <fieldset disabled={bloqueado}><legend>{t("Registrar contacto")}</legend>
 <label>{t("Canal")}<select value={canal} onChange={e=>setCanal(e.target.value)}>{Object.entries(canales).map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></label>
 <label>{t("Resultado")}<select value={resultado} onChange={e=>setResultado(e.target.value)}>{Object.entries(resultados).map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></label>
 <label>{t("Notas")}<textarea value={notas} maxLength={2000} rows={3} onChange={e=>setNotas(e.target.value)} placeholder={t("Describe el contacto")}/></label>
 {followupId&&<label className="crm-contactos-check"><input type="checkbox" checked={vincular} onChange={e=>setVincular(e.target.checked)}/> {t("Asociar al seguimiento seleccionado")}</label>}
 <p>{t("Registrar un contacto no completa seguimientos ni modifica puntos.")}</p><button className="crm-contactos-primary" type="submit">{t("Guardar contacto")}</button></fieldset></form>
 <div className="crm-contactos-heading"><h3>{t("Historial individual")}</h3><button disabled={bloqueado} onClick={()=>void actualizar()}>{t("Actualizar")}</button></div>
 {ocupado&&<p role="status">{t("Consultando...")}</p>}
 {!items.length&&!ocupado&&!error&&<p>{t("No hay eventos registrados.")}</p>}
 <div className="crm-contactos-list">{items.map(e=><article key={`${e.event_type}:${e.id}`}><strong>{t(eventos[e.event_type]??"Evento comercial")}</strong><small>{fecha(e.event_at)}</small>{Object.entries(e.details??{}).filter(([k,v])=>k in etiquetas&&v!==null&&v!==undefined).map(([k,v])=><p key={k}><b>{t(etiquetas[k])}: </b>{mostrar(k,v)}</p>)}{e.performed_by&&<small>{t("Responsable (ID):")} {e.performed_by}</small>}</article>)}</div>
 {mas&&<button disabled={bloqueado} onClick={()=>void actualizar(offset)}>{t("Cargar más eventos")}</button>}
 <style jsx global>{` .crm-contactos{width:min(580px,calc(100% - 24px));max-height:90dvh;overflow:auto;margin:auto;padding:18px;border:1px solid var(--fp-border);border-radius:12px;background:var(--fp-surface);color:var(--fp-text);font-size:14px;overflow-wrap:anywhere}.crm-contactos::backdrop{background:#000a}.crm-contactos header,.crm-contactos-heading{display:flex;justify-content:space-between;align-items:center;gap:10px}.crm-contactos h2,.crm-contactos h3{font-weight:700;margin:0}.crm-contactos p{margin:6px 0}.crm-contactos fieldset{display:grid;gap:10px;border:1px solid var(--fp-border);padding:12px;border-radius:8px;margin:14px 0}.crm-contactos label{display:grid;gap:5px}.crm-contactos .crm-contactos-check{display:flex;align-items:center}.crm-contactos select,.crm-contactos textarea,.crm-contactos button{border:1px solid var(--fp-border);border-radius:7px;padding:8px;background:var(--fp-field);color:var(--fp-text);min-height:44px}.crm-contactos button{cursor:pointer}.crm-contactos button:disabled{opacity:.5;cursor:not-allowed}.crm-contactos .crm-contactos-primary{background:#2563eb;color:white}.crm-contactos-list{display:grid;gap:8px;margin:12px 0}.crm-contactos-list article{background:var(--fp-surface-alt);border:1px solid var(--fp-border);border-radius:8px;padding:12px}.crm-contactos-list small{display:block;color:var(--fp-muted);margin-top:5px}.crm-contactos-error{color:#ef4444}.crm-contactos :focus-visible{outline:2px solid #14b8a6;outline-offset:2px}`}</style>
 </dialog>;
}
