"use client";
// FidelizaPRO | NEG-38.4.3.3.3.4.2 | app/panel/clientes/escanear-qr/page.tsx

import { useState, useRef, useSyncExternalStore, useEffect } from "react";
import Link from "next/link";
import { useContextoCuentaPanel } from "../../EstructuraPanel";
import type { PermisoEquipo } from "../../AccionesCuentaPanel";
import { ScanLine, Search, ShieldCheck, CheckCircle2, RefreshCw, UserRound, ShoppingBag, Gift, Star, AlertCircle, LoaderCircle } from "lucide-react";
import type { IdiomaPanel } from "../../IdiomasPanel";
import { obtenerTextosEscaner } from "./IdiomasEscaner";
import CamaraEscaner from "./CamaraEscaner";
import { identificarClienteQR, type ClienteEscaneado, type ResultadoEscaner } from "./AccionesEscaner";
import { consultarProgramasEscaner, type ConfiguracionEscaner, type ResultadoProgramasEscaner } from "./AccionesProgramasEscaner";
import SelectorProgramasEscaner from "./SelectorProgramasEscaner";
import FormularioOperacionEscaner, { evaluarProgramaParaOperacion, mensajeValidacionOperacion, validarReglaGeneral } from "./FormularioOperacionEscaner";
import type { DatosOperacionEscaner } from "./ValidacionOperacionEscaner";

import { registrarOperacionEscaner, type SolicitudOperacionEscaner } from "./AccionesOperacionEscaner";

import RecompensasClienteEscaner from "./RecompensasClienteEscaner";
import { consultarRecompensasEscaner, type RecompensaEscaner } from "./AccionesRecompensasEscaner";
import { recuperarEstadoOperacionEscaner } from "./RecuperarOperacionEscaner";
import { confirmarCanjeEscaner, consultarEstadoCanjeEscaner, type SolicitudCanjeEscaner, type ResultadoCanjeEscaner } from "./AccionesCanjeEscaner";
import { obtenerContextoEscaner } from "./ContextoEscaner";
import { recuperarSolicitudPendiente, eliminarSolicitudResuelta, type ContextoPersistenciaEscaner, type SolicitudPendienteEscaner } from "./PersistenciaSolicitudesEscaner";
import { ejecutarConBloqueoEscaner } from "./BloqueoSolicitudesEscaner";
import { enviarSolicitudProtegida } from "./EnvioProtegidoEscaner";
import { actualizarClienteEscaner } from "./ActualizarClienteEscaner";

function canjeDefinitivo(r: ResultadoCanjeEscaner, id: string): boolean {
  return r.solicitudId === id && (r.success === true ||
    ["RECOMPENSA_VENCIDA", "RECOMPENSA_REVERTIDA", "RECOMPENSA_YA_RECLAMADA", "SOLICITUD_CANCELADA"].includes(r.code));
}

const ACTUALIZACION = {
 ES: ["Actualizando saldo y progreso…", "Operación confirmada. Saldo y progreso actualizados.", "Operación confirmada, pero no se pudieron actualizar los datos. No registres nuevamente la compra.", "Reintentar actualización", "Preparar otra operación"],
 EN: ["Updating balance and progress…", "Transaction confirmed. Balance and progress updated.", "Transaction confirmed, but data could not be refreshed. Do not register the purchase again.", "Retry refresh", "Prepare another transaction"],
 PT: ["Atualizando saldo e progresso…", "Operação confirmada. Saldo e progresso atualizados.", "Operação confirmada, mas não foi possível atualizar os dados. Não registre a compra novamente.", "Tentar atualizar novamente", "Preparar outra operação"],
 FR: ["Actualisation du solde et de la progression…", "Opération confirmée. Solde et progression actualisés.", "Opération confirmée, mais les données n’ont pas pu être actualisées. Ne réenregistrez pas cet achat.", "Réessayer l’actualisation", "Préparer une autre opération"],
 IT: ["Aggiornamento del saldo e dei progressi…", "Operazione confermata. Saldo e progressi aggiornati.", "Operazione confermata, ma non è stato possibile aggiornare i dati. Non registrare nuovamente l’acquisto.", "Riprova aggiornamento", "Prepara un’altra operazione"],
};
// Textos de lectura: no modifican el registro ni las reglas de canje.
const COMPROBANTE = {
 ES: { titulo: "Operación registrada", importe: "Importe confirmado", tipo: "Tipo de operación", cantidad: "Cantidad de productos", programa: "Programa aplicado", general: "Solo saldo general", tipos: { purchase: "Compra", visit: "Visita", service: "Servicio" }, servicio: "Servicio", periodo: "Periodo", meta: "¡Meta completada!", disponible: "El cliente tiene recompensas disponibles para reclamar.", hasta: "Reclamar hasta", aviso: "Consulta las recompensas para verificar su vigencia y confirmar la entrega.", error: "No se pudo consultar la disponibilidad de recompensas. Puedes consultarlas sin registrar otra compra." },
 EN: { titulo: "Transaction recorded", importe: "Confirmed amount", tipo: "Transaction type", cantidad: "Product quantity", programa: "Applied program", general: "General balance only", tipos: { purchase: "Purchase", visit: "Visit", service: "Service" }, servicio: "Service", periodo: "Period", meta: "Goal completed!", disponible: "The customer has rewards available to claim.", hasta: "Claim by", aviso: "Check rewards to verify availability and confirm delivery.", error: "Reward availability could not be checked. You can check it without registering another purchase." },
 PT: { titulo: "Operação registrada", importe: "Valor confirmado", tipo: "Tipo de operação", cantidad: "Quantidade de produtos", programa: "Programa aplicado", general: "Somente saldo geral", tipos: { purchase: "Compra", visit: "Visita", service: "Serviço" }, servicio: "Serviço", periodo: "Período", meta: "Meta concluída!", disponible: "O cliente tem recompensas disponíveis para resgatar.", hasta: "Resgatar até", aviso: "Consulte as recompensas para verificar a validade e confirmar a entrega.", error: "Não foi possível verificar as recompensas. Consulte-as sem registrar outra compra." },
 FR: { titulo: "Opération enregistrée", importe: "Montant confirmé", tipo: "Type d’opération", cantidad: "Quantité de produits", programa: "Programme appliqué", general: "Solde général uniquement", tipos: { purchase: "Achat", visit: "Visite", service: "Service" }, servicio: "Service", periodo: "Période", meta: "Objectif atteint !", disponible: "Le client a des récompenses disponibles.", hasta: "À réclamer avant", aviso: "Consultez les récompenses pour vérifier leur validité et confirmer la remise.", error: "Impossible de vérifier les récompenses. Consultez-les sans enregistrer un nouvel achat." },
 IT: { titulo: "Operazione registrata", importe: "Importo confermato", tipo: "Tipo di operazione", cantidad: "Quantità prodotti", programa: "Programma applicato", general: "Solo saldo generale", tipos: { purchase: "Acquisto", visit: "Visita", service: "Servizio" }, servicio: "Servizio", periodo: "Periodo", meta: "Obiettivo raggiunto!", disponible: "Il cliente ha premi disponibili da riscattare.", hasta: "Da riscattare entro", aviso: "Consulta i premi per verificarne la validità e confermare la consegna.", error: "Impossibile verificare i premi. Consultali senza registrare un altro acquisto." },
};

// NEG-30.6.3.1.4.2.2: textos para el registro comercial independiente.
const COMPRA_COMERCIAL = {
 ES: { sinPrograma: "Sin programa individual", puntos: "Puntos generales registrados", noAplica: "Puedes confirmar esta compra sin seleccionar programas de fidelización. El servidor comprobará los puntos y los beneficios por referido.", generalNoAplica: "Puedes registrar esta compra aunque no cumpla la regla de saldo general. Los beneficios por referido se comprueban por separado." },
 EN: { sinPrograma: "No individual program", puntos: "General points recorded", noAplica: "You can confirm this purchase without selecting loyalty programs. The server will check points and referral benefits.", generalNoAplica: "You can record this purchase even if it does not meet the general points rule. Referral benefits are checked separately." },
 PT: { sinPrograma: "Sem programa individual", puntos: "Pontos gerais registrados", noAplica: "Você pode confirmar esta compra sem selecionar programas de fidelidade. O servidor verificará os pontos e benefícios por indicação.", generalNoAplica: "Você pode registrar esta compra mesmo que ela não cumpra a regra de saldo geral. Os benefícios por indicação são verificados separadamente." },
 FR: { sinPrograma: "Sans programme individuel", puntos: "Points généraux enregistrés", noAplica: "Vous pouvez confirmer cet achat sans sélectionner de programme de fidélité. Le serveur vérifiera les points et avantages de parrainage.", generalNoAplica: "Vous pouvez enregistrer cet achat même s’il ne respecte pas la règle du solde général. Les avantages de parrainage sont vérifiés séparément." },
 IT: { sinPrograma: "Senza programma individuale", puntos: "Punti generali registrati", noAplica: "Puoi confermare questo acquisto senza selezionare programmi fedeltà. Il server verificherà i punti e i vantaggi per le segnalazioni.", generalNoAplica: "Puoi registrare questo acquisto anche se non soddisfa la regola del saldo generale. I vantaggi per le segnalazioni vengono verificati separatamente." }
};

type ComprobanteEscaner = {
  solicitud: SolicitudOperacionEscaner;
  programaNombre: string | null;
  puntosGenerales: number | null;
};

function importeConfirmado(datos: DatosOperacionEscaner, locale: string): string {
  if (datos.purchase_amount === null) return "";
  return new Intl.NumberFormat(locale, { style: "currency", currency: datos.currency_code, currencyDisplay: "narrowSymbol" }).format(datos.purchase_amount) + " " + datos.currency_code;
}

function fechaLimiteRecompensa(fecha: string, locale: string, zona: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: zona }).format(new Date(fecha));
  } catch {
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(fecha)) + " UTC";
  }
}

const CONFIRMACION = {
 ES: ["Confirmar y registrar", "Registrando…", "Operación confirmada.", "Resultado no confirmado. Reintenta con la misma solicitud; no crees otra compra.", "Reintentar misma solicitud", "Operación rechazada. Revisa los datos y permisos.", "Referencia de solicitud", "No se pudo generar una referencia segura.", "Saldo anterior a la operación"],
 EN: ["Confirm and register", "Registering…", "Transaction confirmed.", "Result unconfirmed. Retry the same request; do not create another purchase.", "Retry same request", "Transaction rejected. Check details and permissions.", "Request reference", "Could not generate a secure reference.", "Balance before transaction"],
 PT: ["Confirmar e registrar", "Registrando…", "Operação confirmada.", "Resultado não confirmado. Repita a mesma solicitação; não crie outra compra.", "Repetir mesma solicitação", "Operação rejeitada. Revise dados e permissões.", "Referência da solicitação", "Não foi possível gerar uma referência segura.", "Saldo anterior à operação"],
 FR: ["Confirmer et enregistrer", "Enregistrement…", "Opération confirmée.", "Résultat non confirmé. Réessayez la même demande sans créer un nouvel achat.", "Réessayer la même demande", "Opération refusée. Vérifiez les données et autorisations.", "Référence de la demande", "Impossible de générer une référence sécurisée.", "Solde avant opération"],
 IT: ["Conferma e registra", "Registrazione…", "Operazione confermata.", "Risultato non confermato. Riprova la stessa richiesta senza creare un nuovo acquisto.", "Riprova stessa richiesta", "Operazione rifiutata. Verifica dati e autorizzazioni.", "Riferimento richiesta", "Impossibile generare un riferimento sicuro.", "Saldo prima dell’operazione"],
};
const TEXTOS_OPERACION = {
 ES: { elegir: "Selecciona primero un programa disponible.", preparado: "Operación preparada. No se han registrado puntos.", editar: "Editar operación" },
 EN: { elegir: "Select an available program first.", preparado: "Transaction prepared. No points have been registered.", editar: "Edit transaction" },
 PT: { elegir: "Selecione primeiro um programa disponível.", preparado: "Operação preparada. Nenhum ponto foi registrado.", editar: "Editar operação" },
 FR: { elegir: "Sélectionnez d’abord un programme disponible.", preparado: "Opération préparée. Aucun point enregistré.", editar: "Modifier l’opération" },
 IT: { elegir: "Seleziona prima un programma disponibile.", preparado: "Operazione preparata. Nessun punto registrato.", editar: "Modifica operazione" },
};

const FLUJO = {
 ES: { captura: "Introduce primero los datos de la compra o visita.", seleccion: "Selecciona uno de los programas compatibles con esta operación.", compatible: "Compatible en la revisión previa. Sujeto a validación del servidor.", noAplica: "Ningún programa es seleccionable para esta operación. No se ha registrado la compra. Edita los datos o cancela.", seleccionar: "Selecciona el programa para continuar.", pendiente: "Esta condición necesita una modalidad de registro que el escáner aún no admite.", uno: "En esta versión del escáner puedes seleccionar un programa por operación.", otra: "Escanear siguiente cliente", regla: "No cumple la regla general configurada.", general: "Confirmar operación de saldo general", compra: "Registrar compra o visita" },
 EN: { captura: "Enter the purchase or visit details first.", seleccion: "Select a program compatible with this transaction.", compatible: "Compatible in the preliminary check. Subject to server validation.", noAplica: "No program can be selected for this transaction. The purchase has not been registered. Edit the details or cancel.", seleccionar: "Select a program to continue.", pendiente: "This condition needs a transaction mode not yet supported by the scanner.", uno: "This scanner version supports one program per transaction.", otra: "Scan next customer", regla: "Does not meet the configured general rule.", general: "Confirm general points transaction", compra: "Register purchase or visit" },
 PT: { captura: "Informe primeiro os dados da compra ou visita.", seleccion: "Selecione um programa compatível com esta operação.", compatible: "Compatível na verificação prévia. Sujeito à validação do servidor.", noAplica: "Nenhum programa pode ser selecionado para esta operação. A compra não foi registrada. Edite os dados ou cancele.", seleccionar: "Selecione o programa para continuar.", pendiente: "Esta condição requer uma modalidade ainda não suportada pelo leitor.", uno: "Esta versão do leitor permite um programa por operação.", otra: "Ler próximo cliente", regla: "Não atende à regra geral configurada.", general: "Confirmar operação de saldo geral", compra: "Registrar compra ou visita" },
 FR: { captura: "Saisissez d’abord les données de l’achat ou de la visite.", seleccion: "Sélectionnez un programme compatible avec cette opération.", compatible: "Compatible lors du contrôle préalable, sous réserve de validation serveur.", noAplica: "Aucun programme ne peut être sélectionné. L’achat n’a pas été enregistré. Modifiez les données ou annulez.", seleccionar: "Sélectionnez le programme pour continuer.", pendiente: "Cette condition nécessite un mode non encore pris en charge par le scanner.", uno: "Cette version permet un programme par opération.", otra: "Scanner le client suivant", regla: "Ne respecte pas la règle générale configurée.", general: "Confirmer l’opération de solde général", compra: "Enregistrer un achat ou une visite" },
 IT: { captura: "Inserisci prima i dati dell’acquisto o della visita.", seleccion: "Seleziona un programma compatibile con questa operazione.", compatible: "Compatibile nella verifica preliminare, soggetto a convalida del server.", noAplica: "Nessun programma è selezionabile. L’acquisto non è stato registrato. Modifica i dati o annulla.", seleccionar: "Seleziona il programma per continuare.", pendiente: "Questa condizione richiede una modalità non ancora supportata dallo scanner.", uno: "Questa versione consente un programma per operazione.", otra: "Scansiona il prossimo cliente", regla: "Non rispetta la regola generale configurata.", general: "Conferma operazione di saldo generale", compra: "Registra acquisto o visita" },
};
const IDIOMAS = ["ES", "EN", "PT", "FR", "IT"];
const LOCALES = { ES: "es-CO", EN: "en-US", PT: "pt-BR", FR: "fr-FR", IT: "it-IT" };
const TEXTOS = {
  ES: { puntos: "Saldo general de puntos", sesion: "Tu sesión ha finalizado. Inicia sesión nuevamente.", acceso: "No tienes autorización para realizar esta operación.", error: "No fue posible identificar al cliente. Intenta nuevamente.", volver: "Iniciar sesión", cargando: "Consultando programas de fidelización…", errorProgramas: "No fue posible consultar los programas. Intenta nuevamente.", clienteInvalido: "El cliente ya no está disponible.", seleccion: "Programa seleccionado para la próxima operación" },
  EN: { puntos: "Total points balance", sesion: "Your session has expired. Please sign in again.", acceso: "You are not authorized to perform this operation.", error: "Unable to identify the customer. Please try again.", volver: "Sign in", cargando: "Loading loyalty programs…", errorProgramas: "Unable to load programs. Please try again.", clienteInvalido: "The customer is no longer available.", seleccion: "Program selected for the next transaction" },
  PT: { puntos: "Saldo geral de pontos", sesion: "Sua sessão expirou. Entre novamente.", acceso: "Você não tem autorização para realizar esta operação.", error: "Não foi possível identificar o cliente. Tente novamente.", volver: "Entrar", cargando: "Consultando programas de fidelização…", errorProgramas: "Não foi possível consultar os programas. Tente novamente.", clienteInvalido: "O cliente não está mais disponível.", seleccion: "Programa selecionado para a próxima operação" },
  FR: { puntos: "Solde total de points", sesion: "Votre session a expiré. Reconnectez-vous.", acceso: "Vous n’êtes pas autorisé à effectuer cette opération.", error: "Impossible d’identifier le client. Réessayez.", volver: "Se connecter", cargando: "Chargement des programmes de fidélité…", errorProgramas: "Impossible de charger les programmes. Réessayez.", clienteInvalido: "Le client n’est plus disponible.", seleccion: "Programme sélectionné pour la prochaine opération" },
  IT: { puntos: "Saldo totale dei punti", sesion: "La sessione è scaduta. Accedi nuovamente.", acceso: "Non sei autorizzato a eseguire questa operazione.", error: "Impossibile identificare il cliente. Riprova.", volver: "Accedi", cargando: "Caricamento dei programmi fedeltà…", errorProgramas: "Impossibile caricare i programmi. Riprova.", clienteInvalido: "Il cliente non è più disponibile.", seleccion: "Programma selezionato per la prossima operazione" },
};
type ErrorEscaner = Extract<ResultadoEscaner, { success: false }>["code"];
type ErrorProgramas = Extract<ResultadoProgramasEscaner, { success: false }>["code"];
type EstadoEscaner = "inicial" | "procesando" | "identificado" | "error";
type EstadoProgramas = "inicial" | "cargando" | "listo" | "error";
function leerIdioma(): IdiomaPanel {
  try { const valor = localStorage.getItem("fp-idioma-panel")?.toUpperCase(); return valor && IDIOMAS.includes(valor) ? valor as IdiomaPanel : "ES"; } catch { return "ES"; }
}
function suscribirIdioma(actualizar: () => void) {
  const intervalo = window.setInterval(actualizar, 150);
  window.addEventListener("storage", actualizar);
  window.addEventListener("focus", actualizar);
  return () => { window.clearInterval(intervalo); window.removeEventListener("storage", actualizar); window.removeEventListener("focus", actualizar); };
}
function idiomaServidor(): IdiomaPanel { return "ES"; }

const CANJE = {
 ES: ["Cerrar recompensas", "Cargando recompensas…", "No se pudo actualizar la lista", "Canje confirmado", "Resultado no confirmado. No entregues el beneficio otra vez.", "Consultar estado", "Reintentar misma solicitud", "Canje no disponible. Consulta el historial.", "Actualizar recompensas"],
 EN: ["Close rewards", "Loading rewards…", "Could not refresh rewards", "Redemption confirmed", "Result unconfirmed. Do not deliver the reward again.", "Check status", "Retry same request", "Redemption unavailable. Check history.", "Refresh rewards"],
 PT: ["Fechar recompensas", "Carregando recompensas…", "Não foi possível atualizar a lista", "Resgate confirmado", "Resultado não confirmado. Não entregue o benefício novamente.", "Consultar estado", "Repetir mesma solicitação", "Resgate indisponível. Consulte o histórico.", "Atualizar recompensas"],
 FR: ["Fermer les récompenses", "Chargement des récompenses…", "Impossible d’actualiser la liste", "Échange confirmé", "Résultat non confirmé. Ne remettez pas la récompense une seconde fois.", "Vérifier le statut", "Réessayer la même demande", "Échange indisponible. Consultez l’historique.", "Actualiser les récompenses"],
 IT: ["Chiudi premi", "Caricamento premi…", "Impossibile aggiornare la lista", "Riscatto confermato", "Esito non confermato. Non consegnare nuovamente il premio.", "Verifica stato", "Riprova stessa richiesta", "Riscatto non disponibile. Consulta lo storico.", "Aggiorna premi"]
};
// La interfaz utiliza la cuenta viva del panel; los permisos reales se
// comprueban igualmente en el servidor en cada consulta o escritura.
export default function EscanearQRPage() {
  const cuenta = useContextoCuentaPanel();
  const idioma = useSyncExternalStore(suscribirIdioma, leerIdioma, idiomaServidor);
  const textos = TEXTOS[idioma] ?? TEXTOS.ES;
  const t = obtenerTextosEscaner(idioma);
  const negocio = cuenta?.estado === "unico" && cuenta.negocios.length === 1
    ? cuenta.negocio : null;
  const permite = (p: PermisoEquipo) => !!negocio && (
    negocio.enforcement === true ? negocio.permisos?.[p] === true :
    negocio.enforcement === false &&
      (negocio.modo === "propietario" || negocio.modo === "legado")
  );
  if (!cuenta || !negocio || !permite("compras")) {
    return <main className="mx-auto w-full max-w-5xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{t.titulo}</h1>
      <p role="status">{!cuenta ? textos.cargando : textos.acceso}</p>
      <Link href="/panel" className="inline-flex rounded-lg border px-4 py-2">{({ES:"Volver al inicio",EN:"Back to home",PT:"Voltar ao início",FR:"Retour à l’accueil",IT:"Torna alla home"})[idioma]}</Link>
    </main>;
  }
  const ambitoCuenta = {usuarioId:cuenta.usuario.id,negocioId:negocio.id};
  return <EscanearQRContenido
    key={ambitoCuenta.usuarioId+":"+ambitoCuenta.negocioId}
    ambitoCuenta={ambitoCuenta}
    puedeCanjear={permite("canjes")}
    puedeClientes={permite("clientes")}
  />;
}

function EscanearQRContenido({ambitoCuenta,puedeCanjear,puedeClientes}:{
  ambitoCuenta:ContextoPersistenciaEscaner;
  puedeCanjear:boolean;
  puedeClientes:boolean;
}) {
  const idioma = useSyncExternalStore(suscribirIdioma, leerIdioma, idiomaServidor);
  const t = obtenerTextosEscaner(idioma);
  const textos = TEXTOS[idioma] ?? TEXTOS.ES;
  const flujo = FLUJO[idioma] ?? FLUJO.ES;
  const [estado, setEstado] = useState<EstadoEscaner>("inicial");
  const [cliente, setCliente] = useState<ClienteEscaneado | null>(null);
  const [error, setError] = useState<ErrorEscaner | null>(null);
  const [estadoProgramas, setEstadoProgramas] = useState<EstadoProgramas>("inicial");
  const [errorProgramas, setErrorProgramas] = useState<ErrorProgramas | null>(null);
  const [configuracion, setConfiguracion] = useState<ConfiguracionEscaner | null>(null);
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [operacionPreparada, setOperacionPreparada] = useState<DatosOperacionEscaner | null>(null);
  const [registro, setRegistro] = useState<"inicial" | "enviando" | "incierto" | "confirmado" | "rechazado" | "referencia">("inicial");
  const [comprobante, setComprobante] = useState<ComprobanteEscaner | null>(null);
  const comprobanteRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (registro === "confirmado" && comprobante) {
      comprobanteRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }, [registro, comprobante]);
  const [actualizacion, setActualizacion] = useState<"inicial" | "cargando" | "listo" | "error">("inicial");
  const actualizandoRef = useRef(false);
  const a = ACTUALIZACION[idioma] ?? ACTUALIZACION.ES;
  const envioRef = useRef(false);
  const operacionRef = useRef<SolicitudOperacionEscaner | null>(null);
  const c = CONFIRMACION[idioma] ?? CONFIRMACION.ES;
  const [premiosAbiertos, setPremiosAbiertos] = useState(false);
  const [premios, setPremios] = useState<RecompensaEscaner[]>([]);
  const [horaPremios, setHoraPremios] = useState("");
  const [estadoPremios, setEstadoPremios] = useState<"inicial"|"cargando"|"listo"|"error">("inicial");
  const [estadoCanje, setEstadoCanje] = useState<"inicial"|"enviando"|"incierto"|"confirmado"|"rechazado">("inicial");
  const [versionPremios, setVersionPremios] = useState(0);
  const canjeRef = useRef<SolicitudCanjeEscaner|null>(null);
  const canjeOcupado = useRef(false);
  const premiosOcupado = useRef(false);
  const consultaPremiosRef = useRef(0);
  // El QR se conserva solo en memoria y se descarta al cambiar de cliente.
  const codigoQRRef = useRef<string|null>(null);
  const permisosRef = useRef({puedeCanjear,puedeClientes});
  permisosRef.current = {puedeCanjear,puedeClientes};
  useEffect(() => {
    if (!puedeCanjear) {
      consultaPremiosRef.current += 1;
      premiosOcupado.current = false;
      setPremios([]); setHoraPremios(""); setEstadoPremios("inicial");
      setPremiosAbiertos(false);
      // No borrar una solicitud de canje pendiente ni su bloqueo.
    }
  }, [puedeCanjear]);
  const reciboTextos = COMPROBANTE[idioma] ?? COMPROBANTE.ES;
  const compraTextos = COMPRA_COMERCIAL[idioma] ?? COMPRA_COMERCIAL.ES;
  const localeRecibo = LOCALES[idioma] ?? LOCALES.ES;
  const tc = CANJE[idioma] ?? CANJE.ES;
  const [contexto, setContexto] = useState<ContextoPersistenciaEscaner | null>(null);
  const [pendiente, setPendiente] = useState<SolicitudPendienteEscaner | null>(null);
  const [proteccionLista, setProteccionLista] = useState(false);
  const [recuperando, setRecuperando] = useState(false);
  const recuperandoRef = useRef(false);
  const tp = ({
    ES: ["Verificando protección de solicitudes…", "Protección no disponible. Recarga la página.", "Solicitud pendiente. No repitas la operación ni entregues nuevamente la recompensa. Consulta el historial con esta referencia.", "Consultar estado del canje"],
    EN: ["Checking request protection…", "Protection unavailable. Reload the page.", "Pending request. Do not repeat the operation or deliver the reward again. Check history using this reference.", "Check redemption status"],
    PT: ["Verificando proteção…", "Proteção indisponível. Recarregue a página.", "Solicitação pendente. Não repita a operação nem entregue o prêmio novamente. Consulte o histórico com esta referência.", "Consultar estado do resgate"],
    FR: ["Vérification de la protection…", "Protection indisponible. Rechargez la page.", "Demande en attente. Ne répétez pas l’opération ni la remise du prix. Consultez l’historique avec cette référence.", "Vérifier le statut"],
    IT: ["Verifica protezione…", "Protezione non disponibile. Ricarica la pagina.", "Richiesta in sospeso. Non ripetere l’operazione né consegnare nuovamente il premio. Consulta lo storico con questo riferimento.", "Verifica riscatto"]
  })[idioma];
  function leerPendiente(ctx: ContextoPersistenciaEscaner) {
    const r = recuperarSolicitudPendiente(ctx);
    setProteccionLista(r.success === true && typeof navigator.locks?.request === "function");
    if (r.success === true) setPendiente(r.pendiente);
  }
  useEffect(() => {
    let activo = true;
    void obtenerContextoEscaner().then(r => {
      if (!activo) return;
      if (!r.success || r.contexto.usuarioId !== ambitoCuenta.usuarioId ||
          r.contexto.negocioId !== ambitoCuenta.negocioId) {
        setProteccionLista(false);
        setError(r.success ? "ACCESO_DENEGADO" : r.code);
        setEstado("error"); return;
      }
      setContexto(r.contexto);
      leerPendiente(r.contexto);
    }).catch(() => { if (activo) { setProteccionLista(false); setError("ERROR_SERVIDOR"); setEstado("error"); } });
    return () => { activo = false; };
  }, [ambitoCuenta.usuarioId,ambitoCuenta.negocioId]);
  useEffect(() => {
    if (!contexto) return;
    const actualizar = () => leerPendiente(contexto);
    window.addEventListener("storage", actualizar);
    window.addEventListener("focus", actualizar);
    return () => { window.removeEventListener("storage", actualizar); window.removeEventListener("focus", actualizar); };
  }, [contexto]);
  const protegido = proteccionLista && !!contexto && !pendiente;
  async function recuperarCanje() {
    if (!permisosRef.current.puedeCanjear || !contexto || pendiente?.tipo !== "canje" || recuperandoRef.current) return;
    recuperandoRef.current = true; setRecuperando(true);
    try {
      const ctx = contexto;
      const id = pendiente.solicitud.solicitudId;
      await ejecutarConBloqueoEscaner(ctx, async () => {
        const actual = recuperarSolicitudPendiente(ctx);
        if (!actual.success || actual.pendiente?.tipo !== "canje" || actual.pendiente.solicitud.solicitudId !== id) return;
        const r = await consultarEstadoCanjeEscaner(actual.pendiente.solicitud, ctx);
        if (canjeDefinitivo(r, id)) { const limpieza = eliminarSolicitudResuelta(ctx, id); if (limpieza.success && limpieza.pendiente === null) window.location.reload(); }
      });
      leerPendiente(ctx);
    } finally { recuperandoRef.current = false; setRecuperando(false); }
  }
  const [mensajeRecuperacion, setMensajeRecuperacion] = useState("");
  const tr = ({
    ES: ["Consultar estado de la operación", "Operación procesada.", "Operación cancelada.", "Operación revertida.", "Operación incompleta. Mantén el bloqueo.", "Operación no encontrada. No la repitas.", "No se pudo confirmar el estado. Intenta consultar nuevamente."],
    EN: ["Check operation status", "Operation processed.", "Operation cancelled.", "Operation reversed.", "Incomplete operation. Keep the lock.", "Operation not found. Do not repeat it.", "Status could not be confirmed. Check again."],
    PT: ["Consultar estado da operação", "Operação processada.", "Operação cancelada.", "Operação revertida.", "Operação incompleta. Mantenha o bloqueio.", "Operação não encontrada. Não repita.", "Estado não confirmado. Consulte novamente."],
    FR: ["Vérifier le statut de l’opération", "Opération traitée.", "Opération annulée.", "Opération inversée.", "Opération incomplète. Maintenez le blocage.", "Opération introuvable. Ne la répétez pas.", "Statut non confirmé. Vérifiez à nouveau."],
    IT: ["Verifica stato operazione", "Operazione elaborata.", "Operazione annullata.", "Operazione stornata.", "Operazione incompleta. Mantieni il blocco.", "Operazione non trovata. Non ripeterla.", "Stato non confermato. Verifica nuovamente."]
  })[idioma];
  async function recuperarOperacion() {
    if (!contexto || pendiente?.tipo !== "operacion" || recuperandoRef.current) return;
    recuperandoRef.current = true; setRecuperando(true); setMensajeRecuperacion("");
    const ctx = contexto;
    const id = pendiente.solicitud.solicitudId;
    try {
      const bloqueo = await ejecutarConBloqueoEscaner(ctx, async () => {
        const actual = recuperarSolicitudPendiente(ctx);
        if (!actual.success || actual.pendiente?.tipo !== "operacion" || actual.pendiente.solicitud.solicitudId !== id) return;
        const r = await recuperarEstadoOperacionEscaner(actual.pendiente.solicitud, ctx);
        if (!r.success || r.solicitudId !== id) { setMensajeRecuperacion(tr[6]); return; }
        if (r.estado === "incomplete" || r.estado === "not_found") {
          setMensajeRecuperacion(tr[r.estado === "incomplete" ? 4 : 5]); return;
        }
        const limpieza = eliminarSolicitudResuelta(ctx, id);
        if (!limpieza.success || limpieza.pendiente !== null) { setMensajeRecuperacion(tr[6]); return; }
        window.alert(tr[r.estado === "processed" ? 1 : r.estado === "cancelled" ? 2 : 3]);
        window.location.reload();
      });
      if (!bloqueo.success) setMensajeRecuperacion(tr[6]);
      leerPendiente(ctx);
    } catch { setMensajeRecuperacion(tr[6]); }
    finally { recuperandoRef.current = false; setRecuperando(false); }
  }
  const bloqueoCanje = estadoCanje === "enviando" || estadoCanje === "incierto";
  async function cargarPremios(id: string) {
    if (!permisosRef.current.puedeCanjear || !contexto) return;
    // Una lectura nueva invalida cualquier consulta anterior de recompensas.
    const consultaPremios = ++consultaPremiosRef.current;
    premiosOcupado.current = true;
    const generacion = solicitudRef.current;
    setEstadoPremios("cargando");
    try {
      const r = await consultarRecompensasEscaner(id, contexto);
      if (!permisosRef.current.puedeCanjear || generacion !== solicitudRef.current || consultaPremios !== consultaPremiosRef.current) return;
      if (r.success === true) { setPremios(r.recompensas); setHoraPremios(r.server_time); setVersionPremios(v=>v+1); setEstadoPremios("listo"); }
      else { setPremios([]); setHoraPremios(""); setEstadoPremios("error"); }
    } catch {
      if (generacion === solicitudRef.current && consultaPremios === consultaPremiosRef.current) {
        setPremios([]); setHoraPremios(""); setEstadoPremios("error");
      }
    }
    finally { if (consultaPremios === consultaPremiosRef.current) premiosOcupado.current = false; }
  }
  function abrirPremios() {
    if (!permisosRef.current.puedeCanjear || !cliente || envioRef.current || actualizandoRef.current || formularioAbierto || bloqueoCanje || canjeOcupado.current || premiosOcupado.current) return;
    setPremiosAbiertos(true); setEstadoCanje("inicial"); canjeRef.current = null;
    void cargarPremios(cliente.id);
  }
  async function ejecutarCanje(soloConsulta: boolean, recompensa?: RecompensaEscaner) {
    if (!permisosRef.current.puedeCanjear || !contexto || !protegido || soloConsulta || !cliente || canjeOcupado.current || premiosOcupado.current || envioRef.current || actualizandoRef.current || !premiosAbiertos) return;
    if (!canjeRef.current) {
      if (soloConsulta || estadoCanje !== "inicial" || estadoPremios !== "listo" || !recompensa || !premios.some(r=>r.earned_reward_id===recompensa.earned_reward_id && r.can_redeem && r.status==="available")) return;
      try { canjeRef.current = {clienteId:cliente.id,recompensaId:recompensa.earned_reward_id,solicitudId:crypto.randomUUID()}; }
      catch { setEstadoCanje("rechazado"); return; }
    }
    const solicitud = canjeRef.current;
    if (solicitud.clienteId !== cliente.id) return;
    canjeOcupado.current = true; setEstadoCanje("enviando");
    try {
      const envio = await enviarSolicitudProtegida(contexto, {version:1,tipo:"canje",...contexto,creadaEn:new Date().toISOString(),solicitud}, () => confirmarCanjeEscaner(solicitud, contexto), r => canjeDefinitivo(r, solicitud.solicitudId));
      leerPendiente(contexto);
      if (!envio.success || envio.pendienteConservada) { setEstadoCanje("incierto"); return; }
      const r = envio.resultado;
      if (r.solicitudId !== solicitud.solicitudId) { setEstadoCanje("incierto"); return; }
      if (r.success === true) { setEstadoCanje("confirmado"); canjeRef.current=null; await cargarPremios(cliente.id); }
      else if (["RECOMPENSA_VENCIDA","RECOMPENSA_REVERTIDA","RECOMPENSA_YA_RECLAMADA","SOLICITUD_CANCELADA"].includes(r.code)) { setEstadoCanje("rechazado"); canjeRef.current=null; await cargarPremios(cliente.id); }
      else setEstadoCanje("incierto");
    } catch { setEstadoCanje("incierto"); }
    finally { canjeOcupado.current=false; }
  }
  const bloqueadoRegistro = registro === "enviando" || registro === "incierto" || registro === "confirmado";
  async function confirmarOperacion() {
    if (!contexto || !protegido || registro === "incierto" || registro === "rechazado" || envioRef.current || registro === "confirmado" || !cliente || !operacionPreparada || !puedeConfirmar) return;
    if (!operacionRef.current) {
      try {
        operacionRef.current = { clienteId: cliente.id, programaId: !soloGeneral && programaCompatible ? programaSeleccionado!.program_id : null, solicitudId: crypto.randomUUID(), datos: { ...operacionPreparada } };
      } catch { setRegistro("referencia"); return; }
    }
    const solicitud = operacionRef.current;
    envioRef.current = true;
    setRegistro("enviando");
    try {
      const envio = await enviarSolicitudProtegida(contexto, {version:1,tipo:"operacion",...contexto,creadaEn:new Date().toISOString(),solicitud}, () => registrarOperacionEscaner(solicitud, contexto), r => r.solicitudId === solicitud.solicitudId && r.success === true && r.resultado.request_id === solicitud.solicitudId);
      leerPendiente(contexto);
      if (!envio.success || envio.pendienteConservada) { setRegistro("incierto"); return; }
      const respuesta = envio.resultado;
      if (respuesta.solicitudId !== solicitud.solicitudId) setRegistro("incierto");
      else if (respuesta.success === true) {
        // Conservar los datos exactos de la solicitud que el servidor confirmó.
        const puntosRecibidos = respuesta.resultado.general_points;
        setComprobante({
          solicitud: { ...solicitud, datos: { ...solicitud.datos } },
          programaNombre: solicitud.programaId ? programaSeleccionado?.name ?? null : null,
          puntosGenerales: typeof puntosRecibidos === "number" &&
            Number.isSafeInteger(puntosRecibidos) && puntosRecibidos >= 0
              ? puntosRecibidos : null,
        });
        setRegistro("confirmado");
        setFormularioAbierto(false);
        setOperacionPreparada(null);
        await refrescarCliente(solicitud.clienteId);
      }
      else if (respuesta.code === "RESULTADO_NO_CONFIRMADO") setRegistro("incierto");
      else setRegistro("rechazado");
    } catch { setRegistro("incierto"); }
    finally { envioRef.current = false; }
  }
  async function refrescarCliente(clienteId: string) {
    if (actualizandoRef.current) return;
    if (!contexto || !codigoQRRef.current) { setActualizacion("error"); return; }
    const qr = codigoQRRef.current;
    actualizandoRef.current = true;
    const generacion = solicitudRef.current;
    const consulta = ++consultaRef.current;
    setActualizacion("cargando");
    try {
      const respuesta = await actualizarClienteEscaner(clienteId, contexto, qr);
      if (generacion !== solicitudRef.current || consulta !== consultaRef.current) return;
      if (respuesta.success === true && respuesta.cliente.id === clienteId && respuesta.configuracion.customer_id === clienteId && respuesta.configuracion.business_id === configuracion?.business_id) {
        setCliente(respuesta.cliente);
        setConfiguracion(respuesta.configuracion);
        setSeleccionado(null);
        setEstadoProgramas("listo");
        // Solo consultar: no registrar ni entregar recompensas desde este aviso.
        await cargarPremios(clienteId);
        if (generacion !== solicitudRef.current || consulta !== consultaRef.current) return;
        setActualizacion("listo");
      } else { setActualizacion("error"); }
    } catch {
      if (generacion === solicitudRef.current && consulta === consultaRef.current) setActualizacion("error");
    } finally { actualizandoRef.current = false; }
  }
  function nuevaOperacion() {
    if (registro !== "confirmado" || actualizacion !== "listo" || envioRef.current || actualizandoRef.current) return;
    cerrarFormulario();
    setSeleccionado(null);
  }
  const formularioRef = useRef<HTMLDivElement>(null);
  const textosOperacion = TEXTOS_OPERACION[idioma] ?? TEXTOS_OPERACION.ES;
  const ocupadoRef = useRef(false);
  const solicitudRef = useRef(0);
  const consultaRef = useRef(0);
  const soloGeneral = configuracion?.accumulation_mode === "general_only";
  const reglaGeneral = soloGeneral ? configuracion?.general_points_rule ?? undefined : undefined;
  const programaSeleccionado = soloGeneral ? undefined : configuracion?.programs.find(p => p.program_id === seleccionado);

  const modoValido = !!configuracion && ["single", "general_only", "multiple_programs", "general_and_programs"].includes(configuracion.accumulation_mode);
  const puedePreparar = protegido && !premiosAbiertos && estado === "identificado" && !!cliente && estadoProgramas === "listo" && !!configuracion?.loyalty_engine_enabled && modoValido;
  const evaluaciones: Record<string, { elegible: boolean; mensaje: string }> = {};
  if (operacionPreparada && configuracion && !soloGeneral) {
    const datos = operacionPreparada;
    for (const programa of configuracion.programs) {
      const r = evaluarProgramaParaOperacion(programa, datos);
      evaluaciones[programa.program_id] = {
        elegible: r.elegible,
        mensaje: r.elegible ? flujo.compatible : r.codigo === "VALIDACION_SERVIDOR_REQUERIDA" ? flujo.pendiente : mensajeValidacionOperacion(idioma, r.codigo),
      };
    }
  }
  const reglaCompatible = !!operacionPreparada && !!reglaGeneral && validarReglaGeneral(reglaGeneral, operacionPreparada).estado !== "incompatible";
  const programaCompatible = !!programaSeleccionado && evaluaciones[programaSeleccionado.program_id]?.elegible === true;
  const hayProgramaCompatible = Object.values(evaluaciones).some(e => e.elegible);
  // Solo una compra con importe positivo y datos comerciales válidos puede
  // confirmarse sin un programa aplicable. No se fuerzan puntos ni selección.
  const compraComercialValida = !!operacionPreparada &&
    operacionPreparada.operation_type === "purchase" &&
    operacionPreparada.purchase_amount !== null &&
    Number.isFinite(operacionPreparada.purchase_amount) &&
    operacionPreparada.purchase_amount > 0 &&
    /^[A-Z]{3}$/.test(operacionPreparada.currency_code) &&
    operacionPreparada.currency_code === configuracion?.currency_code &&
    (operacionPreparada.product_quantity === null ||
      (Number.isSafeInteger(operacionPreparada.product_quantity) &&
       operacionPreparada.product_quantity > 0 &&
       operacionPreparada.product_quantity <= 2147483647));
  const compraSinProgramaAplicable = compraComercialValida &&
    (soloGeneral || (!hayProgramaCompatible && seleccionado === null));
  const puedeConfirmar = puedePreparar && formularioAbierto && !!operacionPreparada &&
    ((soloGeneral ? reglaCompatible : programaCompatible) || compraSinProgramaAplicable);
  const confirmacionRef = useRef<HTMLElement>(null);
  function seleccionarPrograma(id: string | null) {
    if (!puedePreparar || !formularioAbierto || !operacionPreparada || soloGeneral || bloqueadoRegistro || envioRef.current || operacionRef.current || registro === "rechazado") return;
    if (id !== null && evaluaciones[id]?.elegible !== true) return;
    setSeleccionado(id);
    if (id) requestAnimationFrame(() => confirmacionRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }


  function cerrarFormulario() {
    if (envioRef.current || actualizandoRef.current || registro === "incierto") return;
    operacionRef.current = null; setComprobante(null); setRegistro("inicial"); setActualizacion("inicial");
    setFormularioAbierto(false);
    setOperacionPreparada(null);
    setSeleccionado(null);
  }
  function abrirFormulario() {
    if (!puedePreparar || bloqueadoRegistro || formularioAbierto) return;
    setFormularioAbierto(true);
    requestAnimationFrame(() => formularioRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }
  function limpiarProgramas() {
    codigoQRRef.current = null;
    cerrarFormulario();
    consultaPremiosRef.current += 1;
    premiosOcupado.current = false;
    setPremios([]); setHoraPremios(""); setEstadoPremios("inicial");
    consultaRef.current += 1;
    setEstadoProgramas("inicial"); setErrorProgramas(null); setConfiguracion(null); setSeleccionado(null);
  }
  async function cargarProgramas(clienteId: string, solicitud: number) {
    if (!contexto || solicitud !== solicitudRef.current) return;
    cerrarFormulario();
    const consulta = ++consultaRef.current;
    setEstadoProgramas("cargando"); setErrorProgramas(null); setConfiguracion(null); setSeleccionado(null);
    try {
      const resultado = await consultarProgramasEscaner(clienteId, contexto);
      if (solicitud !== solicitudRef.current || consulta !== consultaRef.current) return;
      if (resultado.success === true) {
        if (resultado.configuracion.customer_id !== clienteId || resultado.configuracion.business_id !== contexto.negocioId) { setErrorProgramas("ERROR_SERVIDOR"); setEstadoProgramas("error"); return; }
        setConfiguracion(resultado.configuracion); setEstadoProgramas("listo");
        // Permite ver recompensas ya obtenidas al identificar al cliente,
        // incluso si no se realiza ninguna compra nueva.
        await cargarPremios(clienteId);
      } else { setErrorProgramas(resultado.code); setEstadoProgramas("error"); }
    } catch {
      if (solicitud === solicitudRef.current && consulta === consultaRef.current) { setErrorProgramas("ERROR_SERVIDOR"); setEstadoProgramas("error"); }
    }
  }
  async function recibirCodigo(codigo: string) {
    if (!contexto || !protegido || ocupadoRef.current) return;
    ocupadoRef.current = true;
    const solicitud = ++solicitudRef.current;
    limpiarProgramas(); setCliente(null); setError(null); setEstado("procesando");
    try {
      const resultado = await identificarClienteQR(codigo, contexto);
      if (solicitud !== solicitudRef.current) return;
      if (resultado.success === true) {
        codigoQRRef.current = codigo.trim();
        setCliente(resultado.customer); setEstado("identificado");
        await cargarProgramas(resultado.customer.id, solicitud);
      } else { setError(resultado.code); setEstado("error"); }
    } catch {
      if (solicitud === solicitudRef.current) { setError("ERROR_SERVIDOR"); setEstado("error"); }
    } finally { if (solicitud === solicitudRef.current) ocupadoRef.current = false; }
  }
  function reiniciarEscaner() {
    if (!contexto) { window.location.reload(); return; }
    if (envioRef.current || actualizandoRef.current || registro === "incierto" || premiosAbiertos || canjeOcupado.current) return;
    solicitudRef.current += 1; ocupadoRef.current = false;
    limpiarProgramas(); setCliente(null); setError(null); setEstado("inicial");
  }
  function mensajeError() {
    switch (error) { case "QR_INVALIDO": return t.codigoInvalido; case "SESION_REQUERIDA": return textos.sesion; case "ACCESO_DENEGADO": return textos.acceso; default: return textos.error; }
  }
  function mensajeErrorProgramas() {
    switch (errorProgramas) { case "SESION_REQUERIDA": return textos.sesion; case "ACCESO_DENEGADO": return textos.acceso; case "CLIENTE_INVALIDO": return textos.clienteInvalido; default: return textos.errorProgramas; }
  }
  // La lista autorizada del servidor es la evidencia de una recompensa
  // obtenida. No deducimos premios solo a partir de los ciclos completados.
  const recompensasDisponibles = estadoPremios === "listo" && Number.isFinite(Date.parse(horaPremios))
    ? premios.filter(r => r.status === "available" && r.can_redeem && Date.parse(r.expires_at) > Date.parse(horaPremios))
    : [];
  const verAvisoRecompensas = puedeCanjear && protegido && !formularioAbierto && !premiosAbiertos &&
    registro !== "incierto" && registro !== "enviando" && actualizacion !== "cargando" &&
    recompensasDisponibles.length > 0;
  const verComprobante = registro === "confirmado" && comprobante?.solicitud.clienteId === cliente?.id
    ? comprobante : null;
  return (
    <main className="fp-escaner-qr mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-xs opacity-70">{t.clientes} / {t.escanear}</p><h1 className="mt-2 flex items-center gap-3 text-2xl font-bold sm:text-3xl"><ScanLine size={28} className="shrink-0 text-blue-500" />{t.titulo}</h1><p className="mt-2 text-sm opacity-75">{t.descripcion}</p></div>
      </header>
      {!protegido && <section role="alert" className="space-y-3 rounded-xl border border-amber-500 p-4">
        <p>{pendiente ? tp[2] : contexto ? tp[1] : tp[0]}</p>
        {pendiente && <p className="break-words">{pendiente.solicitud.solicitudId}</p>}
        {pendiente?.tipo === "operacion" && <button type="button" disabled={recuperando} onClick={()=>void recuperarOperacion()} className="rounded-lg border px-3 py-2">{tr[0]}</button>}
        {mensajeRecuperacion && <p role="status">{mensajeRecuperacion}</p>}
        {pendiente?.tipo === "canje" && !puedeCanjear && <p>{textos.acceso}</p>}
        {pendiente?.tipo === "canje" && <button type="button" disabled={recuperando || !puedeCanjear} onClick={()=>void recuperarCanje()} className="rounded-lg border px-3 py-2">{tp[3]}</button>}
      </section>}
      <div className="grid items-start gap-4 lg:grid-cols-[1.3fr_1fr]">
        <section className="rounded-2xl border border-slate-500/30 p-4 sm:p-5">
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><ScanLine size={21} className="text-blue-500" />{t.escanear}</h2>
          {estado === "inicial" && <CamaraEscaner idioma={idioma} onCodigo={recibirCodigo} bloqueado={!protegido} />}
          {estado === "procesando" && <div role="status" className="rounded-xl border border-blue-500/30 p-8 text-center"><LoaderCircle size={48} className="mx-auto animate-spin text-blue-500" /><p className="mt-4 text-sm font-medium">{t.procesando}</p></div>}
          {estado === "error" && <div className="space-y-4"><div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/5 p-6 text-center"><AlertCircle size={44} className="mx-auto text-red-500" /><p className="mt-4 text-sm font-medium">{mensajeError()}</p></div>{error === "SESION_REQUERIDA" ? <Link href="/login" className="block rounded-lg bg-blue-600 px-4 py-3 text-center font-medium text-white">{textos.volver}</Link> : <button type="button" disabled={premiosAbiertos || registro === "enviando" || registro === "incierto" || actualizacion === "cargando"} onClick={reiniciarEscaner} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white"><RefreshCw size={18} />{t.reintentar}</button>}</div>}
          {estado === "identificado" && cliente && <div className="space-y-4">
            <div role="status" className="flex items-center gap-2 rounded-lg border border-teal-500/30 bg-teal-500/5 p-3 text-sm font-semibold"><CheckCircle2 size={21} className="shrink-0 text-teal-500" />{t.identificado}</div>
            <div className="rounded-xl border border-slate-500/30 p-4"><div className="flex items-center gap-3"><div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-500/15"><UserRound size={30} className="text-blue-500" /></div><h3 className="min-w-0 break-words text-lg font-bold">{cliente.full_name}</h3></div><div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4"><p className="flex items-center gap-2 text-sm opacity-80"><Star size={18} className="text-amber-500" />{(registro === "confirmado" && actualizacion !== "listo") || registro === "incierto" ? c[8] : textos.puntos}</p><p className="mt-2 text-3xl font-bold text-amber-500">{new Intl.NumberFormat(LOCALES[idioma] ?? LOCALES.ES).format(cliente.points_balance)}</p></div></div>
            {registro === "confirmado" && <div ref={comprobanteRef} role="status" className="scroll-mt-24 space-y-3 rounded-xl border border-teal-500/40 p-4 text-sm">
              <p className="flex items-center gap-2"><CheckCircle2 size={20} className="shrink-0 text-teal-500" />{actualizacion === "listo" ? a[1] : actualizacion === "error" ? a[2] : a[0]}</p>
              {verComprobante && <div className="fp-recibo">
                <div className="fp-recibo-titulo"><ShoppingBag size={19} /><strong>{reciboTextos.titulo}</strong></div>
                {verComprobante.solicitud.datos.purchase_amount !== null && <div className="fp-recibo-monto">
                  <p>{reciboTextos.importe}</p>
                  <strong>{importeConfirmado(verComprobante.solicitud.datos, localeRecibo)}</strong>
                </div>}
                <dl>
                  <div><dt>{reciboTextos.tipo}</dt><dd>{reciboTextos.tipos[verComprobante.solicitud.datos.operation_type === "visit" ? "visit" : verComprobante.solicitud.datos.operation_type === "service" ? "service" : "purchase"]}</dd></div>
                  {verComprobante.solicitud.datos.product_quantity !== null && <div><dt>{reciboTextos.cantidad}</dt><dd>{new Intl.NumberFormat(localeRecibo).format(verComprobante.solicitud.datos.product_quantity)}</dd></div>}
                  {verComprobante.solicitud.datos.service_name && <div><dt>{reciboTextos.servicio}</dt><dd>{verComprobante.solicitud.datos.service_name}</dd></div>}
                  {verComprobante.solicitud.datos.monthly_period && <div><dt>{reciboTextos.periodo}</dt><dd>{verComprobante.solicitud.datos.monthly_period}</dd></div>}
                  <div><dt>{reciboTextos.programa}</dt><dd>{verComprobante.solicitud.programaId ? verComprobante.programaNombre ?? verComprobante.solicitud.programaId : compraTextos.sinPrograma}</dd></div>
                  {verComprobante.puntosGenerales !== null && <div><dt>{compraTextos.puntos}</dt><dd>{new Intl.NumberFormat(localeRecibo).format(verComprobante.puntosGenerales)}</dd></div>}
                </dl>
                <p className="fp-confirm-ref">{c[6]}: {verComprobante.solicitud.solicitudId}</p>
              </div>}
              {actualizacion === "error" && <button type="button" onClick={() => void refrescarCliente(cliente.id)} className="min-h-11 w-full rounded-lg border border-blue-500 px-3 py-2">{a[3]}</button>}
              {actualizacion === "listo" && <button type="button" onClick={nuevaOperacion} className="min-h-11 w-full rounded-lg bg-blue-600 px-3 py-2 text-white">{a[4]}</button>}
            </div>}
            {verAvisoRecompensas && <div role="status" className="fp-reward-available">
              <div className="fp-reward-heading">
                <span className="fp-reward-icon"><Gift size={24}/></span>
                <div><h3>{reciboTextos.meta}</h3><p>{reciboTextos.disponible}</p></div>
              </div>
              <div className="fp-reward-list">
                {recompensasDisponibles.map(r => <div key={r.earned_reward_id} className="fp-reward-item">
                  <strong>{r.reward_name}</strong>
                  <p>{reciboTextos.hasta}: {fechaLimiteRecompensa(r.expires_at, localeRecibo, configuracion?.time_zone ?? "UTC")}</p>
                </div>)}
              </div>
              <p className="fp-reward-note">{reciboTextos.aviso}</p>
            </div>}
            {puedeCanjear && registro === "confirmado" && estadoPremios === "error" && <p role="status" className="text-sm opacity-75">{reciboTextos.error}</p>}
            {programaSeleccionado && <div role="status" className="rounded-xl border border-blue-500/40 bg-blue-500/5 p-3"><p className="text-xs opacity-75">{textos.seleccion}</p><p className="mt-1 break-words font-semibold">{programaSeleccionado.name}</p></div>}
            <div className="space-y-2">
              <button type="button" disabled={!puedePreparar || bloqueadoRegistro || formularioAbierto} onClick={abrirFormulario} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"><ShoppingBag size={19} />{flujo.compra}</button>
              {!formularioAbierto && !bloqueadoRegistro && <p className="text-xs opacity-75">{flujo.captura}</p>}
              {puedeCanjear && <button type="button" disabled={!protegido || premiosAbiertos || formularioAbierto || registro === "enviando" || registro === "incierto" || actualizacion === "cargando" || estadoPremios === "cargando" || !configuracion} onClick={abrirPremios} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-amber-500/50 px-4 py-3 text-sm font-medium disabled:opacity-50"><Gift size={19} />{t.recompensas}</button>}
              {puedeClientes && <button type="button" disabled={!protegido || premiosAbiertos || formularioAbierto || registro === "enviando" || registro === "incierto" || actualizacion === "cargando" || bloqueoCanje} onClick={() => {
                if (!permisosRef.current.puedeClientes || envioRef.current || actualizandoRef.current || canjeOcupado.current || premiosOcupado.current || (operacionRef.current && registro !== "confirmado") || canjeRef.current) return;
                window.location.assign(`/panel/clientes?cliente=${encodeURIComponent(cliente.id)}&origen=qr`);
              }} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-500/40 px-4 py-3 text-sm font-medium hover:bg-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60"><UserRound size={19} />{t.perfil}</button>}
            </div>
            <button type="button" disabled={premiosAbiertos || registro === "enviando" || registro === "incierto" || actualizacion === "cargando"} onClick={reiniciarEscaner} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-blue-500 px-4 py-3 text-sm font-medium hover:bg-blue-500/10"><RefreshCw size={18} />{registro === "confirmado" && actualizacion === "listo" ? flujo.otra : t.otroCliente}</button>
          </div>}
        </section>
        <div className="space-y-4">
          {puedeClientes && <section className="rounded-2xl border border-slate-500/30 p-5"><h2 className="flex items-center gap-2 font-semibold"><Search size={21} className="text-blue-500" />{t.busquedaManual}</h2><p className="mt-3 text-sm leading-relaxed opacity-75">{t.ayudaBusqueda}</p><Link href="/panel/clientes" className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-lg border border-blue-500 px-4 py-3 text-center text-sm font-medium hover:bg-blue-500/10"><Search size={17} />{t.consultarClientes}</Link></section>}
          <section className="rounded-2xl border border-teal-500/30 bg-teal-500/5 p-5"><h2 className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={22} className="shrink-0 text-teal-500" />{t.seguridad}</h2><p className="mt-2 text-sm leading-relaxed opacity-75">{t.ayudaSeguridad}</p></section>
        </div>
      </div>
      {estado === "identificado" && cliente && (estadoProgramas !== "listo" || !formularioAbierto) && <section className="rounded-2xl border border-slate-500/30 p-4 sm:p-5">
        {estadoProgramas === "cargando" && <div role="status" className="flex items-center justify-center gap-3 p-6 text-sm"><LoaderCircle size={25} className="animate-spin text-blue-500" />{textos.cargando}</div>}
        {estadoProgramas === "error" && <div className="space-y-3"><div role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm"><AlertCircle size={22} className="shrink-0 text-red-500" />{mensajeErrorProgramas()}</div>{errorProgramas === "SESION_REQUERIDA" ? <Link href="/login" className="inline-flex rounded-lg bg-blue-600 px-4 py-3 text-sm text-white">{textos.volver}</Link> : <button type="button" onClick={() => void cargarProgramas(cliente.id, solicitudRef.current)} className="inline-flex items-center gap-2 rounded-lg border border-blue-500 px-4 py-3 text-sm"><RefreshCw size={18} />{t.reintentar}</button>}</div>}
        {estadoProgramas === "listo" && configuracion && !formularioAbierto && <SelectorProgramasEscaner idioma={idioma} configuracion={configuracion} seleccionado={null} onSeleccionar={()=>{}} bloqueado soloLectura descripcionOperacion={flujo.captura} />}
      </section>}
      {puedeCanjear && premiosAbiertos && cliente && configuracion && <section className="space-y-4 rounded-2xl border border-slate-500/30 p-4 sm:p-5">
        <button type="button" disabled={bloqueoCanje || estadoPremios === "cargando"} onClick={()=>{if(canjeOcupado.current || premiosOcupado.current || canjeRef.current) return; setPremiosAbiertos(false);}} className="rounded-lg border border-slate-500/40 px-4 py-2 disabled:opacity-50">{tc[0]}</button>
        {estadoCanje === "confirmado" && <p role="status" className="text-teal-600 dark:text-teal-400">{tc[3]}</p>}
        {estadoCanje === "rechazado" && <p role="alert">{tc[7]}</p>}
        {estadoCanje === "incierto" && <div role="alert" className="space-y-2 rounded-lg border border-amber-500 p-3"><p>{tc[4]}</p></div>}
        {estadoPremios === "cargando" && <p role="status">{tc[1]}</p>}
        {estadoPremios === "error" && <div role="alert"><p>{tc[2]}</p><button type="button" disabled={bloqueoCanje} onClick={()=>void cargarPremios(cliente.id)} className="rounded-lg border px-3 py-2">{tc[8]}</button></div>}
        {estadoPremios === "listo" && <RecompensasClienteEscaner key={versionPremios} idioma={idioma} clienteNombre={cliente.full_name} recompensas={premios} serverTime={horaPremios} timeZone={configuracion.time_zone ?? "UTC"} bloqueado={!protegido || bloqueoCanje || estadoCanje !== "inicial"} onConfirmar={r=>void ejecutarCanje(false,r)}/>}
        {estadoPremios === "listo" && !bloqueoCanje && estadoCanje !== "inicial" && <button type="button" onClick={()=>{setEstadoCanje("inicial");void cargarPremios(cliente.id);}} className="rounded-lg border px-3 py-2">{tc[8]}</button>}
      </section>}
      {(puedePreparar || !!operacionPreparada) && formularioAbierto && cliente && configuracion && (
        <div ref={formularioRef} className="scroll-mt-24 space-y-3">
          <p className="flex items-center gap-2 text-sm font-medium"><UserRound size={18} className="text-blue-500" />{cliente.full_name}</p>
          <div hidden={!!operacionPreparada}><FormularioOperacionEscaner
            key={`${cliente.id}:${reglaGeneral?.rule_id ?? "captura"}`}
            idioma={idioma}
            capturaInicial={true}
            reglaGeneral={reglaGeneral}
            moneda={configuracion.currency_code}
            bloqueado={!puedePreparar || !!operacionPreparada}
            onCancelar={cerrarFormulario}
            onPreparar={datos => { if (puedePreparar && !operacionRef.current) { setSeleccionado(null); setOperacionPreparada({...datos}); requestAnimationFrame(() => formularioRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })); } }}
          /></div>
          {operacionPreparada && !soloGeneral && <div className="space-y-3">
            <div className="rounded-xl border border-blue-500/30 p-4"><p className="font-medium">{compraSinProgramaAplicable ? compraTextos.sinPrograma : flujo.seleccion}</p>{operacionPreparada.purchase_amount !== null && <p className="mt-3 text-2xl font-bold">{new Intl.NumberFormat(LOCALES[idioma] ?? LOCALES.ES,{style:"currency",currency:operacionPreparada.currency_code,currencyDisplay:"code"}).format(operacionPreparada.purchase_amount)}</p>}</div>
            {hayProgramaCompatible && configuracion.accumulation_mode !== "single" && <p className="text-sm opacity-75">{flujo.uno}</p>}
            <SelectorProgramasEscaner idioma={idioma} configuracion={configuracion} seleccionado={seleccionado}
              onSeleccionar={programa => seleccionarPrograma(programa?.program_id ?? null)}
              evaluaciones={evaluaciones} descripcionOperacion={compraSinProgramaAplicable ? compraTextos.sinPrograma : flujo.seleccion}
              bloqueado={!protegido || bloqueadoRegistro || registro === "rechazado"} />
            {compraSinProgramaAplicable ? <p role="status" className="rounded-xl border border-teal-500/40 p-4">{compraTextos.noAplica}</p> : !hayProgramaCompatible ? <p role="alert" className="rounded-xl border border-amber-500 p-4">{flujo.noAplica}</p> : !programaCompatible ? <p role="status" className="text-sm opacity-75">{flujo.seleccionar}</p> : null}
            {!bloqueadoRegistro && !programaCompatible && !compraSinProgramaAplicable && <button type="button" onClick={cerrarFormulario} className="min-h-11 w-full rounded-lg border border-blue-500 px-4 py-3">{textosOperacion.editar}</button>}
          </div>}
          {operacionPreparada && (soloGeneral || programaSeleccionado || compraSinProgramaAplicable) && <section ref={confirmacionRef} className="fp-confirmacion" aria-label={c[0]}>
            <header className="fp-confirm-header"><span className="fp-confirm-icon"><ShoppingBag size={24}/></span><div><h2>{c[0]}</h2><p>{programaSeleccionado?.name ?? (reglaCompatible ? reglaGeneral?.name : undefined) ?? compraTextos.sinPrograma}</p></div></header>
            <div className="fp-confirm-cliente"><UserRound size={24}/><strong>{cliente.full_name}</strong><CheckCircle2 size={20} color="#14B8A6"/></div>
            <div className="fp-confirm-resumen">
              {operacionPreparada.purchase_amount !== null && <strong className="fp-confirm-importe">{new Intl.NumberFormat(({ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"})[idioma],{style:"currency",currency:operacionPreparada.currency_code,currencyDisplay:"narrowSymbol"}).format(operacionPreparada.purchase_amount)} {operacionPreparada.currency_code}</strong>}
              <dl>{[[({ES:"Tipo de operación",EN:"Transaction type",PT:"Tipo de operação",FR:"Type d’opération",IT:"Tipo di operazione"})[idioma],({ES:["Compra","Visita","Servicio"],EN:["Purchase","Visit","Service"],PT:["Compra","Visita","Serviço"],FR:["Achat","Visite","Service"],IT:["Acquisto","Visita","Servizio"]})[idioma][["purchase","visit","service"].indexOf(operacionPreparada.operation_type)]],[({ES:"Cantidad de productos",EN:"Product quantity",PT:"Quantidade de produtos",FR:"Quantité de produits",IT:"Quantità prodotti"})[idioma],operacionPreparada.product_quantity],[({ES:"Servicio",EN:"Service",PT:"Serviço",FR:"Service",IT:"Servizio"})[idioma],operacionPreparada.service_name],[({ES:"Periodo",EN:"Period",PT:"Período",FR:"Période",IT:"Periodo"})[idioma],operacionPreparada.monthly_period]].filter(([,v])=>v!==null && v!==undefined).map(([k,v])=><div key={String(k)}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
            {soloGeneral && reglaGeneral && reglaCompatible && <div className="fp-confirm-puntos"><Star size={25} color="#F5B942"/><div><p>{({ES:"Puntos por operación (sujetos a validación)",EN:"Points per transaction (subject to validation)",PT:"Pontos por operação (sujeitos à validação)",FR:"Points par opération (sous réserve de validation)",IT:"Punti per operazione (soggetti a verifica)"})[idioma]}</p><strong>+{reglaGeneral.points_per_operation}</strong></div></div>}
            {soloGeneral && !reglaCompatible && (compraSinProgramaAplicable
              ? <p role="status" className="text-sm opacity-80">{compraTextos.generalNoAplica}</p>
              : <p role="alert">{flujo.regla}</p>)}
            <p role="status" className="fp-confirm-estado"><ShieldCheck size={20}/>{registro === "confirmado" ? a[1] : registro === "incierto" ? tp[2] : registro === "rechazado" ? c[5] : registro === "referencia" ? c[7] : registro === "enviando" ? c[1] : textosOperacion.preparado}</p>
            {operacionRef.current && <p className="fp-confirm-ref">{c[6]}: {operacionRef.current.solicitudId}</p>}
            {registro !== "confirmado" && registro !== "incierto" && <button type="button" className="fp-confirm-primary" disabled={!puedeConfirmar || registro === "enviando" || registro === "rechazado"} onClick={()=>void confirmarOperacion()}>{registro === "enviando" ? c[1] : c[0]}</button>}
            {registro === "incierto" && pendiente?.tipo === "operacion" && <button type="button" className="fp-confirm-primary" disabled={recuperando} onClick={()=>void recuperarOperacion()}>{tr[0]}</button>}
            {registro === "incierto" && !pendiente && <button type="button" className="fp-confirm-secondary" onClick={()=>window.location.reload()}>{t.reintentar}</button>}
            {!bloqueadoRegistro && <button type="button" className="fp-confirm-secondary" onClick={cerrarFormulario}>{textosOperacion.editar}</button>}
          </section>}
        </div>
      )}
      <style jsx global>{`
.fp-escaner-qr .fp-recibo{display:grid;gap:12px;padding:16px;border:1px solid rgba(20,184,166,.35);border-radius:12px;background:var(--fp-field,#111827);min-width:0;}
.fp-recibo-titulo{display:flex;align-items:center;gap:8px;color:#14B8A6;}
.fp-recibo-monto p{font-size:12px;color:var(--fp-muted,#94A3B8);}
.fp-recibo-monto strong{display:block;font-size:clamp(22px,4vw,30px);font-weight:750;overflow-wrap:anywhere;}
.fp-recibo dl{display:grid;gap:8px;border-top:1px solid var(--fp-border,#334155);padding-top:12px;}
.fp-recibo dl>div{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}
.fp-recibo dt{color:var(--fp-muted,#94A3B8);}
.fp-recibo dd{font-weight:600;text-align:right;overflow-wrap:anywhere;min-width:0;}
.fp-escaner-qr .fp-reward-available{display:grid;gap:14px;padding:16px;border:1px solid #F5B94280;background:rgba(245,185,66,.07);border-radius:14px;}
.fp-reward-heading{display:flex;gap:12px;align-items:center;}
.fp-reward-icon{display:grid;place-items:center;flex-shrink:0;width:44px;height:44px;border-radius:11px;background:#F5B942;color:#111827;}
.fp-reward-heading h3{font-size:18px;font-weight:700;}
.fp-reward-heading p,.fp-reward-note{font-size:13px;line-height:1.5;}
.fp-reward-list{display:grid;gap:8px;}
.fp-reward-item{display:grid;gap:6px;border:1px solid #F5B94255;background:var(--fp-surface,#1F2937);border-radius:10px;padding:12px;overflow-wrap:anywhere;}
.fp-reward-item strong{font-size:16px;}
.fp-reward-item p{font-size:12px;color:var(--fp-muted,#94A3B8);}

.fp-escaner-qr .fp-confirmacion {scroll-margin-top:96px;max-width:560px;margin:16px auto;padding:24px;border:1px solid var(--fp-border,#334155);border-radius:20px;display:grid;gap:18px;background:var(--fp-surface,#1F2937);box-shadow:0 8px 28px #00000012;}
.fp-confirm-header,.fp-confirm-cliente,.fp-confirm-puntos,.fp-confirm-estado {display:flex;align-items:center;gap:12px;}
.fp-confirm-header h2 {font-size:20px;font-weight:700;}.fp-confirm-header p,.fp-confirm-puntos p {font-size:13px;opacity:.8;}
.fp-confirm-icon {display:grid;place-items:center;width:48px;height:48px;background:#2563EB;color:white;border-radius:12px;flex-shrink:0;}
.fp-confirm-cliente {border-block:1px solid var(--fp-border,#334155);padding:14px 0;}.fp-confirm-cliente strong {flex:1;}
.fp-confirm-resumen {background:var(--fp-field,#111827);border-radius:14px;padding:16px;}.fp-confirm-importe {font-size:28px;display:block;margin-bottom:14px;}.fp-confirm-resumen dl>div {display:flex;justify-content:space-between;gap:12px;padding:8px 0;font-size:14px;}.fp-confirm-resumen dt {opacity:.8;}.fp-confirm-resumen dd {font-weight:600;text-align:right;overflow-wrap:anywhere;}
.fp-confirm-puntos {border:1px solid var(--fp-border,#334155);border-radius:12px;padding:14px;}.fp-confirm-puntos strong {font-size:24px;color:#D49A24;}.fp-confirm-estado {font-size:13px;}.fp-confirm-estado svg {flex-shrink:0;color:#14B8A6;}.fp-confirm-ref {font-size:11px;overflow-wrap:anywhere;opacity:.75;}
.fp-escaner-qr .fp-confirm-primary,.fp-escaner-qr .fp-confirm-secondary {border-radius:10px;padding:14px;font:inherit;font-weight:600;cursor:pointer;}.fp-escaner-qr .fp-confirm-primary {background:#2563EB;color:white;border:1px solid #2563EB;}.fp-escaner-qr .fp-confirm-secondary {background:transparent;color:inherit;border:1px solid var(--fp-border,#334155);}.fp-escaner-qr .fp-confirm-primary:disabled {opacity:.5;cursor:not-allowed;}
.fp-escaner-qr { color:var(--fp-text,#F9FAFB); }
.fp-escaner-qr h1,.fp-escaner-qr h2,.fp-escaner-qr h3,.fp-escaner-qr p,.fp-escaner-qr dl,.fp-escaner-qr dd { margin:0; }
.fp-escaner-qr section { background:var(--fp-surface,#1F2937); min-width:0; }
.fp-escaner-qr button[class*="rounded-"],.fp-escaner-qr a[class*="rounded-"] { font:inherit; text-decoration:none; }
.fp-escaner-qr button[class*="rounded-"] { color:inherit; background:var(--fp-surface,#1F2937); border:1px solid var(--fp-border,#334155); cursor:pointer; }
.fp-escaner-qr a {color:inherit;}
.fp-escaner-qr button:disabled {cursor:not-allowed;}
.fp-escaner-qr :is(button,a,input,select):focus-visible {outline:2px solid #14B8A6;outline-offset:3px;}
.fp-escaner-qr[class~="mx-auto"], .fp-escaner-qr [class~="mx-auto"] { margin-left:auto;margin-right:auto }
.fp-escaner-qr[class~="w-full"], .fp-escaner-qr [class~="w-full"] { width:100% }
.fp-escaner-qr[class~="max-w-5xl"], .fp-escaner-qr [class~="max-w-5xl"] { max-width:1024px }
.fp-escaner-qr[class~="flex"], .fp-escaner-qr [class~="flex"] { display:flex }
.fp-escaner-qr[class~="inline-flex"], .fp-escaner-qr [class~="inline-flex"] { display:inline-flex }
.fp-escaner-qr[class~="block"], .fp-escaner-qr [class~="block"] { display:block }
.fp-escaner-qr[class~="grid"], .fp-escaner-qr [class~="grid"] { display:grid }
.fp-escaner-qr[class~="flex-wrap"], .fp-escaner-qr [class~="flex-wrap"] { flex-wrap:wrap }
.fp-escaner-qr[class~="items-center"], .fp-escaner-qr [class~="items-center"] { align-items:center }
.fp-escaner-qr[class~="items-start"], .fp-escaner-qr [class~="items-start"] { align-items:start }
.fp-escaner-qr[class~="justify-center"], .fp-escaner-qr [class~="justify-center"] { justify-content:center }
.fp-escaner-qr[class~="justify-between"], .fp-escaner-qr [class~="justify-between"] { justify-content:space-between }
.fp-escaner-qr[class~="shrink-0"], .fp-escaner-qr [class~="shrink-0"] { flex-shrink:0 }
.fp-escaner-qr[class~="min-w-0"], .fp-escaner-qr [class~="min-w-0"] { min-width:0 }
.fp-escaner-qr[class~="break-words"], .fp-escaner-qr [class~="break-words"] { overflow-wrap:anywhere }
.fp-escaner-qr[class~="leading-relaxed"], .fp-escaner-qr [class~="leading-relaxed"] { line-height:1.6 }
.fp-escaner-qr[class~="text-center"], .fp-escaner-qr [class~="text-center"] { text-align:center }
.fp-escaner-qr[class~="border"], .fp-escaner-qr [class~="border"] { border:1px solid var(--fp-border,#334155) }
.fp-escaner-qr[class~="rounded-lg"], .fp-escaner-qr [class~="rounded-lg"] { border-radius:9px }
.fp-escaner-qr[class~="rounded-xl"], .fp-escaner-qr [class~="rounded-xl"] { border-radius:12px }
.fp-escaner-qr[class~="rounded-2xl"], .fp-escaner-qr [class~="rounded-2xl"] { border-radius:16px }
.fp-escaner-qr[class~="rounded-full"], .fp-escaner-qr [class~="rounded-full"] { border-radius:999px }
.fp-escaner-qr[class~="min-h-11"], .fp-escaner-qr [class~="min-h-11"] { min-height:44px }
.fp-escaner-qr[class~="h-14"], .fp-escaner-qr [class~="h-14"] { height:56px }
.fp-escaner-qr[class~="w-14"], .fp-escaner-qr [class~="w-14"] { width:56px }
.fp-escaner-qr[class~="scroll-mt-24"], .fp-escaner-qr [class~="scroll-mt-24"] { scroll-margin-top:96px }
.fp-escaner-qr[class~="font-bold"], .fp-escaner-qr [class~="font-bold"] { font-weight:700 }
.fp-escaner-qr[class~="font-semibold"], .fp-escaner-qr [class~="font-semibold"] { font-weight:600 }
.fp-escaner-qr[class~="font-medium"], .fp-escaner-qr [class~="font-medium"] { font-weight:500 }
.fp-escaner-qr[class~="text-xs"], .fp-escaner-qr [class~="text-xs"] { font-size:12px }
.fp-escaner-qr[class~="text-sm"], .fp-escaner-qr [class~="text-sm"] { font-size:14px }
.fp-escaner-qr[class~="text-lg"], .fp-escaner-qr [class~="text-lg"] { font-size:18px }
.fp-escaner-qr[class~="text-2xl"], .fp-escaner-qr [class~="text-2xl"] { font-size:24px }
.fp-escaner-qr[class~="text-3xl"], .fp-escaner-qr [class~="text-3xl"] { font-size:30px }
.fp-escaner-qr[class~="animate-spin"], .fp-escaner-qr [class~="animate-spin"] { animation:fpQrSpin 1s linear infinite }
.fp-escaner-qr[class~="gap-1"], .fp-escaner-qr [class~="gap-1"] { gap:4px }
.fp-escaner-qr[class~="gap-2"], .fp-escaner-qr [class~="gap-2"] { gap:8px }
.fp-escaner-qr[class~="gap-3"], .fp-escaner-qr [class~="gap-3"] { gap:12px }
.fp-escaner-qr[class~="gap-4"], .fp-escaner-qr [class~="gap-4"] { gap:16px }
.fp-escaner-qr[class~="gap-5"], .fp-escaner-qr [class~="gap-5"] { gap:20px }
.fp-escaner-qr[class~="gap-6"], .fp-escaner-qr [class~="gap-6"] { gap:24px }
.fp-escaner-qr[class~="gap-8"], .fp-escaner-qr [class~="gap-8"] { gap:32px }
.fp-escaner-qr[class~="gap-2.5"], .fp-escaner-qr [class~="gap-2.5"] { gap:10px }
.fp-escaner-qr[class~="p-1"], .fp-escaner-qr [class~="p-1"] { padding:4px }
.fp-escaner-qr[class~="p-2"], .fp-escaner-qr [class~="p-2"] { padding:8px }
.fp-escaner-qr[class~="p-3"], .fp-escaner-qr [class~="p-3"] { padding:12px }
.fp-escaner-qr[class~="p-4"], .fp-escaner-qr [class~="p-4"] { padding:16px }
.fp-escaner-qr[class~="p-5"], .fp-escaner-qr [class~="p-5"] { padding:20px }
.fp-escaner-qr[class~="p-6"], .fp-escaner-qr [class~="p-6"] { padding:24px }
.fp-escaner-qr[class~="p-8"], .fp-escaner-qr [class~="p-8"] { padding:32px }
.fp-escaner-qr[class~="p-2.5"], .fp-escaner-qr [class~="p-2.5"] { padding:10px }
.fp-escaner-qr[class~="px-1"], .fp-escaner-qr [class~="px-1"] { padding-inline:4px }
.fp-escaner-qr[class~="px-2"], .fp-escaner-qr [class~="px-2"] { padding-inline:8px }
.fp-escaner-qr[class~="px-3"], .fp-escaner-qr [class~="px-3"] { padding-inline:12px }
.fp-escaner-qr[class~="px-4"], .fp-escaner-qr [class~="px-4"] { padding-inline:16px }
.fp-escaner-qr[class~="px-5"], .fp-escaner-qr [class~="px-5"] { padding-inline:20px }
.fp-escaner-qr[class~="px-6"], .fp-escaner-qr [class~="px-6"] { padding-inline:24px }
.fp-escaner-qr[class~="px-8"], .fp-escaner-qr [class~="px-8"] { padding-inline:32px }
.fp-escaner-qr[class~="px-2.5"], .fp-escaner-qr [class~="px-2.5"] { padding-inline:10px }
.fp-escaner-qr[class~="py-1"], .fp-escaner-qr [class~="py-1"] { padding-block:4px }
.fp-escaner-qr[class~="py-2"], .fp-escaner-qr [class~="py-2"] { padding-block:8px }
.fp-escaner-qr[class~="py-3"], .fp-escaner-qr [class~="py-3"] { padding-block:12px }
.fp-escaner-qr[class~="py-4"], .fp-escaner-qr [class~="py-4"] { padding-block:16px }
.fp-escaner-qr[class~="py-5"], .fp-escaner-qr [class~="py-5"] { padding-block:20px }
.fp-escaner-qr[class~="py-6"], .fp-escaner-qr [class~="py-6"] { padding-block:24px }
.fp-escaner-qr[class~="py-8"], .fp-escaner-qr [class~="py-8"] { padding-block:32px }
.fp-escaner-qr[class~="py-2.5"], .fp-escaner-qr [class~="py-2.5"] { padding-block:10px }
.fp-escaner-qr[class~="mt-1"], .fp-escaner-qr [class~="mt-1"] { margin-top:4px }
.fp-escaner-qr[class~="mt-2"], .fp-escaner-qr [class~="mt-2"] { margin-top:8px }
.fp-escaner-qr[class~="mt-3"], .fp-escaner-qr [class~="mt-3"] { margin-top:12px }
.fp-escaner-qr[class~="mt-4"], .fp-escaner-qr [class~="mt-4"] { margin-top:16px }
.fp-escaner-qr[class~="mt-5"], .fp-escaner-qr [class~="mt-5"] { margin-top:20px }
.fp-escaner-qr[class~="mt-6"], .fp-escaner-qr [class~="mt-6"] { margin-top:24px }
.fp-escaner-qr[class~="mt-8"], .fp-escaner-qr [class~="mt-8"] { margin-top:32px }
.fp-escaner-qr[class~="mt-2.5"], .fp-escaner-qr [class~="mt-2.5"] { margin-top:10px }
.fp-escaner-qr[class~="mb-1"], .fp-escaner-qr [class~="mb-1"] { margin-bottom:4px }
.fp-escaner-qr[class~="mb-2"], .fp-escaner-qr [class~="mb-2"] { margin-bottom:8px }
.fp-escaner-qr[class~="mb-3"], .fp-escaner-qr [class~="mb-3"] { margin-bottom:12px }
.fp-escaner-qr[class~="mb-4"], .fp-escaner-qr [class~="mb-4"] { margin-bottom:16px }
.fp-escaner-qr[class~="mb-5"], .fp-escaner-qr [class~="mb-5"] { margin-bottom:20px }
.fp-escaner-qr[class~="mb-6"], .fp-escaner-qr [class~="mb-6"] { margin-bottom:24px }
.fp-escaner-qr[class~="mb-8"], .fp-escaner-qr [class~="mb-8"] { margin-bottom:32px }
.fp-escaner-qr[class~="mb-2.5"], .fp-escaner-qr [class~="mb-2.5"] { margin-bottom:10px }
.fp-escaner-qr[class~="space-y-1"] > * + *, .fp-escaner-qr [class~="space-y-1"] > * + * { margin-top:4px; }
.fp-escaner-qr[class~="space-y-2"] > * + *, .fp-escaner-qr [class~="space-y-2"] > * + * { margin-top:8px; }
.fp-escaner-qr[class~="space-y-3"] > * + *, .fp-escaner-qr [class~="space-y-3"] > * + * { margin-top:12px; }
.fp-escaner-qr[class~="space-y-4"] > * + *, .fp-escaner-qr [class~="space-y-4"] > * + * { margin-top:16px; }
.fp-escaner-qr[class~="space-y-5"] > * + *, .fp-escaner-qr [class~="space-y-5"] > * + * { margin-top:20px; }
.fp-escaner-qr[class~="opacity-70"], .fp-escaner-qr [class~="opacity-70"] { opacity:0.7 }
.fp-escaner-qr[class~="opacity-75"], .fp-escaner-qr [class~="opacity-75"] { opacity:0.75 }
.fp-escaner-qr[class~="opacity-80"], .fp-escaner-qr [class~="opacity-80"] { opacity:0.8 }
.fp-escaner-qr[class~="text-blue-500"], .fp-escaner-qr [class~="text-blue-500"] { color:rgb(37,99,235) }
.fp-escaner-qr[class~="border-blue-500"], .fp-escaner-qr [class~="border-blue-500"] { border-color:rgb(37,99,235) }
.fp-escaner-qr[class~="bg-blue-500/5"], .fp-escaner-qr [class~="bg-blue-500/5"] { background:rgba(37,99,235,0.05) }
.fp-escaner-qr[class~="border-blue-500/5"], .fp-escaner-qr [class~="border-blue-500/5"] { border-color:rgba(37,99,235,0.05) }
.fp-escaner-qr[class~="bg-blue-500/15"], .fp-escaner-qr [class~="bg-blue-500/15"] { background:rgba(37,99,235,0.15) }
.fp-escaner-qr[class~="border-blue-500/15"], .fp-escaner-qr [class~="border-blue-500/15"] { border-color:rgba(37,99,235,0.15) }
.fp-escaner-qr[class~="bg-blue-500/30"], .fp-escaner-qr [class~="bg-blue-500/30"] { background:rgba(37,99,235,0.3) }
.fp-escaner-qr[class~="border-blue-500/30"], .fp-escaner-qr [class~="border-blue-500/30"] { border-color:rgba(37,99,235,0.3) }
.fp-escaner-qr[class~="bg-blue-500/40"], .fp-escaner-qr [class~="bg-blue-500/40"] { background:rgba(37,99,235,0.4) }
.fp-escaner-qr[class~="border-blue-500/40"], .fp-escaner-qr [class~="border-blue-500/40"] { border-color:rgba(37,99,235,0.4) }
.fp-escaner-qr[class~="bg-blue-500/50"], .fp-escaner-qr [class~="bg-blue-500/50"] { background:rgba(37,99,235,0.5) }
.fp-escaner-qr[class~="border-blue-500/50"], .fp-escaner-qr [class~="border-blue-500/50"] { border-color:rgba(37,99,235,0.5) }
.fp-escaner-qr[class~="text-teal-500"], .fp-escaner-qr [class~="text-teal-500"] { color:rgb(20,184,166) }
.fp-escaner-qr[class~="border-teal-500"], .fp-escaner-qr [class~="border-teal-500"] { border-color:rgb(20,184,166) }
.fp-escaner-qr[class~="bg-teal-500/5"], .fp-escaner-qr [class~="bg-teal-500/5"] { background:rgba(20,184,166,0.05) }
.fp-escaner-qr[class~="border-teal-500/5"], .fp-escaner-qr [class~="border-teal-500/5"] { border-color:rgba(20,184,166,0.05) }
.fp-escaner-qr[class~="bg-teal-500/15"], .fp-escaner-qr [class~="bg-teal-500/15"] { background:rgba(20,184,166,0.15) }
.fp-escaner-qr[class~="border-teal-500/15"], .fp-escaner-qr [class~="border-teal-500/15"] { border-color:rgba(20,184,166,0.15) }
.fp-escaner-qr[class~="bg-teal-500/30"], .fp-escaner-qr [class~="bg-teal-500/30"] { background:rgba(20,184,166,0.3) }
.fp-escaner-qr[class~="border-teal-500/30"], .fp-escaner-qr [class~="border-teal-500/30"] { border-color:rgba(20,184,166,0.3) }
.fp-escaner-qr[class~="bg-teal-500/40"], .fp-escaner-qr [class~="bg-teal-500/40"] { background:rgba(20,184,166,0.4) }
.fp-escaner-qr[class~="border-teal-500/40"], .fp-escaner-qr [class~="border-teal-500/40"] { border-color:rgba(20,184,166,0.4) }
.fp-escaner-qr[class~="bg-teal-500/50"], .fp-escaner-qr [class~="bg-teal-500/50"] { background:rgba(20,184,166,0.5) }
.fp-escaner-qr[class~="border-teal-500/50"], .fp-escaner-qr [class~="border-teal-500/50"] { border-color:rgba(20,184,166,0.5) }
.fp-escaner-qr[class~="text-amber-500"], .fp-escaner-qr [class~="text-amber-500"] { color:rgb(245,185,66) }
.fp-escaner-qr[class~="border-amber-500"], .fp-escaner-qr [class~="border-amber-500"] { border-color:rgb(245,185,66) }
.fp-escaner-qr[class~="bg-amber-500/5"], .fp-escaner-qr [class~="bg-amber-500/5"] { background:rgba(245,185,66,0.05) }
.fp-escaner-qr[class~="border-amber-500/5"], .fp-escaner-qr [class~="border-amber-500/5"] { border-color:rgba(245,185,66,0.05) }
.fp-escaner-qr[class~="bg-amber-500/15"], .fp-escaner-qr [class~="bg-amber-500/15"] { background:rgba(245,185,66,0.15) }
.fp-escaner-qr[class~="border-amber-500/15"], .fp-escaner-qr [class~="border-amber-500/15"] { border-color:rgba(245,185,66,0.15) }
.fp-escaner-qr[class~="bg-amber-500/30"], .fp-escaner-qr [class~="bg-amber-500/30"] { background:rgba(245,185,66,0.3) }
.fp-escaner-qr[class~="border-amber-500/30"], .fp-escaner-qr [class~="border-amber-500/30"] { border-color:rgba(245,185,66,0.3) }
.fp-escaner-qr[class~="bg-amber-500/40"], .fp-escaner-qr [class~="bg-amber-500/40"] { background:rgba(245,185,66,0.4) }
.fp-escaner-qr[class~="border-amber-500/40"], .fp-escaner-qr [class~="border-amber-500/40"] { border-color:rgba(245,185,66,0.4) }
.fp-escaner-qr[class~="bg-amber-500/50"], .fp-escaner-qr [class~="bg-amber-500/50"] { background:rgba(245,185,66,0.5) }
.fp-escaner-qr[class~="border-amber-500/50"], .fp-escaner-qr [class~="border-amber-500/50"] { border-color:rgba(245,185,66,0.5) }
.fp-escaner-qr[class~="text-red-500"], .fp-escaner-qr [class~="text-red-500"] { color:rgb(239,68,68) }
.fp-escaner-qr[class~="border-red-500"], .fp-escaner-qr [class~="border-red-500"] { border-color:rgb(239,68,68) }
.fp-escaner-qr[class~="bg-red-500/5"], .fp-escaner-qr [class~="bg-red-500/5"] { background:rgba(239,68,68,0.05) }
.fp-escaner-qr[class~="border-red-500/5"], .fp-escaner-qr [class~="border-red-500/5"] { border-color:rgba(239,68,68,0.05) }
.fp-escaner-qr[class~="bg-red-500/15"], .fp-escaner-qr [class~="bg-red-500/15"] { background:rgba(239,68,68,0.15) }
.fp-escaner-qr[class~="border-red-500/15"], .fp-escaner-qr [class~="border-red-500/15"] { border-color:rgba(239,68,68,0.15) }
.fp-escaner-qr[class~="bg-red-500/30"], .fp-escaner-qr [class~="bg-red-500/30"] { background:rgba(239,68,68,0.3) }
.fp-escaner-qr[class~="border-red-500/30"], .fp-escaner-qr [class~="border-red-500/30"] { border-color:rgba(239,68,68,0.3) }
.fp-escaner-qr[class~="bg-red-500/40"], .fp-escaner-qr [class~="bg-red-500/40"] { background:rgba(239,68,68,0.4) }
.fp-escaner-qr[class~="border-red-500/40"], .fp-escaner-qr [class~="border-red-500/40"] { border-color:rgba(239,68,68,0.4) }
.fp-escaner-qr[class~="bg-red-500/50"], .fp-escaner-qr [class~="bg-red-500/50"] { background:rgba(239,68,68,0.5) }
.fp-escaner-qr[class~="border-red-500/50"], .fp-escaner-qr [class~="border-red-500/50"] { border-color:rgba(239,68,68,0.5) }
.fp-escaner-qr[class~="text-slate-500"], .fp-escaner-qr [class~="text-slate-500"] { color:rgb(100,116,139) }
.fp-escaner-qr[class~="border-slate-500"], .fp-escaner-qr [class~="border-slate-500"] { border-color:rgb(100,116,139) }
.fp-escaner-qr[class~="bg-slate-500/5"], .fp-escaner-qr [class~="bg-slate-500/5"] { background:rgba(100,116,139,0.05) }
.fp-escaner-qr[class~="border-slate-500/5"], .fp-escaner-qr [class~="border-slate-500/5"] { border-color:rgba(100,116,139,0.05) }
.fp-escaner-qr[class~="bg-slate-500/15"], .fp-escaner-qr [class~="bg-slate-500/15"] { background:rgba(100,116,139,0.15) }
.fp-escaner-qr[class~="border-slate-500/15"], .fp-escaner-qr [class~="border-slate-500/15"] { border-color:rgba(100,116,139,0.15) }
.fp-escaner-qr[class~="bg-slate-500/30"], .fp-escaner-qr [class~="bg-slate-500/30"] { background:rgba(100,116,139,0.3) }
.fp-escaner-qr[class~="border-slate-500/30"], .fp-escaner-qr [class~="border-slate-500/30"] { border-color:rgba(100,116,139,0.3) }
.fp-escaner-qr[class~="bg-slate-500/40"], .fp-escaner-qr [class~="bg-slate-500/40"] { background:rgba(100,116,139,0.4) }
.fp-escaner-qr[class~="border-slate-500/40"], .fp-escaner-qr [class~="border-slate-500/40"] { border-color:rgba(100,116,139,0.4) }
.fp-escaner-qr[class~="bg-slate-500/50"], .fp-escaner-qr [class~="bg-slate-500/50"] { background:rgba(100,116,139,0.5) }
.fp-escaner-qr[class~="border-slate-500/50"], .fp-escaner-qr [class~="border-slate-500/50"] { border-color:rgba(100,116,139,0.5) }
.fp-escaner-qr[class~="text-teal-600"], .fp-escaner-qr [class~="text-teal-600"] { color:#0D9488 }
.fp-escaner-qr[class~="bg-blue-600"], .fp-escaner-qr [class~="bg-blue-600"] { background:#2563EB;border-color:#2563EB }
.fp-escaner-qr[class~="text-white"], .fp-escaner-qr [class~="text-white"] { color:#fff }
.fp-escaner-qr [class~="disabled:opacity-50"]:disabled {opacity:.5}
.fp-escaner-qr [class~="disabled:opacity-60"]:disabled {opacity:.6}
.fp-escaner-qr [class~="hover:bg-blue-500/10"]:hover:not(:disabled) {background:rgba(37,99,235,.1)}
.fp-escaner-qr [class~="hover:bg-blue-700"]:hover:not(:disabled) {background:#1D4ED8}
@keyframes fpQrSpin {to {transform:rotate(360deg)}}
@media(min-width:640px) { .fp-escaner-qr[class~="sm:p-6"] {padding:24px} .fp-escaner-qr [class~="sm:p-5"] {padding:20px} .fp-escaner-qr [class~="sm:text-3xl"] {font-size:30px} }
@media(min-width:1024px) { .fp-escaner-qr [class~="lg:grid-cols-[1.3fr_1fr]"] {grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)} }
@media(prefers-reduced-motion:reduce) { .fp-escaner-qr [class~="animate-spin"] {animation:none} }
      `}</style>
    </main>
  );
}
