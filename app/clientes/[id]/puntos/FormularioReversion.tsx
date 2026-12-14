"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";

const textosReversion: Record<string, [string, string, string, string]> = {
  "Solicitud pendiente no válida.": [
    "Invalid pending request.",
    "Solicitação pendente inválida.",
    "Demande en attente non valide.",
    "Richiesta in sospeso non valida."
  ],
  "Solicitud no válida.": [
    "Invalid request.",
    "Solicitação inválida.",
    "Demande non valide.",
    "Richiesta non valida."
  ],
  "Existe una solicitud pendiente. Puedes reintentarla sin duplicar el descuento.": [
    "A request is pending. You can retry without duplicating the deduction.",
    "Existe uma solicitação pendente. Você pode tentar novamente sem duplicar o desconto.",
    "Une demande est en attente. Vous pouvez réessayer sans doubler la déduction.",
    "Una richiesta è in sospeso. Puoi riprovare senza duplicare la detrazione."
  ],
  "No fue posible recuperar el estado de la solicitud. Actualiza la página.": [
    "Could not recover the request status. Refresh the page.",
    "Não foi possível recuperar o estado da solicitação. Atualize a página.",
    "Impossible de récupérer le statut de la demande. Actualisez la page.",
    "Impossibile recuperare lo stato della richiesta. Aggiorna la pagina."
  ],
  "Debes indicar el motivo de la reversión.": [
    "Enter the reason for the reversal.",
    "Informe o motivo da reversão.",
    "Indiquez le motif de l’annulation.",
    "Indica il motivo dello storno."
  ],
  "¿Confirmas la reversión de {p} punto(s)? El movimiento original permanecerá en el historial.": [
    "Confirm reversal of {p} point(s)? The original transaction will remain in the history.",
    "Confirma a reversão de {p} ponto(s)? O movimento original permanecerá no histórico.",
    "Confirmez-vous l’annulation de {p} point(s) ? Le mouvement original restera dans l’historique.",
    "Confermi lo storno di {p} punto/i? Il movimento originale resterà nello storico."
  ],
  "Este navegador no permite realizar la operación de forma segura.": [
    "This browser cannot perform the operation securely.",
    "Este navegador não permite realizar a operação com segurança.",
    "Ce navigateur ne permet pas d’effectuer l’opération en toute sécurité.",
    "Questo browser non consente di eseguire l’operazione in sicurezza."
  ],
  "Otra pestaña está procesando esta reversión.": [
    "Another tab is processing this reversal.",
    "Outra aba está processando esta reversão.",
    "Un autre onglet traite cette annulation.",
    "Un’altra scheda sta elaborando questo storno."
  ],
  "La sesión cambió. Actualiza la página antes de continuar.": [
    "The session changed. Refresh the page before continuing.",
    "A sessão mudou. Atualize a página antes de continuar.",
    "La session a changé. Actualisez la page avant de continuer.",
    "La sessione è cambiata. Aggiorna la pagina prima di continuare."
  ],
  "Saldo insuficiente para revertir": [
    "Insufficient balance to reverse",
    "Saldo insuficiente para reverter",
    "Solde insuffisant pour annuler",
    "Saldo insufficiente per lo storno"
  ],
  "El movimiento ya fue revertido": [
    "The transaction has already been reversed",
    "O movimento já foi revertido",
    "Le mouvement a déjà été annulé",
    "Il movimento è già stato stornato"
  ],
  "Movimiento no elegible para reversión": [
    "Transaction not eligible for reversal",
    "Movimento não elegível para reversão",
    "Mouvement non admissible à l’annulation",
    "Movimento non idoneo allo storno"
  ],
  "Movimiento no disponible o sin autorización": [
    "Transaction unavailable or unauthorized",
    "Movimento indisponível ou sem autorização",
    "Mouvement indisponible ou non autorisé",
    "Movimento non disponibile o non autorizzato"
  ],
  "Movimiento no disponible": [
    "Transaction unavailable",
    "Movimento indisponível",
    "Mouvement indisponible",
    "Movimento non disponibile"
  ],
  "Solicitud cancelada": [
    "Request cancelled",
    "Solicitação cancelada",
    "Demande annulée",
    "Richiesta annullata"
  ],
  "Identificador de solicitud ya utilizado": [
    "Request ID already used",
    "Identificador de solicitação já utilizado",
    "Identifiant de demande déjà utilisé",
    "Identificativo richiesta già utilizzato"
  ],
  "Movimiento revertido correctamente.": [
    "Transaction reversed successfully.",
    "Movimento revertido com sucesso.",
    "Mouvement annulé avec succès.",
    "Movimento stornato correttamente."
  ],
  "No fue posible confirmar la reversión. Puedes reintentar la solicitud.": [
    "Could not confirm the reversal. You can retry the request.",
    "Não foi possível confirmar a reversão. Você pode tentar novamente.",
    "Impossible de confirmer l’annulation. Vous pouvez réessayer la demande.",
    "Impossibile confermare lo storno. Puoi riprovare la richiesta."
  ],
  "Revertir movimiento": [
    "Reverse transaction",
    "Reverter movimento",
    "Annuler le mouvement",
    "Storna movimento"
  ],
  "Revertir {p} punto(s)": [
    "Reverse {p} point(s)",
    "Reverter {p} ponto(s)",
    "Annuler {p} point(s)",
    "Storna {p} punto/i"
  ],
  "El movimiento original no será eliminado. Se registrará un nuevo movimiento de corrección.": [
    "The original transaction will not be deleted. A new correction transaction will be recorded.",
    "O movimento original não será excluído. Um novo movimento de correção será registrado.",
    "Le mouvement original ne sera pas supprimé. Un nouveau mouvement correctif sera enregistré.",
    "Il movimento originale non verrà eliminato. Verrà registrato un nuovo movimento di correzione."
  ],
  "Motivo obligatorio": [
    "Required reason",
    "Motivo obrigatório",
    "Motif obligatoire",
    "Motivo obbligatorio"
  ],
  "Explica el motivo de la corrección": [
    "Explain the reason for the correction",
    "Explique o motivo da correção",
    "Expliquez le motif de la correction",
    "Spiega il motivo della correzione"
  ],
  "Procesando...": [
    "Processing...",
    "Processando...",
    "Traitement...",
    "Elaborazione..."
  ],
  "Reintentar reversión": [
    "Retry reversal",
    "Tentar reversão novamente",
    "Réessayer l’annulation",
    "Riprova lo storno"
  ],
  "Confirmar reversión": [
    "Confirm reversal",
    "Confirmar reversão",
    "Confirmer l’annulation",
    "Conferma storno"
  ],
  "Cerrar": [
    "Close",
    "Fechar",
    "Fermer",
    "Chiudi"
  ],
  "Volver": [
    "Back",
    "Voltar",
    "Retour",
    "Indietro"
  ]
};

type SolicitudReversion = {
  requestId: string;
  motivo: string;
  userId: string;
  movimientoId: string;
};

export default function FormularioReversion({
  movimientoId,
  puntos,
  usuarioId,
}: {
  movimientoId: string;
  puntos: number;
  usuarioId: string;
}) {
  const router = useRouter();
  const idioma = useIdiomaPanel();
  const t = (texto: string): string => {
    const indice = ["EN", "PT", "FR", "IT"].indexOf(idioma);
    return indice < 0 ? texto : textosReversion[texto]?.[indice] ?? texto;
  };

  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [completado, setCompletado] = useState(false);
  const [preparado, setPreparado] = useState(false);

  const [pendiente, setPendiente] =
    useState<SolicitudReversion | null>(null);

  const bloqueo = useRef(false);

  const clave =
    `fidelizapro:reversion:${usuarioId}:${movimientoId}`;

  function leerSolicitud(): SolicitudReversion | null {
    const contenido = localStorage.getItem(clave);

    if (!contenido) return null;

    const solicitud = JSON.parse(contenido);

    if (
      solicitud.userId !== usuarioId ||
      solicitud.movimientoId !== movimientoId ||
      typeof solicitud.requestId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        solicitud.requestId
      ) ||
      typeof solicitud.motivo !== "string" ||
      !solicitud.motivo.trim()
    ) {
      throw new Error("Solicitud pendiente no válida.");
    }

    return solicitud;
  }

  useEffect(() => {
    try {
      const contenido = localStorage.getItem(clave);

      if (contenido) {
        const solicitud = JSON.parse(contenido);

        if (
          solicitud.userId !== usuarioId ||
          solicitud.movimientoId !== movimientoId ||
          typeof solicitud.requestId !== "string" ||
          typeof solicitud.motivo !== "string"
        ) {
          throw new Error("Solicitud no válida.");
        }

        setPendiente(solicitud);
        setMotivo(solicitud.motivo);
        setAbierto(true);
        setMensaje(
          "Existe una solicitud pendiente. Puedes reintentarla sin duplicar el descuento."
        );
      }

      setPreparado(true);
    } catch {
      setMensaje(
        "No fue posible recuperar el estado de la solicitud. Actualiza la página."
      );
    }
  }, [clave, usuarioId, movimientoId]);

  async function revertir() {
    if (
      bloqueo.current ||
      guardando ||
      completado ||
      !preparado
    ) {
      return;
    }

    if (!motivo.trim()) {
      setMensaje("Debes indicar el motivo de la reversión.");
      return;
    }

    if (
      !window.confirm(
        t("¿Confirmas la reversión de {p} punto(s)? El movimiento original permanecerá en el historial.").replace("{p}", String(puntos))
      )
    ) {
      return;
    }

    bloqueo.current = true;
    setGuardando(true);
    setMensaje("");

    try {
      if (!navigator.locks) {
        throw new Error(
          "Este navegador no permite realizar la operación de forma segura."
        );
      }

      await navigator.locks.request(
        `fidelizapro:reversion:${movimientoId}`,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            throw new Error(
              "Otra pestaña está procesando esta reversión."
            );
          }

          const supabase = createClient();

          const {
            data: { user },
            error: errorUsuario,
          } = await supabase.auth.getUser();

          if (
            errorUsuario ||
            !user ||
            user.id !== usuarioId
          ) {
            throw new Error(
              "La sesión cambió. Actualiza la página antes de continuar."
            );
          }

          let solicitud = leerSolicitud();

          if (!solicitud) {
            solicitud = {
              requestId: crypto.randomUUID(),
              motivo: motivo.trim(),
              userId: usuarioId,
              movimientoId,
            };

            localStorage.setItem(
              clave,
              JSON.stringify(solicitud)
            );
          }

          setPendiente(solicitud);
          setMotivo(solicitud.motivo);

          const { error } = await supabase.rpc(
            "revertir_movimiento_puntos_seguro",
            {
              p_movement_id: movimientoId,
              p_reason: solicitud.motivo,
              p_request_id: solicitud.requestId,
              p_expected_user_id: usuarioId,
            }
          );

          if (error) {
            if (
              [
                "Saldo insuficiente para revertir",
                "El movimiento ya fue revertido",
                "Movimiento no elegible para reversión",
                "Movimiento no disponible o sin autorización",
                "Movimiento no disponible",
                "Solicitud cancelada",
                "Identificador de solicitud ya utilizado",
              ].includes(error.message)
            ) {
              localStorage.removeItem(clave);
              setPendiente(null);
              router.refresh();
            }

            throw new Error(error.message);
          }

          localStorage.removeItem(clave);
          setPendiente(null);
          setCompletado(true);
          setAbierto(false);
          setMotivo("");

          setMensaje(
            "Movimiento revertido correctamente."
          );

          router.refresh();
        }
      );
    } catch (error) {
      setMensaje(
        error instanceof Error
          ? error.message
          : "No fue posible confirmar la reversión. Puedes reintentar la solicitud."
      );
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  return (
    <div
      style={{
        width: "100%",
        marginTop: 12,
      }}
    >
      {!completado && !abierto && (
        <button
          type="button"
          disabled={!preparado || guardando}
          onClick={() => {
            setAbierto(true);
            setMensaje("");
          }}
          style={{
            background: "transparent",
            border: "1px solid light-dark(#B91C1C, #F87171)",
            color: "light-dark(#B91C1C, #F87171)",
            padding: "8px 12px",
            borderRadius: 8,
            cursor: preparado ? "pointer" : "not-allowed",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {t("Revertir movimiento")}
        </button>
      )}

      {abierto && !completado && (
        <div
          style={{
            display: "grid",
            gap: 12,
            padding: 14,
            background: "var(--fp-surface, #111827)",
            border: "1px solid var(--fp-border, #374151)",
            borderRadius: 10,
          }}
        >
          <strong style={{ color: "light-dark(#B91C1C, #F87171)" }}>
            {t("Revertir {p} punto(s)").replace("{p}", String(puntos))}
          </strong>

          <p
            style={{
              color: "var(--fp-muted, #9CA3AF)",
              fontSize: 13,
              margin: 0,
            }}
          >
            {t("El movimiento original no será eliminado. Se registrará un nuevo movimiento de corrección.")}
          </p>

          <label
            htmlFor={`motivo-${movimientoId}`}
            style={{ fontSize: 13 }}
          >
            {t("Motivo obligatorio")}
          </label>

          <textarea
            id={`motivo-${movimientoId}`}
            value={motivo}
            onChange={(e) => {
              const nuevoMotivo = e.target.value;
              setMotivo(nuevoMotivo);

              if (
                nuevoMotivo.trim() &&
                mensaje === "Debes indicar el motivo de la reversión."
              ) {
                setMensaje("");
              }
            }}
            disabled={guardando || !!pendiente}
            placeholder={t("Explica el motivo de la corrección")}
            maxLength={500}
            rows={3}
            required
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: "var(--fp-field, #1F2937)",
              color: "var(--fp-text, #FFFFFF)",
              border: "1px solid var(--fp-border, #374151)",
              borderRadius: 8,
              padding: 10,
              resize: "vertical",
            }}
          />

                   <button
            type="button"
            disabled={
              guardando ||
              !preparado
            }
            onClick={revertir}
            style={{
              background: "#B91C1C",
              color: "#FFFFFF",
              border: "none",
              borderRadius: 8,
              padding: 10,
              fontWeight: 600,
              cursor: guardando
                ? "not-allowed"
                : "pointer",
              opacity: guardando ? 0.6 : 1,
            }}
          >
            {guardando
              ? t("Procesando...")
              : pendiente
              ? t("Reintentar reversión")
              : t("Confirmar reversión")}
          </button>

          <button
            type="button"
            disabled={guardando}
            onClick={() => {
              setAbierto(false);

              if (!pendiente) {
                setMotivo("");
                setMensaje("");
              }
            }}
            style={{
              background: "transparent",
              color: "var(--fp-muted, #9CA3AF)",
              border: "1px solid var(--fp-border, #374151)",
              borderRadius: 8,
              padding: 10,
              cursor: "pointer",
            }}
          >
            {pendiente ? t("Cerrar") : t("Volver")}
          </button>
        </div>
      )}

           {mensaje && (
        <p
          role="status"
          style={{
            color: completado
              ? "light-dark(#0F766E, #14B8A6)"
              : mensaje === "Debes indicar el motivo de la reversión."
              ? "light-dark(#B91C1C, #F87171)"
              : "light-dark(#92400E, #FBBF24)",
            fontSize: 13,
            marginTop: 10,
            fontWeight: 600,
          }}
        >
          {t(mensaje)}
        </p>
      )}
    </div>
  );
}
