"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";

const textosCanje: Record<string, [string, string, string, string]> = {
  "Selecciona una recompensa disponible para este cliente.": [
    "Select an available reward for this customer.",
    "Selecione uma recompensa disponível para este cliente.",
    "Sélectionnez une récompense disponible pour ce client.",
    "Seleziona un premio disponibile per questo cliente."
  ],
  "Este negocio todavía no tiene recompensas activas.": [
    "This business has no active rewards yet.",
    "Este negócio ainda não tem recompensas ativas.",
    "Cet établissement n’a pas encore de récompenses actives.",
    "Questa attività non ha ancora premi attivi."
  ],
  "Recompensa": [
    "Reward",
    "Recompensa",
    "Récompense",
    "Premio"
  ],
  "Seleccionar recompensa": [
    "Select reward",
    "Selecionar recompensa",
    "Sélectionner une récompense",
    "Seleziona premio"
  ],
  "puntos": [
    "points",
    "pontos",
    "points",
    "punti"
  ],
  "Costo:": [
    "Cost:",
    "Custo:",
    "Coût :",
    "Costo:"
  ],
  "Saldo actual:": [
    "Current balance:",
    "Saldo atual:",
    "Solde actuel :",
    "Saldo attuale:"
  ],
  "Procesando...": [
    "Processing...",
    "Processando...",
    "Traitement...",
    "Elaborazione..."
  ],
  "Recuperar canje pendiente": [
    "Recover pending redemption",
    "Recuperar resgate pendente",
    "Récupérer l’échange en attente",
    "Recupera riscatto in sospeso"
  ],
  "Confirmar canje": [
    "Confirm redemption",
    "Confirmar resgate",
    "Confirmer l’échange",
    "Conferma riscatto"
  ],
  "Solicitud pendiente bloqueada": [
    "Pending request blocked",
    "Solicitação pendente bloqueada",
    "Demande en attente bloquée",
    "Richiesta in sospeso bloccata"
  ],
  "Verifica y resuelve la solicitud anterior antes de realizar un nuevo canje.": [
    "Check and resolve the previous request before redeeming again.",
    "Verifique e resolva a solicitação anterior antes de um novo resgate.",
    "Vérifiez et résolvez la demande précédente avant un nouvel échange.",
    "Verifica e risolvi la richiesta precedente prima di un nuovo riscatto."
  ],
  "La solicitud no tiene un identificador válido. Contacta al administrador para revisar el historial y resolver el bloqueo de forma segura.": [
    "The request has no valid ID. Contact the administrator to review the history and safely resolve the block.",
    "A solicitação não tem identificador válido. Contate o administrador para revisar o histórico e resolver o bloqueio com segurança.",
    "La demande n’a pas d’identifiant valide. Contactez l’administrateur pour vérifier l’historique et résoudre le blocage en toute sécurité.",
    "La richiesta non ha un identificativo valido. Contatta l’amministratore per verificare lo storico e risolvere il blocco in sicurezza."
  ],
  "Por seguridad, esta solicitud requiere una revisión de soporte de FidelizaPRO antes de continuar.": [
    "For security, FidelizaPRO support must review this request before continuing.",
    "Por segurança, o suporte FidelizaPRO deve revisar esta solicitação antes de continuar.",
    "Par sécurité, l’assistance FidelizaPRO doit examiner cette demande avant de continuer.",
    "Per sicurezza, l’assistenza FidelizaPRO deve verificare questa richiesta prima di continuare."
  ],
  "Contactar a soporte de FidelizaPRO": [
    "Contact FidelizaPRO support",
    "Contatar suporte FidelizaPRO",
    "Contacter l’assistance FidelizaPRO",
    "Contatta l’assistenza FidelizaPRO"
  ],
  "Verificando solicitud...": [
    "Checking request...",
    "Verificando solicitação...",
    "Vérification de la demande...",
    "Verifica richiesta..."
  ],
  "Resolver solicitud pendiente": [
    "Resolve pending request",
    "Resolver solicitação pendente",
    "Résoudre la demande en attente",
    "Risolvi richiesta in sospeso"
  ],
  "La sesión cambió. Actualiza la página antes de continuar.": [
    "Session changed. Refresh the page before continuing.",
    "A sessão mudou. Atualize a página antes de continuar.",
    "La session a changé. Actualisez la page avant de continuer.",
    "La sessione è cambiata. Aggiorna la pagina prima di continuare."
  ],
  "Existe una solicitud pendiente que requiere recuperación segura.": [
    "A pending request requires secure recovery.",
    "Uma solicitação pendente exige recuperação segura.",
    "Une demande en attente nécessite une récupération sécurisée.",
    "Una richiesta in sospeso richiede un recupero sicuro."
  ],
  "Existe una solicitud dañada sin identificador válido. Se requiere revisión antes de continuar.": [
    "A damaged request has no valid ID. Review is required before continuing.",
    "Uma solicitação danificada não tem identificador válido. É necessário revisar antes de continuar.",
    "Une demande endommagée n’a pas d’identifiant valide. Une vérification est nécessaire avant de continuer.",
    "Una richiesta danneggiata non ha un identificativo valido. È necessaria una verifica prima di continuare."
  ],
  "Existe un canje pendiente de confirmación. Reintenta la misma solicitud para verificar su resultado.": [
    "A redemption awaits confirmation. Retry the same request to verify its result.",
    "Um resgate aguarda confirmação. Tente novamente a mesma solicitação para verificar o resultado.",
    "Un échange attend confirmation. Réessayez la même demande pour vérifier son résultat.",
    "Un riscatto attende conferma. Riprova la stessa richiesta per verificarne l’esito."
  ],
  "No fue posible recuperar la solicitud pendiente de forma segura. Verifica el historial antes de continuar.": [
    "Could not safely recover the pending request. Check the history before continuing.",
    "Não foi possível recuperar a solicitação pendente com segurança. Verifique o histórico antes de continuar.",
    "Impossible de récupérer la demande en attente en toute sécurité. Vérifiez l’historique avant de continuer.",
    "Impossibile recuperare la richiesta in sospeso in sicurezza. Verifica lo storico prima di continuare."
  ],
  "La solicitud requiere una revisión de soporte de FidelizaPRO. Por seguridad, permanece bloqueada.": [
    "FidelizaPRO support must review this request. It remains blocked for security.",
    "O suporte FidelizaPRO deve revisar esta solicitação. Ela permanece bloqueada por segurança.",
    "L’assistance FidelizaPRO doit examiner cette demande. Elle reste bloquée par sécurité.",
    "L’assistenza FidelizaPRO deve verificare questa richiesta. Rimane bloccata per sicurezza."
  ],
  "¿Deseas resolver esta solicitud pendiente? Si ya fue procesada, se conservará el movimiento. Si no fue procesada, se cancelará de forma segura.": [
    "Resolve this pending request? If already processed, the transaction will be preserved. Otherwise it will be safely cancelled.",
    "Resolver esta solicitação pendente? Se já processada, o movimento será preservado. Caso contrário, será cancelada com segurança.",
    "Résoudre cette demande en attente ? Si elle a été traitée, le mouvement sera conservé. Sinon, elle sera annulée en toute sécurité.",
    "Risolvere questa richiesta in sospeso? Se già elaborata, il movimento sarà conservato. Altrimenti sarà annullata in sicurezza."
  ],
  "El navegador no permite el bloqueo de seguridad requerido.": [
    "The browser does not support the required security lock.",
    "O navegador não permite o bloqueio de segurança necessário.",
    "Le navigateur ne permet pas le verrouillage de sécurité requis.",
    "Il browser non supporta il blocco di sicurezza richiesto."
  ],
  "Otra pestaña está procesando una solicitud.": [
    "Another tab is processing a request.",
    "Outra aba está processando uma solicitação.",
    "Un autre onglet traite une demande.",
    "Un’altra scheda sta elaborando una richiesta."
  ],
  "La sesión cambió. Actualiza la página.": [
    "Session changed. Refresh the page.",
    "A sessão mudou. Atualize a página.",
    "La session a changé. Actualisez la page.",
    "La sessione è cambiata. Aggiorna la pagina."
  ],
  "La solicitud cambió en otra pestaña. Actualiza la página.": [
    "The request changed in another tab. Refresh the page.",
    "A solicitação mudou em outra aba. Atualize a página.",
    "La demande a changé dans un autre onglet. Actualisez la page.",
    "La richiesta è cambiata in un’altra scheda. Aggiorna la pagina."
  ],
  "Solo el propietario o un administrador del negocio puede resolver esta solicitud pendiente.": [
    "Only the owner or a business administrator can resolve this pending request.",
    "Somente o proprietário ou administrador do negócio pode resolver esta solicitação pendente.",
    "Seul le propriétaire ou un administrateur peut résoudre cette demande en attente.",
    "Solo il proprietario o un amministratore può risolvere questa richiesta in sospeso."
  ],
  "No fue posible verificar la solicitud de forma segura. La solicitud permanece protegida.": [
    "Could not safely verify the request. It remains protected.",
    "Não foi possível verificar a solicitação com segurança. Ela permanece protegida.",
    "Impossible de vérifier la demande en toute sécurité. Elle reste protégée.",
    "Impossibile verificare la richiesta in sicurezza. Rimane protetta."
  ],
  "El resultado de la solicitud no pudo confirmarse.": [
    "The request result could not be confirmed.",
    "Não foi possível confirmar o resultado da solicitação.",
    "Le résultat de la demande n’a pas pu être confirmé.",
    "Impossibile confermare l’esito della richiesta."
  ],
  "La solicitud cambió. Actualiza la página.": [
    "The request changed. Refresh the page.",
    "A solicitação mudou. Atualize a página.",
    "La demande a changé. Actualisez la page.",
    "La richiesta è cambiata. Aggiorna la pagina."
  ],
  "La solicitud ya fue procesada. Verifica el historial antes de realizar otro canje.": [
    "The request was already processed. Check the history before redeeming again.",
    "A solicitação já foi processada. Verifique o histórico antes de outro resgate.",
    "La demande a déjà été traitée. Vérifiez l’historique avant un nouvel échange.",
    "La richiesta è già stata elaborata. Verifica lo storico prima di un altro riscatto."
  ],
  "Solicitud cancelada correctamente. Puedes continuar.": [
    "Request cancelled successfully. You may continue.",
    "Solicitação cancelada com sucesso. Você pode continuar.",
    "Demande annulée avec succès. Vous pouvez continuer.",
    "Richiesta annullata correttamente. Puoi continuare."
  ],
  "No fue posible resolver la solicitud de forma segura.": [
    "Could not safely resolve the request.",
    "Não foi possível resolver a solicitação com segurança.",
    "Impossible de résoudre la demande en toute sécurité.",
    "Impossibile risolvere la richiesta in sicurezza."
  ],
  "El cliente no tiene puntos suficientes.": [
    "The customer has insufficient points.",
    "O cliente não tem pontos suficientes.",
    "Le client n’a pas assez de points.",
    "Il cliente non ha punti sufficienti."
  ],
  "La solicitud pendiente cambió o está dañada. Actualiza la página antes de continuar.": [
    "The pending request changed or is damaged. Refresh before continuing.",
    "A solicitação pendente mudou ou está danificada. Atualize antes de continuar.",
    "La demande en attente a changé ou est endommagée. Actualisez avant de continuer.",
    "La richiesta in sospeso è cambiata o è danneggiata. Aggiorna prima di continuare."
  ],
  "La solicitud pertenece a otro usuario.": [
    "The request belongs to another user.",
    "A solicitação pertence a outro usuário.",
    "La demande appartient à un autre utilisateur.",
    "La richiesta appartiene a un altro utente."
  ],
  "Recompensa no disponible": [
    "Reward unavailable",
    "Recompensa indisponível",
    "Récompense indisponible",
    "Premio non disponibile"
  ],
  "La recompensa tiene un costo inválido": [
    "The reward has an invalid cost",
    "A recompensa tem custo inválido",
    "Le coût de la récompense est invalide",
    "Il costo del premio non è valido"
  ],
  "Cliente no disponible o sin autorización": [
    "Customer unavailable or unauthorized",
    "Cliente indisponível ou sem autorização",
    "Client indisponible ou non autorisé",
    "Cliente non disponibile o non autorizzato"
  ],
  "Solicitud cancelada": [
    "Request cancelled",
    "Solicitação cancelada",
    "Demande annulée",
    "Richiesta annullata"
  ],
  "No se pudo confirmar el resultado del canje. Reintenta la misma solicitud. No inicies otro canje.": [
    "Could not confirm the redemption result. Retry the same request. Do not start another redemption.",
    "Não foi possível confirmar o resultado do resgate. Tente a mesma solicitação. Não inicie outro resgate.",
    "Impossible de confirmer le résultat de l’échange. Réessayez la même demande. Ne lancez pas un autre échange.",
    "Impossibile confermare l’esito del riscatto. Riprova la stessa richiesta. Non avviare un altro riscatto."
  ],
  "Canje realizado correctamente.": [
    "Redemption successful.",
    "Resgate realizado com sucesso.",
    "Échange effectué avec succès.",
    "Riscatto completato correttamente."
  ],
  "Este navegador no permite realizar el canje con el bloqueo de seguridad requerido.": [
    "This browser does not support the security lock required for redemption.",
    "Este navegador não permite o bloqueio de segurança necessário para o resgate.",
    "Ce navigateur ne permet pas le verrouillage requis pour l’échange.",
    "Questo browser non supporta il blocco di sicurezza richiesto per il riscatto."
  ],
  "Otra pestaña está procesando un canje de este cliente. Espera a que termine y actualiza esta página.": [
    "Another tab is processing a redemption for this customer. Wait for it to finish and refresh this page.",
    "Outra aba está processando um resgate deste cliente. Aguarde e atualize esta página.",
    "Un autre onglet traite un échange pour ce client. Attendez la fin et actualisez cette page.",
    "Un’altra scheda sta elaborando un riscatto per questo cliente. Attendi e aggiorna la pagina."
  ],
  "No fue posible confirmar el canje. Verifica el historial o recupera la solicitud pendiente antes de iniciar otro.": [
    "Could not confirm redemption. Check the history or recover the pending request before starting another.",
    "Não foi possível confirmar o resgate. Verifique o histórico ou recupere a solicitação pendente antes de iniciar outro.",
    "Impossible de confirmer l’échange. Vérifiez l’historique ou récupérez la demande en attente avant un nouvel échange.",
    "Impossibile confermare il riscatto. Verifica lo storico o recupera la richiesta in sospeso prima di iniziarne un altro."
  ],
  "¿Confirmas el canje de \"{nombre}\" por {puntos} puntos? Esta operación descontará puntos del cliente.": [
    "Confirm redemption of \"{nombre}\" for {puntos} points? This will deduct points from the customer.",
    "Confirma o resgate de \"{nombre}\" por {puntos} pontos? Esta operação descontará pontos do cliente.",
    "Confirmer l’échange de « {nombre} » contre {puntos} points ? Cette opération déduira les points du client.",
    "Confermi il riscatto di \"{nombre}\" per {puntos} punti? Questa operazione sottrarrà punti al cliente."
  ],
  "El cliente no tiene puntos suficientes": [
    "The customer has insufficient points",
    "O cliente não tem pontos suficientes",
    "Le client n’a pas assez de points",
    "Il cliente non ha punti sufficienti"
  ]
};

type Recompensa = {
  id: string;
  name: string;
  points_required: number;
};

export default function FormularioCanje({
  clienteId,
  puntosDisponibles,
  recompensas,
}: {
  clienteId: string;
  puntosDisponibles: number;
  recompensas: Recompensa[];
}) {
  const router = useRouter();
  const idioma = useIdiomaPanel();
  const t = (texto: string): string => {
    const indice = ["EN", "PT", "FR", "IT"].indexOf(idioma);
    if (indice < 0) return texto;
    if (texto.startsWith("Error: ")) return (idioma === "FR" ? "Erreur : " : idioma === "IT" ? "Errore: " : "Error: ") + (textosCanje[texto.slice(7)]?.[indice] ?? texto.slice(7));
    return textosCanje[texto]?.[indice] ?? texto;
  };
  const bloqueoCanje = useRef(false);
  const [recompensaId, setRecompensaId] = useState("");
  
const [guardando, setGuardando] = useState(false);
const [mensaje, setMensaje] = useState("");
const [esError, setEsError] = useState(false);
const [solicitudPendiente, setSolicitudPendiente] = useState<{
  recompensaId: string;
  requestId: string;
  usuarioId: string;
} | null>(null);

const [usuarioId, setUsuarioId] = useState<string | null>(null);
const sesionValida = useRef(false);
const usuarioSesionActiva = useRef<string | null>(null);

const claveSolicitud = `fidelizapro-canje-pendiente-${clienteId}`;
const [solicitudCargada, setSolicitudCargada] = useState(false);

const [solicitudBloqueada, setSolicitudBloqueada] = useState<{
  requestId: string | null;
  contenidoOriginal: string;
} | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let activo = true;
    let invalidada = false;

    setSolicitudCargada(false);
    setUsuarioId(null);
    sesionValida.current = false;
    usuarioSesionActiva.current = null;

    function invalidarSesion() {
      invalidada = true;
      sesionValida.current = false;
      usuarioSesionActiva.current = null;

      if (!activo) return;

      setUsuarioId(null);
      setSolicitudCargada(false);
      setEsError(true);
      setMensaje(
        "La sesión cambió. Actualiza la página antes de continuar."
      );
    }

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((evento, sesion) => {
        if (!activo) return;

        const usuarioActual = sesion?.user?.id ?? null;

        if (
          evento === "SIGNED_OUT" ||
          (
            usuarioSesionActiva.current !== null &&
            usuarioActual !== usuarioSesionActiva.current
          )
        ) {
          invalidarSesion();
        }
      });

    async function recuperarSolicitud() {
      try {
        const { data, error } =
          await supabase.auth.getUser();

        if (!activo || invalidada) return;

        if (error || !data.user) {
          invalidarSesion();
          return;
        }

        const usuarioActual = data.user.id;

        usuarioSesionActiva.current = usuarioActual;
        sesionValida.current = true;
        setUsuarioId(usuarioActual);

              const guardada =
          localStorage.getItem(claveSolicitud);

        setSolicitudBloqueada(null);
        setSolicitudPendiente(null);
        setRecompensaId("");

        if (guardada !== null) {
          let solicitud = null;

          try {
            solicitud = JSON.parse(guardada);
          } catch {
            solicitud = null;
          }

          const uuidValido =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

          const requestIdValido =
            typeof solicitud?.requestId === "string" &&
            uuidValido.test(solicitud.requestId);

          if (
            !requestIdValido ||
            typeof solicitud?.recompensaId !== "string" ||
            !uuidValido.test(solicitud.recompensaId) ||
            solicitud.usuarioId !== usuarioActual
          ) {
            setSolicitudBloqueada({
              requestId: requestIdValido
                ? solicitud.requestId
                : null,
              contenidoOriginal: guardada,
            });

            setSolicitudCargada(false);
            setEsError(true);
            setMensaje(
              requestIdValido
                ? "Existe una solicitud pendiente que requiere recuperación segura."
                : "Existe una solicitud dañada sin identificador válido. Se requiere revisión antes de continuar."
            );
            return;
          }

          setSolicitudPendiente(solicitud);
          setRecompensaId(solicitud.recompensaId);
          setEsError(true);
          setMensaje(
            "Existe un canje pendiente de confirmación. Reintenta la misma solicitud para verificar su resultado."
          );
        } else {
          setMensaje("");
          setEsError(false);
        }

        setSolicitudCargada(true);
      } catch {
        if (!activo || invalidada) return;

        setSolicitudCargada(false);
        setEsError(true);
        setMensaje(
          "No fue posible recuperar la solicitud pendiente de forma segura. Verifica el historial antes de continuar."
        );
      }
    }

    void recuperarSolicitud();

    return () => {
      activo = false;
      subscription.unsubscribe();
      sesionValida.current = false;
      usuarioSesionActiva.current = null;
    };
  }, [claveSolicitud]);

    const recompensa = recompensas.find(
    (item) => item.id === recompensaId
  );

  async function resolverSolicitudBloqueada() {
    if (
      bloqueoCanje.current ||
      guardando ||
      !solicitudBloqueada ||
      !usuarioId ||
      !sesionValida.current ||
      usuarioSesionActiva.current !== usuarioId
    ) return;

    const solicitud = solicitudBloqueada;
    const usuarioInicial = usuarioId;

    const uuidValido =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
      !solicitud.requestId ||
      !uuidValido.test(solicitud.requestId)
    ) {
      setEsError(true);
      setMensaje(
        "La solicitud requiere una revisión de soporte de FidelizaPRO. Por seguridad, permanece bloqueada."
      );
      return;
    }

    const confirmado = window.confirm(
      t("¿Deseas resolver esta solicitud pendiente? Si ya fue procesada, se conservará el movimiento. Si no fue procesada, se cancelará de forma segura.")
    );

    if (!confirmado) return;

    bloqueoCanje.current = true;
    setGuardando(true);
    setMensaje("");
    setEsError(false);

    try {
      if (!navigator.locks) {
        throw new Error(
          "El navegador no permite el bloqueo de seguridad requerido."
        );
      }

      await navigator.locks.request(
        `fidelizapro:canje:${clienteId}`,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            throw new Error(
              "Otra pestaña está procesando una solicitud."
            );
          }

          const supabase = createClient();

          const { data: datosUsuario, error: errorUsuario } =
            await supabase.auth.getUser();

          if (
            errorUsuario ||
            datosUsuario.user?.id !== usuarioInicial ||
            !sesionValida.current ||
            usuarioSesionActiva.current !== usuarioInicial
          ) {
            throw new Error(
              "La sesión cambió. Actualiza la página."
            );
          }

          if (
            localStorage.getItem(claveSolicitud) !==
            solicitud.contenidoOriginal
          ) {
            throw new Error(
              "La solicitud cambió en otra pestaña. Actualiza la página."
            );
          }

                    const { data, error } = await supabase.rpc(
            "recuperar_solicitud_canje_segura",
            {
              p_customer_id: clienteId,
              p_request_id: solicitud.requestId,
              p_reason: "Recuperación segura de solicitud de canje bloqueada",
              p_expected_user_id: usuarioInicial,
            }
          );

                    if (error) {
            if (error.code === "FP005") {
              throw new Error(
                "Solo el propietario o un administrador del negocio puede resolver esta solicitud pendiente."
              );
            }

            if (error.code === "FP009") {
              throw new Error(
                "La sesión cambió. Actualiza la página antes de continuar."
              );
            }

            throw new Error(
              "No fue posible verificar la solicitud de forma segura. La solicitud permanece protegida."
            );
          }

          if (
            !sesionValida.current ||
            usuarioSesionActiva.current !== usuarioInicial
          ) return;

          if (
            data !== "already_processed" &&
            data !== "already_cancelled" &&
            data !== "cancelled"
          ) {
            throw new Error(
              "El resultado de la solicitud no pudo confirmarse."
            );
          }

          if (
            localStorage.getItem(claveSolicitud) !==
            solicitud.contenidoOriginal
          ) {
            throw new Error(
              "La solicitud cambió. Actualiza la página."
            );
          }

          localStorage.removeItem(claveSolicitud);

          setSolicitudBloqueada(null);
          setSolicitudPendiente(null);
          setRecompensaId("");
          setSolicitudCargada(true);
          setEsError(false);

          setMensaje(
            data === "already_processed"
              ? "La solicitud ya fue procesada. Verifica el historial antes de realizar otro canje."
              : "Solicitud cancelada correctamente. Puedes continuar."
          );

          router.refresh();
        }
      );
    } catch (error) {
      setEsError(true);
      setMensaje(
        error instanceof Error
          ? error.message
          : "No fue posible resolver la solicitud de forma segura."
      );
    } finally {
      bloqueoCanje.current = false;
      setGuardando(false);
    }
  }
      async function realizarCanje() {
    if (
      bloqueoCanje.current ||
      guardando ||
      solicitudBloqueada !== null ||
      !solicitudCargada ||
      !sesionValida.current ||
      !usuarioId ||
      usuarioSesionActiva.current !== usuarioId
    ) return;

    const usuarioInicial = usuarioId;

    if (!solicitudPendiente) {
      if (!recompensa) return;

      if (puntosDisponibles < recompensa.points_required) {
        setEsError(true);
        setMensaje("El cliente no tiene puntos suficientes.");
        return;
      }

      const confirmado = window.confirm(
        t("¿Confirmas el canje de \"{nombre}\" por {puntos} puntos? Esta operación descontará puntos del cliente.").replace(/\{nombre\}|\{puntos\}/g, (campo) => campo === "{nombre}" ? recompensa.name : String(recompensa.points_required))
      );

      if (!confirmado) return;
    }

    bloqueoCanje.current = true;
    setGuardando(true);
    setMensaje("");
    setEsError(false);

    try {
      const supabase = createClient();

      async function ejecutarCanje() {
        const { data: datosUsuario, error: errorUsuario } =
          await supabase.auth.getUser();

        if (
          errorUsuario ||
          datosUsuario.user?.id !== usuarioInicial ||
          !sesionValida.current ||
          usuarioSesionActiva.current !== usuarioInicial
        ) {
          setEsError(true);
          setMensaje(
            "La sesión cambió. Actualiza la página antes de continuar."
          );
          return;
        }

               const guardada = localStorage.getItem(claveSolicitud);

        let solicitudCoincide = false;

        if (!solicitudPendiente) {
          solicitudCoincide = guardada === null;
        } else if (guardada !== null) {
          try {
            const almacenada = JSON.parse(guardada);

            solicitudCoincide =
              almacenada?.requestId === solicitudPendiente.requestId &&
              almacenada?.recompensaId === solicitudPendiente.recompensaId &&
              almacenada?.usuarioId === solicitudPendiente.usuarioId;
          } catch {
            solicitudCoincide = false;
          }
        }

        if (!solicitudCoincide) {
          setEsError(true);
          setMensaje(
            "La solicitud pendiente cambió o está dañada. Actualiza la página antes de continuar."
          );
          return;
        }

        if (
          solicitudPendiente &&
          solicitudPendiente.usuarioId !== usuarioInicial
        ) {
          setEsError(true);
          setMensaje(
            "La solicitud pertenece a otro usuario."
          );
          return;
        }

        const idRecompensa =
          solicitudPendiente?.recompensaId ?? recompensa?.id;

        if (!idRecompensa) return;

        const requestId =
          solicitudPendiente?.requestId ?? crypto.randomUUID();

        const nuevaSolicitud = {
          recompensaId: idRecompensa,
          requestId,
          usuarioId: usuarioInicial,
        };

        const solicitudSerializada =
          JSON.stringify(nuevaSolicitud);

        localStorage.setItem(
          claveSolicitud,
          solicitudSerializada
        );

        setSolicitudPendiente(nuevaSolicitud);

                const { error } = await supabase.rpc(
          "canjear_recompensa_segura",
          {
            p_customer_id: clienteId,
            p_reward_id: idRecompensa,
            p_request_id: requestId,
            p_expected_user_id: usuarioInicial,
          }
        );

        if (
          !sesionValida.current ||
          usuarioSesionActiva.current !== usuarioInicial
        ) {
          return;
        }

        if (error) {
          const erroresDefinitivos = [
            "El cliente no tiene puntos suficientes",
            "Recompensa no disponible",
            "La recompensa tiene un costo inválido",
            "Cliente no disponible o sin autorización",
            "Solicitud cancelada",
          ];

          const errorDefinitivo =
            error.code === "P0001" &&
            erroresDefinitivos.includes(error.message);

          if (
            errorDefinitivo &&
            localStorage.getItem(claveSolicitud) ===
              solicitudSerializada
          ) {
            localStorage.removeItem(claveSolicitud);
            setSolicitudPendiente(null);
          }

          setEsError(true);

          if (error.code === "FP009") {
            setMensaje(
              "La sesión cambió. Actualiza la página antes de continuar."
            );
            return;
          }

          setMensaje(
            errorDefinitivo
              ? "Error: " + error.message
              : "No se pudo confirmar el resultado del canje. Reintenta la misma solicitud. No inicies otro canje."
          );

          return;
        }

        if (
          localStorage.getItem(claveSolicitud) ===
          solicitudSerializada
        ) {
          localStorage.removeItem(claveSolicitud);
        }

                setSolicitudPendiente(null);
        setEsError(false);
        setMensaje(
          "Canje realizado correctamente."
        );
        setRecompensaId("");
        router.refresh();
      }

      if (!navigator.locks) {
        setEsError(true);
        setMensaje(
          "Este navegador no permite realizar el canje con el bloqueo de seguridad requerido."
        );
        return;
      }

      await navigator.locks.request(
        `fidelizapro:canje:${clienteId}`,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            setEsError(true);
            setMensaje(
              "Otra pestaña está procesando un canje de este cliente. Espera a que termine y actualiza esta página."
            );
            return;
          }

          await ejecutarCanje();
        }
      );

    } catch {
      setEsError(true);
      setMensaje(
        "No fue posible confirmar el canje. Verifica el historial o recupera la solicitud pendiente antes de iniciar otro."
      );
    } finally {
      bloqueoCanje.current = false;
      setGuardando(false);
    }
  }
  return (
  <section>

      <p style={{ color: "var(--fp-muted, #9CA3AF)" }}>
        {t("Selecciona una recompensa disponible para este cliente.")}
      </p>

      {recompensas.length === 0 && !solicitudPendiente ? (
        <p style={{ color: "light-dark(#92400E, #F5B942)" }}>
          {t("Este negocio todavía no tiene recompensas activas.")}
        </p>
      ) : (
    
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void realizarCanje();
          }}
          style={{ display: "grid", gap: 16 }}
        >
          <label htmlFor="recompensa-canje">
            {t("Recompensa")}
          </label>

                   <select
            id="recompensa-canje"
            required={!solicitudPendiente}
            disabled={
              guardando ||
              !solicitudCargada ||
              solicitudPendiente !== null
            }
            value={recompensaId}
            onChange={(e) => {
              if (
                bloqueoCanje.current ||
                solicitudPendiente ||
                !solicitudCargada
              ) return;

              setRecompensaId(e.target.value);
              setMensaje("");
              setEsError(false);
            }}

            style={{
              padding: 14,
              borderRadius: 8,
              border: "1px solid var(--fp-border, #374151)",
              background: "var(--fp-field, #111827)",
              color: "var(--fp-text, #FFFFFF)",
              width: "100%",
            }}
          >
            <option value="">{t("Seleccionar recompensa")}</option>

            {recompensas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.points_required} {t("puntos")}
              </option>
            ))}
          </select>

          {recompensa && (
            <p style={{ color: "light-dark(#0F766E, #14B8A6)" }}>
              {t("Costo:")} {recompensa.points_required} {t("puntos")}.
              {" "}
              {t("Saldo actual:")} {puntosDisponibles} {t("puntos")}.
            </p>
          )}

                    <button
            type="submit"
            disabled={
              guardando ||
              !solicitudCargada ||
              (!solicitudPendiente &&
                (!recompensa ||
                  puntosDisponibles <
                    (recompensa?.points_required ?? 0)))
            }
            style={{
              padding: 14,
              border: 0,
              borderRadius: 8,
              background: "#F5B942",
              color: "#111827",
              fontWeight: "bold",
              cursor: guardando ? "wait" : "pointer",
              opacity:
                guardando ||
                !solicitudCargada ||
                (!solicitudPendiente &&
                  (!recompensa ||
                    puntosDisponibles <
                      (recompensa?.points_required ?? 0)))
                  ? 0.6
                  : 1,
            }}
          >
            {guardando
              ? t("Procesando...")
              : solicitudPendiente
                ? t("Recuperar canje pendiente")
                                : t("Confirmar canje")}
          </button>
        </form>
      )}

            {solicitudBloqueada && (
        <div
          style={{
            marginTop: 16,
            padding: 16,
            border: "1px solid #F5B942",
            borderRadius: 10,
            background: "var(--fp-field, #111827)",
          }}
        >
          <p
            style={{
              color: "light-dark(#92400E, #F5B942)",
              fontWeight: "bold",
              marginTop: 0,
            }}
          >
            {t("Solicitud pendiente bloqueada")}
          </p>

          <p style={{ color: "var(--fp-text, #D1D5DB)", fontSize: 14 }}>
            {solicitudBloqueada.requestId
              ? t("Verifica y resuelve la solicitud anterior antes de realizar un nuevo canje.")
              : t("La solicitud no tiene un identificador válido. Contacta al administrador para revisar el historial y resolver el bloqueo de forma segura.")}
          </p>

          {!solicitudBloqueada.requestId && (
            <div
              style={{
                padding: 12,
                marginBottom: 16,
                border: "1px solid var(--fp-border, #374151)",
                borderRadius: 8,
                color: "var(--fp-text, #D1D5DB)",
                fontSize: 14,
              }}
            >
              <p>
                {t("Por seguridad, esta solicitud requiere una revisión de soporte de FidelizaPRO antes de continuar.")}
              </p>

              <a
                href="https://wa.me/573012507868"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "light-dark(#0F766E, #14B8A6)",
                  fontWeight: "bold",
                }}
              >
                {t("Contactar a soporte de FidelizaPRO")}
              </a>
            </div>
          )}

          {solicitudBloqueada.requestId && (
            <button
              type="button"
              disabled={guardando || !usuarioId}
              onClick={() => {
                void resolverSolicitudBloqueada();
              }}
              style={{
                padding: 14,
                width: "100%",
                border: 0,
                borderRadius: 8,
                background: "#F5B942",
                color: "#111827",
                fontWeight: "bold",
                cursor: guardando ? "wait" : "pointer",
                opacity: guardando || !usuarioId ? 0.6 : 1,
              }}
            >
              {guardando
                ? t("Verificando solicitud...")
                : t("Resolver solicitud pendiente")}
            </button>
          )}
        </div>
      )}

      {mensaje && (
        <p
          role="status"
          style={{
            color: esError ? "light-dark(#B91C1C, #FCA5A5)" : "light-dark(#0F766E, #14B8A6)",
            marginTop: 16,
          }}
        >
          {t(mensaje)}
        </p>
      )}
    </section>
  );
}
