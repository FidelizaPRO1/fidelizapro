"use client";
// FidelizaPRO | NEG-38.4.3.3.4.3.2.2

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import { consultarHistorialFicha, confirmarReversionFicha, consultarEstadoReversionFicha, cancelarReversionFicha } from "./AccionesCanjesHistorial";

import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";
import { obtenerLocale } from "@/app/panel/IdiomasPanel";

const textosReversion: Record<string, string[]> = {
  "Consulta las operaciones registradas del cliente.": [
    "View recorded customer transactions.",
    "Consulte as operações registradas do cliente.",
    "Consultez les opérations enregistrées du client.",
    "Consulta le operazioni registrate del cliente."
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
  "Servicio": [
    "Service",
    "Serviço",
    "Service",
    "Servizio"
  ],
  "Renovación mensual": [
    "Monthly renewal",
    "Renovação mensal",
    "Renouvellement mensuel",
    "Rinnovo mensile"
  ],
  "Programa individual": [
    "Single program",
    "Programa individual",
    "Programme individuel",
    "Programma singolo"
  ],
  "Múltiples programas": [
    "Multiple programs",
    "Múltiplos programas",
    "Plusieurs programmes",
    "Più programmi"
  ],
  "Saldo general y programas": [
    "General balance and programs",
    "Saldo geral e programas",
    "Solde général et programmes",
    "Saldo generale e programmi"
  ],
  "Solo saldo general": [
    "General balance only",
    "Apenas saldo geral",
    "Solde général uniquement",
    "Solo saldo generale"
  ],
  "Procesada": [
    "Processed",
    "Processada",
    "Traitée",
    "Elaborata"
  ],
  "Revertida": [
    "Reversed",
    "Revertida",
    "Annulée",
    "Stornata"
  ],
  "Incompleta": [
    "Incomplete",
    "Incompleta",
    "Incomplète",
    "Incompleta"
  ],
  "Historial de operaciones integrales": [
    "Integrated operation history",
    "Histórico de operações integradas",
    "Historique des opérations intégrées",
    "Cronologia delle operazioni integrate"
  ],
  "Consulta las operaciones registradas y solicita reversiones autorizadas sin eliminar el historial.": [
    "View recorded operations and request authorized reversals without deleting history.",
    "Consulte as operações registradas e solicite reversões autorizadas sem excluir o histórico.",
    "Consultez les opérations enregistrées et demandez des annulations autorisées sans supprimer l’historique.",
    "Consulta le operazioni registrate e richiedi storni autorizzati senza eliminare la cronologia."
  ],
  "Reversión pendiente de confirmación": [
    "Reversal awaiting confirmation",
    "Reversão pendente de confirmação",
    "Annulation en attente de confirmation",
    "Storno in attesa di conferma"
  ],
  "Identificador:": [
    "Identifier:",
    "Identificador:",
    "Identifiant :",
    "Identificativo:"
  ],
  "No registres otra reversión hasta resolver la solicitud original.": [
    "Do not submit another reversal until the original request is resolved.",
    "Não registre outra reversão até resolver a solicitação original.",
    "Ne demandez pas une autre annulation avant de résoudre la demande initiale.",
    "Non registrare un altro storno prima di risolvere la richiesta originale."
  ],
  "Consultar estado": [
    "Check status",
    "Consultar status",
    "Vérifier le statut",
    "Verifica stato"
  ],
  "Reintentar misma reversión": [
    "Retry same reversal",
    "Repetir a mesma reversão",
    "Réessayer la même annulation",
    "Riprova lo stesso storno"
  ],
  "Cancelar solicitud pendiente": [
    "Cancel pending request",
    "Cancelar solicitação pendente",
    "Annuler la demande en attente",
    "Annulla richiesta in sospeso"
  ],
  "Actualizar historial": [
    "Refresh history",
    "Atualizar histórico",
    "Actualiser l’historique",
    "Aggiorna cronologia"
  ],
  "Cargando operaciones...": [
    "Loading operations...",
    "Carregando operações...",
    "Chargement des opérations...",
    "Caricamento operazioni..."
  ],
  "No hay operaciones integrales registradas.": [
    "No integrated operations recorded.",
    "Nenhuma operação integrada registrada.",
    "Aucune opération intégrée enregistrée.",
    "Nessuna operazione integrata registrata."
  ],
  "Operaciones cargadas:": [
    "Operations loaded:",
    "Operações carregadas:",
    "Opérations chargées :",
    "Operazioni caricate:"
  ],
  "Hay más operaciones disponibles.": [
    "More operations are available.",
    "Há mais operações disponíveis.",
    "D’autres opérations sont disponibles.",
    "Sono disponibili altre operazioni."
  ],
  "Historial completo cargado.": [
    "Full history loaded.",
    "Histórico completo carregado.",
    "Historique complet chargé.",
    "Cronologia completa caricata."
  ],
  "Fecha:": [
    "Date:",
    "Data:",
    "Date :",
    "Data:"
  ],
  "Modalidad:": [
    "Mode:",
    "Modalidade:",
    "Mode :",
    "Modalità:"
  ],
  "Servicio:": [
    "Service:",
    "Serviço:",
    "Service :",
    "Servizio:"
  ],
  "Cantidad:": [
    "Quantity:",
    "Quantidade:",
    "Quantité :",
    "Quantità:"
  ],
  "Período mensual:": [
    "Monthly period:",
    "Período mensal:",
    "Période mensuelle :",
    "Periodo mensile:"
  ],
  "Saldo general": [
    "General balance",
    "Saldo geral",
    "Solde général",
    "Saldo generale"
  ],
  "Puntos registrados:": [
    "Points recorded:",
    "Pontos registrados:",
    "Points enregistrés :",
    "Punti registrati:"
  ],
  "Sin confirmar": [
    "Unconfirmed",
    "Não confirmado",
    "Non confirmé",
    "Non confermato"
  ],
  "Puntos revertidos:": [
    "Points reversed:",
    "Pontos revertidos:",
    "Points annulés :",
    "Punti stornati:"
  ],
  "Programas asociados": [
    "Associated programs",
    "Programas associados",
    "Programmes associés",
    "Programmi associati"
  ],
  "Versión:": [
    "Version:",
    "Versão:",
    "Version :",
    "Versione:"
  ],
  "Progreso registrado:": [
    "Progress recorded:",
    "Progresso registrado:",
    "Progression enregistrée :",
    "Progresso registrato:"
  ],
  "Progreso después del movimiento:": [
    "Progress after transaction:",
    "Progresso após o movimento:",
    "Progression après le mouvement :",
    "Progresso dopo il movimento:"
  ],
  "Cantidad revertida:": [
    "Quantity reversed:",
    "Quantidade revertida:",
    "Quantité annulée :",
    "Quantità stornata:"
  ],
  "Información de auditoría": [
    "Audit information",
    "Informações de auditoria",
    "Informations d’audit",
    "Informazioni di audit"
  ],
  "Operación:": [
    "Operation:",
    "Operação:",
    "Opération :",
    "Operazione:"
  ],
  "Solicitud:": [
    "Request:",
    "Solicitação:",
    "Demande :",
    "Richiesta:"
  ],
  "Responsable de la operación:": [
    "Operation owner:",
    "Responsável pela operação:",
    "Responsable de l’opération :",
    "Responsabile dell’operazione:"
  ],
  "Nombre no disponible": [
    "Name unavailable",
    "Nome indisponível",
    "Nom indisponible",
    "Nome non disponibile"
  ],
  "Identificador del responsable:": [
    "Responsible user ID:",
    "Identificador do responsável:",
    "Identifiant du responsable :",
    "ID del responsabile:"
  ],
  "Reversión:": [
    "Reversal:",
    "Reversão:",
    "Annulation :",
    "Storno:"
  ],
  "Responsable de reversión:": [
    "Reversal owner:",
    "Responsável pela reversão:",
    "Responsable de l’annulation :",
    "Responsabile dello storno:"
  ],
  "Identificador del responsable de reversión:": [
    "Reversal user ID:",
    "Identificador do responsável pela reversão:",
    "Identifiant du responsable de l’annulation :",
    "ID del responsabile dello storno:"
  ],
  "Operación revertida": [
    "Operation reversed",
    "Operação revertida",
    "Opération annulée",
    "Operazione stornata"
  ],
  "Motivo:": [
    "Reason:",
    "Motivo:",
    "Motif :",
    "Motivo:"
  ],
  "Fecha de reversión:": [
    "Reversal date:",
    "Data da reversão:",
    "Date d’annulation :",
    "Data dello storno:"
  ],
  "El registro original se conserva.": [
    "The original record is retained.",
    "O registro original é preservado.",
    "L’enregistrement initial est conservé.",
    "Il registro originale viene conservato."
  ],
  "Operación pendiente de revisión. No se permite solicitar su reversión.": [
    "Operation awaiting review. Reversal cannot be requested.",
    "Operação pendente de revisão. Não é permitido solicitar reversão.",
    "Opération en attente de vérification. Annulation non autorisée.",
    "Operazione in attesa di verifica. Storno non consentito."
  ],
  "Motivo obligatorio de reversión": [
    "Required reversal reason",
    "Motivo obrigatório da reversão",
    "Motif d’annulation obligatoire",
    "Motivo obbligatorio dello storno"
  ],
  "Escribe el motivo de la reversión...": [
    "Enter the reversal reason...",
    "Digite o motivo da reversão...",
    "Saisissez le motif d’annulation...",
    "Inserisci il motivo dello storno..."
  ],
  "caracteres": [
    "characters",
    "caracteres",
    "caractères",
    "caratteri"
  ],
  "Procesando...": [
    "Processing...",
    "Processando...",
    "Traitement...",
    "Elaborazione..."
  ],
  "Solicitar reversión completa": [
    "Request full reversal",
    "Solicitar reversão completa",
    "Demander une annulation complète",
    "Richiedi storno completo"
  ],
  "La reversión está sujeta a las validaciones de seguridad del servidor.": [
    "Reversal is subject to server security checks.",
    "A reversão está sujeita às verificações de segurança do servidor.",
    "L’annulation est soumise aux contrôles de sécurité du serveur.",
    "Lo storno è soggetto ai controlli di sicurezza del server."
  ],
  "Cargar más operaciones": [
    "Load more operations",
    "Carregar mais operações",
    "Charger plus d’opérations",
    "Carica altre operazioni"
  ],
  "No hay más operaciones anteriores.": [
    "No more previous operations.",
    "Não há mais operações anteriores.",
    "Aucune autre opération antérieure.",
    "Non ci sono altre operazioni precedenti."
  ],
  "Historial actualizado.": [
    "History refreshed.",
    "Histórico atualizado.",
    "Historique actualisé.",
    "Cronologia aggiornata."
  ],
  "Operaciones anteriores cargadas.": [
    "Previous operations loaded.",
    "Operações anteriores carregadas.",
    "Opérations antérieures chargées.",
    "Operazioni precedenti caricate."
  ],
  "¿Confirmas la solicitud de reversión de esta operación completa? El servidor verificará los puntos, programas y recompensas asociados.": [
    "Confirm full reversal of this operation? The server will verify associated points, programs and rewards.",
    "Confirma a reversão completa desta operação? O servidor verificará os pontos, programas e recompensas associados.",
    "Confirmer l’annulation complète de cette opération ? Le serveur vérifiera les points, programmes et récompenses associés.",
    "Confermi lo storno completo di questa operazione? Il server verificherà punti, programmi e premi associati."
  ],
  "¿Reintentar utilizando exactamente el mismo identificador?": [
    "Retry using exactly the same identifier?",
    "Repetir usando exatamente o mesmo identificador?",
    "Réessayer avec exactement le même identifiant ?",
    "Riprovare usando esattamente lo stesso identificativo?"
  ],
  "¿Cancelar esta solicitud de reversión? Si ya fue ejecutada, se recuperará su confirmación.": [
    "Cancel this reversal request? If already executed, its confirmation will be retrieved.",
    "Cancelar esta solicitação de reversão? Se já executada, sua confirmação será recuperada.",
    "Annuler cette demande ? Si elle a déjà été exécutée, sa confirmation sera récupérée.",
    "Annullare questa richiesta di storno? Se già eseguita, verrà recuperata la conferma."
  ]
};

type Programa = {
  program_id: string;
  program_name: string;
  program_version: number;
  movement_id: string;
  quantity_change: number;
  balance_after: number;
  quantity_reversed: number | null;
};


type Operacion = {
  operation_id: string;
  request_id: string;
  business_id: string;
  customer_id: string;
  operation_type: string;
  purchase_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  product_quantity: number | null;
  monthly_period: string | null;
  accumulation_mode: string;
  created_by: string;
  created_by_name: string | null;
  created_at: string;
  status: "processed" | "reversed" | "incomplete";
  general_points: number | null;
  general_points_reversed: number | null;
  reversal_id: string | null;
  reversal_reason: string | null;
  reversed_by: string | null;
  reversed_by_name: string | null;
  reversed_at: string | null;
  can_request_reversal: boolean;
  programs: Programa[];
};

type CursorHistorial = {
  created_at: string;
  operation_id: string;
};

type Solicitud = {
  p_business_id: string;
  p_operation_id: string;
  p_expected_user_id: string;
  p_request_id: string;
  p_reason: string;
};

type Props = {
  negocioId: string;
  clienteId: string;
  usuarioId: string;
  motorActivo: boolean;
  puedeRevertir: boolean;
};

const uuidValido = (valor: unknown): valor is string =>
  typeof valor === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor
  );

const tiposOperacion: Record<string, string> = {
  purchase: "Compra",
  visit: "Visita",
  service: "Servicio",
  monthly_renewal: "Renovación mensual",
};

const modosAcumulacion: Record<string, string> = {
  single: "Programa individual",
  multiple_programs: "Múltiples programas",
  general_and_programs: "Saldo general y programas",
  general_only: "Solo saldo general",
};

const estadosOperacion = {
  processed: "Procesada",
  reversed: "Revertida",
  incomplete: "Incompleta",
};

function formatoFecha(fecha: string | null, locale: string) {
  if (!fecha) return "—";

  return new Date(fecha).toLocaleString(locale);
}

function formatoMoneda(
  valor: number,
  moneda: string | null, locale: string
) {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: moneda || "COP",
    }).format(valor);
  } catch {
    return `${valor} ${moneda || ""}`;
  }
}

export default function FormularioReversionIntegral({
  negocioId,
  clienteId,
  usuarioId,
  motorActivo,
  puedeRevertir,
}: Props) {
  const router = useRouter();
  const idioma = useIdiomaPanel();
  const locale = obtenerLocale(idioma);
  const t = (texto: string) => {
    const indice = ["EN", "PT", "FR", "IT"].indexOf(idioma);
    return indice < 0 ? texto : textosReversion[texto]?.[indice] ?? texto;
  };

  const [supabase] = useState(() => createClient());

  const [operaciones, setOperaciones] =
    useState<Operacion[]>([]);

  const [motivos, setMotivos] =
    useState<Record<string, string>>({});

  const [pendiente, setPendiente] =
    useState<Solicitud | null>(null);

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [preparado, setPreparado] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  
  const [motorServidor, setMotorServidor] = useState(false);
  const [permisoReversionServidor,setPermisoReversionServidor]=useState(false);
  const puedeRevertirEfectivo=puedeRevertir&&permisoReversionServidor;

  const [cursorHistorial, setCursorHistorial] =
    useState<CursorHistorial | null>(null);

  const ejecutando = useRef(false);
  const sesionValida = useRef(true);

  const clave =
    `fidelizapro-reversion-integral-` +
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
      uuidValido(s.p_operation_id) &&
      uuidValido(s.p_request_id) &&
      typeof s.p_reason === "string" &&
      s.p_reason.trim().length >= 1 &&
      s.p_reason.trim().length <= 500
    );
  }

  function leerPendiente(): Solicitud | null {
    const guardado = localStorage.getItem(clave);

    if (!guardado) return null;

    const datos: unknown = JSON.parse(guardado);

    if (!solicitudValida(datos)) {
      throw new Error(
        "Existe una solicitud de reversión incompatible."
      );
    }

    return datos;
  }

  async function verificarSesion() {
    if (!sesionValida.current) {
      throw new Error(
        "La sesión o autorización no está disponible."
      );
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

  
  async function cargarHistorial(
    cursor: CursorHistorial | null = null
  ) {
    await verificarSesion();

    const { data, error: rpcError } =
      await consultarHistorialFicha(
        {
          p_business_id: negocioId,
          p_customer_id: clienteId,
          p_expected_user_id: usuarioId,
          p_before_created_at:
            cursor?.created_at ?? null,
          p_before_operation_id:
            cursor?.operation_id ?? null,
        }
      );

    if (
      rpcError ||
      !data ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      typeof data.can_manage_reversals !== "boolean" ||
      typeof data.loyalty_engine_enabled !== "boolean" ||
      typeof data.has_more !== "boolean" ||
      data.history_limit !== 20 ||
      !Array.isArray(data.operations) ||
      data.operations.length > 20
    ) {
      setPermisoReversionServidor(false);
      setMotorServidor(false);
      setOperaciones([]);
      setCursorHistorial(null);
      throw new Error(
        "No se pudo consultar el historial integral paginado."
      );
    }

    const registros = data.operations as Operacion[];

    if (
      registros.some(
        (o) =>
          !o ||
          o.business_id !== negocioId ||
          o.customer_id !== clienteId ||
          !uuidValido(o.operation_id) ||
          typeof o.created_at !== "string" ||
          !Number.isFinite(Date.parse(o.created_at)) ||
          !Array.isArray(o.programs) ||
          !["processed", "reversed", "incomplete"].includes(
            o.status
          )
      )
    ) {
      throw new Error(
        "El historial contiene registros inconsistentes."
      );
    }

    const identificadores = new Set(
      registros.map((o) => o.operation_id)
    );

    if (identificadores.size !== registros.length) {
      throw new Error(
        "La página contiene operaciones duplicadas."
      );
    }

    let siguienteCursor: CursorHistorial | null = null;

    if (data.has_more) {
      const ultimo =
        registros[registros.length - 1];

      if (
        registros.length !== 20 ||
        !ultimo ||
        !uuidValido(data.next_before_operation_id) ||
        typeof data.next_before_created_at !== "string" ||
        !Number.isFinite(
          Date.parse(data.next_before_created_at)
        ) ||
        data.next_before_operation_id !==
          ultimo.operation_id ||
        data.next_before_created_at !==
          ultimo.created_at
      ) {
        throw new Error(
          "El cursor del historial es inconsistente."
        );
      }

      siguienteCursor = {
        created_at: data.next_before_created_at,
        operation_id: data.next_before_operation_id,
      };

      if (
        cursor &&
        cursor.created_at === siguienteCursor.created_at &&
        cursor.operation_id === siguienteCursor.operation_id
      ) {
        throw new Error(
          "La paginación no avanzó correctamente."
        );
      }
    }

    if (
      cursor &&
      registros.some(
        (o) => o.operation_id === cursor.operation_id
      )
    ) {
      throw new Error(
        "El historial repitió la operación del cursor."
      );
    }

    await verificarSesion();

    setMotorServidor(
      data.loyalty_engine_enabled === true
    );
    setPermisoReversionServidor(data.can_manage_reversals===true);

    if (cursor) {
      setOperaciones((anteriores) => {
        const combinadas = new Map<string, Operacion>();

        for (const operacion of anteriores) {
          combinadas.set(
            operacion.operation_id,
            operacion
          );
        }

        for (const operacion of registros) {
          combinadas.set(
            operacion.operation_id,
            operacion
          );
        }

        return Array.from(combinadas.values());
      });
    } else {
      setOperaciones(registros);
    }

    setCursorHistorial(siguienteCursor);

    return registros;
  }

  useEffect(() => {
    let activo = true;

    sesionValida.current = true;

    setPreparado(false);
    setBloqueado(false);
    setCargando(true);
    setPendiente(null);
    setOperaciones([]);
    setCursorHistorial(null);
    setMotorServidor(false);
    setPermisoReversionServidor(false);

    async function iniciar() {

      try {
        const solicitud = puedeRevertir ? leerPendiente() : null;

        if (!activo) return;

        setPendiente(solicitud);

        if (solicitud) {
          mostrarMensaje(
            "Existe una reversión pendiente de confirmación."
          );
        }

        await cargarHistorial();
      } catch (e) {
        if (!activo) return;

        setBloqueado(true);

        mostrarMensaje(
          e instanceof Error
            ? e.message
            : "No se pudo preparar el historial.",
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
          setOperaciones([]);
          setMotorServidor(false);
          setPermisoReversionServidor(false);

          mostrarMensaje(
            "La sesión ha cambiado. Actualiza la página.",
            true
          );
        }
      }
    );

    function sincronizar(evento: StorageEvent) {
      if (!puedeRevertir) return;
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
  }, [
    clave,
    usuarioId,
    motorActivo,
    puedeRevertir,
    supabase,
  ]);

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
          : "No se pudo completar la solicitud.",
        true
      );
    } finally {
      ejecutando.current = false;
      setOcupado(false);
    }
  }

  function verificarRespuesta(
    data: any,
    solicitud: Solicitud
  ) {
    if (
      !data ||
      data.business_id !== negocioId ||
      data.customer_id !== clienteId ||
      data.operation_id !== solicitud.p_operation_id ||
      data.request_id !== solicitud.p_request_id
    ) {
      throw new Error(
        "La respuesta del servidor no coincide con la solicitud."
      );
    }
  }

  function verificarReversion(
    data: any,
    solicitud: Solicitud
  ) {
    verificarRespuesta(data, solicitud);

    if (
      data.status !== "reversed" ||
      !uuidValido(data.reversal_id) ||
      data.reversed_by !== usuarioId
    ) {
      throw new Error(
        "La confirmación de reversión es inconsistente."
      );
    }
  }

  function limpiarSolicitud(
    solicitud: Solicitud
  ) {
    if (!sesionValida.current) {
      throw new Error(
        "La sesión cambió durante la operación."
      );
    }

    const guardada = leerPendiente();

    if (
      !guardada ||
      guardada.p_request_id !== solicitud.p_request_id ||
      guardada.p_operation_id !== solicitud.p_operation_id ||
      guardada.p_reason !== solicitud.p_reason
    ) {
      throw new Error(
        "La solicitud guardada ha cambiado."
      );
    }

    localStorage.removeItem(clave);

    setPendiente(null);

    router.refresh();
  }

  async function actualizarDespuesDeConfirmar() {
    try {
      await cargarHistorial();
    } catch {
      setBloqueado(true);

      mostrarMensaje(
        "La solicitud quedó resuelta. Actualiza la página para consultar el historial."
      );
    }
  }

  async function enviarSolicitud(
    solicitud: Solicitud
  ) {
    if(!puedeRevertirEfectivo)return;
    await verificarSesion();

    if (!motorActivo || !motorServidor) {
      throw new Error(
        "El motor integral está deshabilitado."
      );
    }

    const { data, error: rpcError } =
      await confirmarReversionFicha({
          ...solicitud,
          p_customer_id: clienteId,
        });

    if (rpcError) {
      mostrarMensaje(
        "No se recibió una confirmación válida. " +
        "Consulta el estado de la solicitud original.",
        true
      );

      return;
    }

    verificarReversion(data, solicitud);

    await verificarSesion();

    limpiarSolicitud(solicitud);

    mostrarMensaje(
      "Operación revertida correctamente. " +
      "El historial original se conserva."
    );

    await actualizarDespuesDeConfirmar();
  }

  async function solicitarReversion(
    operacion: Operacion
  ) {
    if (
      !motorActivo ||
      !motorServidor ||
      !puedeRevertirEfectivo ||
      pendiente ||
      !operacion.can_request_reversal ||
      operacion.status !== "processed"
    ) {
      return;
    }

    await ejecutarConBloqueo(async () => {
      const anterior = leerPendiente();

      if (anterior) {
        setPendiente(anterior);

        mostrarMensaje(
          "Debes resolver primero la reversión anterior.",
          true
        );

        return;
      }

      const motivo =
        (motivos[operacion.operation_id] || "").trim();

      if (
        motivo.length < 1 ||
        motivo.length > 500
      ) {
        throw new Error(
          "Escribe un motivo válido de reversión."
        );
      }


      await verificarSesion();

      const actual = operaciones.find(
        (o) =>
          o.operation_id === operacion.operation_id
      );

      if (
        !actual ||
        actual.business_id !== negocioId ||
        actual.customer_id !== clienteId ||
        !uuidValido(actual.operation_id) ||
        actual.status !== "processed" ||
        !actual.can_request_reversal ||
        !motorActivo ||
        !motorServidor
      ) {
        throw new Error(
          "La operación no está disponible para solicitar una reversión."
        );
      }


      if (
        !window.confirm(t("¿Confirmas la solicitud de reversión de esta operación completa? El servidor verificará los puntos, programas y recompensas asociados."))
      ) {
        return;
      }

      const solicitud: Solicitud = {
        p_business_id: negocioId,
        p_operation_id: actual.operation_id,
        p_expected_user_id: usuarioId,
        p_request_id: crypto.randomUUID(),
        p_reason: motivo,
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

  async function recuperarReversion(
    reintentar: boolean
  ) {
    if(!puedeRevertirEfectivo)return;
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe una reversión pendiente."
        );

        return;
      }

      setPendiente(solicitud);

      const { data, error: rpcError } =
        await consultarEstadoReversionFicha(
        {
            ...solicitud,
            p_customer_id: clienteId,
          }
        );

      if (rpcError) {
        throw new Error(
          "No se pudo verificar el estado original. " +
          "La solicitud se conserva."
        );
      }

      verificarRespuesta(data, solicitud);

      await verificarSesion();

      if (data.status === "reversed") {
        verificarReversion(data, solicitud);

        limpiarSolicitud(solicitud);

        mostrarMensaje(
          "La reversión original ya estaba confirmada. " +
          "No se realizó una segunda reversión."
        );

        await actualizarDespuesDeConfirmar();

        return;
      }

      if (data.status === "cancelled") {
        limpiarSolicitud(solicitud);

        mostrarMensaje(
          "La solicitud original ya estaba cancelada."
        );

        await actualizarDespuesDeConfirmar();

        return;
      }

      if (
        data.status !== "not_found" &&
        data.status !== "reversed_by_other_request"
      ) {
        throw new Error(
          "El servidor devolvió un estado desconocido."
        );
      }

      if (
        data.status === "reversed_by_other_request"
      ) {
        mostrarMensaje(
          "La operación ya fue revertida mediante otra solicitud. " +
          "Cancela la solicitud pendiente para resolverla."
        );

        return;
      }

      if (!reintentar) {
        mostrarMensaje(
          "No existe una reversión confirmada para esta solicitud. " +
          "Puedes consultar nuevamente, reintentar o cancelar."
        );

        return;
      }

      if (!motorActivo || !motorServidor) {
        throw new Error(
          "El motor integral está deshabilitado."
        );
      }

      if (
        !window.confirm(t("¿Reintentar utilizando exactamente el mismo identificador?"))
      ) {
        return;
      }

      await enviarSolicitud(solicitud);
    });
  }

  async function cancelarReversion() {
    if(!puedeRevertirEfectivo)return;
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe una solicitud pendiente."
        );

        return;
      }

      if (
        !window.confirm(t("¿Cancelar esta solicitud de reversión? Si ya fue ejecutada, se recuperará su confirmación."))
      ) {
        return;
      }

      await verificarSesion();

      const { data, error: rpcError } =
        await cancelarReversionFicha(
        {
            ...solicitud,
            p_customer_id: clienteId,
          }
        );

      if (rpcError) {
        throw new Error(
          "No se pudo confirmar la cancelación. " +
          "La solicitud original se conserva."
        );
      }

      verificarRespuesta(data, solicitud);

      await verificarSesion();

      if (data.status === "reversed") {
        verificarReversion(data, solicitud);

        limpiarSolicitud(solicitud);

        mostrarMensaje(
          "La reversión ya estaba confirmada. " +
          "No se realizó otra modificación de saldo."
        );

        await actualizarDespuesDeConfirmar();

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

      limpiarSolicitud(solicitud);

      mostrarMensaje(
        "Solicitud cancelada correctamente. " +
        "El registro permanente se conserva."
      );

      await actualizarDespuesDeConfirmar();
    });
  }

  // Mantener la vista anterior del propietario cuando el motor esta inactivo
  // y no hay operaciones ni solicitudes. La lectura autorizada sigue disponible.
  if(!motorActivo&&puedeRevertir&&!pendiente&&!bloqueado&&operaciones.length===0)return null;

  const controlesBloqueados =
    !puedeRevertirEfectivo ||
    ocupado ||
    bloqueado ||
    !preparado ||
    Boolean(pendiente) ||
    !motorActivo ||
    !motorServidor;

  const estiloBoton = {
    padding: "12px",
    border: 0,
    borderRadius: "10px",
    background: "#14B8A6",
    color: "#111827",
    fontWeight: 700,
    cursor: "pointer",
  };

  const estiloPeligro = {
    ...estiloBoton,
    background: "#DC2626",
    color: "#FFFFFF",
  };

  const estiloTarjeta = {
    border: "1px solid var(--fp-border, #94a3b8)",
    borderRadius: "12px",
    padding: "16px",
    display: "grid",
    gap: "12px",
  };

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
          {t("Historial de operaciones integrales")}
        </h2>

        <p style={{ opacity: 0.8 }}>
          {t(puedeRevertirEfectivo ? "Consulta las operaciones registradas y solicita reversiones autorizadas sin eliminar el historial." : "Consulta las operaciones registradas del cliente.")}
        </p>
      </header>

      {puedeRevertirEfectivo && pendiente && (
        <div
          style={{
            ...estiloTarjeta,
            borderColor: "#D97706",
          }}
        >
          <strong>
            {t("Reversión pendiente de confirmación")}
          </strong>

          <small
            style={{ overflowWrap: "anywhere" }}
          >
            {t("Identificador:")}  {pendiente.p_request_id}
          </small>

          <p>
            {t("No registres otra reversión hasta resolver la solicitud original.")}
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
              recuperarReversion(false)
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
              !motorActivo ||
              !motorServidor
            }
            onClick={() =>
              recuperarReversion(true)
            }
          >
            {t("Reintentar misma reversión")}
          </button>

          <button
            type="button"
            style={estiloPeligro}
            disabled={
              ocupado ||
              bloqueado ||
              !preparado
            }
            onClick={cancelarReversion}
          >
            {t("Cancelar solicitud pendiente")}
          </button>
        </div>
      )}

      <button
        type="button"
        style={estiloBoton}
        disabled={
          ocupado ||
          cargando ||
          bloqueado ||
          !preparado
        }
        onClick={() =>
          ejecutarConBloqueo(async () => {
            await cargarHistorial();

            mostrarMensaje(
              "Historial actualizado."
            );
          })
        }
      >
        {t("Actualizar historial")}
      </button>

      {cargando && (
        <p>{t("Cargando operaciones...")}</p>
      )}

      {!cargando &&
        !bloqueado &&
        operaciones.length === 0 && (
          <p>
            {t("No hay operaciones integrales registradas.")}
          </p>
        )}

      
      {!cargando &&
        !bloqueado &&
        operaciones.length > 0 && (
          <p
            style={{
              opacity: 0.8,
              fontSize: "14px",
            }}
          >
            {t("Operaciones cargadas:")}  {operaciones.length}.
            {" "}
            {cursorHistorial
              ? t("Hay más operaciones disponibles.")
              : t("Historial completo cargado.")}
          </p>
        )}


      {operaciones.map((operacion) => {
        const revertida =
          operacion.status === "reversed";

        const motivo =
          motivos[operacion.operation_id] || "";

        const colorEstado =
          revertida
            ? "#64748B"
            : operacion.status === "processed"
              ? "#16A34A"
              : "#D97706";

        return (
          <article
            key={operacion.operation_id}
            style={estiloTarjeta}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <strong style={{ fontSize: "18px" }}>
                {
                  t(tiposOperacion[operacion.operation_type] ||
                  operacion.operation_type)
                }
              </strong>

              <strong style={{ color: colorEstado }}>
                {t(estadosOperacion[operacion.status])}
              </strong>
            </div>

            <small>
              {t("Fecha:")}  {formatoFecha(operacion.created_at, locale)}
            </small>

            <small>
              {t("Modalidad:")}  {
                t(modosAcumulacion[operacion.accumulation_mode] ||
                operacion.accumulation_mode)
              }
            </small>

            {operacion.purchase_amount !== null && (
              <strong>
                {
                  formatoMoneda(
                    operacion.purchase_amount,
                    operacion.currency_code, locale
                  )
                }
              </strong>
            )}

            {operacion.service_name && (
              <span>
                {t("Servicio:")}  {operacion.service_name}
              </span>
            )}

            {operacion.product_quantity !== null && (
              <span>
                {t("Cantidad:")}  {operacion.product_quantity}
              </span>
            )}

            {operacion.monthly_period && (
              <span>
                {t("Período mensual:")}  {operacion.monthly_period}
              </span>
            )}

            <div
              style={{
                borderTop: "1px solid var(--fp-border, #94a3b8)",
                paddingTop: "12px",
                display: "grid",
                gap: "8px",
              }}
            >
              <strong>{t("Saldo general")}</strong>

              <span>
                {t("Puntos registrados:")}  {
                  operacion.general_points ?? t("Sin confirmar")
                }
              </span>

              {revertida && (
                <span>
                  {t("Puntos revertidos:")}  {
                    operacion.general_points_reversed ?? t("Sin confirmar")
                  }
                </span>
              )}
            </div>

            {operacion.programs.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gap: "8px",
                }}
              >
                <strong>{t("Programas asociados")}</strong>

                {operacion.programs.map((programa) => (
                  <div
                    key={programa.movement_id}
                    style={{
                      ...estiloTarjeta,
                      padding: "12px",
                    }}
                  >
                    <strong>
                      {programa.program_name}
                    </strong>

                    <small>
                      {t("Versión:")}  {programa.program_version}
                    </small>

                    <span>
                      Progreso registrado: +{
                        programa.quantity_change
                      }
                    </span>

                    <span>
                      {t("Progreso después del movimiento:")}  {
                        programa.balance_after
                      }
                    </span>

                    {revertida && (
                      <span>
                        {t("Cantidad revertida:")}  {
                          programa.quantity_reversed ?? t("Sin confirmar")
                        }
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <details>
              <summary
                style={{ cursor: "pointer" }}
              >
                {t("Información de auditoría")}
              </summary>

              <div
                style={{
                  display: "grid",
                  gap: "8px",
                  paddingTop: "10px",
                  overflowWrap: "anywhere",
                }}
              >
                <small>
                  {t("Operación:")}  {operacion.operation_id}
                </small>

                <small>
                  {t("Solicitud:")}  {operacion.request_id}
                </small>

                
                <small>
                  {t("Responsable de la operación:")} {" "}
                  <strong>
                    {operacion.created_by_name ||
                      t("Nombre no disponible")}
                  </strong>
                </small>

                <small>
                  {t("Identificador del responsable:")}  {
                    operacion.created_by
                  }
                </small>

                {revertida && (
                  <>
                    <small>
                      {t("Reversión:")}  {operacion.reversal_id}
                    </small>

                    <small>
                      {t("Responsable de reversión:")} {" "}
                      <strong>
                        {operacion.reversed_by_name ||
                          t("Nombre no disponible")}
                      </strong>
                    </small>

                    <small>
                      {t("Identificador del responsable de reversión:")}  {
                        operacion.reversed_by
                      }
                    </small>
                  </>
                )}

              </div>
            </details>

            {revertida && (
              <div
                style={{
                  borderTop: "1px solid var(--fp-border, #94a3b8)",
                  paddingTop: "12px",
                  display: "grid",
                  gap: "8px",
                }}
              >
                <strong>{t("Operación revertida")}</strong>

                <span>
                  {t("Motivo:")}  {operacion.reversal_reason}
                </span>

                <small>
                  {t("Fecha de reversión:")}  {
                    formatoFecha(operacion.reversed_at, locale)
                  }
                </small>

                <small>
                  {t("El registro original se conserva.")}
                </small>
              </div>
            )}

            {operacion.status === "incomplete" && (
              <p style={{ color: "#D97706" }}>
                {t("Operación pendiente de revisión. No se permite solicitar su reversión.")}
              </p>
            )}

            {puedeRevertirEfectivo &&
              operacion.status === "processed" &&
              operacion.can_request_reversal &&
              motorActivo &&
              motorServidor && (
                <div
                  style={{
                    display: "grid",
                    gap: "10px",
                    borderTop: "1px solid var(--fp-border, #94a3b8)",
                    paddingTop: "12px",
                  }}
                >
                  <label>
                    {t("Motivo obligatorio de reversión")}

                    <textarea
                      value={motivo}
                      maxLength={500}
                      rows={3}
                      disabled={controlesBloqueados}
                      placeholder={t("Escribe el motivo de la reversión...")}
                      onChange={(event) =>
                        setMotivos((actuales) => ({
                          ...actuales,
                          [operacion.operation_id]:
                            event.target.value,
                        }))
                      }
                      style={{
                        display: "block",
                        width: "100%",
                        boxSizing: "border-box",
                        marginTop: "8px",
                        padding: "12px",
                        border: "1px solid var(--fp-border, #94a3b8)",
                        borderRadius: "10px",
                        background: "var(--fp-field, transparent)",
                        color: "inherit",
                        resize: "vertical",
                      }}
                    />
                  </label>

                  <small>
                    {motivo.length}/500 {t("caracteres")}
                  </small>

                  <button
                    type="button"
                    style={{
                      ...estiloPeligro,
                      opacity:
                        controlesBloqueados ||
                        !motivo.trim()
                          ? 0.5
                          : 1,
                    }}
                    disabled={
                      controlesBloqueados ||
                      !motivo.trim()
                    }
                    onClick={() =>
                      solicitarReversion(operacion)
                    }
                  >
                    {
                      ocupado
                        ? t("Procesando...")
                        : t("Solicitar reversión completa")
                    }
                  </button>

                  <small>
                    {t("La reversión está sujeta a las validaciones de seguridad del servidor.")}
                  </small>
                </div>
              )}
          
          </article>
        );
      })}

      {cursorHistorial && (
        <button
          type="button"
          style={{
            ...estiloBoton,
            opacity:
              ocupado || cargando || bloqueado
                ? 0.5
                : 1,
          }}
          disabled={
            ocupado ||
            cargando ||
            bloqueado ||
            !preparado
          }
          onClick={() =>
            ejecutarConBloqueo(async () => {
              await cargarHistorial(cursorHistorial);

              mostrarMensaje(
                "Operaciones anteriores cargadas."
              );
            })
          }
        >
          {ocupado
            ? t("Cargando operaciones...")
            : t("Cargar más operaciones")}
        </button>
      )}

      {!cursorHistorial &&
        !cargando &&
        !bloqueado &&
        operaciones.length > 0 && (
          <p
            style={{
              opacity: 0.7,
              textAlign: "center",
              fontSize: "13px",
            }}
          >
            {t("No hay más operaciones anteriores.")}
          </p>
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
          {t(mensaje)}
        </p>
      )}
    </section>
  );
}
