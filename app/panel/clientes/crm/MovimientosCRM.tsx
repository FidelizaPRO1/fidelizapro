"use client";
import { useRef, useState } from "react";
import { useIdiomaCRM } from "./IdiomasCRM";
import { createClient } from "@/lib/supabase/client";

type Columna = { key: string; name: string };
type Cliente = { id: string; full_name: string; columna_personalizada: string | null };
type Props = { businessId: string; columnas: Columna[]; cliente?: Cliente | null; destinoInicial?: string; flexibleInitialized?: boolean; onActualizado: () => void | Promise<void>; onCerrar: () => void };

const TEXTOS = [
  [
    "Quitar asignación personalizada (clasificación automática)",
    "Remove custom assignment (automatic classification)",
    "Remover atribuição personalizada (classificação automática)",
    "Retirer l’affectation personnalisée (classement automatique)",
    "Rimuovi assegnazione personalizzata (classificazione automatica)"
  ],
  [
    "Selecciona un destino diferente y escribe el motivo.",
    "Select a different destination and enter a reason.",
    "Selecione outro destino e informe o motivo.",
    "Sélectionnez une autre destination et indiquez le motif.",
    "Seleziona una destinazione diversa e inserisci il motivo."
  ],
  [
    "El orden no es válido. Actualiza el tablero.",
    "Invalid order. Refresh the board.",
    "Ordem inválida. Atualize o quadro.",
    "Ordre invalide. Actualisez le tableau.",
    "Ordine non valido. Aggiorna la bacheca."
  ],
  [
    "No se pudo confirmar el cambio. Revisa el acceso y el destino; puedes reintentar sin cambiar los datos.",
    "Could not confirm the change. Check access and destination; retry without changing the data.",
    "Não foi possível confirmar a alteração. Verifique o acesso e o destino; tente novamente sem alterar os dados.",
    "Impossible de confirmer la modification. Vérifiez l’accès et la destination ; réessayez sans modifier les données.",
    "Impossibile confermare la modifica. Verifica accesso e destinazione; riprova senza cambiare i dati."
  ],
  [
    "Cambio guardado. Actualiza el tablero para visualizarlo.",
    "Change saved. Refresh the board to see it.",
    "Alteração salva. Atualize o quadro para visualizá-la.",
    "Modification enregistrée. Actualisez le tableau pour la voir.",
    "Modifica salvata. Aggiorna la bacheca per visualizzarla."
  ],
  [
    "No se pudo confirmar la respuesta. Reintenta sin cambiar los datos.",
    "Could not confirm the response. Retry without changing the data.",
    "Não foi possível confirmar a resposta. Tente novamente sem alterar os dados.",
    "Impossible de confirmer la réponse. Réessayez sans modifier les données.",
    "Impossibile confermare la risposta. Riprova senza cambiare i dati."
  ],
  [
    "Mover cliente",
    "Move customer",
    "Mover cliente",
    "Déplacer le client",
    "Sposta cliente"
  ],
  [
    "Ordenar columnas",
    "Reorder columns",
    "Ordenar colunas",
    "Réorganiser les colonnes",
    "Riordina colonne"
  ],
  [
    "Mover a",
    "Move",
    "Mover",
    "Déplacer",
    "Sposta"
  ],
  [
    "Cerrar",
    "Close",
    "Fechar",
    "Fermer",
    "Chiudi"
  ],
  [
    "El movimiento no cambia puntos, contactos, compras ni seguimientos.",
    "Moving does not change points, contacts, purchases or follow-ups.",
    "O movimento não altera pontos, contatos, compras ou acompanhamentos.",
    "Le déplacement ne modifie ni les points, ni les contacts, ni les achats, ni les suivis.",
    "Lo spostamento non modifica punti, contatti, acquisti o follow-up."
  ],
  [
    "Destino",
    "Destination",
    "Destino",
    "Destination",
    "Destinazione"
  ],
  [
    "Motivo",
    "Reason",
    "Motivo",
    "Motif",
    "Motivo"
  ],
  [
    "Describe el motivo del traslado",
    "Describe the reason for moving",
    "Descreva o motivo da transferência",
    "Décrivez le motif du déplacement",
    "Descrivi il motivo dello spostamento"
  ],
  [
    "Arrastra las columnas o utiliza las flechas para cambiar su posición.",
    "Drag columns or use the arrows to change their position.",
    "Arraste as colunas ou use as setas para mudar sua posição.",
    "Faites glisser les colonnes ou utilisez les flèches pour changer leur position.",
    "Trascina le colonne o usa le frecce per cambiarne la posizione."
  ],
  [
    "Subir columna",
    "Move column up",
    "Subir coluna",
    "Monter la colonne",
    "Sposta colonna in alto"
  ],
  [
    "Bajar columna",
    "Move column down",
    "Descer coluna",
    "Descendre la colonne",
    "Sposta colonna in basso"
  ],
  [
    "Restablecer orden actual",
    "Reset current order",
    "Restaurar ordem atual",
    "Rétablir l’ordre actuel",
    "Ripristina ordine attuale"
  ],
  [
    "Confirmo el cambio",
    "I confirm the change",
    "Confirmo a alteração",
    "Je confirme la modification",
    "Confermo la modifica"
  ],
  [
    "Guardando…",
    "Saving…",
    "Salvando…",
    "Enregistrement…",
    "Salvataggio…"
  ],
  [
    "Guardar cambio",
    "Save change",
    "Salvar alteração",
    "Enregistrer la modification",
    "Salva modifica"
  ],
  [
    "Cambio guardado correctamente.",
    "Change saved successfully.",
    "Alteração salva com sucesso.",
    "Modification enregistrée avec succès.",
    "Modifica salvata correttamente."
  ]
] as const;

export default function MovimientosCRM({businessId,columnas,cliente,destinoInicial,flexibleInitialized=false,onActualizado,onCerrar}: Props) {
  const { idioma } = useIdiomaCRM();
  const indice = Math.max(0, ["ES", "EN", "PT", "FR", "IT"].indexOf(String(idioma).toUpperCase()));
  const t = (i: number): string => TEXTOS[i][indice];
  const [supabase] = useState(() => createClient());
  const [orden,setOrden] = useState(() => columnas.map(c=>c.key));
  const columnaActual = cliente?.columna_personalizada ? `custom:${cliente.columna_personalizada}` : "base";
  const opciones = flexibleInitialized
    ? columnas.filter(c=>c.key.startsWith("custom:") && c.key!==columnaActual)
    : [{key:"base",name:t(0)},...columnas.filter(c=>c.key.startsWith("custom:"))];
  const [destino,setDestino] = useState(() => flexibleInitialized
    ? (opciones.some(c=>c.key===destinoInicial) ? destinoInicial! : opciones[0]?.key ?? "")
    : destinoInicial ?? columnaActual);
  const [motivo,setMotivo] = useState("");
  const [confirmado,setConfirmado] = useState(false);
  const [ocupado,setOcupado] = useState(false);
  const [guardado,setGuardado] = useState(false);
  const [error,setError] = useState("");
  const bloqueo = useRef(false);
  const solicitud = useRef<{firma:string;id:string}|null>(null);
  const arrastre = useRef<string|null>(null);
  function moverOrden(origen:string,objetivo:string) {
    if (bloqueo.current || guardado || origen===objetivo) return;
    setOrden(prev=>{const a=prev.indexOf(origen),b=prev.indexOf(objetivo);if(a<0||b<0)return prev;const next=[...prev];next.splice(a,1);next.splice(b,0,origen);return next;});setConfirmado(false);
  }
  async function guardar() {
    if(bloqueo.current||guardado||!confirmado)return;
    const columnId=destino.startsWith("custom:")?destino.slice(7):null;
    if(cliente&&((flexibleInitialized && !columnId)||!opciones.some(c=>c.key===destino)||columnId===cliente.columna_personalizada||!motivo.trim()||motivo.trim().length>500)){setError(t(1));return;}
    if(!cliente&&(orden.length!==columnas.length||new Set(orden).size!==orden.length||orden.some(k=>!columnas.some(c=>c.key===k)))){setError(t(2));return;}
    bloqueo.current=true;setOcupado(true);setError("");
    try {
      let resultado;
      if(cliente){const firma=JSON.stringify([businessId,cliente.id,columnId,motivo.trim()]);if(solicitud.current?.firma!==firma)solicitud.current={firma,id:crypto.randomUUID()};resultado=await supabase.rpc("crm_mover_cliente",{p_business_id:businessId,p_customer_id:cliente.id,p_request_id:solicitud.current.id,p_column_id:columnId,p_reason:motivo.trim()});}
      else resultado=await supabase.rpc("crm_guardar_orden_tablero",{p_business_id:businessId,p_column_order:orden});
      if(resultado.error){setError(t(3));return;}
      setGuardado(true);solicitud.current=null;
      try{await onActualizado();}catch{setError(t(4));}
    }catch{setError(t(5));}finally{bloqueo.current=false;setOcupado(false);}
  }
  return <section className="crm-movimientos" aria-label={cliente?t(6):t(7)}>
    <header><h2>{cliente?`${t(8)} ${cliente.full_name}`:t(7)}</h2><button type="button" disabled={ocupado} onClick={onCerrar}>{t(9)}</button></header>
    <form onSubmit={e=>{e.preventDefault();void guardar();}}>
      <fieldset disabled={ocupado||guardado}>
      {cliente?<><p>{t(10)}</p><label>{t(11)}<select required value={destino} onChange={e=>{setDestino(e.target.value);setConfirmado(false);}}>{opciones.map(c=><option key={c.key} value={c.key}>{c.name}</option>)}</select></label><label>{t(12)}<textarea required maxLength={500} value={motivo} onChange={e=>{setMotivo(e.target.value);setConfirmado(false);}} placeholder={t(13)} /></label></>:<><p>{t(14)}</p><ol>{orden.map((k,i)=><li key={k} draggable={!ocupado&&!guardado} onDragStart={e=>{arrastre.current=k;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",k);}} onDragEnd={()=>{arrastre.current=null;}} onDragOver={e=>{if(arrastre.current)e.preventDefault();}} onDrop={e=>{e.preventDefault();if(arrastre.current)moverOrden(arrastre.current,k);arrastre.current=null;}}><span>{columnas.find(c=>c.key===k)?.name??k}</span><button type="button" aria-label={t(15)} disabled={i===0} onClick={()=>moverOrden(k,orden[i-1])}>↑</button><button type="button" aria-label={t(16)} disabled={i===orden.length-1} onClick={()=>moverOrden(k,orden[i+1])}>↓</button></li>)}</ol><button type="button" onClick={()=>{setOrden(columnas.map(c=>c.key));setConfirmado(false);}}>{t(17)}</button></>}
      <label className="crm-mov-confirm"><input type="checkbox" checked={confirmado} onChange={e=>setConfirmado(e.target.checked)}/> {t(18)}</label>
      <button className="crm-mov-save" type="submit" disabled={!confirmado||ocupado||guardado||Boolean(cliente && !opciones.some(c=>c.key===destino))}>{ocupado?t(19):t(20)}</button></fieldset>
    </form>{guardado&&<p role="status">{t(21)}</p>}{error&&<p role="alert">{error}</p>}
    <style jsx>{`
      .crm-movimientos{color:var(--fp-text);max-height:75vh;overflow:auto}header,li{display:flex;align-items:center;gap:8px;justify-content:space-between}h2{font-size:18px;margin:0}fieldset{border:0;padding:0;display:grid;gap:12px;min-width:0}label{display:grid;gap:6px}select,textarea,button{background:var(--fp-field);color:var(--fp-text);border:1px solid var(--fp-border);border-radius:8px;padding:9px;min-height:44px;font:inherit}textarea{resize:vertical;min-height:85px}ol{padding:0;list-style:none;display:grid;gap:8px}li{background:var(--fp-surface-alt);padding:8px;border-radius:8px;cursor:grab}li span{flex:1}.crm-mov-confirm{display:flex;align-items:center;gap:8px}.crm-mov-save{background:#2563eb;color:white}button:disabled{opacity:.5;cursor:not-allowed}[role=alert]{color:#ef4444}button:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #14b8a6}
    `}</style>
  </section>;
}
