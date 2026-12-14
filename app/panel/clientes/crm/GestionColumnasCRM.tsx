"use client";

import { useRef, useState } from "react";
import { useIdiomaCRM } from "./IdiomasCRM";
import { createClient } from "@/lib/supabase/client";

type Columna = { id: string; key: string; name: string; color: string; icon: string };
type Capacidad = { max_personalizadas: number; personalizadas_activas: number; puede_crear: boolean };
type Evento = "new_customer" | "purchase_visit" | "contact" | "followup";
type Props = { flexibleInitialized?: boolean; automationRoutes?: Partial<Record<Evento,string>>; businessId: string; columnas: Columna[]; capacidad: Capacidad; onActualizado: () => void | Promise<void>; onCerrar: () => void };
const ICONOS = ["users","user-check","user-plus","phone","message-circle","mail","calendar-days","calendar-clock","shopping-bag","shopping-cart","gift","star","heart","clock","clipboard-list","check-circle","package","truck","briefcase","tag","target","handshake","file-text","wrench"];

const TEXTOS = [
  [
    "Revisa el nombre, color e icono.",
    "Check the name, color and icon.",
    "Verifique o nome, a cor e o ícone.",
    "Vérifiez le nom, la couleur et l’icône.",
    "Controlla nome, colore e icona."
  ],
  [
    "Has alcanzado el límite de columnas personalizadas.",
    "You have reached the custom column limit.",
    "Você atingiu o limite de colunas personalizadas.",
    "Vous avez atteint la limite de colonnes personnalisées.",
    "Hai raggiunto il limite di colonne personalizzate."
  ],
  [
    "No se pudo eliminar. Comprueba que no tenga clientes asignados y que tengas acceso.",
    "Could not delete. Check that no customers are assigned and that you have access.",
    "Não foi possível excluir. Verifique se não há clientes atribuídos e se você tem acesso.",
    "Impossible de supprimer. Vérifiez les clients affectés et vos droits d’accès.",
    "Impossibile eliminare. Verifica che non ci siano clienti assegnati e di avere accesso."
  ],
  [
    "No se pudo guardar. Revisa los datos, el nombre duplicado y los límites de tu plan. Puedes reintentar.",
    "Could not save. Check the data, duplicate names and plan limits. You can retry.",
    "Não foi possível salvar. Verifique os dados, nomes duplicados e limites do plano. Tente novamente.",
    "Impossible d’enregistrer. Vérifiez les données, les doublons et les limites du forfait. Réessayez.",
    "Impossibile salvare. Controlla dati, nomi duplicati e limiti del piano. Riprova."
  ],
  [
    "Columna eliminada.",
    "Column deleted.",
    "Coluna excluída.",
    "Colonne supprimée.",
    "Colonna eliminata."
  ],
  [
    "Columna guardada.",
    "Column saved.",
    "Coluna salva.",
    "Colonne enregistrée.",
    "Colonna salvata."
  ],
  [
    "Operación guardada. Actualiza el tablero para ver los cambios.",
    "Saved. Refresh the board to see changes.",
    "Operação salva. Atualize o quadro para ver as alterações.",
    "Opération enregistrée. Actualisez le tableau.",
    "Operazione salvata. Aggiorna la bacheca."
  ],
  [
    "No se pudo confirmar la operación. Reintenta sin cambiar los datos.",
    "Could not confirm the operation. Retry without changing the data.",
    "Não foi possível confirmar a operação. Tente novamente sem alterar os dados.",
    "Impossible de confirmer l’opération. Réessayez sans modifier les données.",
    "Impossibile confermare l’operazione. Riprova senza modificare i dati."
  ],
  [
    "Gestionar columnas personalizadas",
    "Manage custom columns",
    "Gerenciar colunas personalizadas",
    "Gérer les colonnes personnalisées",
    "Gestisci colonne personalizzate"
  ],
  [
    "Columnas personalizadas",
    "Custom columns",
    "Colunas personalizadas",
    "Colonnes personnalisées",
    "Colonne personalizzate"
  ],
  [
    "Cerrar",
    "Close",
    "Fechar",
    "Fermer",
    "Chiudi"
  ],
  [
    "Las cuatro columnas permanentes no se pueden editar ni eliminar.",
    "The four permanent columns cannot be edited or deleted.",
    "As quatro colunas permanentes não podem ser editadas nem excluídas.",
    "Les quatre colonnes permanentes ne peuvent être modifiées ni supprimées.",
    "Le quattro colonne permanenti non possono essere modificate né eliminate."
  ],
  [
    "+ Nueva columna",
    "+ New column",
    "+ Nova coluna",
    "+ Nouvelle colonne",
    "+ Nuova colonna"
  ],
  [
    "Editar columna",
    "Edit column",
    "Editar coluna",
    "Modifier la colonne",
    "Modifica colonna"
  ],
  [
    "Crear columna",
    "Create column",
    "Criar coluna",
    "Créer une colonne",
    "Crea colonna"
  ],
  [
    "Nombre",
    "Name",
    "Nome",
    "Nom",
    "Nome"
  ],
  [
    "Ej. Clientes interesados",
    "E.g. Interested customers",
    "Ex. Clientes interessados",
    "Ex. Clients intéressés",
    "Es. Clienti interessati"
  ],
  [
    "Color",
    "Color",
    "Cor",
    "Couleur",
    "Colore"
  ],
  [
    "Icono",
    "Icon",
    "Ícone",
    "Icône",
    "Icona"
  ],
  [
    "Vista previa",
    "Preview",
    "Prévia",
    "Aperçu",
    "Anteprima"
  ],
  [
    "Guardando…",
    "Saving…",
    "Salvando…",
    "Enregistrement…",
    "Salvataggio…"
  ],
  [
    "Guardar cambios",
    "Save changes",
    "Salvar alterações",
    "Enregistrer les modifications",
    "Salva modifiche"
  ],
  [
    "Eliminar columna",
    "Delete column",
    "Excluir coluna",
    "Supprimer la colonne",
    "Elimina colonna"
  ],
  [
    "La columna se eliminará definitivamente y liberará un cupo. Su historial se conservará. Debe estar vacía.",
    "The column will be permanently deleted and free a slot. Its history will be retained. It must be empty.",
    "A coluna será excluída definitivamente e liberará uma vaga. O histórico será mantido. Deve estar vazia.",
    "La colonne sera définitivement supprimée et libérera une place. Son historique sera conservé. Elle doit être vide.",
    "La colonna sarà eliminata definitivamente e libererà uno spazio. La cronologia sarà conservata. Deve essere vuota."
  ],
  [
    "Confirmar eliminación",
    "Confirm deletion",
    "Confirmar exclusão",
    "Confirmer la suppression",
    "Conferma eliminazione"
  ],
  [
    "Cancelar",
    "Cancel",
    "Cancelar",
    "Annuler",
    "Annulla"
  ],
  [
    "{a} de {m} columnas personalizadas utilizadas.",
    "{a} of {m} custom columns used.",
    "{a} de {m} colunas personalizadas utilizadas.",
    "{a} colonnes personnalisées utilisées sur {m}.",
    "{a} di {m} colonne personalizzate utilizzate."
  ]
] as const;

export default function GestionColumnasCRM({businessId,columnas,capacidad,onActualizado,onCerrar,flexibleInitialized=false,automationRoutes={}}: Props) {
  const { idioma } = useIdiomaCRM();
  const indice = Math.max(0, ["ES", "EN", "PT", "FR", "IT"].indexOf(String(idioma).toUpperCase()));
  const tr = (i: number) => TEXTOS[i][indice];
  const [supabase] = useState(() => createClient());
  const [id,setId] = useState("");
  const [nombre,setNombre] = useState("");
  const [color,setColor] = useState("#2563EB");
  const [icono,setIcono] = useState("users");
  const [ocupado,setOcupado] = useState(false);
  const [error,setError] = useState("");
  const [aviso,setAviso] = useState("");
  const [archivar,setArchivar] = useState(false);
  const [destino,setDestino] = useState("");
  const eventos: Evento[] = ["new_customer","purchase_visit","contact","followup"];
  const etiquetas = [["Cliente nuevo","New customer","Novo cliente","Nouveau client","Nuovo cliente"],["Compra o visita","Purchase or visit","Compra ou visita","Achat ou visite","Acquisto o visita"],["Contacto efectivo","Successful contact","Contato efetivo","Contact effectif","Contatto riuscito"],["Seguimiento","Follow-up","Acompanhamento","Suivi","Follow-up"]];
  const extra = (a:string[]) => a[indice];
  const bloqueo = useRef(false);
  const solicitud = useRef<{firma:string; id:string} | null>(null);
  function seleccionar(c?: Columna) {
    setId(c?.id ?? ""); setNombre(c?.name ?? ""); setColor(c?.color ?? "#2563EB"); setIcono(c?.icon ?? "users"); setArchivar(false); setDestino(""); setError(""); setAviso("");
  }
  async function ejecutar(archivo = false) {
    if (bloqueo.current) return;
    if (archivo && (!id || !archivar || (flexibleInitialized && !columnas.some(c=>c.id===destino && c.id!==id)))) return;
    if (!archivo && (!nombre.trim() || nombre.trim().length > 60 || !/^#[0-9a-f]{6}$/i.test(color) || !ICONOS.includes(icono))) { setError(tr(0)); return; }
    if (!id && !capacidad.puede_crear) { setError(tr(1)); return; }
    bloqueo.current = true; setOcupado(true); setError(""); setAviso("");
    try {
      const base = {p_business_id:businessId};
      const campos = {p_name:nombre.trim(),p_color:color,p_icon:icono};
      let resultado;
      if (archivo) resultado = flexibleInitialized ? await supabase.rpc("crm_eliminar_columna_flexible",{...base,p_column_id:id,p_destino_id:destino}) : await supabase.rpc("crm_eliminar_columna",{...base,p_column_id:id});
      else if (id) resultado = await supabase.rpc("crm_editar_columna",{...base,p_column_id:id,...campos});
      else {
        const firma = JSON.stringify([businessId,campos]);
        if (solicitud.current?.firma !== firma) solicitud.current = {firma,id:crypto.randomUUID()};
        resultado = await supabase.rpc("crm_crear_columna",{...base,...campos,p_request_id:solicitud.current.id});
      }
      if (resultado.error) { setError(archivo ? tr(2) : tr(3)); return; }
      solicitud.current = null; seleccionar(); setAviso(archivo ? tr(4) : tr(5));
      try { await onActualizado(); } catch { setAviso(tr(6)); }
    } catch { setError(tr(7)); }
    finally { bloqueo.current = false; setOcupado(false); }
  }
  async function configurar(evento:Evento, clave:string) {
    if (!flexibleInitialized || bloqueo.current || !columnas.some(c=>c.key===clave)) return;
    bloqueo.current=true; setOcupado(true); setError(""); setAviso("");
    try {
      const columna=columnas.find(c=>c.key===clave)!;
      const resultado=await supabase.rpc("crm_configurar_automatizacion",{p_business_id:businessId,p_event_type:evento,p_column_id:columna.id});
      if(resultado.error){setError(tr(3));return;}
      setAviso(tr(5));
      try {await onActualizado();} catch {setAviso(tr(6));}
    } catch {setError(tr(7));} finally {bloqueo.current=false;setOcupado(false);}
  }
  return <section className="crm-columnas-gestion" aria-label={tr(8)}>
    <header><h2>{tr(9)}</h2><button type="button" disabled={ocupado} onClick={onCerrar}>{tr(10)}</button></header>
    <p>{tr(26).replace("{a}", String(capacidad.personalizadas_activas)).replace("{m}", String(capacidad.max_personalizadas))}</p>
    <p>{flexibleInitialized ? extra(["Todas las columnas son editables. Conserva al menos una.","All columns are editable. Keep at least one.","Todas as colunas são editáveis. Mantenha pelo menos uma.","Toutes les colonnes sont modifiables. Gardez-en au moins une.","Tutte le colonne sono modificabili. Mantienine almeno una."]) : tr(11)}</p>
    {flexibleInitialized && <fieldset disabled={ocupado}><h3>{extra(["Automatizaciones","Automations","Automações","Automatisations","Automazioni"])}</h3>{eventos.map((evento,i)=><label key={evento}>{etiquetas[i][indice]}<select value={automationRoutes[evento]??""} onChange={e=>void configurar(evento,e.target.value)}><option value="" disabled>—</option>{columnas.map(c=><option key={c.id} value={c.key}>{c.name}</option>)}</select></label>)}</fieldset>}
    <div className="crm-cg-lista">
      {columnas.map(c => <button type="button" key={c.id} disabled={ocupado} aria-pressed={id===c.id} onClick={()=>seleccionar(c)}><span style={{background:c.color}} className="crm-cg-color" />{c.name}</button>)}
      <button type="button" disabled={ocupado || !capacidad.puede_crear} onClick={()=>seleccionar()}>{tr(12)}</button>
    </div>
    <form onSubmit={e=>{e.preventDefault();void ejecutar();}}>
      <h3>{id ? tr(13) : tr(14)}</h3>
      <fieldset disabled={ocupado || (!id && !capacidad.puede_crear)}>
        <label>{tr(15)}<input required maxLength={60} value={nombre} placeholder={tr(16)} onChange={e=>setNombre(e.target.value)} /></label>
        <label>{tr(17)}<input type="color" value={color} onChange={e=>setColor(e.target.value)} /></label>
        <label>{tr(18)}<select value={icono} onChange={e=>setIcono(e.target.value)}>{ICONOS.map(i=><option key={i} value={i}>{i}</option>)}</select></label>
        <div className="crm-cg-preview" style={{borderTopColor:color}}>{nombre.trim() || tr(19)}</div>
        <button className="crm-cg-guardar" type="submit">{ocupado ? tr(20) : id ? tr(21) : tr(14)}</button>
      </fieldset>
    </form>
    {id && <div><button type="button" disabled={ocupado || (flexibleInitialized && columnas.length<=1)} onClick={()=>{setArchivar(!archivar);setDestino("");}}>{tr(22)}</button>{archivar && <div className="crm-cg-alerta"><p>{flexibleInitialized ? extra(["Los clientes y automatizaciones se trasladarán al destino elegido. Se conserva el historial.","Customers and automations will move to the selected destination. History is retained.","Clientes e automações serão transferidos. O histórico será mantido.","Les clients et automatisations seront transférés. L’historique est conservé.","Clienti e automazioni saranno trasferiti. La cronologia sarà conservata."]) : tr(23)}</p>{flexibleInitialized && <label>{extra(["Columna de destino","Destination column","Coluna de destino","Colonne de destination","Colonna di destinazione"])}<select value={destino} disabled={ocupado} onChange={e=>setDestino(e.target.value)}><option value="" disabled>—</option>{columnas.filter(c=>c.id!==id).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}<button type="button" disabled={ocupado || (flexibleInitialized && !destino)} onClick={()=>void ejecutar(true)}>{tr(24)}</button><button type="button" disabled={ocupado} onClick={()=>setArchivar(false)}>{tr(25)}</button></div>}</div>}
    {error && <p role="alert" className="crm-cg-error">{error}</p>}{aviso && <p role="status">{aviso}</p>}
    <style jsx>{`
      .crm-columnas-gestion{color:var(--fp-text);background:var(--fp-surface);padding:16px;border:1px solid var(--fp-border);border-radius:12px;max-width:520px;width:100%;max-height:85vh;overflow:auto;box-sizing:border-box;font-size:14px}
      header{display:flex;justify-content:space-between;align-items:center;gap:8px} h2{font-size:18px} h3{font-size:16px} p{margin:10px 0} fieldset{border:0;padding:0;display:grid;gap:12px;min-width:0} label{display:grid;gap:5px} input,select,button{border:1px solid var(--fp-border);background:var(--fp-field);color:var(--fp-text);border-radius:7px;padding:8px;min-height:44px;box-sizing:border-box} input[type=color]{width:100%;padding:4px} button{cursor:pointer} button:disabled{opacity:.5;cursor:not-allowed} button[aria-pressed=true]{border-color:#14b8a6} .crm-cg-lista{display:flex;flex-wrap:wrap;gap:6px} .crm-cg-color{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px} .crm-cg-preview{border:1px solid var(--fp-border);border-top:4px solid;border-radius:8px;padding:12px;overflow-wrap:anywhere} .crm-cg-guardar{background:#2563eb;color:white} .crm-cg-alerta{border:1px solid #d97706;padding:10px;margin-top:8px;border-radius:8px} .crm-cg-alerta button{margin:4px} .crm-cg-error{color:#ef4444} button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #14b8a6;outline-offset:2px}
    `}</style>
  </section>;
}
