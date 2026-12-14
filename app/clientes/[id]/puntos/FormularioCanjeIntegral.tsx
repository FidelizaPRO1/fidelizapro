"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";

const textosCanje: Record<string, string[]> = {
  "Recompensas obtenidas": [
    "Earned rewards",
    "Recompensas obtidas",
    "Récompenses obtenues",
    "Premi ottenuti"
  ],
  "Consulta las recompensas ganadas y confirma su entrega al cliente.": [
    "View earned rewards and confirm delivery to the customer.",
    "Consulte as recompensas obtidas e confirme a entrega ao cliente.",
    "Consultez les récompenses obtenues et confirmez leur remise au client.",
    "Consulta i premi ottenuti e conferma la consegna al cliente."
  ],
  "Canje pendiente de confirmación": [
    "Redemption awaiting confirmation",
    "Resgate pendente de confirmação",
    "Échange en attente de confirmation",
    "Riscatto in attesa di conferma"
  ],
  "Identificador:": [
    "Identifier:",
    "Identificador:",
    "Identifiant :",
    "Identificativo:"
  ],
  "No entregues nuevamente la recompensa sin confirmar el canje original.": [
    "Do not deliver the reward again before confirming the original redemption.",
    "Não entregue novamente a recompensa sem confirmar o resgate original.",
    "Ne remettez pas la récompense sans confirmer l’échange initial.",
    "Non consegnare nuovamente il premio senza confermare il riscatto originale."
  ],
  "Consultar estado": [
    "Check status",
    "Consultar estado",
    "Vérifier le statut",
    "Verifica stato"
  ],
  "Reintentar mismo canje": [
    "Retry same redemption",
    "Repetir o mesmo resgate",
    "Réessayer le même échange",
    "Riprova lo stesso riscatto"
  ],
  "Cancelar solicitud pendiente": [
    "Cancel pending request",
    "Cancelar solicitação pendente",
    "Annuler la demande en attente",
    "Annulla richiesta in sospeso"
  ],
  "Cargando recompensas...": [
    "Loading rewards...",
    "Carregando recompensas...",
    "Chargement des récompenses...",
    "Caricamento premi..."
  ],
  "No hay recompensas disponibles para reclamar.": [
    "No rewards available to claim.",
    "Não há recompensas disponíveis para resgate.",
    "Aucune récompense à réclamer.",
    "Nessun premio disponibile da riscattare."
  ],
  "Disponible para reclamar": [
    "Available to claim",
    "Disponível para resgate",
    "Disponible à réclamer",
    "Disponibile da riscattare"
  ],
  "Obtenida:": [
    "Earned:",
    "Obtida:",
    "Obtenue :",
    "Ottenuto:"
  ],
  "Fecha límite:": [
    "Deadline:",
    "Prazo:",
    "Date limite :",
    "Scadenza:"
  ],
  "Tiempo restante": [
    "Time remaining",
    "Tempo restante",
    "Temps restant",
    "Tempo rimanente"
  ],
  "Días": [
    "Days",
    "Dias",
    "Jours",
    "Giorni"
  ],
  "Horas": [
    "Hours",
    "Horas",
    "Heures",
    "Ore"
  ],
  "Minutos": [
    "Minutes",
    "Minutos",
    "Minutes",
    "Minuti"
  ],
  "Segundos": [
    "Seconds",
    "Segundos",
    "Secondes",
    "Secondi"
  ],
  "La recompensa está próxima a vencer.": [
    "The reward will expire soon.",
    "A recompensa está prestes a vencer.",
    "La récompense expire bientôt.",
    "Il premio sta per scadere."
  ],
  "Modalidad de canje": [
    "Redemption method",
    "Modalidade de resgate",
    "Mode d’échange",
    "Modalità di riscatto"
  ],
  "Presencial": [
    "In person",
    "Presencial",
    "En personne",
    "Di persona"
  ],
  "Remoto": [
    "Remote",
    "Remoto",
    "À distance",
    "A distanza"
  ],
  "Procesando...": [
    "Processing...",
    "Processando...",
    "Traitement...",
    "Elaborazione..."
  ],
  "Confirmar entrega de recompensa": [
    "Confirm reward delivery",
    "Confirmar entrega da recompensa",
    "Confirmer la remise de la récompense",
    "Conferma consegna del premio"
  ],
  "Historial de recompensas": [
    "Reward history",
    "Histórico de recompensas",
    "Historique des récompenses",
    "Cronologia premi"
  ],
  "Estado:": [
    "Status:",
    "Estado:",
    "Statut :",
    "Stato:"
  ],
  "Disponible": [
    "Available",
    "Disponível",
    "Disponible",
    "Disponibile"
  ],
  "Canjeada": [
    "Redeemed",
    "Resgatada",
    "Échangée",
    "Riscattato"
  ],
  "Vencida": [
    "Expired",
    "Vencida",
    "Expirée",
    "Scaduto"
  ],
  "Revertida": [
    "Reversed",
    "Revertida",
    "Annulée",
    "Stornato"
  ],
  "Canjeada:": [
    "Redeemed:",
    "Resgatada:",
    "Échangée :",
    "Riscattato:"
  ],
  "Modalidad:": [
    "Method:",
    "Modalidade:",
    "Mode :",
    "Modalità:"
  ],
  "Vencimiento:": [
    "Expiration:",
    "Vencimento:",
    "Expiration :",
    "Scadenza:"
  ],
  "Revertida:": [
    "Reversed:",
    "Revertida:",
    "Annulée :",
    "Stornato:"
  ],
  "Existe una solicitud de canje incompatible.": [
    "An incompatible redemption request exists.",
    "Existe uma solicitação de resgate incompatível.",
    "Une demande d’échange incompatible existe.",
    "Esiste una richiesta di riscatto incompatibile."
  ],
  "La sesión ha cambiado.": [
    "The session has changed.",
    "A sessão mudou.",
    "La session a changé.",
    "La sessione è cambiata."
  ],
  "No se pudo verificar la sesión actual.": [
    "Could not verify the current session.",
    "Não foi possível verificar a sessão atual.",
    "Impossible de vérifier la session actuelle.",
    "Impossibile verificare la sessione attuale."
  ],
  "No se pudieron consultar las recompensas.": [
    "Could not retrieve rewards.",
    "Não foi possível consultar as recompensas.",
    "Impossible de consulter les récompenses.",
    "Impossibile consultare i premi."
  ],
  "No se pudo verificar la hora del servidor.": [
    "Could not verify server time.",
    "Não foi possível verificar a hora do servidor.",
    "Impossible de vérifier l’heure du serveur.",
    "Impossibile verificare l’ora del server."
  ],
  "Existe un canje pendiente de confirmación.": [
    "A redemption is awaiting confirmation.",
    "Existe um resgate pendente de confirmação.",
    "Un échange attend confirmation.",
    "Un riscatto è in attesa di conferma."
  ],
  "No se pudo preparar el formulario.": [
    "Could not prepare the form.",
    "Não foi possível preparar o formulário.",
    "Impossible de préparer le formulaire.",
    "Impossibile preparare il modulo."
  ],
  "La sesión ha cambiado. Actualiza la página.": [
    "The session has changed. Refresh the page.",
    "A sessão mudou. Atualize a página.",
    "La session a changé. Actualisez la page.",
    "La sessione è cambiata. Aggiorna la pagina."
  ],
  "Existe una solicitud incompatible en otra pestaña.": [
    "An incompatible request exists in another tab.",
    "Existe uma solicitação incompatível em outra aba.",
    "Une demande incompatible existe dans un autre onglet.",
    "Esiste una richiesta incompatibile in un’altra scheda."
  ],
  "Utiliza un navegador compatible con el bloqueo seguro.": [
    "Use a browser that supports secure locking.",
    "Use um navegador compatível com bloqueio seguro.",
    "Utilisez un navigateur compatible avec le verrouillage sécurisé.",
    "Usa un browser compatibile con il blocco sicuro."
  ],
  "No se pudo confirmar el canje.": [
    "Could not confirm redemption.",
    "Não foi possível confirmar o resgate.",
    "Impossible de confirmer l’échange.",
    "Impossibile confermare il riscatto."
  ],
  "La sesión cambió durante el canje.": [
    "The session changed during redemption.",
    "A sessão mudou durante o resgate.",
    "La session a changé pendant l’échange.",
    "La sessione è cambiata durante il riscatto."
  ],
  "La solicitud guardada ha cambiado.": [
    "The saved request has changed.",
    "A solicitação salva mudou.",
    "La demande enregistrée a changé.",
    "La richiesta salvata è cambiata."
  ],
  "La sesión cambió durante la cancelación.": [
    "The session changed during cancellation.",
    "A sessão mudou durante o cancelamento.",
    "La session a changé pendant l’annulation.",
    "La sessione è cambiata durante l’annullamento."
  ],
  "No se recibió una confirmación válida. La solicitud original se conserva.": [
    "No valid confirmation received. The original request is retained.",
    "Nenhuma confirmação válida recebida. A solicitação original foi preservada.",
    "Aucune confirmation valide reçue. La demande initiale est conservée.",
    "Nessuna conferma valida ricevuta. La richiesta originale è conservata."
  ],
  "La confirmación de canje es inconsistente.": [
    "Redemption confirmation is inconsistent.",
    "A confirmação do resgate é inconsistente.",
    "La confirmation de l’échange est incohérente.",
    "La conferma del riscatto è incoerente."
  ],
  "Recompensa entregada y canjeada correctamente.": [
    "Reward successfully delivered and redeemed.",
    "Recompensa entregue e resgatada com sucesso.",
    "Récompense remise et échangée avec succès.",
    "Premio consegnato e riscattato correttamente."
  ],
  "Canje confirmado. Actualiza la página para consultar el historial.": [
    "Redemption confirmed. Refresh the page to view history.",
    "Resgate confirmado. Atualize a página para consultar o histórico.",
    "Échange confirmé. Actualisez la page pour consulter l’historique.",
    "Riscatto confermato. Aggiorna la pagina per consultare la cronologia."
  ],
  "Debes resolver primero el canje anterior.": [
    "Resolve the previous redemption first.",
    "Resolva primeiro o resgate anterior.",
    "Résolvez d’abord l’échange précédent.",
    "Risolvi prima il riscatto precedente."
  ],
  "La recompensa ya no está disponible.": [
    "The reward is no longer available.",
    "A recompensa não está mais disponível.",
    "La récompense n’est plus disponible.",
    "Il premio non è più disponibile."
  ],
  "No existe un canje pendiente.": [
    "There is no pending redemption.",
    "Não existe resgate pendente.",
    "Aucun échange en attente.",
    "Nessun riscatto in sospeso."
  ],
  "No se pudo verificar el estado original. La solicitud se conserva.": [
    "Could not verify the original status. The request is retained.",
    "Não foi possível verificar o estado original. A solicitação foi preservada.",
    "Impossible de vérifier le statut initial. La demande est conservée.",
    "Impossibile verificare lo stato originale. La richiesta è conservata."
  ],
  "La confirmación recuperada es inconsistente.": [
    "The recovered confirmation is inconsistent.",
    "A confirmação recuperada é inconsistente.",
    "La confirmation récupérée est incohérente.",
    "La conferma recuperata è incoerente."
  ],
  "El canje original ya estaba confirmado. No se realizó una segunda entrega.": [
    "The original redemption was already confirmed. No second delivery occurred.",
    "O resgate original já estava confirmado. Não houve segunda entrega.",
    "L’échange initial était déjà confirmé. Aucune seconde remise effectuée.",
    "Il riscatto originale era già confermato. Nessuna seconda consegna effettuata."
  ],
  "La solicitud original ya estaba cancelada.": [
    "The original request was already cancelled.",
    "A solicitação original já estava cancelada.",
    "La demande initiale était déjà annulée.",
    "La richiesta originale era già annullata."
  ],
  "El servidor devolvió un estado desconocido.": [
    "The server returned an unknown status.",
    "O servidor retornou um estado desconhecido.",
    "Le serveur a renvoyé un statut inconnu.",
    "Il server ha restituito uno stato sconosciuto."
  ],
  "El motor integral está deshabilitado.": [
    "The integrated engine is disabled.",
    "O motor integrado está desativado.",
    "Le moteur intégré est désactivé.",
    "Il motore integrato è disattivato."
  ],
  "Esta solicitud no permite reintentar el canje. Primero revisa su estado.": [
    "This request cannot be retried. Check its status first.",
    "Esta solicitação não permite repetir o resgate. Verifique primeiro o estado.",
    "Cette demande ne peut pas être relancée. Vérifiez d’abord son statut.",
    "Questa richiesta non consente un nuovo tentativo. Verifica prima lo stato."
  ],
  "¿Reintentar el canje utilizando exactamente el mismo identificador?": [
    "Retry redemption using exactly the same identifier?",
    "Repetir o resgate usando exatamente o mesmo identificador?",
    "Réessayer l’échange avec exactement le même identifiant ?",
    "Riprovare il riscatto con lo stesso identificativo?"
  ],
  "No existe una solicitud pendiente.": [
    "There is no pending request.",
    "Não existe solicitação pendente.",
    "Aucune demande en attente.",
    "Nessuna richiesta in sospeso."
  ],
  "¿Deseas cancelar esta solicitud de canje? Se conservará el registro de cancelación.": [
    "Cancel this redemption request? The cancellation record will be retained.",
    "Cancelar esta solicitação de resgate? O registro de cancelamento será preservado.",
    "Annuler cette demande d’échange ? Le registre d’annulation sera conservé.",
    "Annullare questa richiesta di riscatto? Il registro di annullamento sarà conservato."
  ],
  "No se pudo confirmar la cancelación. La solicitud original se conserva.": [
    "Could not confirm cancellation. The original request is retained.",
    "Não foi possível confirmar o cancelamento. A solicitação original foi preservada.",
    "Impossible de confirmer l’annulation. La demande initiale est conservée.",
    "Impossibile confermare l’annullamento. La richiesta originale è conservata."
  ],
  "El canje confirmado no coincide con la solicitud.": [
    "The confirmed redemption does not match the request.",
    "O resgate confirmado não corresponde à solicitação.",
    "L’échange confirmé ne correspond pas à la demande.",
    "Il riscatto confermato non corrisponde alla richiesta."
  ],
  "El canje ya estaba confirmado. No se realizó una reversión automática.": [
    "Redemption was already confirmed. No automatic reversal occurred.",
    "O resgate já estava confirmado. Não houve reversão automática.",
    "L’échange était déjà confirmé. Aucune annulation automatique effectuée.",
    "Il riscatto era già confermato. Nessuno storno automatico effettuato."
  ],
  "El servidor no confirmó la cancelación.": [
    "The server did not confirm cancellation.",
    "O servidor não confirmou o cancelamento.",
    "Le serveur n’a pas confirmé l’annulation.",
    "Il server non ha confermato l’annullamento."
  ],
  "Solicitud cancelada correctamente. El registro permanente se conserva.": [
    "Request successfully cancelled. The permanent record is retained.",
    "Solicitação cancelada com sucesso. O registro permanente foi preservado.",
    "Demande annulée avec succès. Le registre permanent est conservé.",
    "Richiesta annullata correttamente. Il registro permanente è conservato."
  ],
  "¿Confirmas la entrega de {nombre} mediante canje {canal}?": [
    "Confirm delivery of {nombre} by {canal} redemption?",
    "Confirma a entrega de {nombre} por resgate {canal}?",
    "Confirmer la remise de {nombre} par échange {canal} ?",
    "Confermi la consegna di {nombre} tramite riscatto {canal}?"
  ],
  "presencial": [
    "in-person",
    "presencial",
    "en personne",
    "di persona"
  ],
  "remoto": [
    "remote",
    "remoto",
    "à distance",
    "a distanza"
  ],
  "Estado del servidor: {estado}. La solicitud original se conserva.": [
    "Server status: {estado}. The original request is retained.",
    "Estado do servidor: {estado}. A solicitação original foi preservada.",
    "Statut du serveur : {estado}. La demande initiale est conservée.",
    "Stato del server: {estado}. La richiesta originale è conservata."
  ],
  "not_found": [
    "Not found",
    "Não encontrado",
    "Introuvable",
    "Non trovato"
  ],
  "expired": [
    "Expired",
    "Vencido",
    "Expiré",
    "Scaduto"
  ],
  "reversed": [
    "Reversed",
    "Revertido",
    "Annulé",
    "Stornato"
  ],
  "redeemed_by_other_request": [
    "Redeemed by another request",
    "Resgatado por outra solicitação",
    "Échangé par une autre demande",
    "Riscattato da un’altra richiesta"
  ]
};

function traducirCanje(texto: string, idioma: string) {
  const indice = ["EN", "PT", "FR", "IT"].indexOf(idioma);
  return indice < 0 ? texto : textosCanje[texto]?.[indice] ?? texto;
}

type Canal = "in_person" | "remote";

type Recompensa = {
  earned_reward_id: string;
  program_id: string;
  reward_name: string;
  cycle_number: number;
  earned_at: string;
  expires_at: string;
  redeemed_at: string | null;
  expired_at: string | null;
  reversed_at: string | null;
  status: "available" | "redeemed" | "expired" | "reversed";
  can_redeem: boolean;
  remaining_seconds: number;
  redemption_id: string | null;
  redemption_channel: Canal | null;
  redeemed_by: string | null;
};

type Solicitud = {
  p_business_id: string;
  p_earned_reward_id: string;
  p_expected_user_id: string;
  p_request_id: string;
  p_redemption_channel: Canal;
};

type Props = {
  negocioId: string;
  clienteId: string;
  usuarioId: string;
  motorActivo: boolean;
};

const uuidValido = (valor: unknown): valor is string =>
  typeof valor === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor
  );

const etiquetasEstado = {
  available: "Disponible",
  redeemed: "Canjeada",
  expired: "Vencida",
  reversed: "Revertida",
};

function formatoFecha(fecha: string | null, locale: string) {
  if (!fecha) return "—";

  return new Date(fecha).toLocaleString(locale);
}

function colorVencimiento(segundos: number) {
  if (segundos <= 7 * 86400) return "#DC2626";
  if (segundos <= 15 * 86400) return "#D97706";

  return "#16A34A";
}

function dividirTiempo(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));

  return [
    {
      valor: Math.floor(total / 86400),
      etiqueta: "Días",
    },
    {
      valor: Math.floor((total % 86400) / 3600),
      etiqueta: "Horas",
    },
    {
      valor: Math.floor((total % 3600) / 60),
      etiqueta: "Minutos",
    },
    {
      valor: total % 60,
      etiqueta: "Segundos",
    },
  ];
}

export default function FormularioCanjeIntegral({
  negocioId,
  clienteId,
  usuarioId,
  motorActivo,
}: Props) {
  const router = useRouter();
  const idioma = useIdiomaPanel();
  const t = (texto: string) => traducirCanje(texto, idioma);
  const locale = ({ ES: "es-CO", EN: "en-US", PT: "pt-BR", FR: "fr-FR", IT: "it-IT" } as const)[idioma] ?? "es-CO";
  const fechaLocal = (fecha: string | null) => formatoFecha(fecha, locale);

  const [supabase] = useState(() => createClient());

  const [recompensas, setRecompensas] =
    useState<Recompensa[]>([]);

  const [canales, setCanales] =
    useState<Record<string, Canal>>({});

  const [pendiente, setPendiente] =
    useState<Solicitud | null>(null);

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [preparado, setPreparado] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);

  const [tiempoServidor, setTiempoServidor] =
    useState(0);

  const referenciaTiempo = useRef({
    servidor: 0,
    monotono: 0,
  });

  const ejecutando = useRef(false);
  const sesionValida = useRef(true);

  const clave =
    `fidelizapro-canje-integral-` +
    `${negocioId}-${clienteId}`;

  const claveBloqueo = `${clave}-bloqueo`;

  function mostrarMensaje(
    texto: string,
    esError = false
  ) {
    setMensaje(texto);
    setError(esError);
  }

  function solicitudValida(
    valor: unknown
  ): valor is Solicitud {
    if (!valor || typeof valor !== "object") {
      return false;
    }

    const s = valor as Solicitud;

    return (
      s.p_business_id === negocioId &&
      s.p_expected_user_id === usuarioId &&
      uuidValido(s.p_earned_reward_id) &&
      uuidValido(s.p_request_id) &&
      (
        s.p_redemption_channel === "in_person" ||
        s.p_redemption_channel === "remote"
      )
    );
  }

  function leerPendiente(): Solicitud | null {
    const guardado = localStorage.getItem(clave);

    if (!guardado) return null;

    const datos: unknown = JSON.parse(guardado);

    if (!solicitudValida(datos)) {
      throw new Error(
        "Existe una solicitud de canje incompatible."
      );
    }

    return datos;
  }

  async function verificarSesion() {
    if (!sesionValida.current) {
      throw new Error("La sesión ha cambiado.");
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (
      authError ||
      !user ||
      user.id !== usuarioId ||
      !sesionValida.current
    ) {
      throw new Error(
        "No se pudo verificar la sesión actual."
      );
    }
  }

  async function cargarRecompensas() {
    await verificarSesion();

    const inicio = performance.now();

    const { data, error: rpcError } =
      await supabase.rpc(
        "consultar_recompensas_obtenidas_cliente",
        {
          p_business_id: negocioId,
          p_customer_id: clienteId,
          p_expected_user_id: usuarioId,
        }
      );

    if (
      rpcError ||
      !data ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      !Array.isArray(data.rewards)
    ) {
      throw new Error(
        "No se pudieron consultar las recompensas."
      );
    }

    const servidor = Date.parse(data.server_time);

    if (!Number.isFinite(servidor)) {
      throw new Error(
        "No se pudo verificar la hora del servidor."
      );
    }

    const ahora = performance.now();

    const tiempoEstimado =
      servidor + Math.max(0, ahora - inicio);

    await verificarSesion();

    referenciaTiempo.current = {
      servidor: tiempoEstimado,
      monotono: ahora,
    };

    setTiempoServidor(tiempoEstimado);

    setRecompensas(data.rewards as Recompensa[]);

    return data.rewards as Recompensa[];
  }

  useEffect(() => {
    let activo = true;

    sesionValida.current = true;

    setPreparado(false);
    setBloqueado(false);
    setCargando(true);
    setPendiente(null);
    setRecompensas([]);

    async function iniciar() {
      try {
        const solicitud = leerPendiente();

        if (!activo) return;

        setPendiente(solicitud);

        if (solicitud) {
          mostrarMensaje(
            "Existe un canje pendiente de confirmación."
          );
        }

        if (motorActivo || solicitud) {
          await cargarRecompensas();
        }
      } catch (e) {
        if (!activo) return;

        setBloqueado(true);

        mostrarMensaje(
          e instanceof Error
            ? e.message
            : "No se pudo preparar el formulario.",
          true
        );
      } finally {
        if (activo) {
          setPreparado(true);
          setCargando(false);
        }
      }
    }

    void iniciar();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (
          evento === "SIGNED_OUT" ||
          (
            evento === "SIGNED_IN" &&
            sesion?.user.id !== usuarioId
          )
        ) {
          sesionValida.current = false;

          setBloqueado(true);
          setRecompensas([]);

          mostrarMensaje(
            "La sesión ha cambiado. Actualiza la página.",
            true
          );
        }
      }
    );

    function sincronizar(evento: StorageEvent) {
      if (
        evento.key !== clave &&
        evento.key !== null
      ) {
        return;
      }

      try {
        setPendiente(leerPendiente());
      } catch {
        setBloqueado(true);

        mostrarMensaje(
          "Existe una solicitud incompatible en otra pestaña.",
          true
        );
      }
    }

    window.addEventListener(
      "storage",
      sincronizar
    );

    return () => {
      activo = false;

      subscription.unsubscribe();

      window.removeEventListener(
        "storage",
        sincronizar
      );
    };
  }, [clave, usuarioId, motorActivo, supabase]);

  useEffect(() => {
    const intervalo = window.setInterval(() => {
      const referencia = referenciaTiempo.current;

      if (referencia.servidor > 0) {
        setTiempoServidor(
          referencia.servidor +
          Math.max(
            0,
            performance.now() -
              referencia.monotono
          )
        );
      }
    }, 1000);

    return () => {
      window.clearInterval(intervalo);
    };
  }, []);

  function segundosRestantes(
    recompensa: Recompensa
  ) {
    if (
      recompensa.status !== "available" ||
      !tiempoServidor
    ) {
      return 0;
    }

    return Math.max(
      0,
      Math.floor(
        (
          Date.parse(recompensa.expires_at) -
          tiempoServidor
        ) / 1000
      )
    );
  }

  async function ejecutarConBloqueo(
    accion: () => Promise<void>
  ) {
    if (
      ejecutando.current ||
      bloqueado ||
      !preparado
    ) {
      return;
    }

    ejecutando.current = true;
    setOcupado(true);

    try {
      if (!navigator.locks) {
        throw new Error(
          "Utiliza un navegador compatible con el bloqueo seguro."
        );
      }

      await navigator.locks.request(
        claveBloqueo,
        async () => {
          await verificarSesion();
          await accion();
        }
      );
    } catch (e) {
      mostrarMensaje(
        e instanceof Error
          ? e.message
          : "No se pudo confirmar el canje.",
        true
      );
    } finally {
      ejecutando.current = false;
      setOcupado(false);
    }
  }

  
  function limpiarConfirmada(
    solicitud: Solicitud
  ) {
    if (!sesionValida.current) {
      throw new Error(
        "La sesión cambió durante el canje."
      );
    }

    const guardada = leerPendiente();

    if (
      !guardada ||
      guardada.p_request_id !==
        solicitud.p_request_id
    ) {
      throw new Error(
        "La solicitud guardada ha cambiado."
      );
    }

    localStorage.removeItem(clave);

    setPendiente(null);

    router.refresh();
  }


  function limpiarCancelada(
    solicitud: Solicitud
  ) {
    if (!sesionValida.current) {
      throw new Error(
        "La sesión cambió durante la cancelación."
      );
    }

    const guardada = leerPendiente();

    if (
      !guardada ||
      guardada.p_request_id !==
        solicitud.p_request_id
    ) {
      throw new Error(
        "La solicitud guardada ha cambiado."
      );
    }

    localStorage.removeItem(clave);

    setPendiente(null);

    router.refresh();
  }

  async function enviarSolicitud(
    solicitud: Solicitud
  ) {
    await verificarSesion();

    const { data, error: rpcError } =
      await supabase.rpc(
        "confirmar_canje_recompensa_obtenida_segura",
        solicitud
      );

    if (rpcError) {
      mostrarMensaje(
        "No se recibió una confirmación válida. " +
        "La solicitud original se conserva.",
        true
      );

      return;
    }

    if (
      !data ||
      data.status !== "redeemed" ||
      !uuidValido(data.redemption_id) ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      data.earned_reward_id !==
        solicitud.p_earned_reward_id ||
      data.request_id !==
        solicitud.p_request_id ||
      data.redeemed_by !== usuarioId ||
      data.redemption_channel !==
        solicitud.p_redemption_channel
    ) {
      throw new Error(
        "La confirmación de canje es inconsistente."
      );
    }

    await verificarSesion();

    limpiarConfirmada(solicitud);

    mostrarMensaje(
      "Recompensa entregada y canjeada correctamente."
    );

    try {
      await cargarRecompensas();
    } catch {
      setBloqueado(true);

      mostrarMensaje(
        "Canje confirmado. Actualiza la página " +
        "para consultar el historial."
      );
    }
  }

  async function confirmarCanje(
    recompensa: Recompensa
  ) {
    if (
      !motorActivo ||
      pendiente ||
      !recompensa.can_redeem ||
      segundosRestantes(recompensa) <= 0
    ) {
      return;
    }

    await ejecutarConBloqueo(async () => {
      const anterior = leerPendiente();

      if (anterior) {
        setPendiente(anterior);

        mostrarMensaje(
          "Debes resolver primero el canje anterior.",
          true
        );

        return;
      }

      const actuales =
        await cargarRecompensas();

      const actual = actuales.find(
        (r) =>
          r.earned_reward_id ===
          recompensa.earned_reward_id
      );

      if (
        !actual ||
        actual.status !== "available" ||
        !actual.can_redeem ||
        actual.remaining_seconds <= 0
      ) {
        throw new Error(
          "La recompensa ya no está disponible."
        );
      }

      const canal =
        canales[actual.earned_reward_id] ??
        "in_person";

      const confirmar = window.confirm(
        t("¿Confirmas la entrega de {nombre} mediante canje {canal}?").replace("{canal}", t(canal === "in_person" ? "presencial" : "remoto")).replace("{nombre}", () => `"${actual.reward_name}"`)
      );

      if (!confirmar) return;

      const solicitud: Solicitud = {
        p_business_id: negocioId,
        p_earned_reward_id:
          actual.earned_reward_id,
        p_expected_user_id: usuarioId,
        p_request_id: crypto.randomUUID(),
        p_redemption_channel: canal,
      };

      await verificarSesion();

      localStorage.setItem(
        clave,
        JSON.stringify(solicitud)
      );

      setPendiente(solicitud);

      await enviarSolicitud(solicitud);
    });
  }

 
  async function recuperarCanje(
    reintentar: boolean
  ) {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe un canje pendiente."
        );

        return;
      }

      setPendiente(solicitud);

      await verificarSesion();

      const { data, error: rpcError } =
        await supabase.rpc(
          "consultar_estado_canje_recompensa_obtenida",
          {
            p_business_id: negocioId,
            p_customer_id: clienteId,
            p_earned_reward_id:
              solicitud.p_earned_reward_id,
            p_expected_user_id: usuarioId,
            p_request_id: solicitud.p_request_id,
            p_redemption_channel:
              solicitud.p_redemption_channel,
          }
        );

      if (
        rpcError ||
        !data ||
        data.business_id !== negocioId ||
        data.customer_id !== clienteId ||
        data.earned_reward_id !==
          solicitud.p_earned_reward_id ||
        data.request_id !== solicitud.p_request_id
      ) {
        throw new Error(
          "No se pudo verificar el estado original. " +
          "La solicitud se conserva."
        );
      }

      await verificarSesion();

      if (data.status === "redeemed") {
        if (
          !uuidValido(data.redemption_id) ||
          data.redeemed_by !== usuarioId ||
          data.redemption_channel !==
            solicitud.p_redemption_channel
        ) {
          throw new Error(
            "La confirmación recuperada es inconsistente."
          );
        }

        limpiarConfirmada(solicitud);

        mostrarMensaje(
          "El canje original ya estaba confirmado. " +
          "No se realizó una segunda entrega."
        );

        await cargarRecompensas();

        return;
      }

      if (data.status === "cancelled") {
        limpiarCancelada(solicitud);

        mostrarMensaje(
          "La solicitud original ya estaba cancelada."
        );

        return;
      }

      if (
        data.status !== "not_found" &&
        data.status !== "expired" &&
        data.status !== "reversed" &&
        data.status !== "redeemed_by_other_request"
      ) {
        throw new Error(
          "El servidor devolvió un estado desconocido."
        );
      }

      if (!reintentar) {
        mostrarMensaje(
          `Estado del servidor: ${data.status}. ` +
          "La solicitud original se conserva."
        );

        return;
      }

      if (!motorActivo) {
        throw new Error(
          "El motor integral está deshabilitado."
        );
      }

      if (data.status !== "not_found") {
        throw new Error(
          "Esta solicitud no permite reintentar " +
          "el canje. Primero revisa su estado."
        );
      }

      if (
        !window.confirm(t("¿Reintentar el canje utilizando exactamente el mismo identificador?"))
      ) {
        return;
      }

      await enviarSolicitud(solicitud);
    });
  }


  async function cancelarCanje() {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe una solicitud pendiente."
        );

        return;
      }

      if (!motorActivo) {
        throw new Error(
          "El motor integral está deshabilitado."
        );
      }

      if (
        !window.confirm(t("¿Deseas cancelar esta solicitud de canje? Se conservará el registro de cancelación."))
      ) {
        return;
      }

      await verificarSesion();

      const { data, error: rpcError } =
        await supabase.rpc(
          "cancelar_solicitud_canje_recompensa_obtenida",
          {
            p_business_id: negocioId,
            p_customer_id: clienteId,
            p_earned_reward_id:
              solicitud.p_earned_reward_id,
            p_expected_user_id: usuarioId,
            p_request_id: solicitud.p_request_id,
            p_redemption_channel:
              solicitud.p_redemption_channel,
            p_reason:
              "Cancelación solicitada por el responsable del negocio.",
          }
        );

      if (
        rpcError ||
        !data ||
        data.business_id !== negocioId ||
        data.customer_id !== clienteId ||
        data.earned_reward_id !==
          solicitud.p_earned_reward_id ||
        data.request_id !== solicitud.p_request_id
      ) {
        throw new Error(
          "No se pudo confirmar la cancelación. " +
          "La solicitud original se conserva."
        );
      }

      await verificarSesion();

      if (data.status === "redeemed") {
        if (
          !uuidValido(data.redemption_id) ||
          data.redeemed_by !== usuarioId ||
          data.redemption_channel !==
            solicitud.p_redemption_channel
        ) {
          throw new Error(
            "El canje confirmado no coincide con la solicitud."
          );
        }

        limpiarConfirmada(solicitud);

        mostrarMensaje(
          "El canje ya estaba confirmado. " +
          "No se realizó una reversión automática."
        );

        await cargarRecompensas();

        return;
      }

      if (
        data.status !== "cancelled" &&
        data.status !== "already_cancelled"
      ) {
        throw new Error(
          "El servidor no confirmó la cancelación."
        );
      }

      limpiarCancelada(solicitud);

      mostrarMensaje(
        "Solicitud cancelada correctamente. " +
        "El registro permanente se conserva."
      );

      await cargarRecompensas();
    });
  }


  if (
    !motorActivo &&
    !pendiente &&
    !bloqueado
  ) {
    return null;
  }

  const controlesBloqueados =
    ocupado ||
    bloqueado ||
    !preparado ||
    Boolean(pendiente) ||
    !motorActivo;

  const estiloBoton = {
    padding: "12px",
    border: 0,
    borderRadius: "10px",
    background: "#14B8A6",
    color: "#111827",
    fontWeight: 700,
    cursor: "pointer",
  };

  const estiloTarjeta = {
    border: "1px solid var(--fp-border, #94a3b8)",
    borderRadius: "12px",
    padding: "16px",
    display: "grid",
    gap: "12px",
  };

  const disponibles = recompensas
    .filter(
      (r) =>
        r.status === "available" &&
        segundosRestantes(r) > 0
    )
    .sort(
      (a, b) =>
        Date.parse(a.expires_at) -
        Date.parse(b.expires_at)
    );

  const historial = recompensas
    .filter(
      (r) =>
        r.status !== "available" ||
        segundosRestantes(r) <= 0
    )
    .sort(
      (a, b) =>
        Date.parse(b.earned_at) -
        Date.parse(a.earned_at)
    );

  return (
    <section
      aria-busy={ocupado || cargando}
      style={{
        border: "1px solid var(--fp-border, #94a3b8)",
        borderRadius: "16px",
        padding: "20px",
        display: "grid",
        gap: "18px",
      }}
    >
      <header>
        <h2 style={{ margin: 0 }}>
          {t("Recompensas obtenidas")}
        </h2>

        <p style={{ opacity: 0.8 }}>
          {t("Consulta las recompensas ganadas y confirma su entrega al cliente.")}
        </p>
      </header>

      {pendiente && (
        <div
          style={{
            ...estiloTarjeta,
            borderColor: "#D97706",
          }}
        >
          <strong>
            {t("Canje pendiente de confirmación")}
          </strong>

          <small
            style={{
              overflowWrap: "anywhere",
            }}
          >
            {t("Identificador:")}  {
              pendiente.p_request_id
            }
          </small>

          <p>
            {t("No entregues nuevamente la recompensa sin confirmar el canje original.")}
          </p>

          <button
            type="button"
            style={estiloBoton}
            disabled={
              ocupado ||
              bloqueado ||
              !preparado
            }
            onClick={() =>
              recuperarCanje(false)
            }
          >
            {t("Consultar estado")}
          </button>

          
          <button
            type="button"
            style={estiloBoton}
            disabled={
              ocupado ||
              bloqueado ||
              !preparado ||
              !motorActivo
            }
            onClick={() =>
              recuperarCanje(true)
            }
          >
            {t("Reintentar mismo canje")}
          </button>

          <button
            type="button"
            style={{
              ...estiloBoton,
              background: "#DC2626",
              color: "#FFFFFF",
            }}
            disabled={
              ocupado ||
              bloqueado ||
              !preparado ||
              !motorActivo
            }
            
            onClick={() =>
              cancelarCanje()
            }
          >
            {t("Cancelar solicitud pendiente")}
          </button>
        </div>
      )}

      {cargando && (
        <p>{t("Cargando recompensas...")}</p>
      )}


      {!cargando &&
        !bloqueado &&
        disponibles.length === 0 && (
          <p>
            {t("No hay recompensas disponibles para reclamar.")}
          </p>
        )}

      {disponibles.map((recompensa) => {
        const segundos =
          segundosRestantes(recompensa);

        const color =
          colorVencimiento(segundos);

        return (
          <article
            key={recompensa.earned_reward_id}
            style={{
              ...estiloTarjeta,
              borderColor: color,
            }}
          >
            <strong
              style={{
                fontSize: "18px",
              }}
            >
              {recompensa.reward_name}
            </strong>

            <span style={{ color }}>
              {t("Disponible para reclamar")}
            </span>

            <small>
              {t("Obtenida:")}  {
                fechaLocal(
                  recompensa.earned_at
                )
              }
            </small>

            <small>
              {t("Fecha límite:")}  {
                fechaLocal(
                  recompensa.expires_at
                )
              }
            </small>

            <strong style={{ color }}>
              {t("Tiempo restante")}
            </strong>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(4, minmax(0, 1fr))",
                gap: "6px",
              }}
            >
              {dividirTiempo(segundos).map(
                (parte) => (
                  <div
                    key={t(parte.etiqueta)}
                    style={{
                      border:
                        `1px solid ${color}`,
                      borderRadius: "8px",
                      padding: "8px 2px",
                      textAlign: "center",
                      minWidth: 0,
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        fontSize: "20px",
                        color,
                        fontVariantNumeric:
                          "tabular-nums",
                      }}
                    >
                      {String(
                        parte.valor
                      ).padStart(2, "0")}
                    </strong>

                    <small
                      style={{
                        fontSize: "11px",
                      }}
                    >
                      {t(parte.etiqueta)}
                    </small>
                  </div>
                )
              )}
            </div>

            {segundos <= 3 * 86400 && (
              <p
                style={{
                  color: "#DC2626",
                  fontWeight: 600,
                }}
              >
                {t("La recompensa está próxima a vencer.")}
              </p>
            )}

            <label>
              {t("Modalidad de canje")}

              <select
                disabled={controlesBloqueados}
                value={
                  canales[
                    recompensa.earned_reward_id
                  ] ?? "in_person"
                }
                onChange={(event) =>
                  setCanales((actuales) => ({
                    ...actuales,
                    [recompensa.earned_reward_id]:
                      event.target.value as Canal,
                  }))
                }
                style={{
                  display: "block",
                  width: "100%",
                  padding: "12px",
                  marginTop: "8px",
                  border: "1px solid var(--fp-border, #94a3b8)",
                  borderRadius: "10px",
                  background: "var(--fp-field, transparent)",
                  color: "inherit",
                }}
              >
                <option value="in_person">
                  {t(t("Presencial"))}
                </option>

                <option value="remote">
                  {t(t("Remoto"))}
                </option>
              </select>
            </label>

            <button
              type="button"
              disabled={
                controlesBloqueados ||
                !recompensa.can_redeem ||
                segundos <= 0
              }
              onClick={() =>
                confirmarCanje(recompensa)
              }
              style={{
                ...estiloBoton,
                opacity:
                  controlesBloqueados ||
                  !recompensa.can_redeem
                    ? 0.5
                    : 1,
              }}
            >
              {ocupado
                ? t("Procesando...")
                : t("Confirmar entrega de recompensa")}
            </button>
          </article>
        );
      })}

      {historial.length > 0 && (
        <div
          style={{
            display: "grid",
            gap: "12px",
          }}
        >
          <h3>{t("Historial de recompensas")}</h3>

          {historial.map((recompensa) => {
            const estado =
              recompensa.status === "available"
                ? "expired"
                : recompensa.status;

            return (
              <article
                key={recompensa.earned_reward_id}
                style={estiloTarjeta}
              >
                <strong>
                  {recompensa.reward_name}
                </strong>

                <span>
                  {t("Estado:")}  {
                    t(etiquetasEstado[estado])
                  }
                </span>

                <small>
                  {t("Obtenida:")}  {
                    fechaLocal(
                      recompensa.earned_at
                    )
                  }
                </small>

                {estado === "redeemed" && (
                  <>
                    <small>
                      {t("Canjeada:")}  {
                        fechaLocal(
                          recompensa.redeemed_at
                        )
                      }
                    </small>

                    <small>
                      {t("Modalidad:")}  {
                        recompensa.redemption_channel ===
                        "remote"
                          ? t("Remoto")
                          : t("Presencial")
                      }
                    </small>
                  </>
                )}

                {estado === "expired" && (
                  <small>
                    {t("Vencimiento:")}  {
                      fechaLocal(
                        recompensa.expires_at
                      )
                    }
                  </small>
                )}

                {estado === "reversed" && (
                  <small>
                    {t("Revertida:")}  {
                      fechaLocal(
                        recompensa.reversed_at
                      )
                    }
                  </small>
                )}
              </article>
            );
          })}
        </div>
      )}

      {mensaje && (
        <p
          role={error ? "alert" : "status"}
          style={{
            color: error
              ? "#DC2626"
              : "#16A34A",
            fontWeight: 600,
            overflowWrap: "anywhere",
          }}
        >
          {mensaje.startsWith("Estado del servidor: ") && mensaje.endsWith(". La solicitud original se conserva.")
            ? t("Estado del servidor: {estado}. La solicitud original se conserva.").replace("{estado}", () => t(mensaje.slice("Estado del servidor: ".length, -". La solicitud original se conserva.".length)))
            : t(mensaje)}
        </p>
      )}
    </section>
  );
}
