"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";

const textosOperacion: Record<string, string[]> = {
  "Monto de compra": [
    "Purchase amount",
    "Valor da compra",
    "Montant de l’achat",
    "Importo dell’acquisto"
  ],
  "Servicio elegible": [
    "Eligible service",
    "Serviço elegível",
    "Service admissible",
    "Servizio idoneo"
  ],
  "Compra confirmada": [
    "Confirmed purchase",
    "Compra confirmada",
    "Achat confirmé",
    "Acquisto confermato"
  ],
  "Visita confirmada": [
    "Confirmed visit",
    "Visita confirmada",
    "Visite confirmée",
    "Visita confermata"
  ],
  "Mensualidades": [
    "Monthly payments",
    "Mensalidades",
    "Mensualités",
    "Mensilità"
  ],
  "Cantidad de productos": [
    "Product quantity",
    "Quantidade de produtos",
    "Quantité de produits",
    "Quantità di prodotti"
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
  "Pago de mensualidad": [
    "Monthly payment",
    "Pagamento mensal",
    "Paiement mensuel",
    "Pagamento mensile"
  ],
  "Registrar operación": [
    "Register transaction",
    "Registrar operação",
    "Enregistrer une opération",
    "Registrare operazione"
  ],
  "Registra la actividad del cliente y acumula puntos según la regla de saldo general.": [
    "Record customer activity and earn points under the general balance rule.",
    "Registre a atividade do cliente e acumule pontos conforme a regra de saldo geral.",
    "Enregistrez l’activité du client et cumulez des points selon la règle du solde général.",
    "Registra l’attività del cliente e accumula punti secondo la regola del saldo generale."
  ],
  "Registra la actividad del cliente y selecciona los programas aplicables.": [
    "Record customer activity and select applicable programs.",
    "Registre a atividade do cliente e selecione os programas aplicáveis.",
    "Enregistrez l’activité du client et sélectionnez les programmes applicables.",
    "Registra l’attività del cliente e seleziona i programmi applicabili."
  ],
  "Operación pendiente de confirmación": [
    "Transaction awaiting confirmation",
    "Operação pendente de confirmação",
    "Opération en attente de confirmation",
    "Operazione in attesa di conferma"
  ],
  "Tipo:": [
    "Type:",
    "Tipo:",
    "Type :",
    "Tipo:"
  ],
  "Identificador:": [
    "Identifier:",
    "Identificador:",
    "Identifiant :",
    "Identificativo:"
  ],
  "No registres nuevamente esta compra. Recupera primero la solicitud original.": [
    "Do not register this purchase again. Recover the original request first.",
    "Não registre esta compra novamente. Recupere primeiro a solicitação original.",
    "Ne réenregistrez pas cet achat. Récupérez d’abord la demande initiale.",
    "Non registrare nuovamente questo acquisto. Recupera prima la richiesta originale."
  ],
  "Consultar estado": [
    "Check status",
    "Consultar status",
    "Consulter le statut",
    "Verificare lo stato"
  ],
  "Reintentar misma operación": [
    "Retry same transaction",
    "Tentar novamente a mesma operação",
    "Réessayer la même opération",
    "Riprovare la stessa operazione"
  ],
  "Cancelar solicitud pendiente": [
    "Cancel pending request",
    "Cancelar solicitação pendente",
    "Annuler la demande en attente",
    "Annullare la richiesta in sospeso"
  ],
  "Tipo de operación": [
    "Transaction type",
    "Tipo de operação",
    "Type d’opération",
    "Tipo di operazione"
  ],
  "Ingresa el monto": [
    "Enter amount",
    "Informe o valor",
    "Saisissez le montant",
    "Inserisci l’importo"
  ],
  "Cantidad de productos o unidades": [
    "Number of products or units",
    "Quantidade de produtos ou unidades",
    "Nombre de produits ou unités",
    "Numero di prodotti o unità"
  ],
  "Si corresponde": [
    "If applicable",
    "Se aplicável",
    "Le cas échéant",
    "Se applicabile"
  ],
  "Servicio realizado": [
    "Service performed",
    "Serviço realizado",
    "Service effectué",
    "Servizio effettuato"
  ],
  "Nombre del servicio": [
    "Service name",
    "Nome do serviço",
    "Nom du service",
    "Nome del servizio"
  ],
  "Mensualidad del periodo actual": [
    "Current period monthly payment",
    "Mensalidade do período atual",
    "Mensualité de la période actuelle",
    "Mensilità del periodo corrente"
  ],
  "El periodo se determinará según la hora del servidor y la zona horaria del negocio.": [
    "The period is determined by server time and the business time zone.",
    "O período será determinado pela hora do servidor e pelo fuso horário do negócio.",
    "La période sera déterminée selon l’heure du serveur et le fuseau horaire du commerce.",
    "Il periodo sarà determinato dall’ora del server e dal fuso orario dell’attività."
  ],
  "Debes configurar la zona horaria del negocio.": [
    "Configure the business time zone.",
    "Configure o fuso horário do negócio.",
    "Configurez le fuseau horaire du commerce.",
    "Configura il fuso orario dell’attività."
  ],
  "Programas aplicables": [
    "Applicable programs",
    "Programas aplicáveis",
    "Programmes applicables",
    "Programmi applicabili"
  ],
  "La elegibilidad definitiva será comprobada por el servidor.": [
    "Final eligibility will be verified by the server.",
    "A elegibilidade definitiva será verificada pelo servidor.",
    "L’admissibilité définitive sera vérifiée par le serveur.",
    "L’idoneità definitiva sarà verificata dal server."
  ],
  "No hay programas aplicables con los datos ingresados.": [
    "No programs apply to the entered data.",
    "Não há programas aplicáveis aos dados informados.",
    "Aucun programme ne correspond aux données saisies.",
    "Nessun programma è applicabile ai dati inseriti."
  ],
  "Meta:": [
    "Target:",
    "Meta:",
    "Objectif :",
    "Obiettivo:"
  ],
  "Recompensa:": [
    "Reward:",
    "Recompensa:",
    "Récompense :",
    "Premio:"
  ],
  "Solo saldo general": [
    "General balance only",
    "Apenas saldo geral",
    "Solde général uniquement",
    "Solo saldo generale"
  ],
  "Saldo general y programas": [
    "General balance and programs",
    "Saldo geral e programas",
    "Solde général et programmes",
    "Saldo generale e programmi"
  ],
  "Regla de saldo general pendiente de configurar.": [
    "General balance rule not yet configured.",
    "Regra de saldo geral ainda não configurada.",
    "Règle du solde général à configurer.",
    "Regola del saldo generale da configurare."
  ],
  "La operación todavía no cumple la regla de saldo general.": [
    "The transaction does not yet meet the general balance rule.",
    "A operação ainda não atende à regra de saldo geral.",
    "L’opération ne respecte pas encore la règle du solde général.",
    "L’operazione non soddisfa ancora la regola del saldo generale."
  ],
  "No necesitas seleccionar programas.": [
    "You do not need to select programs.",
    "Não é necessário selecionar programas.",
    "Vous n’avez pas besoin de sélectionner de programmes.",
    "Non devi selezionare programmi."
  ],
  "La confirmación definitiva será realizada por el servidor.": [
    "Final confirmation will be performed by the server.",
    "A confirmação definitiva será realizada pelo servidor.",
    "La confirmation définitive sera effectuée par le serveur.",
    "La conferma definitiva sarà effettuata dal server."
  ],
  "Procesando...": [
    "Processing...",
    "Processando...",
    "Traitement...",
    "Elaborazione..."
  ],
  "Puedes registrar esta compra sin seleccionar programas de fidelización. Los beneficios por referido se validan por separado.": [
    "You can record this purchase without selecting loyalty programs. Referral benefits are checked separately.",
    "Você pode registrar esta compra sem selecionar programas de fidelidade. Os benefícios por indicação são validados separadamente.",
    "Vous pouvez enregistrer cet achat sans sélectionner de programme de fidélité. Les avantages de parrainage sont vérifiés séparément.",
    "Puoi registrare questo acquisto senza selezionare programmi fedeltà. I vantaggi per le segnalazioni vengono verificati separatamente."
  ],
  "¿Confirmar el registro de la compra? Los puntos y beneficios por referido se validarán según sus reglas.": [
    "Confirm this purchase? Points and referral benefits will be checked against their respective rules.",
    "Confirmar o registro da compra? Os pontos e benefícios por indicação serão validados conforme suas regras.",
    "Confirmer cet achat ? Les points et avantages de parrainage seront vérifiés selon leurs règles respectives.",
    "Confermare la registrazione dell’acquisto? I punti e i vantaggi per le segnalazioni saranno verificati secondo le rispettive regole."
  ],
  "Compra registrada correctamente. Puntos generales: 0. Programas de fidelización procesados: 0.": [
    "Purchase recorded successfully. General points: 0. Loyalty programs processed: 0.",
    "Compra registrada com sucesso. Pontos gerais: 0. Programas de fidelidade processados: 0.",
    "Achat enregistré avec succès. Points généraux : 0. Programmes de fidélité traités : 0.",
    "Acquisto registrato correttamente. Punti generali: 0. Programmi fedeltà elaborati: 0."
  ],
  "Confirmar operación": [
    "Confirm transaction",
    "Confirmar operação",
    "Confirmer l’opération",
    "Confermare operazione"
  ],
  "puntos generales previstos.": [
    "expected general points.",
    "pontos gerais previstos.",
    "points généraux prévus.",
    "punti generali previsti."
  ],
  "¿Reintentar la misma operación pendiente?": [
    "Retry the same pending transaction?",
    "Tentar novamente a mesma operação pendente?",
    "Réessayer la même opération en attente ?",
    "Riprovare la stessa operazione in sospeso?"
  ],
  "¿Deseas cancelar esta solicitud pendiente? Si la operación ya fue procesada, se recuperará su resultado original.": [
    "Cancel this pending request? If already processed, its original result will be recovered.",
    "Cancelar esta solicitação pendente? Se já processada, o resultado original será recuperado.",
    "Annuler cette demande en attente ? Si elle a déjà été traitée, son résultat initial sera récupéré.",
    "Annullare questa richiesta in sospeso? Se già elaborata, verrà recuperato il risultato originale."
  ]
};
function traducirOperacion(texto: string, idioma: string): string {
  const indice = ["EN", "PT", "FR", "IT"].indexOf(idioma);
  return textosOperacion[texto]?.[indice] ?? texto;
}

type TipoOperacion =
  | "purchase"
  | "visit"
  | "service"
  | "monthly_renewal";

type Programa = {
  program_id: string;
  name: string;
  description: string | null;
  target_quantity: number;
  reward_name: string;
  rule_type: string;
  minimum_amount: number | null;
  maximum_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  required_months: number | null;
  grace_months: number;
  expires_at: string | null;
};

type Configuracion = {
  business_id: string;
  customer_id: string;
  loyalty_engine_enabled: boolean;
  currency_code: string;
  time_zone: string | null;
  accumulation_mode: string;
  server_time: string;
  programs: Programa[];
  general_points_rule: {
    rule_type: string;
    points_per_operation: number;
    minimum_amount: number | null;
    maximum_amount: number | null;
    currency_code: string | null;
    service_name: string | null;
  } | null;

};

type Solicitud = {
  p_business_id: string;
  p_customer_id: string;
  p_expected_user_id: string;
  p_request_id: string;
  p_operation_type: TipoOperacion;
  p_purchase_amount: number | null;
  p_currency_code: string | null;
  p_service_name: string | null;
  p_product_quantity: number | null;
  p_monthly_period: string | null;
  p_program_ids: string[];
};

type Props = {
  configuracion: Configuracion;
  usuarioId: string;
};

const etiquetasReglas: Record<string, string> = {
  purchase_amount: "Monto de compra",
  eligible_service: "Servicio elegible",
  confirmed_purchase: "Compra confirmada",
  confirmed_visit: "Visita confirmada",
  consecutive_months: "Mensualidades",
  product_quantity: "Cantidad de productos",
};

const etiquetasOperacion: Record<TipoOperacion, string> = {
  purchase: "Compra",
  visit: "Visita",
  service: "Servicio",
  monthly_renewal: "Pago de mensualidad",
};

const uuidValido = (valor: unknown): valor is string =>
  typeof valor === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor);

function periodoMensual(
  zona: string,
  fecha: Date
): string {
  const partes = new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone: zona,
      year: "numeric",
      month: "2-digit",
    }
  ).formatToParts(fecha);

  const anio = partes.find(
    (parte) => parte.type === "year"
  )?.value;

  const mes = partes.find(
    (parte) => parte.type === "month"
  )?.value;

  if (!anio || !mes) {
    throw new Error(
      "No se pudo determinar el periodo mensual."
    );
  }

  return `${anio}-${mes}-01`;
}

export default function FormularioOperacionIntegral({
  configuracion,
  usuarioId,
}: Props) {
  const router = useRouter();
  const idioma = useIdiomaPanel();
  const t = (texto: string) => traducirOperacion(texto, idioma);

  const [supabase] = useState(() => createClient());

  const [tipo, setTipo] =
    useState<TipoOperacion>("purchase");

  const [monto, setMonto] = useState("");
  const [servicio, setServicio] = useState("");
  const [cantidad, setCantidad] = useState("");

  const [seleccionados, setSeleccionados] =
    useState<string[]>([]);

  const [pendiente, setPendiente] =
    useState<Solicitud | null>(null);

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [preparado, setPreparado] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);

  const ejecutando = useRef(false);
  const sesionValida = useRef(true);

  const clave =
    `fidelizapro-operacion-integral-` +
    `${configuracion.business_id}-` +
    `${configuracion.customer_id}`;

  const claveBloqueo = `${clave}-bloqueo`;

  
  const modoUnico =
    configuracion.accumulation_mode === "single";

  const modoSoloGeneral =
    configuracion.accumulation_mode ===
    "general_only";

  const modoGeneral =
    modoSoloGeneral ||
    configuracion.accumulation_mode ===
      "general_and_programs";


  function solicitudValida(
    valor: unknown
  ): valor is Solicitud {
    if (!valor || typeof valor !== "object") {
      return false;
    }

    const s = valor as Solicitud;

    return (
      uuidValido(s.p_request_id) &&
      uuidValido(s.p_expected_user_id) &&
      s.p_business_id === configuracion.business_id &&
      s.p_customer_id === configuracion.customer_id &&
      s.p_expected_user_id === usuarioId &&
      Object.prototype.hasOwnProperty.call(
        etiquetasOperacion,
        s.p_operation_type
      ) &&
     
      Array.isArray(s.p_program_ids) &&
      s.p_program_ids.every(uuidValido) &&
      new Set(s.p_program_ids).size ===
        s.p_program_ids.length &&

      (
        s.p_purchase_amount === null ||
        (
          Number.isFinite(s.p_purchase_amount) &&
          s.p_purchase_amount >= 0
        )
      ) &&
      (
        s.p_currency_code === null ||
        /^[A-Z]{3}$/.test(s.p_currency_code)
      ) &&
      (
        s.p_service_name === null ||
        (
          typeof s.p_service_name === "string" &&
          s.p_service_name.trim().length > 0 &&
          s.p_service_name.length <= 120
        )
      ) &&
      (
        s.p_product_quantity === null ||
        (
          Number.isSafeInteger(s.p_product_quantity) &&
          s.p_product_quantity > 0 &&
          s.p_product_quantity <= 2147483647
        )
      ) &&
      (
        s.p_monthly_period === null ||
        (
          typeof s.p_monthly_period === "string" &&
          /^\d{4}-(0[1-9]|1[0-2])-01$/.test(
            s.p_monthly_period
          )
        )
      )
    );
  }

  function leerPendiente(): Solicitud | null {
    const guardado = localStorage.getItem(clave);

    if (!guardado) {
      return null;
    }

    const datos: unknown = JSON.parse(guardado);

    if (!solicitudValida(datos)) {
      throw new Error(
        "Existe una solicitud pendiente incompatible. " +
        "No se iniciará otra operación."
      );
    }

    return datos;
  }

  function mostrarMensaje(
    texto: string,
    esError = false
  ) {
    setMensaje(texto);
    setError(esError);
  }

  useEffect(() => {
    sesionValida.current = true;
    setPreparado(false);
    setBloqueado(false);
    setPendiente(null);

    try {
      const solicitud = leerPendiente();

      if (solicitud) {
        setPendiente(solicitud);

        mostrarMensaje(
          "Existe una operación pendiente de confirmar."
        );
      }
    } catch {
      setBloqueado(true);

      mostrarMensaje(
        "No se pudo recuperar la solicitud guardada. " +
        "Contacta con soporte antes de continuar.",
        true
      );
    }

    setPreparado(true);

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

          mostrarMensaje(
            "La sesión ha cambiado. Actualiza la página.",
            true
          );
        }
      }
    );

    function sincronizar(
      evento: StorageEvent
    ) {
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
      subscription.unsubscribe();

      window.removeEventListener(
        "storage",
        sincronizar
      );
    };
  }, [clave, usuarioId, supabase]);

  async function verificarSesion() {
    if (!sesionValida.current) {
      throw new Error(
        "La sesión ha cambiado."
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
          "Este navegador no permite el bloqueo seguro. " +
          "Utiliza un navegador compatible."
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
          : "No se pudo confirmar la operación.",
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
        "La sesión cambió durante la operación."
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
    setSeleccionados([]);
    setMonto("");
    setCantidad("");
    setServicio("");

    router.refresh();
  }

  async function consultarEstado(
    solicitud: Solicitud
  ) {
    await verificarSesion();

    const { data, error: rpcError } =
      await supabase.rpc(
        "consultar_estado_operacion_fidelizacion",
        {
          p_business_id:
            solicitud.p_business_id,

          p_customer_id:
            solicitud.p_customer_id,

          p_request_id:
            solicitud.p_request_id,

          p_expected_user_id:
            solicitud.p_expected_user_id,
        }
      );

    if (rpcError) {
      throw new Error(
        "No se pudo consultar la operación. " +
        "La solicitud se conserva."
      );
    }

    if (
      !data ||
      data.request_id !== solicitud.p_request_id
    ) {
      throw new Error(
        "Respuesta de recuperación no válida."
      );
    }

    return data;
  }

  async function resolverEstado(
    solicitud: Solicitud,
    resultado: {
      status: string;
      operation_id?: string;
      general_points?: number;
      programs_processed?: number;
    }
  ): Promise<boolean> {
    if (resultado.status === "processed") {
      if (
        !uuidValido(resultado.operation_id) ||
        !Number.isSafeInteger(
          resultado.general_points
        ) ||
        Number(resultado.general_points) < 0 ||
        resultado.programs_processed !==
          solicitud.p_program_ids.length
      ) {
        throw new Error(
          "La confirmación recibida es inconsistente."
        );
      }

      await verificarSesion();

      limpiarConfirmada(solicitud);

      mostrarMensaje(
        solicitud.p_operation_type === "purchase" &&
        resultado.programs_processed === 0 &&
        resultado.general_points === 0
          ? "Compra registrada correctamente. Puntos generales: 0. Programas de fidelización procesados: 0."
          : `Operación confirmada. ` +
            `Programas procesados: ` +
            `${resultado.programs_processed}. ` +
            `Puntos generales: ` +
            `${resultado.general_points}.`
      );

      return true;
    }

    if (resultado.status === "reversed") {
      if (!uuidValido(resultado.operation_id)) {
        throw new Error(
          "Respuesta de reversión no válida."
        );
      }

      await verificarSesion();

      limpiarConfirmada(solicitud);

      mostrarMensaje(
        "La operación original fue revertida. " +
        "No se registraron nuevos puntos."
      );

      return true;
    }

   
    if (
      resultado.status === "cancelled" ||
      resultado.status === "already_cancelled"
    ) {
      await verificarSesion();

      limpiarConfirmada(solicitud);

      mostrarMensaje(
        "Solicitud cancelada correctamente. " +
        "No se registraron nuevos puntos ni recompensas."
      );

      return true;
    }

    if (resultado.status === "not_found") {
      return false;
    }


    throw new Error(
      "La operación presenta un estado no confirmado. " +
      "Contacta con soporte."
    );
  }

  async function enviarSolicitud(
    solicitud: Solicitud
  ) {
    await verificarSesion();

    const { data, error: rpcError } =
      await supabase.rpc(
        "registrar_operacion_fidelizacion_segura",
        solicitud
      );

    if (rpcError) {
      mostrarMensaje(
        "No se recibió una confirmación válida. " +
        "La solicitud original se conserva. " +
        "Consulta su estado antes de reintentar.",
        true
      );

      return;
    }

    if (
      !data ||
      data.request_id !== solicitud.p_request_id
    ) {
      throw new Error(
        "No se pudo verificar la respuesta del servidor."
      );
    }

    const resuelto = await resolverEstado(
      solicitud,
      data
    );

    if (!resuelto) {
      mostrarMensaje(
        "La operación continúa pendiente.",
        true
      );
    }
  }

  function cambiarTipo(nuevoTipo: TipoOperacion) {
    setTipo(nuevoTipo);
    setSeleccionados([]);
    setMonto("");
    setServicio("");
    setCantidad("");
    setMensaje("");
  }

  function esElegible(programa: Programa) {
    switch (programa.rule_type) {
      case "purchase_amount": {
        const valor = Number(monto);

        return (
          tipo === "purchase" &&
          monto.trim() !== "" &&
          Number.isFinite(valor) &&
          valor >= 0 &&
          programa.currency_code ===
            configuracion.currency_code &&
          (
            programa.minimum_amount === null ||
            valor >= programa.minimum_amount
          ) &&
          (
            programa.maximum_amount === null ||
            valor <= programa.maximum_amount
          )
        );
      }

      case "eligible_service":
        return (
          tipo === "service" &&
          servicio.trim() !== "" &&
          servicio.trim().toLowerCase() ===
            programa.service_name?.trim().toLowerCase()
        );

      case "confirmed_purchase":
        return tipo === "purchase";

      case "confirmed_visit":
        return tipo === "visit";

      case "consecutive_months":
        return (
          tipo === "monthly_renewal" &&
          Boolean(configuracion.time_zone)
        );

      case "product_quantity":
        return (
          tipo === "purchase" &&
          Number.isSafeInteger(Number(cantidad)) &&
          Number(cantidad) > 0 &&
          Number(cantidad) <= 2147483647
        );

      default:
        return false;
    }
  }

 
  const reglaGeneral =
    configuracion.general_points_rule;

  const saldoGeneralElegible = (() => {
    if (
      !modoGeneral ||
      !reglaGeneral ||
      !Number.isSafeInteger(
        reglaGeneral.points_per_operation
      ) ||
      reglaGeneral.points_per_operation <= 0
    ) {
      return false;
    }

    switch (reglaGeneral.rule_type) {
      case "purchase_amount": {
        const valor = Number(monto);

        return (
          tipo === "purchase" &&
          monto.trim() !== "" &&
          Number.isFinite(valor) &&
          valor >= 0 &&
          reglaGeneral.currency_code ===
            configuracion.currency_code &&
          (
            reglaGeneral.minimum_amount === null ||
            valor >= reglaGeneral.minimum_amount
          ) &&
          (
            reglaGeneral.maximum_amount === null ||
            valor <= reglaGeneral.maximum_amount
          )
        );
      }

      case "eligible_service":
        return (
          tipo === "service" &&
          servicio.trim() !== "" &&
          servicio.trim().length <= 120 &&
          servicio.trim().toLowerCase() ===
            reglaGeneral.service_name
              ?.trim()
              .toLowerCase()
        );

      case "confirmed_purchase":
        return tipo === "purchase";

      case "confirmed_visit":
        return tipo === "visit";

      default:
        return false;
    }
  })();

  const elegibles = modoSoloGeneral
    ? []
    : configuracion.programs.filter(esElegible);

  const seleccionValida = modoSoloGeneral
    ? []
    : seleccionados.filter((id) =>
        elegibles.some(
          (programa) => programa.program_id === id
        )
      );

  // NEG-30.6.3.1.4.1: una compra comercial y la acumulación son
  // independientes. La elegibilidad sigue determinando los puntos/programas,
  // pero no impide registrar una compra válida cuando ninguno aplica.
  const modoMultiple =
    configuracion.accumulation_mode === "multiple_programs" ||
    configuracion.accumulation_mode === "general_and_programs";

  const montoInformado = monto.trim() !== "";
  const unidadesInformadas = cantidad.trim() !== "";
  const importeNumerico = Number(monto);
  const unidadesNumericas = Number(cantidad);

  const datosCompraValidos =
    tipo !== "purchase" ||
    (
      (!montoInformado ||
        (Number.isFinite(importeNumerico) &&
          importeNumerico >= 0 &&
          /^[A-Z]{3}$/.test(configuracion.currency_code))) &&
      (!unidadesInformadas ||
        (Number.isSafeInteger(unidadesNumericas) &&
          unidadesNumericas > 0 &&
          unidadesNumericas <= 2147483647))
    );

  // Solo se amplía la confirmación sin programas para compras con
  // un importe positivo. Las modalidades de acumulación ya existentes,
  // incluso las que no requieren monto, conservan sus reglas.
  const compraComercialValida =
    tipo === "purchase" &&
    datosCompraValidos &&
    montoInformado &&
    importeNumerico > 0;

  const compraSinProgramaAplicable =
    compraComercialValida &&
    (
      modoSoloGeneral ||
      ((modoUnico || modoMultiple) &&
        elegibles.length === 0 &&
        seleccionValida.length === 0)
    );

  const acumulacionValida = modoSoloGeneral
    ? saldoGeneralElegible
    : modoUnico
      ? seleccionValida.length === 1
      : modoMultiple && seleccionValida.length > 0;

  const operacionValida =
    datosCompraValidos &&
    (acumulacionValida || compraSinProgramaAplicable);

  function seleccionarPrograma(id: string) {
    setMensaje("");

    setSeleccionados((actuales) => {
      if (actuales.includes(id)) {
        return actuales.filter(
          (actual) => actual !== id
        );
      }

      return modoUnico
        ? [id]
        : [...actuales, id];
    });
  }

 
  async function registrarOperacion() {
    if (
      pendiente ||
      !operacionValida ||
      !configuracion.loyalty_engine_enabled
    ) {
      return;
    }

    await ejecutarConBloqueo(async () => {
      const anterior = leerPendiente();

      if (anterior) {
        setPendiente(anterior);

        mostrarMensaje(
          "Debes resolver la operación anterior.",
          true
        );

        return;
      }

      const importe =
        tipo === "purchase" && monto.trim()
          ? Number(monto)
          : null;

      const unidades =
        tipo === "purchase" && cantidad.trim()
          ? Number(cantidad)
          : null;

      if (
        importe !== null &&
        (
          !Number.isFinite(importe) ||
          importe < 0
        )
      ) {
        throw new Error(
          "El monto de compra no es válido."
        );
      }

      if (
        unidades !== null &&
        (
          !Number.isSafeInteger(unidades) ||
          unidades <= 0 ||
          unidades > 2147483647
        )
      ) {
        throw new Error(
          "La cantidad de productos no es válida."
        );
      }

      if (
        tipo === "service" &&
        (
          !servicio.trim() ||
          servicio.trim().length > 120
        )
      ) {
        throw new Error(
          "Indica un servicio válido."
        );
      }

      let periodo: string | null = null;

      if (tipo === "monthly_renewal") {
        if (!configuracion.time_zone) {
          throw new Error(
            "Falta configurar la zona horaria."
          );
        }

        const { data, error: rpcError } =
          await supabase.rpc(
            "consultar_configuracion_operacion_fidelizacion",
            {
              p_business_id:
                configuracion.business_id,

              p_customer_id:
                configuracion.customer_id,

              p_expected_user_id: usuarioId,
            }
          );

        if (
          rpcError ||
          !data?.server_time ||
          !data?.time_zone ||
          !data.loyalty_engine_enabled
        ) {
          throw new Error(
            "No se pudo confirmar el periodo mensual."
          );
        }

        periodo = periodoMensual(
          data.time_zone,
          new Date(data.server_time)
        );
      }

      const solicitud: Solicitud = {
        p_business_id:
          configuracion.business_id,

        p_customer_id:
          configuracion.customer_id,

        p_expected_user_id: usuarioId,

        p_request_id: crypto.randomUUID(),

        p_operation_type: tipo,

        p_purchase_amount: importe,

        p_currency_code:
          importe === null
            ? null
            : configuracion.currency_code,

        p_service_name:
          tipo === "service"
            ? servicio.trim()
            : null,

        p_product_quantity: unidades,

        p_monthly_period: periodo,

        p_program_ids:
          [...seleccionValida].sort(),
      };

      if (!solicitudValida(solicitud)) {
        throw new Error(
          "Los datos de la operación no son válidos."
        );
      }

      
      const confirmar = window.confirm(
        solicitud.p_operation_type === "purchase" &&
        solicitud.p_program_ids.length === 0
          ? t("¿Confirmar el registro de la compra? Los puntos y beneficios por referido se validarán según sus reglas.")
          : modoSoloGeneral
            ? `¿Confirmar ${etiquetasOperacion[tipo]} para acumular saldo general?`
            : `¿Confirmar ${etiquetasOperacion[tipo]} ` +
              `en ${solicitud.p_program_ids.length} ` +
              `programa(s)?`
      );


      if (!confirmar) {
        return;
      }

      await verificarSesion();

      localStorage.setItem(
        clave,
        JSON.stringify(solicitud)
      );

      setPendiente(solicitud);

      await enviarSolicitud(solicitud);
    });
  }

  async function recuperarOperacion(
    reintentar: boolean
  ) {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe una solicitud pendiente."
        );

        return;
      }

      setPendiente(solicitud);

      const resultado =
        await consultarEstado(solicitud);

      if (
        await resolverEstado(
          solicitud,
          resultado
        )
      ) {
        return;
      }

      if (!reintentar) {
        mostrarMensaje(
          "Todavía no existe confirmación. " +
          "Puedes reintentar con el mismo identificador."
        );

        return;
      }

      if (!configuracion.loyalty_engine_enabled) {
        throw new Error(
          "El motor integral está deshabilitado."
        );
      }

      if (
        !window.confirm(
          t("¿Reintentar la misma operación pendiente?")
        )
      ) {
        return;
      }

      await enviarSolicitud(solicitud);
    });
  }

 
  async function cancelarOperacion() {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerPendiente();

      if (!solicitud) {
        setPendiente(null);

        mostrarMensaje(
          "No existe una solicitud pendiente."
        );

        return;
      }

      setPendiente(solicitud);

      const confirmar = window.confirm(
        t("¿Deseas cancelar esta solicitud pendiente? Si la operación ya fue procesada, se recuperará su resultado original.")
      );

      if (!confirmar) {
        return;
      }

      await verificarSesion();

      const { data, error: rpcError } =
        await supabase.rpc(
          "cancelar_solicitud_operacion_fidelizacion",
          {
            p_business_id:
              solicitud.p_business_id,

            p_customer_id:
              solicitud.p_customer_id,

            p_request_id:
              solicitud.p_request_id,

            p_expected_user_id:
              solicitud.p_expected_user_id,

            p_reason:
              "Cancelacion solicitada desde el formulario",
          }
        );

      if (rpcError) {
        mostrarMensaje(
          "No se pudo confirmar la cancelación. " +
          "La solicitud original se conserva. " +
          "Consulta su estado antes de continuar.",
          true
        );

        return;
      }

      if (
        !data ||
        data.request_id !== solicitud.p_request_id
      ) {
        throw new Error(
          "La respuesta de cancelación no es válida."
        );
      }

      const resuelto = await resolverEstado(
        solicitud,
        data
      );

      if (!resuelto) {
        mostrarMensaje(
          "La cancelación continúa pendiente " +
          "de confirmación.",
          true
        );
      }
    });
  }

  if (
    !configuracion.loyalty_engine_enabled &&
    !pendiente &&
    !bloqueado
  ) {
    return null;
  }

  const camposBloqueados =
    ocupado ||
    Boolean(pendiente) ||
    bloqueado ||
    !preparado;

  const estiloCampo = {
    width: "100%",
    padding: "12px",
    border: "1px solid var(--fp-border, #94a3b8)",
    borderRadius: "10px",
    background: "var(--fp-field, transparent)",
    color: "inherit",
    boxSizing: "border-box" as const,
  };

  const estiloBoton = {
    padding: "14px",
    border: 0,
    borderRadius: "12px",
    background: "#14B8A6",
    color: "#111827",
    fontWeight: 700,
    cursor: "pointer",
  };

  return (
    <section
      aria-busy={ocupado}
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
          {t("Registrar operación")}
        </h2>

        
        <p style={{ opacity: 0.8 }}>
          {modoSoloGeneral
            ? t("Registra la actividad del cliente y acumula puntos según la regla de saldo general.")
            : t("Registra la actividad del cliente y selecciona los programas aplicables.")}
        </p>

      </header>

      {pendiente && (
        <div
          style={{
            border: "1px solid #F59E0B",
            borderRadius: "12px",
            padding: "16px",
            display: "grid",
            gap: "12px",
          }}
        >
          <strong>
            {t("Operación pendiente de confirmación")}
          </strong>

          <span>
            {t("Tipo:")} {
              t(etiquetasOperacion[pendiente.p_operation_type])
            }
          </span>

          <small>
            {t("Identificador:")} {
              pendiente.p_request_id
            }
          </small>

          <p>
            {t("No registres nuevamente esta compra. Recupera primero la solicitud original.")}
          </p>

          <button
            type="button"
            style={estiloBoton}
            disabled={ocupado || bloqueado}
            onClick={() =>
              recuperarOperacion(false)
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
              !configuracion.loyalty_engine_enabled
            }
            onClick={() =>
              recuperarOperacion(true)
            }
          >
            
            {t("Reintentar misma operación")}
          </button>

          <button
            type="button"
            disabled={
              ocupado ||
              bloqueado ||
              !preparado
            }
            onClick={cancelarOperacion}
            style={{
              ...estiloBoton,
              background: "#DC2626",
              color: "#FFFFFF",
              opacity:
                ocupado ||
                bloqueado ||
                !preparado
                  ? 0.5
                  : 1,
            }}
          >
            {t("Cancelar solicitud pendiente")}
          </button>
        </div>
      )}


      <fieldset
        disabled={camposBloqueados}
        style={{
          border: 0,
          padding: 0,
          margin: 0,
          minWidth: 0,
          display: "grid",
          gap: "16px",
        }}
      >
        <label>
          {t("Tipo de operación")}

          <select
            style={estiloCampo}
            value={tipo}
            onChange={(event) =>
              cambiarTipo(
                event.target.value as TipoOperacion
              )
            }
          >
            <option value="purchase">
              {t("Compra")}
            </option>

            <option value="visit">
              {t("Visita")}
            </option>

            <option value="service">
              {t("Servicio")}
            </option>

            <option value="monthly_renewal">
              {t("Pago de mensualidad")}
            </option>
          </select>
        </label>

        {tipo === "purchase" && (
          <>
            <label>
              {t("Monto de compra")} (
              {configuracion.currency_code})

              <input
                style={estiloCampo}
                type="number"
                min="0"
                step="0.01"
                value={monto}
                placeholder={t("Ingresa el monto")}
                onChange={(event) => {
                  setMonto(event.target.value);
                  setSeleccionados([]);
                  setMensaje("");
                }}
              />
            </label>

            <label>
              {t("Cantidad de productos o unidades")}

              <input
                style={estiloCampo}
                type="number"
                min="1"
                max="2147483647"
                step="1"
                value={cantidad}
                placeholder={t("Si corresponde")}
                onChange={(event) => {
                  setCantidad(event.target.value);
                  setSeleccionados([]);
                  setMensaje("");
                }}
              />
            </label>
          </>
        )}

        {tipo === "service" && (
          <label>
            {t("Servicio realizado")}

            <input
              style={estiloCampo}
              type="text"
              maxLength={120}
              value={servicio}
              placeholder={t("Nombre del servicio")}
              onChange={(event) => {
                setServicio(event.target.value);
                setSeleccionados([]);
                setMensaje("");
              }}
            />
          </label>
        )}

        {tipo === "monthly_renewal" && (
          <div>
            <strong>
              {t("Mensualidad del periodo actual")}
            </strong>

            <p>
              {configuracion.time_zone
                ? t("El periodo se determinará según la hora del servidor y la zona horaria del negocio.")
                : t("Debes configurar la zona horaria del negocio.")}
            </p>
          </div>
        )}

       
        {!modoSoloGeneral && (
        <div>
          <h3>{t("Programas aplicables")}</h3>


          <small>
            {t("La elegibilidad definitiva será comprobada por el servidor.")}
          </small>

          {elegibles.length === 0 && (
            <p>
              {t("No hay programas aplicables con los datos ingresados.")}
            </p>
          )}

          <div
            style={{
              display: "grid",
              gap: "12px",
              marginTop: "12px",
            }}
          >
            {elegibles.map((programa) => {
              const activo =
                seleccionValida.includes(
                  programa.program_id
                );

              return (
                <button
                  key={programa.program_id}
                  type="button"
                  aria-pressed={activo}
                  onClick={() =>
                    seleccionarPrograma(
                      programa.program_id
                    )
                  }
                  style={{
                    padding: "16px",
                    borderRadius: "12px",
                    border: activo
                      ? "2px solid #14B8A6"
                      : "1px solid var(--fp-border, #94a3b8)",
                    background: activo
                      ? "rgba(20,184,166,0.12)"
                      : "transparent",
                    color: "inherit",
                    textAlign: "left",
                    cursor: "pointer",
                    display: "grid",
                    gap: "6px",
                  }}
                >
                  <strong>
                    {activo ? "✓ " : ""}
                    {programa.name}
                  </strong>

                  <span>
                    {t(etiquetasReglas[programa.rule_type] ?? programa.rule_type)}
                  </span>

                  <span>
                    {t("Meta:")} {programa.target_quantity}
                  </span>

                  <span>
                    {t("Recompensa:")} {
                      programa.reward_name
                    }
                  </span>

                  {programa.description && (
                    <small>
                      {programa.description}
                    </small>
                  )}
                </button>
              );
            })}
          
          </div>
        </div>
        )}

        {modoGeneral && (
          <div
            style={{
              border: "1px solid #14B8A6",
              borderRadius: "12px",
              padding: "14px",
            }}
          >
            <strong>
              {modoSoloGeneral
                ? t("Solo saldo general")
                : t("Saldo general y programas")}
            </strong>

            <p>
              {!configuracion.general_points_rule
                ? t("Regla de saldo general pendiente de configurar.")
                : saldoGeneralElegible
                  ? `+${configuracion.general_points_rule.points_per_operation} ${t("puntos generales previstos.")}`
                  : t("La operación todavía no cumple la regla de saldo general.")}
            </p>

            {modoSoloGeneral && (
              <small>
                {t("No necesitas seleccionar programas.")}
              </small>
            )}

            <p>
              <small>
                {t("La confirmación definitiva será realizada por el servidor.")}
              </small>
            </p>
          </div>
        )}


        {compraSinProgramaAplicable && !saldoGeneralElegible && (
          <small
            style={{
              color: "var(--fp-muted, #94A3B8)",
              lineHeight: 1.5,
            }}
          >
            {t("Puedes registrar esta compra sin seleccionar programas de fidelización. Los beneficios por referido se validan por separado.")}
          </small>
        )}

        <button
          type="button"
          disabled={
            camposBloqueados ||
            !operacionValida ||
            !configuracion.loyalty_engine_enabled
          }
          onClick={registrarOperacion}
          style={{
            ...estiloBoton,
            opacity:
              camposBloqueados ||
              !operacionValida ||
              !configuracion.loyalty_engine_enabled
                ? 0.5
                : 1,
          }}
        >
          {ocupado
            ? t("Procesando...")
            : t("Confirmar operación")}
        </button>

      </fieldset>

      {mensaje && (
        <p
          role={error ? "alert" : "status"}
          style={{
            color: error ? "#DC2626" : "#16A34A",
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
