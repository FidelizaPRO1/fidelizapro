
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";

const textosPuntos: Record<string, [string, string, string, string]> = {
  "No fue posible verificar la identidad del usuario.": [
    "Could not verify user identity.",
    "Não foi possível verificar a identidade do usuário.",
    "Impossible de vérifier l’identité de l’utilisateur.",
    "Impossibile verificare l’identità dell’utente."
  ],
  "La sesión cambió durante la recuperación. Actualiza la página antes de continuar.": [
    "Session changed during recovery. Refresh before continuing.",
    "A sessão mudou durante a recuperação. Atualize a página antes de continuar.",
    "La session a changé pendant la récupération. Actualisez la page avant de continuer.",
    "La sessione è cambiata durante il recupero. Aggiorna la pagina prima di continuare."
  ],
  "Existe una solicitud antigua sin usuario identificado. Contacta con soporte para resolverla de forma segura.": [
    "An old request has no identified user. Contact support to resolve it safely.",
    "Existe uma solicitação antiga sem usuário identificado. Contate o suporte para resolvê-la com segurança.",
    "Une ancienne demande n’a pas d’utilisateur identifié. Contactez l’assistance pour la résoudre en toute sécurité.",
    "Una vecchia richiesta non ha un utente identificato. Contatta l’assistenza per risolverla in sicurezza."
  ],
  "Existe una solicitud pendiente de otro usuario. Inicia sesión con la cuenta que la creó.": [
    "A pending request belongs to another user. Sign in with the account that created it.",
    "Existe uma solicitação pendente de outro usuário. Entre com a conta que a criou.",
    "Une demande en attente appartient à un autre utilisateur. Connectez-vous avec le compte qui l’a créée.",
    "Una richiesta in sospeso appartiene a un altro utente. Accedi con l’account che l’ha creata."
  ],
  "Solicitud inválida": [
    "Invalid request",
    "Solicitação inválida",
    "Demande invalide",
    "Richiesta non valida"
  ],
  "Existe una solicitud pendiente. Reintenta para confirmar su resultado sin duplicar los puntos.": [
    "A request is pending. Retry to confirm its result without duplicating points.",
    "Existe uma solicitação pendente. Tente novamente para confirmar o resultado sem duplicar pontos.",
    "Une demande est en attente. Réessayez pour confirmer son résultat sans doubler les points.",
    "Una richiesta è in sospeso. Riprova per confermare il risultato senza duplicare i punti."
  ],
  "No fue posible recuperar las solicitudes guardadas. No registres nuevos puntos hasta resolverlo.": [
    "Could not recover saved requests. Do not add points until resolved.",
    "Não foi possível recuperar as solicitações salvas. Não registre novos pontos até resolver.",
    "Impossible de récupérer les demandes enregistrées. N’ajoutez pas de points avant résolution.",
    "Impossibile recuperare le richieste salvate. Non aggiungere punti prima della risoluzione."
  ],
  "La sesión cambió. Actualiza la página antes de continuar.": [
    "Session changed. Refresh before continuing.",
    "A sessão mudou. Atualize a página antes de continuar.",
    "La session a changé. Actualisez la page avant de continuer.",
    "La sessione è cambiata. Aggiorna la pagina prima di continuare."
  ],
  "La sesión no es válida. Actualiza la página antes de cancelar la solicitud.": [
    "Invalid session. Refresh before cancelling the request.",
    "Sessão inválida. Atualize a página antes de cancelar a solicitação.",
    "Session invalide. Actualisez la page avant d’annuler la demande.",
    "Sessione non valida. Aggiorna la pagina prima di annullare la richiesta."
  ],
  "Tu navegador no permite cancelar solicitudes de forma segura.": [
    "Your browser cannot safely cancel requests.",
    "Seu navegador não permite cancelar solicitações com segurança.",
    "Votre navigateur ne permet pas d’annuler les demandes en toute sécurité.",
    "Il browser non consente di annullare le richieste in sicurezza."
  ],
  "¿Deseas cancelar esta solicitud pendiente? Si los puntos ya fueron registrados, no se eliminarán.": [
    "Cancel this pending request? If points were already recorded, they will not be removed.",
    "Cancelar esta solicitação pendente? Se os pontos já foram registrados, não serão removidos.",
    "Annuler cette demande en attente ? Les points déjà enregistrés ne seront pas supprimés.",
    "Annullare questa richiesta in sospeso? I punti già registrati non saranno rimossi."
  ],
  "Otra pestaña está procesando esta solicitud. Espera y vuelve a intentarlo.": [
    "Another tab is processing this request. Wait and retry.",
    "Outra aba está processando esta solicitação. Aguarde e tente novamente.",
    "Un autre onglet traite cette demande. Attendez puis réessayez.",
    "Un’altra scheda sta elaborando la richiesta. Attendi e riprova."
  ],
  "La sesión cambió durante la cancelación. Actualiza la página antes de continuar.": [
    "Session changed during cancellation. Refresh before continuing.",
    "A sessão mudou durante o cancelamento. Atualize a página antes de continuar.",
    "La session a changé pendant l’annulation. Actualisez la page avant de continuer.",
    "La sessione è cambiata durante l’annullamento. Aggiorna la pagina prima di continuare."
  ],
  "Esta solicitud antigua no tiene un usuario identificado. Contacta con soporte.": [
    "This old request has no identified user. Contact support.",
    "Esta solicitação antiga não tem usuário identificado. Contate o suporte.",
    "Cette ancienne demande n’a pas d’utilisateur identifié. Contactez l’assistance.",
    "Questa vecchia richiesta non ha un utente identificato. Contatta l’assistenza."
  ],
  "No puedes cancelar una solicitud que pertenece a otro usuario.": [
    "You cannot cancel another user’s request.",
    "Você não pode cancelar uma solicitação de outro usuário.",
    "Vous ne pouvez pas annuler la demande d’un autre utilisateur.",
    "Non puoi annullare la richiesta di un altro utente."
  ],
  "La solicitud pendiente no es válida. Contacta con soporte.": [
    "The pending request is invalid. Contact support.",
    "A solicitação pendente é inválida. Contate o suporte.",
    "La demande en attente est invalide. Contactez l’assistance.",
    "La richiesta in sospeso non è valida. Contatta l’assistenza."
  ],
  "La solicitud guardada cambió. Actualiza la página y verifica el historial.": [
    "The saved request changed. Refresh and check history.",
    "A solicitação salva mudou. Atualize a página e verifique o histórico.",
    "La demande enregistrée a changé. Actualisez la page et vérifiez l’historique.",
    "La richiesta salvata è cambiata. Aggiorna la pagina e verifica lo storico."
  ],
  "Solo el propietario o un administrador del negocio puede cancelar esta solicitud. La solicitud permanece protegida.": [
    "Only the owner or an administrator can cancel this request. It remains protected.",
    "Somente o proprietário ou administrador pode cancelar esta solicitação. Ela permanece protegida.",
    "Seul le propriétaire ou un administrateur peut annuler cette demande. Elle reste protégée.",
    "Solo il titolare o un amministratore può annullare la richiesta. Rimane protetta."
  ],
  "No fue posible confirmar la cancelación. La solicitud permanece guardada. Verifica tu sesión y vuelve a intentarlo.": [
    "Could not confirm cancellation. The request remains saved. Check your session and retry.",
    "Não foi possível confirmar o cancelamento. A solicitação permanece salva. Verifique a sessão e tente novamente.",
    "Impossible de confirmer l’annulation. La demande reste enregistrée. Vérifiez votre session et réessayez.",
    "Impossibile confermare l’annullamento. La richiesta resta salvata. Verifica la sessione e riprova."
  ],
  "No se pudo confirmar el estado de la solicitud. No registres nuevos puntos todavía.": [
    "Could not confirm request status. Do not add points yet.",
    "Não foi possível confirmar o estado da solicitação. Não registre novos pontos ainda.",
    "Impossible de confirmer l’état de la demande. N’ajoutez pas encore de points.",
    "Impossibile confermare lo stato della richiesta. Non aggiungere ancora punti."
  ],
  "La solicitud cambió durante la operación. Actualiza la página y verifica el historial.": [
    "The request changed during processing. Refresh and check history.",
    "A solicitação mudou durante a operação. Atualize a página e verifique o histórico.",
    "La demande a changé pendant l’opération. Actualisez la page et vérifiez l’historique.",
    "La richiesta è cambiata durante l’operazione. Aggiorna la pagina e verifica lo storico."
  ],
  "La solicitud ya había sido procesada. Los puntos registrados se conservan.": [
    "The request was already processed. Recorded points are retained.",
    "A solicitação já foi processada. Os pontos registrados são mantidos.",
    "La demande a déjà été traitée. Les points enregistrés sont conservés.",
    "La richiesta era già stata elaborata. I punti registrati vengono conservati."
  ],
  "Solicitud cancelada correctamente. No se agregarán puntos por esta solicitud.": [
    "Request cancelled successfully. No points will be added for this request.",
    "Solicitação cancelada corretamente. Nenhum ponto será adicionado por esta solicitação.",
    "Demande annulée. Aucun point ne sera ajouté pour cette demande.",
    "Richiesta annullata correttamente. Nessun punto sarà aggiunto per questa richiesta."
  ],
  "No fue posible confirmar la cancelación. Verifica tu conexión y vuelve a intentarlo.": [
    "Could not confirm cancellation. Check your connection and retry.",
    "Não foi possível confirmar o cancelamento. Verifique a conexão e tente novamente.",
    "Impossible de confirmer l’annulation. Vérifiez votre connexion et réessayez.",
    "Impossibile confermare l’annullamento. Verifica la connessione e riprova."
  ],
  "La sesión no es válida. Actualiza la página antes de registrar puntos.": [
    "Invalid session. Refresh before adding points.",
    "Sessão inválida. Atualize a página antes de registrar pontos.",
    "Session invalide. Actualisez la page avant d’ajouter des points.",
    "Sessione non valida. Aggiorna la pagina prima di aggiungere punti."
  ],
  "Tu navegador no permite procesar puntos de forma segura. Actualiza tu navegador o utiliza uno compatible.": [
    "Your browser cannot safely process points. Update it or use a compatible browser.",
    "Seu navegador não permite processar pontos com segurança. Atualize-o ou use um navegador compatível.",
    "Votre navigateur ne permet pas de traiter les points en toute sécurité. Mettez-le à jour ou utilisez un navigateur compatible.",
    "Il browser non consente di elaborare punti in sicurezza. Aggiornalo o usa un browser compatibile."
  ],
  "Otra pestaña está procesando puntos de este cliente. Espera a que termine y actualiza esta página antes de continuar.": [
    "Another tab is processing this customer’s points. Wait until it finishes and refresh before continuing.",
    "Outra aba está processando pontos deste cliente. Aguarde o término e atualize a página antes de continuar.",
    "Un autre onglet traite les points de ce client. Attendez la fin puis actualisez la page.",
    "Un’altra scheda sta elaborando i punti del cliente. Attendi la fine e aggiorna la pagina."
  ],
  "La solicitud pendiente ya no está disponible en este navegador. Verifica el saldo y el historial antes de registrar nuevos puntos.": [
    "The pending request is no longer available in this browser. Check balance and history before adding points.",
    "A solicitação pendente não está mais disponível neste navegador. Verifique o saldo e o histórico antes de registrar pontos.",
    "La demande en attente n’est plus disponible dans ce navigateur. Vérifiez le solde et l’historique avant d’ajouter des points.",
    "La richiesta in sospeso non è più disponibile nel browser. Verifica saldo e storico prima di aggiungere punti."
  ],
  "La solicitud guardada no es válida. Contacta con soporte antes de registrar nuevos puntos.": [
    "The saved request is invalid. Contact support before adding points.",
    "A solicitação salva é inválida. Contate o suporte antes de registrar pontos.",
    "La demande enregistrée est invalide. Contactez l’assistance avant d’ajouter des points.",
    "La richiesta salvata non è valida. Contatta l’assistenza prima di aggiungere punti."
  ],
  "La sesión cambió durante la recuperación de la solicitud. Actualiza la página antes de continuar.": [
    "Session changed during request recovery. Refresh before continuing.",
    "A sessão mudou durante a recuperação da solicitação. Atualize a página antes de continuar.",
    "La session a changé pendant la récupération de la demande. Actualisez la page avant de continuer.",
    "La sessione è cambiata durante il recupero della richiesta. Aggiorna la pagina prima di continuare."
  ],
  "La solicitud guardada no pertenece a tu usuario o no tiene una identidad válida. No puedes procesarla.": [
    "The saved request does not belong to your user or lacks a valid identity. You cannot process it.",
    "A solicitação salva não pertence ao seu usuário ou não tem identidade válida. Você não pode processá-la.",
    "La demande enregistrée ne vous appartient pas ou n’a pas d’identité valide. Vous ne pouvez pas la traiter.",
    "La richiesta salvata non ti appartiene o non ha un’identità valida. Non puoi elaborarla."
  ],
  "La solicitud guardada cambió. Actualiza la página antes de continuar.": [
    "The saved request changed. Refresh before continuing.",
    "A solicitação salva mudou. Atualize a página antes de continuar.",
    "La demande enregistrée a changé. Actualisez la page avant de continuer.",
    "La richiesta salvata è cambiata. Aggiorna la pagina prima di continuare."
  ],
  "Se encontró una solicitud pendiente de otra pestaña. Revisa la cantidad y el motivo antes de presionar Reintentar solicitud.": [
    "A pending request from another tab was found. Check the amount and reason before retrying.",
    "Foi encontrada uma solicitação pendente de outra aba. Confira a quantidade e o motivo antes de tentar novamente.",
    "Une demande en attente d’un autre onglet a été trouvée. Vérifiez la quantité et le motif avant de réessayer.",
    "È stata trovata una richiesta in sospeso da un’altra scheda. Verifica quantità e motivo prima di riprovare."
  ],
  "Ingresa una cantidad válida de puntos.": [
    "Enter a valid number of points.",
    "Insira uma quantidade válida de pontos.",
    "Saisissez un nombre de points valide.",
    "Inserisci una quantità valida di punti."
  ],
  "Selecciona un motivo válido.": [
    "Select a valid reason.",
    "Selecione um motivo válido.",
    "Sélectionnez un motif valide.",
    "Seleziona un motivo valido."
  ],
  "La sesión cambió durante la creación de la solicitud. Actualiza la página antes de continuar.": [
    "Session changed while creating the request. Refresh before continuing.",
    "A sessão mudou durante a criação da solicitação. Atualize a página antes de continuar.",
    "La session a changé pendant la création de la demande. Actualisez la page avant de continuer.",
    "La sessione è cambiata durante la creazione della richiesta. Aggiorna la pagina prima di continuare."
  ],
  "La sesión cambió durante la operación. Actualiza la página antes de registrar puntos.": [
    "Session changed during processing. Refresh before adding points.",
    "A sessão mudou durante a operação. Atualize a página antes de registrar pontos.",
    "La session a changé pendant l’opération. Actualisez la page avant d’ajouter des points.",
    "La sessione è cambiata durante l’operazione. Aggiorna la pagina prima di aggiungere punti."
  ],
  "Esta solicitud antigua no tiene un usuario identificado. Contacta con soporte para resolverla de forma segura.": [
    "This old request has no identified user. Contact support to resolve it safely.",
    "Esta solicitação antiga não tem usuário identificado. Contate o suporte para resolvê-la com segurança.",
    "Cette ancienne demande n’a pas d’utilisateur identifié. Contactez l’assistance pour la résoudre en toute sécurité.",
    "Questa vecchia richiesta non ha un utente identificato. Contatta l’assistenza per risolverla in sicurezza."
  ],
  "Esta solicitud pertenece a otro usuario. Inicia sesión con la cuenta que la creó para continuar.": [
    "This request belongs to another user. Sign in with the account that created it.",
    "Esta solicitação pertence a outro usuário. Entre com a conta que a criou.",
    "Cette demande appartient à un autre utilisateur. Connectez-vous avec le compte qui l’a créée.",
    "Questa richiesta appartiene a un altro utente. Accedi con l’account che l’ha creata."
  ],
  "La solicitud guardada cambió. Actualiza la página antes de registrar puntos.": [
    "The saved request changed. Refresh before adding points.",
    "A solicitação salva mudou. Atualize a página antes de registrar pontos.",
    "La demande enregistrée a changé. Actualisez la page avant d’ajouter des points.",
    "La richiesta salvata è cambiata. Aggiorna la pagina prima di aggiungere punti."
  ],
  "Tu sesión no está disponible. Inicia sesión nuevamente para confirmar la solicitud pendiente.": [
    "Your session is unavailable. Sign in again to confirm the pending request.",
    "Sua sessão não está disponível. Entre novamente para confirmar a solicitação pendente.",
    "Votre session est indisponible. Reconnectez-vous pour confirmer la demande en attente.",
    "La sessione non è disponibile. Accedi di nuovo per confermare la richiesta in sospeso."
  ],
  "La solicitud no tiene un identificador válido. Contacta con soporte antes de registrar nuevos puntos.": [
    "The request has no valid ID. Contact support before adding points.",
    "A solicitação não tem identificador válido. Contate o suporte antes de registrar pontos.",
    "La demande n’a pas d’identifiant valide. Contactez l’assistance avant d’ajouter des points.",
    "La richiesta non ha un identificativo valido. Contatta l’assistenza prima di aggiungere punti."
  ],
  "La cantidad de puntos no es válida. Contacta con soporte para resolver la solicitud pendiente.": [
    "Invalid number of points. Contact support to resolve the pending request.",
    "Quantidade de pontos inválida. Contate o suporte para resolver a solicitação pendente.",
    "Nombre de points invalide. Contactez l’assistance pour résoudre la demande en attente.",
    "Quantità di punti non valida. Contatta l’assistenza per risolvere la richiesta in sospeso."
  ],
  "El motivo del movimiento no es válido. Contacta con soporte para resolver la solicitud pendiente.": [
    "Invalid movement reason. Contact support to resolve the pending request.",
    "Motivo do movimento inválido. Contate o suporte para resolver a solicitação pendente.",
    "Motif du mouvement invalide. Contactez l’assistance pour résoudre la demande en attente.",
    "Motivo del movimento non valido. Contatta l’assistenza per risolvere la richiesta in sospeso."
  ],
  "No tienes autorización para realizar esta operación o el cliente no está disponible.": [
    "You are not authorized for this operation or the customer is unavailable.",
    "Você não tem autorização para esta operação ou o cliente não está disponível.",
    "Vous n’êtes pas autorisé à effectuer cette opération ou le client est indisponible.",
    "Non sei autorizzato a eseguire questa operazione o il cliente non è disponibile."
  ],
  "Se detectó un conflicto en la solicitud. No registres nuevos puntos hasta contactar con soporte.": [
    "A request conflict was detected. Do not add points until you contact support.",
    "Foi detectado um conflito na solicitação. Não registre pontos até contatar o suporte.",
    "Un conflit de demande a été détecté. N’ajoutez pas de points avant de contacter l’assistance.",
    "È stato rilevato un conflitto nella richiesta. Non aggiungere punti prima di contattare l’assistenza."
  ],
  "El cliente no tiene puntos suficientes para realizar esta operación.": [
    "The customer has insufficient points for this operation.",
    "O cliente não tem pontos suficientes para esta operação.",
    "Le client n’a pas assez de points pour cette opération.",
    "Il cliente non ha punti sufficienti per questa operazione."
  ],
  "La solicitud fue cancelada o su identificador no está disponible. No registres nuevos puntos hasta confirmar el estado de la solicitud pendiente.": [
    "The request was cancelled or its ID is unavailable. Do not add points until the pending status is confirmed.",
    "A solicitação foi cancelada ou seu identificador está indisponível. Não registre pontos até confirmar o estado pendente.",
    "La demande a été annulée ou son identifiant est indisponible. N’ajoutez pas de points avant confirmation de son état.",
    "La richiesta è stata annullata o il suo identificativo non è disponibile. Non aggiungere punti prima di confermarne lo stato."
  ],
  "No fue posible confirmar la operación. Verifica tu conexión y reintenta la misma solicitud.": [
    "Could not confirm the operation. Check your connection and retry the same request.",
    "Não foi possível confirmar a operação. Verifique a conexão e tente novamente a mesma solicitação.",
    "Impossible de confirmer l’opération. Vérifiez votre connexion et réessayez la même demande.",
    "Impossibile confermare l’operazione. Verifica la connessione e riprova la stessa richiesta."
  ],
  "La operación fue confirmada por el servidor, pero la solicitud guardada cambió. Actualiza la página y verifica el historial antes de continuar.": [
    "The server confirmed the operation, but the saved request changed. Refresh and check history before continuing.",
    "O servidor confirmou a operação, mas a solicitação salva mudou. Atualize a página e verifique o histórico antes de continuar.",
    "Le serveur a confirmé l’opération, mais la demande enregistrée a changé. Actualisez la page et vérifiez l’historique avant de continuer.",
    "Il server ha confermato l’operazione, ma la richiesta salvata è cambiata. Aggiorna la pagina e verifica lo storico prima di continuare."
  ],
  "Puntos agregados correctamente.": [
    "Points added successfully.",
    "Pontos adicionados corretamente.",
    "Points ajoutés avec succès.",
    "Punti aggiunti correttamente."
  ],
  "No fue posible confirmar la operación. Verifica la conexión y vuelve a intentarlo.": [
    "Could not confirm the operation. Check your connection and retry.",
    "Não foi possível confirmar a operação. Verifique a conexão e tente novamente.",
    "Impossible de confirmer l’opération. Vérifiez votre connexion et réessayez.",
    "Impossibile confermare l’operazione. Verifica la connessione e riprova."
  ],
  "Ejemplo: 1": [
    "Example: 1",
    "Exemplo: 1",
    "Exemple : 1",
    "Esempio: 1"
  ],
  "Reintentar solicitud": [
    "Retry request",
    "Tentar novamente",
    "Réessayer la demande",
    "Riprova richiesta"
  ],
  "Sumar puntos": [
    "Add points",
    "Somar pontos",
    "Ajouter des points",
    "Aggiungi punti"
  ],
  "Cantidad de puntos": [
    "Number of points",
    "Quantidade de pontos",
    "Nombre de points",
    "Quantità di punti"
  ],
  "Motivo": [
    "Reason",
    "Motivo",
    "Motif",
    "Motivo"
  ],
  "Compra": [
    "Purchase",
    "Compra",
    "Achat",
    "Acquisto"
  ],
  "Visita": [
    "Visit",
    "Visita",
    "Visite",
    "Visita"
  ],
  "Guardando...": [
    "Saving...",
    "Salvando...",
    "Enregistrement...",
    "Salvataggio..."
  ],
  "Cancelar solicitud": [
    "Cancel request",
    "Cancelar solicitação",
    "Annuler la demande",
    "Annulla richiesta"
  ]
};

type SolicitudPendiente = {
  requestId: string;
  puntos: number;
  motivo: string;
  userId?: string;
};

function solicitudValida(
  solicitud: SolicitudPendiente | null
): solicitud is SolicitudPendiente {
  return (
    !!solicitud &&
    typeof solicitud.requestId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      solicitud.requestId
    ) &&
    Number.isSafeInteger(solicitud.puntos) &&
    solicitud.puntos > 0 &&
    ["Compra", "Visita"].includes(solicitud.motivo)
  );
}

export default function FormularioPuntos({
  clienteId,
}: {
  clienteId: string;
}) {
  const router = useRouter();
  const idioma = useIdiomaPanel();
  const t = (texto: string): string => {
    const indice = ["EN", "PT", "FR", "IT"].indexOf(idioma);
    return indice < 0 ? texto : textosPuntos[texto]?.[indice] ?? texto;
  };

  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("Compra");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);
  const [preparado, setPreparado] = useState(false);

  const [solicitudPendiente, setSolicitudPendiente] =
    useState<SolicitudPendiente | null>(null);

  const bloqueo = useRef(false);
  const sesionValida = useRef(false);

  const usuarioSesionActiva =
    useRef<string | null>(null);

  const versionSesion = useRef(0);

  function operacionSesionValida(
    versionInicial: number,
    usuarioInicial: string
  ) {
    return (
      sesionValida.current &&
      versionSesion.current === versionInicial &&
      usuarioSesionActiva.current === usuarioInicial
    );
  }

  function invalidarSesion(texto: string) {
    sesionValida.current = false;
    usuarioSesionActiva.current = null;
    versionSesion.current += 1;

    setPreparado(false);
    setSolicitudPendiente(null);
    setCantidad("");
    setMotivo("Compra");
    setEsError(true);
    setMensaje(texto);
  }

  async function obtenerUsuarioActual() {
    const supabase = createClient();

    const { data, error } =
      await supabase.auth.getUser();

    if (error || !data.user) {
      throw new Error(
        "No fue posible verificar la identidad del usuario."
      );
    }

    return data.user.id;
  }

  const claveSolicitud =
    `fidelizapro-puntos-pendientes-${clienteId}`;

  const claveBloqueo =
    `fidelizapro-bloqueo-puntos-${clienteId}`;

  useEffect(() => {
    let activo = true;

    let usuarioDeLaSesion:
      string | null | undefined = undefined;

    sesionValida.current = false;
    usuarioSesionActiva.current = null;
    versionSesion.current += 1;

    setPreparado(false);
    setSolicitudPendiente(null);
    setCantidad("");
    setMotivo("Compra");
    setMensaje("");
    setEsError(false);

    async function recuperarSolicitud() {
      try {
        const usuarioActual =
          await obtenerUsuarioActual();

        if (!activo) return;

        if (
          usuarioDeLaSesion !== undefined &&
          usuarioDeLaSesion !== usuarioActual
        ) {
          activo = false;

          invalidarSesion(
            "La sesión cambió durante la recuperación. Actualiza la página antes de continuar."
          );

          return;
        }

        usuarioDeLaSesion = usuarioActual;

        const guardada =
          localStorage.getItem(claveSolicitud);

        if (guardada) {
          const solicitud = JSON.parse(
            guardada
          ) as SolicitudPendiente | null;

          if (!solicitud || !solicitud.userId) {
            setEsError(true);
            setMensaje(
              "Existe una solicitud antigua sin usuario identificado. Contacta con soporte para resolverla de forma segura."
            );
            return;
          }

          if (solicitud.userId !== usuarioActual) {
            setEsError(true);
            setMensaje(
              "Existe una solicitud pendiente de otro usuario. Inicia sesión con la cuenta que la creó."
            );
            return;
          }

          if (!solicitudValida(solicitud)) {
            throw new Error("Solicitud inválida");
          }

          setSolicitudPendiente(solicitud);
          setCantidad(String(solicitud.puntos));
          setMotivo(solicitud.motivo);
          setEsError(true);

          setMensaje(
            "Existe una solicitud pendiente. Reintenta para confirmar su resultado sin duplicar los puntos."
          );
        } else {
          setSolicitudPendiente(null);
          setCantidad("");
          setMotivo("Compra");
          setMensaje("");
          setEsError(false);
        }

        usuarioSesionActiva.current = usuarioActual;
        sesionValida.current = true;

        setPreparado(true);
      } catch {
        if (!activo) return;

        invalidarSesion(
          "No fue posible recuperar las solicitudes guardadas. No registres nuevos puntos hasta resolverlo."
        );
      }
    }

    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (!activo) return;

        const usuarioNuevo =
          sesion?.user.id ?? null;

       if (
  evento !== "SIGNED_OUT" &&
  usuarioDeLaSesion === undefined &&
  usuarioNuevo !== null
) {
  usuarioDeLaSesion = usuarioNuevo;
  return;
}

        if (
          evento !== "SIGNED_OUT" &&
          usuarioNuevo !== null &&
          usuarioNuevo === usuarioDeLaSesion
        ) {
          return;
        }

        activo = false;

        invalidarSesion(
          "La sesión cambió. Actualiza la página antes de continuar."
        );
      }
    );

    void recuperarSolicitud();

    return () => {
      activo = false;

      sesionValida.current = false;
      usuarioSesionActiva.current = null;
      versionSesion.current += 1;

      subscription.unsubscribe();
    };
  }, [claveSolicitud]);

  async function cancelarSolicitud() {
    if (
      bloqueo.current ||
      !preparado ||
      !solicitudPendiente
    ) {
      return;
    }

    const usuarioInicial =
      usuarioSesionActiva.current;

    const versionInicial =
      versionSesion.current;

    if (
      !usuarioInicial ||
      !operacionSesionValida(
        versionInicial,
        usuarioInicial
      )
    ) {
      invalidarSesion(
        "La sesión no es válida. Actualiza la página antes de cancelar la solicitud."
      );
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.locks ||
      typeof navigator.locks.request !== "function"
    ) {
      setEsError(true);
      setMensaje(
        "Tu navegador no permite cancelar solicitudes de forma segura."
      );
      return;
    }

    const confirmada = window.confirm(
      t("¿Deseas cancelar esta solicitud pendiente? Si los puntos ya fueron registrados, no se eliminarán.")
    );

    if (!confirmada) return;

    if (
      !operacionSesionValida(
        versionInicial,
        usuarioInicial
      )
    ) {
      return;
    }

    bloqueo.current = true;
    setGuardando(true);
    setMensaje("");
    setEsError(false);

    try {
      await navigator.locks.request(
        claveBloqueo,
        { mode: "exclusive", ifAvailable: true },
        async (lock) => {
          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (!lock) {
            setEsError(true);
            setMensaje(
              "Otra pestaña está procesando esta solicitud. Espera y vuelve a intentarlo."
            );
            return;
          }

          const guardada =
            localStorage.getItem(claveSolicitud);

          const usuarioVerificado =
            await obtenerUsuarioActual();

          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (usuarioVerificado !== usuarioInicial) {
            invalidarSesion(
              "La sesión cambió durante la cancelación. Actualiza la página antes de continuar."
            );
            return;
          }

          if (!solicitudPendiente.userId) {
            setEsError(true);
            setMensaje(
              "Esta solicitud antigua no tiene un usuario identificado. Contacta con soporte."
            );
            return;
          }

          if (
            solicitudPendiente.userId !== usuarioVerificado
          ) {
            setEsError(true);
            setMensaje(
              "No puedes cancelar una solicitud que pertenece a otro usuario."
            );
            return;
          }

          if (!solicitudValida(solicitudPendiente)) {
            setEsError(true);
            setMensaje(
              "La solicitud pendiente no es válida. Contacta con soporte."
            );
            return;
          }

          if (
            !guardada ||
            guardada !== JSON.stringify(solicitudPendiente) ||
            localStorage.getItem(claveSolicitud) !== guardada
          ) {
            setEsError(true);
            setMensaje(
              "La solicitud guardada cambió. Actualiza la página y verifica el historial."
            );
            router.refresh();
            return;
          }

          const supabase = createClient();

        const { data, error } = await supabase.rpc(
  "cancelar_solicitud_puntos_segura",
  {
    p_customer_id: clienteId,
    p_request_id: solicitudPendiente.requestId,
    p_reason: "Cancelación solicitada por el usuario",
    p_expected_user_id: usuarioInicial,
  }
);

          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (error) {
            setEsError(true);

            if (error.code === "FP005") {
              setMensaje(
                "Solo el propietario o un administrador del negocio puede cancelar esta solicitud. La solicitud permanece protegida."
              );
              return;
            }

            if (error.code === "FP009") {
              setMensaje(
                "La sesión cambió. Actualiza la página antes de continuar."
              );
              return;
            }

            setMensaje(
              "No fue posible confirmar la cancelación. La solicitud permanece guardada. Verifica tu sesión y vuelve a intentarlo."
            );
            return;
          }

          if (
            data !== "cancelled" &&
            data !== "already_cancelled" &&
            data !== "already_processed"
          ) {
            setEsError(true);
            setMensaje(
              "No se pudo confirmar el estado de la solicitud. No registres nuevos puntos todavía."
            );
            return;
          }

          if (
            localStorage.getItem(claveSolicitud) !== guardada
          ) {
            setEsError(true);
            setMensaje(
              "La solicitud cambió durante la operación. Actualiza la página y verifica el historial."
            );
            router.refresh();
            return;
          }

          localStorage.removeItem(claveSolicitud);

          setSolicitudPendiente(null);
          setCantidad("");
          setMotivo("Compra");
          setEsError(false);

          if (data === "already_processed") {
            setMensaje(
              "La solicitud ya había sido procesada. Los puntos registrados se conservan."
            );
          } else {
            setMensaje(
              "Solicitud cancelada correctamente. No se agregarán puntos por esta solicitud."
            );
          }

          router.refresh();
        }
      );
    } catch {
      if (
        operacionSesionValida(
          versionInicial,
          usuarioInicial
        )
      ) {
        setEsError(true);
        setMensaje(
          "No fue posible confirmar la cancelación. Verifica tu conexión y vuelve a intentarlo."
        );
      }
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  async function sumarPuntos() {
    if (bloqueo.current || !preparado) return;

    const usuarioInicial =
      usuarioSesionActiva.current;

    const versionInicial =
      versionSesion.current;

    if (
      !usuarioInicial ||
      !operacionSesionValida(
        versionInicial,
        usuarioInicial
      )
    ) {
      invalidarSesion(
        "La sesión no es válida. Actualiza la página antes de registrar puntos."
      );
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.locks ||
      typeof navigator.locks.request !== "function"
    ) {
      setEsError(true);
      setMensaje(
        "Tu navegador no permite procesar puntos de forma segura. Actualiza tu navegador o utiliza uno compatible."
      );
      return;
    }

    bloqueo.current = true;

    setGuardando(true);
    setMensaje("");
    setEsError(false);

    try {
      await navigator.locks.request(
        claveBloqueo,
        { mode: "exclusive", ifAvailable: true },
        async (lock) => {
          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (!lock) {
            setEsError(true);
            setMensaje(
              "Otra pestaña está procesando puntos de este cliente. Espera a que termine y actualiza esta página antes de continuar."
            );
            return;
          }

          const guardada =
            localStorage.getItem(claveSolicitud);

          if (!guardada && solicitudPendiente) {
            setSolicitudPendiente(null);
            setCantidad("");
            setMotivo("Compra");
            setEsError(false);

            setMensaje(
              "La solicitud pendiente ya no está disponible en este navegador. Verifica el saldo y el historial antes de registrar nuevos puntos."
            );

            router.refresh();
            return;
          }

          let solicitud: SolicitudPendiente | null =
            guardada ? JSON.parse(guardada) : null;

          if (guardada) {
            if (!solicitudValida(solicitud)) {
              setEsError(true);
              setMensaje(
                "La solicitud guardada no es válida. Contacta con soporte antes de registrar nuevos puntos."
              );
              return;
            }

            const usuarioDeLaSolicitud =
              await obtenerUsuarioActual();

            if (
              !operacionSesionValida(
                versionInicial,
                usuarioInicial
              )
            ) {
              return;
            }

            if (usuarioDeLaSolicitud !== usuarioInicial) {
              invalidarSesion(
                "La sesión cambió durante la recuperación de la solicitud. Actualiza la página antes de continuar."
              );
              return;
            }

            if (
              !solicitud.userId ||
              solicitud.userId !== usuarioDeLaSolicitud
            ) {
              invalidarSesion(
                "La solicitud guardada no pertenece a tu usuario o no tiene una identidad válida. No puedes procesarla."
              );
              return;
            }

            if (
              localStorage.getItem(claveSolicitud) !== guardada
            ) {
              setEsError(true);
              setMensaje(
                "La solicitud guardada cambió. Actualiza la página antes de continuar."
              );
              return;
            }

            if (
              !solicitudPendiente ||
              solicitudPendiente.requestId !==
                solicitud.requestId ||
              solicitudPendiente.puntos !==
                solicitud.puntos ||
              solicitudPendiente.motivo !==
                solicitud.motivo ||
              solicitudPendiente.userId !==
                solicitud.userId
            ) {
              setSolicitudPendiente(solicitud);
              setCantidad(String(solicitud.puntos));
              setMotivo(solicitud.motivo);
              setEsError(true);

              setMensaje(
                "Se encontró una solicitud pendiente de otra pestaña. Revisa la cantidad y el motivo antes de presionar Reintentar solicitud."
              );

              return;
            }
          }

          if (!solicitud) {
            const puntos = Number(cantidad);

            if (
              !Number.isSafeInteger(puntos) ||
              puntos <= 0
            ) {
              setEsError(true);
              setMensaje(
                "Ingresa una cantidad válida de puntos."
              );
              return;
            }

            if (!["Compra", "Visita"].includes(motivo)) {
              setEsError(true);
              setMensaje(
                "Selecciona un motivo válido."
              );
              return;
            }

            const usuarioActual =
              await obtenerUsuarioActual();

            if (
              !operacionSesionValida(
                versionInicial,
                usuarioInicial
              )
            ) {
              return;
            }

            if (usuarioActual !== usuarioInicial) {
              invalidarSesion(
                "La sesión cambió durante la creación de la solicitud. Actualiza la página antes de continuar."
              );
              return;
            }

            solicitud = {
              requestId: crypto.randomUUID(),
              puntos,
              motivo,
              userId: usuarioActual,
            };
          }

          const usuarioVerificado =
            await obtenerUsuarioActual();

          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (usuarioVerificado !== usuarioInicial) {
            invalidarSesion(
              "La sesión cambió durante la operación. Actualiza la página antes de registrar puntos."
            );
            return;
          }

          if (!solicitud.userId) {
            setEsError(true);
            setMensaje(
              "Esta solicitud antigua no tiene un usuario identificado. Contacta con soporte para resolverla de forma segura."
            );
            return;
          }

          if (solicitud.userId !== usuarioVerificado) {
            setEsError(true);
            setMensaje(
              "Esta solicitud pertenece a otro usuario. Inicia sesión con la cuenta que la creó para continuar."
            );
            return;
          }

          if (
            localStorage.getItem(claveSolicitud) !== guardada
          ) {
            setEsError(true);
            setMensaje(
              "La solicitud guardada cambió. Actualiza la página antes de registrar puntos."
            );
            return;
          }

          localStorage.setItem(
            claveSolicitud,
            JSON.stringify(solicitud)
          );

          setSolicitudPendiente(solicitud);
          setCantidad(String(solicitud.puntos));
          setMotivo(solicitud.motivo);

          const supabase = createClient();

                   const { error } = await supabase.rpc(
            "registrar_movimiento_puntos_seguro",
            {
              p_customer_id: clienteId,
              p_points_change: solicitud.puntos,
              p_reason: solicitud.motivo,
              p_request_id: solicitud.requestId,
              p_expected_user_id: usuarioInicial,
            }
          );

          if (
            !operacionSesionValida(
              versionInicial,
              usuarioInicial
            )
          ) {
            return;
          }

          if (error) {
            setEsError(true);

            switch (error.code) {
              case "FP001":
                setMensaje(
                  "Tu sesión no está disponible. Inicia sesión nuevamente para confirmar la solicitud pendiente."
                );
                break;

              case "FP002":
                setMensaje(
                  "La solicitud no tiene un identificador válido. Contacta con soporte antes de registrar nuevos puntos."
                );
                break;

              case "FP003":
                setMensaje(
                  "La cantidad de puntos no es válida. Contacta con soporte para resolver la solicitud pendiente."
                );
                break;

              case "FP004":
                setMensaje(
                  "El motivo del movimiento no es válido. Contacta con soporte para resolver la solicitud pendiente."
                );
                break;

              case "FP005":
                setMensaje(
                  "No tienes autorización para realizar esta operación o el cliente no está disponible."
                );
                break;

              case "FP006":
                setMensaje(
                  "Se detectó un conflicto en la solicitud. No registres nuevos puntos hasta contactar con soporte."
                );
                break;

              case "FP007":
                setMensaje(
                  "El cliente no tiene puntos suficientes para realizar esta operación."
                );
                break;

              case "FP008":
                setMensaje(
                  "La solicitud fue cancelada o su identificador no está disponible. No registres nuevos puntos hasta confirmar el estado de la solicitud pendiente."
                );
                break;

              default:
                setMensaje(
                  "No fue posible confirmar la operación. Verifica tu conexión y reintenta la misma solicitud."
                );
                break;
            }

            return;
          }

          const solicitudActual =
            localStorage.getItem(claveSolicitud);

          if (
            solicitudActual !==
            JSON.stringify(solicitud)
          ) {
            setEsError(true);

            setMensaje(
              "La operación fue confirmada por el servidor, pero la solicitud guardada cambió. Actualiza la página y verifica el historial antes de continuar."
            );

            router.refresh();
            return;
          }

                    localStorage.removeItem(claveSolicitud);

          setSolicitudPendiente(null);
          setCantidad("");
          setEsError(false);

          setMensaje(
            "Puntos agregados correctamente."
          );

          router.refresh();
        }
      );
    } catch {
      if (
        operacionSesionValida(
          versionInicial,
          usuarioInicial
        )
      ) {
        setEsError(true);

        setMensaje(
          "No fue posible confirmar la operación. Verifica la conexión y vuelve a intentarlo."
        );
      }
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void sumarPuntos();
      }}
      style={{ display: "grid", gap: 10, marginTop: 0 }}
    >
      <label htmlFor="cantidad-puntos">
        {t("Cantidad de puntos")}
      </label>

      <input
        id="cantidad-puntos"
        type="number"
        min="1"
        step="1"
        required
        value={cantidad}
        disabled={
          guardando || !!solicitudPendiente || !preparado
        }
        onChange={(e) => setCantidad(e.target.value)}
        placeholder={t("Ejemplo: 1")}
        style={{
          padding: 14,
          borderRadius: 8,
          border: "1px solid var(--fp-border, #374151)",
          background: "var(--fp-field, #111827)",
          color: "var(--fp-text, #FFFFFF)",
        }}
      />

      <label htmlFor="motivo-puntos">{t("Motivo")}</label>

      <select
        id="motivo-puntos"
        value={motivo}
        disabled={
          guardando || !!solicitudPendiente || !preparado
        }
        onChange={(e) => setMotivo(e.target.value)}
        style={{
          padding: 14,
          borderRadius: 8,
          border: "1px solid var(--fp-border, #374151)",
          background: "var(--fp-field, #111827)",
          color: "var(--fp-text, #FFFFFF)",
        }}
      >
        <option value="Compra">{t("Compra")}</option>
        <option value="Visita">{t("Visita")}</option>
      </select>

      <button
        type="submit"
        disabled={guardando || !preparado}
        style={{
          padding: 14,
          border: 0,
          borderRadius: 8,
          background: "#14B8A6",
          color: "#111827",
          fontWeight: "bold",
          cursor:
            guardando || !preparado
              ? "not-allowed"
              : "pointer",
          opacity: guardando || !preparado ? 0.6 : 1,
        }}
      >
        {guardando
          ? t("Guardando...")
          : solicitudPendiente
          ? t("Reintentar solicitud")
          : t("Sumar puntos")}
      </button>

      {solicitudPendiente && (
        <button
          type="button"
          disabled={guardando || !preparado}
          onClick={() => void cancelarSolicitud()}
          style={{
            padding: 14,
            border: "1px solid #F87171",
            borderRadius: 8,
            background: "transparent",
            color: "light-dark(#B91C1C, #F87171)",
            fontWeight: "bold",
            cursor:
              guardando || !preparado
                ? "not-allowed"
                : "pointer",
            opacity:
              guardando || !preparado ? 0.6 : 1,
          }}
        >
          {t("Cancelar solicitud")}
        </button>
      )}

      {mensaje && (
        <p
          role="status"
          style={{
            color: esError ? "light-dark(#B91C1C, #F87171)" : "light-dark(#0F766E, #14B8A6)",
          }}
        >
          {t(mensaje)}
        </p>
      )}
    </form>
  );
}
