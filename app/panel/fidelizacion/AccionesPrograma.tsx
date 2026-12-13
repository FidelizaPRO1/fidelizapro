"use client";

import { useState, type CSSProperties } from "react";
import { useIdiomaPanel } from "../EstructuraPanel";

export type AccionPrograma =
  | { tipo: "editar"; programaId: string }
  | { tipo: "eliminar"; programaId: string }
  | { tipo: "version"; programaId: string }
  | { tipo: "cerrar"; programaId: string; diasTransicion: number };

type Props = {
  programaId: string;
  nombre: string;
  estado: string;
  bloqueado: boolean;
  onAccion: (accion: AccionPrograma) => void;
};

const textos = {
  editar: ["Editar programa", "Edit program", "Editar programa", "Modifier le programme", "Modifica programma"],
  borrador: ["Editar borrador", "Edit draft", "Editar rascunho", "Modifier le brouillon", "Modifica bozza"],
  eliminar: ["Eliminar programa", "Delete program", "Excluir programa", "Supprimer le programme", "Elimina programma"],
  confirmarEliminar: [
    '¿Deseas eliminar el programa "{nombre}"? Solo podrá eliminarse si no tiene progreso, recompensas, historial ni versiones vinculadas. Esta acción no se puede deshacer.',
    'Delete the program "{nombre}"? It can only be deleted if it has no progress, rewards, history or linked versions. This action cannot be undone.',
    'Deseja excluir o programa "{nombre}"? Ele só poderá ser excluído se não tiver progresso, recompensas, histórico ou versões vinculadas. Esta ação não pode ser desfeita.',
    'Supprimer le programme « {nombre} » ? Il ne peut être supprimé que sans progression, récompenses, historique ni versions liées. Cette action est irréversible.',
    'Eliminare il programma "{nombre}"? Può essere eliminato solo se non ha progressi, premi, cronologia o versioni collegate. Questa azione è irreversibile.'
  ],
  version: ["Crear nueva versión", "Create new version", "Criar nova versão", "Créer une nouvelle version", "Crea nuova versione"],
  confirmarVersion: [
    '¿Deseas crear una nueva versión de "{nombre}"? El programa actual conservará sus condiciones hasta publicar la nueva versión. Al publicarla, finalizará definitivamente la acumulación anterior.',
    'Create a new version of "{nombre}"? The current program will retain its conditions until the new version is published. Publishing it will permanently end earning under the previous version.',
    'Deseja criar uma nova versão de "{nombre}"? O programa atual manterá suas condições até a publicação da nova versão. Ao publicá-la, o acúmulo anterior será encerrado definitivamente.',
    'Créer une nouvelle version de « {nombre} » ? Le programme actuel conservera ses conditions jusqu’à la publication de la nouvelle version. Cette publication mettra définitivement fin au cumul précédent.',
    'Creare una nuova versione di "{nombre}"? Il programma attuale manterrà le sue condizioni fino alla pubblicazione della nuova versione, che terminerà definitivamente il precedente accumulo.'
  ],
  cancelarCierre: ["Cancelar finalización", "Cancel closure", "Cancelar encerramento", "Annuler la clôture", "Annulla chiusura"],
  finalizar: ["Finalizar programa", "End program", "Encerrar programa", "Clôturer le programme", "Termina programma"],
  definitiva: ["Finalización definitiva", "Permanent closure", "Encerramento definitivo", "Clôture définitive", "Chiusura definitiva"],
  detener: ["Al finalizar este programa, la acumulación de puntos se detendrá inmediatamente.", "Ending this program will immediately stop points earning.", "Ao encerrar este programa, o acúmulo de pontos será interrompido imediatamente.", "La clôture de ce programme arrêtera immédiatement le cumul de points.", "La chiusura del programma interromperà immediatamente l’accumulo di punti."],
  incompletos: ["Los puntos incompletos vencerán y no se transferirán a otros programas.", "Incomplete points will expire and will not be transferred to other programs.", "Os pontos incompletos expirarão e não serão transferidos para outros programas.", "Les points des progressions incomplètes expireront et ne seront pas transférés vers d’autres programmes.", "I punti dei progressi incompleti scadranno e non saranno trasferiti ad altri programmi."],
  obtenidas: ["Las recompensas obtenidas conservarán su plazo individual de reclamación.", "Earned rewards will retain their individual claim periods.", "As recompensas obtidas manterão seus prazos individuais de resgate.", "Les récompenses obtenues conserveront leur délai individuel de réclamation.", "I premi ottenuti manterranno il proprio periodo di riscatto."],
  historial: ["El historial de operaciones se conservará.", "Operation history will be retained.", "O histórico de operações será preservado.", "L’historique des opérations sera conservé.", "La cronologia delle operazioni sarà conservata."],
  irreversible: ["Esta acción es irreversible.", "This action is irreversible.", "Esta ação é irreversível.", "Cette action est irréversible.", "Questa azione è irreversibile."],
  cancelar: ["Cancelar", "Cancel", "Cancelar", "Annuler", "Annulla"],
  confirmar: ["Confirmar finalización", "Confirm closure", "Confirmar encerramento", "Confirmer la clôture", "Conferma chiusura"],
  confirmarCierre: [
    '¿Confirmas la finalización definitiva de "{nombre}"? No se podrá volver a acumular puntos en este programa.',
    'Confirm permanent closure of "{nombre}"? Points can no longer be earned in this program.',
    'Confirma o encerramento definitivo de "{nombre}"? Não será mais possível acumular pontos neste programa.',
    'Confirmer la clôture définitive de « {nombre} » ? Il ne sera plus possible de cumuler des points dans ce programme.',
    'Confermi la chiusura definitiva di "{nombre}"? Non sarà più possibile accumulare punti in questo programma.'
  ],
} as const;

const boton: CSSProperties = {
  width: "auto", minHeight: 36, padding: "8px 14px", borderRadius: 8,
  fontSize: 12, fontWeight: 600, cursor: "pointer", border: "1px solid var(--fp-border, #374151)",
};

export default function AccionesPrograma({ programaId, nombre, estado, bloqueado, onAccion }: Props) {
  const idioma = useIdiomaPanel();
  const indice = Math.max(0, ["es", "en", "pt", "fr", "it"].indexOf(idioma.toLowerCase()));
  const t = (clave: keyof typeof textos) => textos[clave][indice].replace("{nombre}", () => nombre);
  const [mostrarCierre, setMostrarCierre] = useState(false);
  const permiteEliminar = estado === "Borrador" || estado === "Activo" || estado === "Inactivo" || estado === "Programado";
  if (!permiteEliminar) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 16, borderTop: "1px solid var(--fp-border, #374151)", paddingTop: 16 }}>
      {(estado === "Borrador" || estado === "Activo") && (
        <button type="button" disabled={bloqueado} onClick={() => {
          if (bloqueado) return;
          onAccion({ tipo: "editar", programaId });
        }} style={{ ...boton, background: "#2563EB", color: "#FFFFFF", opacity: bloqueado ? 0.5 : 1, cursor: bloqueado ? "not-allowed" : "pointer" }}>
          {t(estado === "Activo" ? "editar" : "borrador")}
        </button>
      )}
      {permiteEliminar && (
        <button type="button" disabled={bloqueado} onClick={() => {
          if (bloqueado) return;
          if (window.confirm(t("confirmarEliminar"))) onAccion({ tipo: "eliminar", programaId });
        }} style={{ ...boton, background: "#B91C1C", color: "#FFFFFF", border: "1px solid #B91C1C", opacity: bloqueado ? 0.5 : 1, cursor: bloqueado ? "not-allowed" : "pointer" }}>
          {t("eliminar")}
        </button>
      )}
      {estado === "Activo" && (
        <>
          <button type="button" disabled={bloqueado} onClick={() => {
            if (bloqueado) return;
            if (window.confirm(t("confirmarVersion"))) onAccion({ tipo: "version", programaId });
          }} style={{ ...boton, background: "#0F766E", color: "#FFFFFF", opacity: bloqueado ? 0.5 : 1 }}>
            {t("version")}
          </button>
          <button type="button" disabled={bloqueado} aria-expanded={mostrarCierre} onClick={() => setMostrarCierre(anterior => !anterior)} style={{ ...boton, background: "#92400E", color: "#FFFFFF", opacity: bloqueado ? 0.5 : 1 }}>
            {t(mostrarCierre ? "cancelarCierre" : "finalizar")}
          </button>
          {mostrarCierre && (
            <fieldset disabled={bloqueado} style={{ margin: 0, padding: 16, minWidth: 0, width: "100%", flexBasis: "100%", boxSizing: "border-box", background: "light-dark(#FFFBEB, #25231B)", border: "1px solid #78602F", borderRadius: 12, display: "grid", gap: 14 }}>
              <legend style={{ color: "light-dark(#92400E, #F5B942)", fontWeight: 700, fontSize: 14 }}>{t("definitiva")}</legend>
              <p style={{ color: "var(--fp-text, #F9FAFB)", fontSize: 13, lineHeight: 1.7, margin: 0 }}>{t("detener")}</p>
              <ul style={{ color: "var(--fp-muted, #CBD5E1)", fontSize: 13, lineHeight: 1.7, margin: 0, paddingLeft: 20 }}>
                <li>{t("incompletos")}</li><li>{t("obtenidas")}</li><li>{t("historial")}</li>
              </ul>
              <p role="alert" style={{ color: "light-dark(#B91C1C, #FCA5A5)", fontSize: 13, fontWeight: 600, margin: 0 }}>{t("irreversible")}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <button type="button" disabled={bloqueado} onClick={() => setMostrarCierre(false)} style={{ ...boton, background: "#1F2937", color: "#FFFFFF" }}>{t("cancelar")}</button>
                <button type="button" disabled={bloqueado} onClick={() => {
                  if (bloqueado) return;
                  if (window.confirm(t("confirmarCierre"))) {
                    setMostrarCierre(false);
                    // Compatibilidad temporal con el contrato de solicitudes vigente.
                    onAccion({ tipo: "cerrar", programaId, diasTransicion: 30 });
                  }
                }} style={{ ...boton, background: "#451A1A", color: "#FCA5A5", opacity: bloqueado ? 0.5 : 1 }}>{t("confirmar")}</button>
              </div>
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
