"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { useIdiomaPanel } from "../../EstructuraPanel";
import {
  Users, UserPlus, Gift, CheckCircle, Clock, RefreshCw, Search, Settings,
  Link2, Eye, History, ChevronLeft, ChevronRight, ShieldCheck, AlertCircle,
  X, Copy, ShoppingBag, Percent, ArrowRight
} from "lucide-react";

// NEG-30.6.1.1 — Habilitacion/deshabilitacion directa y persistente.
// Conserva todos los anexos de NEG-30.5.1.2.
// Conserva NEG-30.4.1; solo utiliza RPC previamente instaladas.
// No modifica los estilos compartidos, el escaner, ni el motor de fidelizacion.
export type ContextoReferidos = {
  businessId: string;
  userId: string;
  businessName: string;
  currencyCode: string;
  timeZone: string;
};
export type EstadoReferidos = "ok" | "acceso" | "error";
type Props = { contexto: ContextoReferidos | null; estado: EstadoReferidos };
type Programa = {
  id: string; version_number: number; program_name: string; state: "active" | "paused";
  min_purchase_amount: number; currency_code: string; beneficiary: "referrer" | "new_customer" | "both";
  reward_type: "discount" | "product" | "service" | "other";
  reward_name: string; reward_terms: string; claim_days: number;
};
type Config = { business_id: string; currency_code: string; expected_version: number; program: Programa | null };
type Borrador = {
  name: string; min: string; beneficiary: Programa["beneficiary"]; type: Programa["reward_type"];
  reward: string; terms: string; days: number; active: boolean;
};
type Resumen = {
  referrals: { total: number; pending: number; qualified: number; reversed: number; awaiting_eligible_purchase: number; rejected_attempts: number; conversion_percent: number };
  rewards: { total: number; available: number; requested: number; pending_delivery: number; redeemed: number; expired: number; revoked: number };
  active_links: number;
};
type Cliente = { id: string; full_name: string; phone: string | null; referrals_count: number };
type Enlace = { business_id: string; customer_id: string; token: string | null; is_active: boolean };
type Referido = {
  id: string; entry_type: "attribution" | "rejection"; attribution_id: string | null; registered_at: string;
  referrer_customer_id: string; referrer_name: string; referred_customer_id: string | null; referred_name: string | null;
  state: "pending" | "qualified" | "reversed" | "rejected"; rejection_reason: string | null;
  qualification_id: string | null; operation_id: string | null; purchase_amount: number | null;
  currency_code: string | null; qualified_at: string | null; reversed_at: string | null;
  program_name: string | null; version_number: number | null; reward_count: number;
  reward_states?: { available: number; requested: number; redeemed: number; expired: number; revoked: number; total: number };
};
type Beneficio = {
  id: string; attribution_id: string; qualification_id: string; recipient_customer_id: string;
  recipient_name: string; recipient_kind: "referrer" | "new_customer";
  referrer_name: string; referred_name: string; reward_type: Programa["reward_type"];
  reward_name: string; reward_terms: string; claim_days: number; earned_at: string; expires_at: string;
  requested_at: string | null; revoked_at: string | null; revocation_reason: string | null;
  purchase_amount: number; currency_code: string; program_name: string; version_number: number;
  redemption_id: string | null; redeemed_at: string | null; redemption_channel: "in_person" | "digital" | null;
  redeemed_by: string | null; state: "available" | "requested" | "redeemed" | "expired" | "revoked";
};
type Pagina<T> = { total: number; rows: T[]; offset: number };
type Filtro = { search: string; state: string; offset: number };
type Pestaña = "config" | "tracking" | "history";
type RpcName = "fp_referral_consultar_programa" | "fp_referral_guardar_programa" | "fp_referral_resumen" | "fp_referral_listar_clientes" | "fp_referral_listar_historial" | "fp_referral_listar_beneficios" | "fp_referral_obtener_enlace" | "fp_referral_confirmar_canje";
type Modal = { type: "link"; customer: Cliente; link: Enlace }
  | { type: "referral"; referral: Referido; rewards: Beneficio[]; total: number }
  | { type: "reward"; reward: Beneficio }
  | { type: "redeem"; reward: Beneficio; request: string }
  | { type: "chooseDelivery"; referral: Referido; rewards: Beneficio[] }
  | { type: "delivered"; reward: Beneficio }
  | { type: "notice"; reward: Beneficio }
  | { type: "simulate" };

const LIMITE = 25;
const SIN_PAGINA = { total: 0, rows: [], offset: 0 };
const FILTRO: Filtro = { search: "", state: "all", offset: 0 };
const NUEVO: Borrador = { name: "", min: "", beneficiary: "referrer", type: "discount", reward: "", terms: "", days: 30, active: true };
const LOCALES: Record<string, string> = { ES: "es-CO", EN: "en-US", PT: "pt-BR", FR: "fr-FR", IT: "it-IT" };
const LENGUAS = ["ES", "EN", "PT", "FR", "IT"];
// Cada entrada se traduce en el orden ES/EN/PT/FR/IT. Los nombres y condiciones
// redactados por el negocio conservan su idioma original.
const TEXTOS = {
  title: ["Referidos","Referrals","Indicações","Parrainages","Passaparola"],
  subtitle: ["Impulsa nuevas compras y recompensa a quienes recomiendan tu negocio.","Drive new purchases and reward customers who recommend your business.","Incentive novas compras e recompense quem recomenda sua empresa.","Stimulez de nouveaux achats et récompensez vos ambassadeurs.","Incentiva nuovi acquisti e premia chi consiglia la tua attività."],
  refresh: ["Actualizar","Refresh","Atualizar","Actualiser","Aggiorna"],
  config: ["Configuración","Settings","Configuração","Configuration","Configurazione"],
  tracking: ["Seguimiento","Tracking","Acompanhamento","Suivi","Monitoraggio"],
  history: ["Historial y canje","History and redemption","Histórico e resgate","Historique et utilisation","Storico e riscatto"],
  total: ["Total referidos","Total referrals","Total de indicações","Total de filleuls","Totale invitati"],
  waiting: ["Pendientes de compra","Awaiting purchase","Aguardando compra","En attente d’achat","In attesa di acquisto"],
  qualified: ["Referidos convertidos","Converted referrals","Indicações convertidas","Parrainages convertis","Inviti convertiti"],
  availableRewards: ["Beneficios por entregar","Rewards to deliver","Benefícios a entregar","Avantages à remettre","Premi da consegnare"],
  redeemed: ["Canjeados","Redeemed","Resgatados","Utilisés","Riscattati"],
  conversion: ["Tasa de conversión","Conversion rate","Taxa de conversão","Taux de conversion","Tasso di conversione"],
  program: ["Programa de referidos","Referral program","Programa de indicações","Programme de parrainage","Programma passaparola"],
  active: ["Activo","Active","Ativo","Actif","Attivo"],
  paused: ["Pausado","Paused","Pausado","Suspendu","In pausa"],
  unconfigured: ["Sin configurar","Not configured","Não configurado","Non configuré","Non configurato"],
  name: ["Nombre del programa","Program name","Nome do programa","Nom du programme","Nome del programma"],
  min: ["Compra mínima","Minimum purchase","Compra mínima","Achat minimum","Acquisto minimo"],
  beneficiary: ["Quién recibe el beneficio","Who receives the reward","Quem recebe o benefício","Qui reçoit l’avantage","Chi riceve il premio"],
  referrer: ["Cliente que refiere","Referring customer","Cliente indicador","Parrain","Cliente invitante"],
  newCustomer: ["Cliente referido","Referred customer","Cliente indicado","Filleul","Cliente invitato"],
  both: ["Ambos clientes","Both customers","Ambos os clientes","Les deux clients","Entrambi i clienti"],
  type: ["Tipo de beneficio","Reward type","Tipo de benefício","Type d’avantage","Tipo di premio"],
  discount: ["Descuento","Discount","Desconto","Réduction","Sconto"],
  product: ["Producto","Product","Produto","Produit","Prodotto"],
  service: ["Servicio","Service","Serviço","Service","Servizio"],
  other: ["Otro","Other","Outro","Autre","Altro"],
  reward: ["Nombre del beneficio","Reward name","Nome do benefício","Nom de l’avantage","Nome del premio"],
  terms: ["Condiciones del beneficio","Reward terms","Condições do benefício","Conditions de l’avantage","Condizioni del premio"],
  days: ["Días para reclamar","Days to claim","Dias para resgatar","Jours pour utiliser","Giorni per riscattare"],
  activate: ["Programa habilitado","Program enabled","Programa habilitado","Programme activé","Programma attivo"],
  enableProgram: ["Habilitar programa","Enable program","Habilitar programa","Activer le programme","Abilita programma"],
  disableProgram: ["Deshabilitar programa","Disable program","Desabilitar programa","Désactiver le programme","Disabilita programma"],
  programEnabled: ["Programa habilitado correctamente.","Program enabled successfully.","Programa habilitado com sucesso.","Programme activé.","Programma abilitato."],
  programDisabled: ["Programa deshabilitado correctamente. Se conservan los beneficios obtenidos.","Program disabled successfully. Earned rewards are preserved.","Programa desabilitado. Benefícios obtidos preservados.","Programme désactivé. Les avantages acquis sont conservés.","Programma disabilitato. I premi ottenuti sono conservati."],
  disableConfirm: ["¿Deshabilitar el programa? No se generarán nuevos beneficios mientras esté deshabilitado. Los beneficios ya obtenidos conservan sus condiciones y vigencia.","Disable the program? No new rewards will be generated while disabled. Earned rewards retain their terms and validity.","Desabilitar o programa? Nenhum novo benefício será gerado enquanto desabilitado. Os benefícios obtidos mantêm as condições e validade.","Désactiver le programme ? Aucun nouvel avantage ne sera créé pendant la désactivation. Les avantages acquis conservent leurs conditions et validité.","Disabilitare il programma? Nessun nuovo premio sarà generato finché è disabilitato. I premi ottenuti mantengono condizioni e validità."],
  saveBeforeStatus: ["Guarda o cancela los cambios de configuración antes de cambiar el estado del programa.","Save or cancel settings changes before changing the program status.","Salve ou cancele as alterações antes de mudar o estado do programa.","Enregistrez ou annulez les changements avant de modifier l’état du programme.","Salva o annulla le modifiche prima di cambiare lo stato del programma."],
  chooseInitialStatus: ["Selecciona el estado inicial y guarda la configuración para crear el programa.","Choose the initial status and save settings to create the program.","Selecione o estado inicial e salve para criar o programa.","Sélectionnez l’état initial et enregistrez pour créer le programme.","Scegli lo stato iniziale e salva per creare il programma."],
  statusCurrencyMismatch: ["La moneda del negocio cambió. Revisa y guarda las condiciones del programa antes de cambiar su estado.","The business currency changed. Review and save program terms before changing status.","A moeda da empresa mudou. Revise e salve as condições antes de mudar o estado.","La devise du commerce a changé. Vérifiez et enregistrez les conditions avant de modifier l’état.","La valuta dell’attività è cambiata. Verifica e salva le condizioni prima di modificare lo stato."],
  save: ["Guardar configuración","Save settings","Salvar configuração","Enregistrer","Salva configurazione"],
  cancel: ["Cancelar","Cancel","Cancelar","Annuler","Annulla"],
  version: ["Versión","Version","Versão","Version","Versione"],
  saved: ["Configuración guardada.","Settings saved.","Configuração salva.","Configuration enregistrée.","Configurazione salvata."],
  serverError: ["No se pudo completar la consulta u operación. Actualiza e inténtalo de nuevo.","The request could not be completed. Refresh and try again.","Não foi possível concluir a solicitação. Atualize e tente novamente.","La requête a échoué. Actualisez et réessayez.","Impossibile completare la richiesta. Aggiorna e riprova."],
  access: ["No tienes acceso autorizado a un negocio activo.","You do not have authorized access to an active business.","Você não tem acesso autorizado a uma empresa ativa.","Vous n’avez pas accès à un commerce actif.","Non hai accesso autorizzato a un’attività attiva."],
  loading: ["Consultando datos…","Loading data…","Consultando dados…","Chargement…","Caricamento…"],
  required: ["Completa los datos y utiliza un importe positivo válido.","Complete all fields with a valid positive amount.","Preencha os campos e use um valor positivo válido.","Remplissez les champs avec un montant positif valide.","Compila i campi con un importo positivo valido."],
  rules: ["El beneficio se genera al confirmar la primera compra elegible del nuevo cliente. No se acumulan puntos ni se repite el bono por compras posteriores.","A reward is created when the new customer's first eligible purchase is confirmed. No points or repeated reward for later purchases.","O benefício é gerado na primeira compra elegível confirmada do novo cliente. Sem pontos ou repetição do bônus.","L’avantage est créé lors du premier achat éligible confirmé du filleul. Aucun point ni bonus répété.","Il premio nasce al primo acquisto idoneo confermato del nuovo cliente. Nessun punto o premio ripetuto."],
  preserve: ["Los cambios crean una nueva versión y no modifican los beneficios obtenidos.","Changes create a new version without changing earned rewards.","Alterações criam uma nova versão sem alterar benefícios obtidos.","Les changements créent une nouvelle version sans modifier les avantages acquis.","Le modifiche creano una nuova versione senza alterare i premi ottenuti."],
  clients: ["Enlaces personales de clientes","Customer referral links","Links pessoais de clientes","Liens personnels des clients","Link personali dei clienti"],
  links: ["Enlaces activos","Active links","Links ativos","Liens actifs","Link attivi"],
  search: ["Buscar por nombre o teléfono","Search by name or phone","Buscar por nome ou telefone","Chercher par nom ou téléphone","Cerca per nome o telefono"],
  apply: ["Buscar","Search","Buscar","Chercher","Cerca"],
  all: ["Todos","All","Todos","Tous","Tutti"],
  empty: ["No hay registros para mostrar.","No records to display.","Não há registros para mostrar.","Aucun enregistrement.","Nessun dato da mostrare."],
  view: ["Ver","View","Ver","Voir","Vedi"],
  personal: ["Enlace personal","Personal link","Link pessoal","Lien personnel","Link personale"],
  generate: ["Generar / ver enlace","Generate / view link","Gerar / ver link","Générer / voir le lien","Genera / vedi link"],
  code: ["Código personal reservado","Reserved personal code","Código pessoal reservado","Code personnel réservé","Codice personale riservato"],
  copy: ["Copiar código","Copy code","Copiar código","Copier le code","Copia codice"],
  copied: ["Código copiado.","Code copied.","Código copiado.","Code copié.","Codice copiato."],
  share: ["Compartir enlace","Share link","Compartilhar link","Partager le lien","Condividi link"],
  sharePending: ["El registro público y el enlace compartible se habilitarán en la fase del cliente.","Public registration and shareable links will be enabled in the customer phase.","O cadastro público e o link compartilhável serão habilitados na fase do cliente.","L’inscription publique et le lien partageable seront activés lors de la phase client.","La registrazione pubblica e il link condivisibile saranno attivati nella fase cliente."],
  inactiveLink: ["Enlace inactivo","Inactive link","Link inativo","Lien inactif","Link inattivo"],
  referrals: ["Seguimiento de referidos","Referral tracking","Acompanhamento de indicações","Suivi des parrainages","Monitoraggio inviti"],
  referred: ["Referido","Referred","Indicado","Filleul","Invitato"],
  date: ["Fecha","Date","Data","Date","Data"],
  status: ["Estado","Status","Estado","Statut","Stato"],
  purchase: ["Compra elegible","Eligible purchase","Compra elegível","Achat éligible","Acquisto idoneo"],
  actions: ["Acciones","Actions","Ações","Actions","Azioni"],
  pending: ["Pendiente de compra","Awaiting purchase","Aguardando compra","En attente d’achat","In attesa di acquisto"],
  qualifiedState: ["Compra confirmada","Purchase confirmed","Compra confirmada","Achat confirmé","Acquisto confermato"],
  reversed: ["Compra revertida","Purchase reversed","Compra estornada","Achat annulé","Acquisto stornato"],
  rejected: ["Rechazado","Rejected","Rejeitado","Refusé","Rifiutato"],
  self_referral: ["Autorreferido","Self-referral","Autoindicação","Auto-parrainage","Auto-invito"],
  existing_customer: ["Cliente existente","Existing customer","Cliente existente","Client existant","Cliente esistente"],
  already_attributed: ["Ya tiene referente","Already referred","Já possui indicador","Déjà parrainé","Già invitato"],
  inactive_link: ["Enlace inactivo","Inactive link","Link inativo","Lien inactif","Link inattivo"],
  inactive_program: ["Programa inactivo","Inactive program","Programa inativo","Programme inactif","Programma inattivo"],
  rejectedAttempts: ["Intentos rechazados","Rejected attempts","Tentativas rejeitadas","Tentatives refusées","Tentativi rifiutati"],
  benefits: ["Beneficios e historial de entregas","Rewards and delivery history","Benefícios e histórico de entregas","Avantages et historique des remises","Premi e storico consegne"],
  recipient: ["Beneficiario","Recipient","Beneficiário","Bénéficiaire","Beneficiario"],
  available: ["Disponible","Available","Disponível","Disponible","Disponibile"],
  requested: ["Canje solicitado","Redemption requested","Resgate solicitado","Utilisation demandée","Riscatto richiesto"],
  redeemedState: ["Canjeado","Redeemed","Resgatado","Utilisé","Riscattato"],
  expired: ["Vencido","Expired","Expirado","Expiré","Scaduto"],
  revoked: ["Revocado","Revoked","Revogado","Révoqué","Revocato"],
  earned: ["Obtenido","Earned","Obtido","Obtenu","Ottenuto"],
  expires: ["Fecha límite","Claim deadline","Data limite","Date limite","Scadenza"],
  delivered: ["Fecha de canje","Redemption date","Data do resgate","Date d’utilisation","Data riscatto"],
  requestedAt: ["Fecha de solicitud","Request date","Data da solicitação","Date de demande","Data richiesta"],
  reason: ["Motivo","Reason","Motivo","Motif","Motivo"],
  channel: ["Modalidad de canje","Redemption method","Modalidade de resgate","Mode d’utilisation","Modalità di riscatto"],
  inPerson: ["Presencial","In person","Presencial","Sur place","In presenza"],
  digital: ["Digital","Digital","Digital","Numérique","Digitale"],
  redeem: ["Canjear","Redeem","Resgatar","Utiliser","Riscatta"],
  deliveryAction: ["Entrega de beneficio de referido","Referral reward delivery","Entrega de benefício por indicação","Remise de l’avantage de parrainage","Consegna premio passaparola"],
  deliverBenefit: ["Entregar beneficio","Deliver reward","Entregar benefício","Remettre l’avantage","Consegna premio"],
  chooseReward: ["Selecciona el beneficio individual que vas a entregar.","Select the individual reward you will deliver.","Selecione o benefício individual que será entregue.","Sélectionnez l’avantage individuel à remettre.","Seleziona il singolo premio da consegnare."],
  rewardEarned: ["Beneficio obtenido","Reward earned","Benefício obtido","Avantage obtenu","Premio ottenuto"],
  rewardDelivered: ["¡Beneficio entregado!","Reward delivered!","Benefício entregue!","Avantage remis !","Premio consegnato!"],
  deliveryRecorded: ["La entrega quedó registrada correctamente.","The delivery was recorded successfully.","A entrega foi registrada com sucesso.","La remise a été enregistrée.","La consegna è stata registrata."],
  readyDelivery: ["Beneficios obtenidos pendientes de entrega","Earned rewards awaiting delivery","Benefícios obtidos a entregar","Avantages obtenus à remettre","Premi ottenuti da consegnare"],
  viewRewards: ["Ver beneficios","View rewards","Ver benefícios","Voir les avantages","Vedi premi"],
  settingsAction: ["Configurar programa","Configure program","Configurar programa","Configurer le programme","Configura programma"],
  statusChanged: ["El beneficio ya no está disponible para entrega. Se actualizará el seguimiento.","This reward is no longer available for delivery. Tracking will be updated.","O benefício não está mais disponível. O acompanhamento será atualizado.","Cet avantage n’est plus disponible. Le suivi sera actualisé.","Il premio non è più disponibile. Il monitoraggio sarà aggiornato."],
  responsible: ["Responsable de entrega","Delivery operator","Responsável pela entrega","Responsable de la remise","Responsabile consegna"],
  currentOperator: ["Tu usuario autenticado","Your signed-in user","Seu usuário autenticado","Votre utilisateur connecté","Il tuo utente autenticato"],
  deliveryDate: ["Fecha y hora de entrega","Delivery date and time","Data e hora da entrega","Date et heure de remise","Data e ora della consegna"],
  online: ["Online / digital","Online / digital","Online / digital","En ligne / numérique","Online / digitale"],
  confirmRedeem: ["Confirmar entrega","Confirm delivery","Confirmar entrega","Confirmer la remise","Conferma consegna"],
  confirmation: ["Confirmo que he entregado el beneficio al cliente.","I confirm that I delivered the reward to the customer.","Confirmo que entreguei o benefício ao cliente.","Je confirme avoir remis l’avantage au client.","Confermo di aver consegnato il premio al cliente."],
  irreversible: ["El beneficio no podrá canjearse nuevamente. El servidor comprueba su vigencia.","The reward cannot be redeemed again. The server checks validity.","O benefício não poderá ser resgatado novamente. O servidor verifica a validade.","L’avantage ne pourra pas être utilisé à nouveau. Le serveur vérifie sa validité.","Il premio non potrà essere riscattato nuovamente. Il server verifica la validità."],
  redeemedOk: ["Entrega confirmada.","Delivery confirmed.","Entrega confirmada.","Remise confirmée.","Consegna confermata."],
  notice: ["Ver aviso al cliente","View customer notice","Ver aviso ao cliente","Voir l’avis client","Vedi avviso al cliente"],
  preview: ["Vista previa del beneficio","Reward preview","Prévia do benefício","Aperçu de l’avantage","Anteprima premio"],
  newCustomerCongrats: ["¡Felicidades! Ganaste un beneficio por tu primera compra elegible.","Congratulations! You earned a reward for your first eligible purchase.","Parabéns! Você ganhou um benefício na primeira compra elegível.","Félicitations ! Votre premier achat éligible vous a rapporté un avantage.","Congratulazioni! Hai ottenuto un premio per il primo acquisto idoneo."],
  previewNotice: ["Vista previa del aviso · no se envía una notificación.","Notice preview · no notification is sent.","Prévia do aviso · nenhuma notificação é enviada.","Aperçu de l’avis · aucune notification envoyée.","Anteprima avviso · nessuna notifica inviata."],
  congrats: ["¡Felicidades! Ganaste un beneficio por referidos.","Congratulations! You earned a referral reward.","Parabéns! Você ganhou um benefício por indicação.","Félicitations ! Vous avez obtenu un avantage de parrainage.","Congratulazioni! Hai ottenuto un premio per un invito."],
  deliveredNotice: ["¡Felicidades! Tu beneficio ha sido entregado. ¡Gracias por recomendar nuestro negocio!","Congratulations! Your reward has been delivered. Thank you for recommending us!","Parabéns! Seu benefício foi entregue. Obrigado por nos recomendar!","Félicitations ! Votre avantage a été remis. Merci de nous recommander !","Congratulazioni! Il tuo premio è stato consegnato. Grazie per averci consigliato!"],
  simulate: ["Simular compra","Simulate purchase","Simular compra","Simuler un achat","Simula acquisto"],
  simulationNote: ["Simulación local de las condiciones del formulario. No valida clientes, no registra compras ni crea beneficios.","Local simulation of form conditions. It does not validate customers, record purchases or create rewards.","Simulação local das condições do formulário. Não valida clientes, registra compras ou cria benefícios.","Simulation locale des conditions du formulaire. Elle ne valide aucun client, achat ou avantage.","Simulazione locale delle condizioni del modulo. Non convalida clienti, acquisti o premi."],
  eligible: ["Este importe cumple la condición mínima configurada.","This amount meets the configured minimum.","Este valor atende ao mínimo configurado.","Ce montant satisfait le minimum configuré.","L’importo soddisfa il minimo configurato."],
  notEligible: ["Este importe no cumple las condiciones del programa activo.","This amount does not meet active program conditions.","Este valor não atende às condições do programa ativo.","Ce montant ne remplit pas les conditions du programme actif.","L’importo non soddisfa le condizioni del programma attivo."],
  close: ["Cerrar","Close","Fechar","Fermer","Chiudi"],
  previous: ["Anterior","Previous","Anterior","Précédent","Precedente"],
  next: ["Siguiente","Next","Próximo","Suivant","Successivo"],
  page: ["Registros","Records","Registros","Enregistrements","Record"],
  moreRewards: ["Ver todos los beneficios de este referido","View all rewards for this referral","Ver todos os benefícios desta indicação","Voir tous les avantages de ce parrainage","Vedi tutti i premi di questo invito"],
  reset: ["Restablecer filtros","Reset filters","Limpar filtros","Réinitialiser les filtres","Azzera filtri"],
  missingReward: ["Aún no se ha generado un beneficio.","No reward has been generated yet.","Ainda não há benefício gerado.","Aucun avantage créé pour le moment.","Nessun premio ancora generato."],
  conflict: ["La configuración cambió. Actualiza antes de guardar nuevamente.","Settings changed. Refresh before saving again.","A configuração mudou. Atualize antes de salvar.","La configuration a changé. Actualisez avant d’enregistrer.","La configurazione è cambiata. Aggiorna prima di salvare."],
  already: ["El beneficio ya no puede canjearse o la solicitud no es válida. Actualiza el historial.","The reward can no longer be redeemed or the request is invalid. Refresh history.","O benefício não pode mais ser resgatado ou a solicitação é inválida. Atualize o histórico.","L’avantage ne peut plus être utilisé ou la demande est invalide. Actualisez l’historique.","Il premio non è più riscattabile o la richiesta non è valida. Aggiorna lo storico."],
  unsaved: ["Hay cambios sin guardar. ¿Descartarlos y actualizar?","There are unsaved changes. Discard and refresh?","Há alterações não salvas. Descartar e atualizar?","Des modifications ne sont pas enregistrées. Les abandonner ?","Ci sono modifiche non salvate. Scartarle e aggiornare?"],
  placeholderName: ["Ej. Recomienda y gana","E.g. Refer and earn","Ex. Indique e ganhe","Ex. Parrainez et gagnez","Es. Invita e guadagna"],
  placeholderReward: ["Ej. 10% de descuento","E.g. 10% off","Ex. 10% de desconto","Ex. 10 % de réduction","Es. 10% di sconto"],
  placeholderTerms: ["Ej. Válido en toda la tienda. No acumulable con otras ofertas.","E.g. Storewide. Cannot be combined with other offers.","Ex. Válido em toda a loja. Não cumulativo com outras ofertas.","Ex. Valable dans tout le magasin. Non cumulable.","Es. Valido in tutto il negozio. Non cumulabile."],
  savedPendingRefresh: ["Operación confirmada; no pudimos actualizar la vista. Pulsa Actualizar.","Operation confirmed; the view could not refresh. Press Refresh.","Operação confirmada; não foi possível atualizar. Clique em Atualizar.","Opération confirmée ; actualisation impossible. Appuyez sur Actualiser.","Operazione confermata; aggiornamento non riuscito. Premi Aggiorna."],
} as const;
type Clave = keyof typeof TEXTOS;
type Traducir = (k: Clave) => string;
const tipoClave: Record<Programa["reward_type"],Clave> = { discount:"discount",product:"product",service:"service",other:"other" };
const referidoClave: Record<Referido["state"],Clave> = {pending:"pending",qualified:"qualifiedState",reversed:"reversed",rejected:"rejected"};
const beneficioClave: Record<Beneficio["state"],Clave> = {available:"available",requested:"requested",redeemed:"redeemedState",expired:"expired",revoked:"revoked"};
const TEMA = `
.fp-ref { width:100%; max-width:1440px; margin:0 auto; padding:22px 16px 96px; color:var(--fp-text,inherit); font:inherit; line-height:1.45; }
.fp-ref,.fp-ref *,.fp-ref *::before,.fp-ref *::after { box-sizing:border-box; }
.fp-ref h1,.fp-ref h2,.fp-ref h3,.fp-ref p { margin:0; }
.fp-ref h1 { font-size:clamp(23px,3vw,30px); font-weight:750; display:flex; align-items:center; gap:10px; }
.fp-ref h2 { font-size:18px; font-weight:700; display:flex; align-items:center; gap:8px; }
.fp-ref h3 { font-size:15px; font-weight:700; }
.fp-ref .muted { opacity:.75; font-size:13px; }
.fp-ref .stack { display:grid; gap:16px; }
.fp-ref .head,.fp-ref .row,.fp-ref .actions,.fp-ref .inline { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
.fp-ref .head,.fp-ref .between { justify-content:space-between; }
.fp-ref .head { margin-bottom:20px; }
.fp-ref .head p { margin-top:6px; }
.fp-ref .icon { width:38px; height:38px; border-radius:10px; display:grid; place-items:center; flex:none; background:#2563eb24; color:#60a5fa; }
.fp-ref .metrics { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:11px; margin:0 0 22px; }
.fp-ref .metric { padding:14px; border:1px solid var(--fp-border,#64748b55); border-radius:13px; min-width:0; background:var(--fp-surface,transparent); display:grid; gap:8px; }
.fp-ref .metric strong { font-size:26px; font-variant-numeric:tabular-nums; line-height:1.2; overflow-wrap:anywhere; }
.fp-ref .metric .label { font-size:12px; font-weight:600; opacity:.82; min-height:34px; }
.fp-ref .teal { color:#14b8a6; background:#14b8a61c; }
.fp-ref .gold { color:#d99a17; background:#f5b94220; }
.fp-ref .green { color:#22c55e; background:#22c55e1a; }
.fp-ref .tabs { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin-bottom:18px; border-bottom:1px solid var(--fp-border,#64748b55); padding-bottom:10px; }
.fp-ref button,.fp-ref input,.fp-ref select,.fp-ref textarea { font:inherit; }
.fp-ref .btn { min-height:44px; border-radius:9px; border:1px solid var(--fp-border,#64748b66); padding:9px 14px; color:inherit; background:transparent; font-size:13px; font-weight:650; display:inline-flex; align-items:center; justify-content:center; gap:7px; cursor:pointer; white-space:normal; text-align:center; }
.fp-ref button svg { flex:none; }
.fp-ref .btn:hover:not(:disabled) { background:#64748b20; }
.fp-ref .btn.primary,.fp-ref .tab[aria-pressed=true] { color:white; background:#2563eb; border-color:#2563eb; }
.fp-ref .btn.primary:hover:not(:disabled),.fp-ref .tab[aria-pressed=true]:hover { background:#1d4ed8; }
.fp-ref .btn.deliver { background:#14b8a6; color:#062c29; border-color:#14b8a6; }
.fp-ref .btn.deliver:is(:hover,:focus-visible,:active):not(:disabled) { background:#64748b20; color:inherit; border-color:#14b8a6; }
.fp-ref .status-control { display:grid; gap:7px; }
.fp-ref .btn.status-enable:not(:disabled) { border-color:#14b8a6; color:inherit; background:#14b8a61c; }
.fp-ref .btn.status-disable:not(:disabled) { border-color:#f59e0b; color:inherit; background:#f59e0b15; }
.fp-ref .btn.status-enable[aria-pressed=true] { border-color:#14b8a6; background:#14b8a620; }
.fp-ref .btn.status-disable[aria-pressed=true] { border-color:#f59e0b; background:#f59e0b20; }
.fp-ref .btn.delivery-compact { min-height:36px; padding:5px 9px; gap:5px; font-size:11px; max-width:194px; line-height:1.3; }
.fp-ref .reward-states { display:flex; gap:5px; flex-wrap:wrap; align-items:center; margin-top:6px; }
.fp-ref .earned-label { font-size:12px; font-weight:650; color:inherit; display:flex; align-items:center; gap:5px; }
.fp-ref .earned-label svg { color:#14b8a6; flex:none; }
.fp-ref .program-strip { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; border:1px solid #14b8a65c; border-radius:13px; padding:12px 15px; background:#14b8a60d; margin:0 0 14px; }
.fp-ref .program-strip .program-copy { display:grid; gap:5px; min-width:0; flex:1 1 230px; overflow-wrap:anywhere; }
.fp-ref .pending-strip { margin:0 0 14px; }
.fp-ref .delivery-success { border:1px solid #14b8a666; background:#14b8a615; padding:24px 16px; border-radius:13px; text-align:center; display:grid; justify-items:center; gap:10px; overflow-wrap:anywhere; }
.fp-ref .delivery-success .success-icon { color:#14b8a6; }
.fp-ref .delivery-success h3 { font-size:24px; font-weight:750; }
.fp-ref .delivery-success p { font-size:14px; }
.fp-ref .delivery-success strong { font-size:17px; }
.fp-ref .btn:disabled { opacity:.52; cursor:not-allowed; }
.fp-ref .tab { min-width:0; }
.fp-ref :is(button,input,textarea,select):focus-visible { outline:2px solid #14b8a6; outline-offset:2px; }
.fp-ref .panel { border:1px solid var(--fp-border,#64748b55); border-radius:15px; padding:18px; background:var(--fp-surface,transparent); min-width:0; }
.fp-ref .config-grid { display:grid; grid-template-columns:minmax(0,1.65fr) minmax(250px,1fr); gap:16px; align-items:start; }
.fp-ref .fields { border:0; margin:0; padding:0; min-width:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }
.fp-ref .field { display:grid; gap:6px; min-width:0; font-size:13px; font-weight:600; }
.fp-ref .wide { grid-column:1/-1; }
.fp-ref .control { width:100%; min-height:44px; padding:10px 12px; color:inherit; background:transparent; border:1px solid var(--fp-border,#64748b66); border-radius:8px; min-width:0; font-size:14px; }
.fp-ref .control option { color:var(--fp-text,#111827); background:var(--fp-surface,#fff); }
.fp-ref textarea.control { min-height:90px; resize:vertical; }
.fp-ref .check { display:flex; align-items:center; gap:10px; min-height:44px; font-size:14px; }
.fp-ref input[type=checkbox] { width:18px; height:18px; flex:none; accent-color:#2563eb; }
.fp-ref .badge { display:inline-flex; align-items:center; border:1px solid #64748b55; padding:4px 8px; border-radius:999px; font-size:12px; line-height:1.3; font-weight:650; white-space:normal; }
.fp-ref .badge[data-state=active],.fp-ref .badge[data-state=available],.fp-ref .badge[data-state=qualified] { background:#14b8a620; color:#0d9488; border-color:#14b8a65c; }
.fp-ref .badge[data-state=requested],.fp-ref .badge[data-state=pending],.fp-ref .badge[data-state=paused] { background:#f59e0b20; color:#b77907; border-color:#f59e0b55; }
.fp-ref .badge[data-state=redeemed] { background:#2563eb20; color:#60a5fa; border-color:#2563eb55; }
.fp-ref .badge[data-state=expired],.fp-ref .badge[data-state=revoked],.fp-ref .badge[data-state=rejected],.fp-ref .badge[data-state=reversed] { background:#ef44441c; color:#ef4444; border-color:#ef444455; }
.fp-ref .accent { color:#14b8a6; }
.fp-ref .preview { border:1px solid #f5b94266; border-radius:13px; background:#f5b94210; padding:16px; overflow-wrap:anywhere; display:grid; gap:12px; }
.fp-ref .preview strong { font-size:19px; }
.fp-ref .message { padding:12px; border-radius:10px; border:1px solid #14b8a655; background:#14b8a60e; font-size:13px; display:flex; align-items:flex-start; gap:8px; overflow-wrap:anywhere; }
.fp-ref .message svg { flex:none; }
.fp-ref .message.error { border-color:#ef444477; background:#ef444411; }
.fp-ref .filters { display:grid; grid-template-columns:minmax(170px,1fr) minmax(145px,220px) auto auto; gap:9px; align-items:end; }
.fp-ref .filter-clients { display:grid; grid-template-columns:minmax(170px,1fr) auto; gap:9px; }
.fp-ref .table-wrap { max-width:100%; overflow:auto; border:1px solid var(--fp-border,#64748b55); border-radius:10px; }
.fp-ref table { border-collapse:collapse; width:100%; text-align:left; font-size:13px; min-width:700px; }
.fp-ref thead { background:#64748b15; }
.fp-ref th,.fp-ref td { padding:12px 10px; border-bottom:1px solid var(--fp-border,#64748b38); vertical-align:middle; text-align:left; overflow-wrap:anywhere; }
.fp-ref th { font-size:12px; font-weight:650; opacity:.8; }
.fp-ref tbody tr:last-child td { border-bottom:0; }
.fp-ref .client { display:flex; align-items:center; gap:9px; min-width:0; }
.fp-ref .client b { overflow-wrap:anywhere; }
.fp-ref .client .avatar { width:35px; height:35px; flex:none; border-radius:50%; display:grid; place-items:center; background:#2563eb25; color:#60a5fa; font-size:13px; font-weight:700; }
.fp-ref .client-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
.fp-ref .client-card { border:1px solid var(--fp-border,#64748b55); border-radius:10px; padding:12px; display:grid; gap:10px; min-width:0; }
.fp-ref .client-card .btn { width:100%; }
.fp-ref .empty { padding:24px 10px; text-align:center; font-size:13px; opacity:.75; }
.fp-ref .pager { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:12px; }
.fp-ref .pager .btn { min-width:44px; padding:8px; }
.fp-ref .reward-title { display:flex; gap:9px; align-items:flex-start; }
.fp-ref .reward-title svg { color:#d99a17; flex:none; }
.fp-ref .details { display:grid; gap:9px; margin:0; font-size:13px; }
.fp-ref .details div { display:flex; align-items:flex-start; justify-content:space-between; gap:14px; padding-bottom:8px; border-bottom:1px solid var(--fp-border,#64748b38); }
.fp-ref .details dt { opacity:.72; flex:0 1 45%; }
.fp-ref .details dd { margin:0; font-weight:600; text-align:right; overflow-wrap:anywhere; min-width:0; }
.fp-ref .small-reward { padding:12px; border:1px solid var(--fp-border,#64748b55); border-radius:10px; display:grid; gap:8px; }
.fp-ref dialog { width:min(570px,calc(100vw - 24px)); max-height:calc(100dvh - 32px); overflow:auto; color:inherit; background:#111827; border:1px solid #64748b88; border-radius:16px; padding:20px; box-shadow:0 24px 70px #0008; }
.fp-ref dialog::backdrop { background:#080c1599; }
.fp-ref dialog .content { display:grid; gap:15px; }
.fp-ref dialog .code { display:block; font-family:monospace; overflow-wrap:anywhere; padding:12px; border:1px dashed #64748b88; border-radius:8px; }
.fp-ref[data-ready=false] .metrics { opacity:.65; }
@media(prefers-color-scheme:light) { .fp-ref dialog { background:#fff; color:#111827; } }
.fp-ref dialog[data-theme=light] { background:#fff; color:#111827; }
.fp-ref dialog[data-theme=dark] { background:#111827; color:#f9fafb; }
@media(max-width:1100px){ .fp-ref .metrics {grid-template-columns:repeat(3,minmax(0,1fr));} }
@media(max-width:760px){ .fp-ref {padding:14px 10px 96px;} .fp-ref .metrics{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;} .fp-ref .config-grid,.fp-ref .fields,.fp-ref .client-list{grid-template-columns:1fr;} .fp-ref .panel{padding:13px;} .fp-ref .filters{grid-template-columns:1fr 1fr;} .fp-ref .filters .control:first-child{grid-column:1/-1;} .fp-ref .tab{font-size:12px; flex-direction:column; gap:5px;padding:7px 4px;min-height:58px;} .fp-ref .metric{padding:11px;} .fp-ref .metric strong{font-size:23px;} }
@media(max-width:360px){ .fp-ref .filters,.fp-ref .filter-clients{grid-template-columns:1fr;} .fp-ref .metric .label{min-height:0;} }
`;

function borrador(p: Programa | null): Borrador {
  return p ? { name:p.program_name, min:String(p.min_purchase_amount), beneficiary:p.beneficiary, type:p.reward_type, reward:p.reward_name, terms:p.reward_terms,days:p.claim_days,active:p.state==="active" } : {...NUEVO};
}
function iniciales(s:string) { return s.trim().split(/\s+/).slice(0,2).map(v=>v[0]||"").join("").toUpperCase(); }
function Badge({state,label}:{state:string;label:string}) { return <span className="badge" data-state={state}>{label}</span>; }
function Info({children,error=false}:{children:ReactNode;error?:boolean}) { return <div className={"message"+(error?" error":"")} role={error?"alert":"status"}>{error?<AlertCircle size={18}/>:<ShieldCheck size={18}/>}<span>{children}</span></div>; }
function Field({label,children,wide=false}:{label:string;children:ReactNode;wide?:boolean}) { return <label className={"field"+(wide?" wide":"")}>{label}{children}</label>; }
function Paginador({page,t,disabled,change}:{page:Pagina<unknown>;t:Traducir;disabled:boolean;change:(offset:number)=>void}) {
  if (!page.total) return null;
  return <div className="pager"><span>{t("page")}: {page.offset+1}–{Math.min(page.offset+page.rows.length,page.total)} / {page.total}</span><div className="actions"><button className="btn" aria-label={t("previous")} disabled={disabled||page.offset===0} onClick={()=>change(Math.max(0,page.offset-LIMITE))}><ChevronLeft size={18}/></button><button className="btn" aria-label={t("next")} disabled={disabled||page.offset+LIMITE>=page.total} onClick={()=>change(page.offset+LIMITE)}><ChevronRight size={18}/></button></div></div>;
}
function obtenerError(e:unknown):string { return typeof e==="object"&&e!==null&&"code" in e ? String(e.code):""; }
function montoValido(s:string) { return /^\d+(\.\d{1,4})?$/.test(s) && Number.isFinite(Number(s)) && Number(s)>0 && Number(s)<100000000000000; }

export default function Referidos({contexto,estado}:Props) {
  const idioma=String(useIdiomaPanel());
  const idx=Math.max(0,LENGUAS.indexOf(idioma));
  const t:Traducir=(key)=>TEXTOS[key][idx]??TEXTOS[key][0];
  if(estado!=="ok"||!contexto) return <section className="fp-ref"><style>{TEMA}</style><h1><UserPlus size={26}/>{t("title")}</h1><div style={{marginTop:16}}><Info error>{t(estado==="error"?"serverError":"access")}</Info></div></section>;
  return <PanelReferidos key={contexto.businessId+":"+contexto.userId} contexto={contexto} idioma={idioma}/>;
}

function PanelReferidos({contexto,idioma}:{contexto:ContextoReferidos;idioma:string}) {
  const idx=Math.max(0,LENGUAS.indexOf(idioma));
  const t:Traducir=(key)=>TEXTOS[key][idx]??TEXTOS[key][0];
  const locale=LOCALES[idioma]??LOCALES.ES;
  const [supabase]=useState(()=>createClient());
  const [tab,setTab]=useState<Pestaña>("config");
  const [config,setConfig]=useState<Config|null>(null);
  const [draft,setDraft]=useState<Borrador>({...NUEVO});
  const [summary,setSummary]=useState<Resumen|null>(null);
  const [clientes,setClientes]=useState<Pagina<Cliente>>(SIN_PAGINA);
  const [referidos,setReferidos]=useState<Pagina<Referido>>(SIN_PAGINA);
  const [beneficios,setBeneficios]=useState<Pagina<Beneficio>>(SIN_PAGINA);
  const [cSearch,setCSearch]=useState("");
  const [cApplied,setCApplied]=useState("");
  const [rInput,setRInput]=useState<Filtro>(FILTRO);
  const [rApplied,setRApplied]=useState<Filtro>(FILTRO);
  const [bInput,setBInput]=useState<Filtro>(FILTRO);
  const [bApplied,setBApplied]=useState<Filtro>(FILTRO);
  const [attribution,setAttribution]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [ready,setReady]=useState(false);
  const [problem,setProblem]=useState<Clave|null>(null);
  const [message,setMessage]=useState<Clave|null>(null);
  const [modal,setModal]=useState<Modal|null>(null);
  const [channel,setChannel]=useState<"in_person"|"digital">("in_person");
  const [confirmed,setConfirmed]=useState(false);
  const [submittedChannel,setSubmittedChannel]=useState<"in_person"|"digital"|null>(null);
  const [simAmount,setSimAmount]=useState("");
  const [theme,setTheme]=useState<"light"|"dark">("dark");
  const root=useRef<HTMLElement|null>(null);
  const dialog=useRef<HTMLDialogElement|null>(null);
  const locked=useRef(false);
  const dirty=config!==null&&JSON.stringify(draft)!==JSON.stringify(borrador(config.program));
  const currency=config?.currency_code??contexto.currencyCode;
  const num=(v:number)=>new Intl.NumberFormat(locale).format(v);
  const money=(v:number|null,c=currency)=>{if(v===null)return "—";try{return new Intl.NumberFormat(locale,{style:"currency",currency:c,currencyDisplay:"code",maximumFractionDigits:4}).format(v);}catch{return c+" "+num(v);}};
  const date=(v:string|null)=>{if(!v)return "—";try{return new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:contexto.timeZone}).format(new Date(v));}catch{return v;}};
  const api=useCallback(async <T,>(name:RpcName,args:Record<string,unknown>={})=>{
    const {data,error}=await supabase.rpc(name,{...args,p_business_id:contexto.businessId,p_expected_user_id:contexto.userId});
    if(error||!data)throw error??new Error("RPC");
    return data as T;
  },[supabase,contexto.businessId,contexto.userId]);
  const loadClients=useCallback(async(search:string,offset:number)=>{
    const r=await api<{clients:Cliente[];total:number;offset:number}>("fp_referral_listar_clientes",{p_search:search,p_limit:LIMITE,p_offset:offset});
    if(!Array.isArray(r.clients))throw new Error("RPC");
    setClientes({rows:r.clients,total:r.total,offset:r.offset});
  },[api]);
  const loadReferrals=useCallback(async(f:Filtro)=>{
    const r=await api<{entries:Referido[];total:number;offset:number}>("fp_referral_listar_historial",{p_search:f.search,p_state:f.state,p_limit:LIMITE,p_offset:f.offset});
    if(!Array.isArray(r.entries))throw new Error("RPC");
    setReferidos({rows:r.entries,total:r.total,offset:r.offset});
  },[api]);
  const loadBenefits=useCallback(async(f:Filtro,a:string|null)=>{
    const r=await api<{rewards:Beneficio[];total:number;offset:number}>("fp_referral_listar_beneficios",{p_search:f.search,p_state:f.state,p_attribution_id:a,p_customer_id:null,p_limit:LIMITE,p_offset:f.offset});
    if(!Array.isArray(r.rewards))throw new Error("RPC");
    setBeneficios({rows:r.rewards,total:r.total,offset:r.offset});
  },[api]);
  const loadOverview=useCallback(async()=>{
    const [p,s]=await Promise.all([api<Config>("fp_referral_consultar_programa"),api<Resumen>("fp_referral_resumen")]);
    if(!s.referrals||!s.rewards||p.business_id!==contexto.businessId)throw new Error("RPC");
    setConfig(p);setDraft(borrador(p.program));setSummary(s);
  },[api,contexto.businessId]);
  const execute=useCallback(async(fn:()=>Promise<void>,fallback:Clave="serverError")=>{
    if(locked.current)return;
    locked.current=true;setBusy(true);setProblem(null);setMessage(null);
    try{await fn();}catch(e){setProblem(obtenerError(e)==="40001"?"conflict":fallback);}finally{locked.current=false;setBusy(false);}
  },[]);
  useEffect(()=>{
    let active=true;
    // Inicializacion agrupada; evita duplicar escrituras y no ejecuta ninguna mutacion.
    async function start(){
      setBusy(true);locked.current=true;
      try{
        const [p,s,c,r,b]=await Promise.all([
          api<Config>("fp_referral_consultar_programa"),api<Resumen>("fp_referral_resumen"),
          api<{clients:Cliente[];total:number;offset:number}>("fp_referral_listar_clientes",{p_search:"",p_limit:LIMITE,p_offset:0}),
          api<{entries:Referido[];total:number;offset:number}>("fp_referral_listar_historial",{p_search:"",p_state:"all",p_limit:LIMITE,p_offset:0}),
          api<{rewards:Beneficio[];total:number;offset:number}>("fp_referral_listar_beneficios",{p_customer_id:null,p_attribution_id:null,p_search:"",p_state:"all",p_limit:LIMITE,p_offset:0})
        ]);
        if(!active)return;
        if(p.business_id!==contexto.businessId||!s.referrals||!s.rewards||!Array.isArray(c.clients)||!Array.isArray(r.entries)||!Array.isArray(b.rewards))throw new Error("RPC");
        setConfig(p);setDraft(borrador(p.program));setSummary(s);
        setClientes({rows:c.clients,total:c.total,offset:c.offset});setReferidos({rows:r.entries,total:r.total,offset:r.offset});setBeneficios({rows:b.rewards,total:b.total,offset:b.offset});
        setReady(true);setProblem(null);
      }catch{if(active)setProblem("serverError");}finally{if(active){locked.current=false;setBusy(false);}}
    }
    void start();return()=>{active=false;};
  },[api,contexto.businessId]);
  useEffect(()=>{
    if(!modal){if(dialog.current?.open)dialog.current.close();return;}
    const bg=root.current?getComputedStyle(root.current).color:"";
    const m=bg.match(/\d+(?:\.\d+)?/g)?.map(Number);
    if(m&&m.length>=3)setTheme(m[0]*.299+m[1]*.587+m[2]*.114>150?"dark":"light");
    if(dialog.current&&!dialog.current.open)dialog.current.showModal();
  },[modal]);
  // Consultas de lectura al volver a la pestaña y cada minuto visible.
  // Nunca reescribe el borrador ni genera premios. No se hace polling oculto,
  // con un modal abierto ni mientras se realiza otra accion del usuario.
  useEffect(()=>{
    if(!ready||modal)return;
    function syncLive(){
      if(document.visibilityState!=="visible"||locked.current)return;
      locked.current=true;setBusy(true);
      const tasks:Promise<unknown>[]=[api<Resumen>("fp_referral_resumen").then(setSummary)];
      if(tab==="tracking"||tab==="history")tasks.push(loadReferrals(rApplied));
      if(tab==="history")tasks.push(loadBenefits(bApplied,attribution));
      void Promise.allSettled(tasks).finally(()=>{locked.current=false;setBusy(false);});
    }
    const timer=window.setInterval(syncLive,60000);
    window.addEventListener("focus",syncLive);
    document.addEventListener("visibilitychange",syncLive);
    return()=>{window.clearInterval(timer);window.removeEventListener("focus",syncLive);document.removeEventListener("visibilitychange",syncLive);};
  },[ready,modal,tab,api,loadReferrals,loadBenefits,rApplied,bApplied,attribution]);
  function closeModal(){if(!busy)setModal(null);}
  function changeDraft<K extends keyof Borrador>(key:K,value:Borrador[K]){setDraft(v=>({...v,[key]:value}));}
  async function refresh(){
    if(dirty&&!window.confirm(t("unsaved")))return;
    await execute(async()=>{
      await Promise.all([loadOverview(),loadClients(cApplied,clientes.offset),loadReferrals(rApplied),loadBenefits(bApplied,attribution)]);
      setReady(true);
    });
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!config||!ready)return;
    if(!draft.name.trim()||!draft.reward.trim()||!draft.terms.trim()||!montoValido(draft.min)){setProblem("required");return;}
    void execute(async()=>{
      const p=await api<Config>("fp_referral_guardar_programa",{
        p_expected_version:config.expected_version,p_program_name:draft.name.trim(),p_min_purchase_amount:Number(draft.min),
        p_beneficiary:draft.beneficiary,p_reward_type:draft.type,p_reward_name:draft.reward.trim(),p_reward_terms:draft.terms.trim(),
        p_claim_days:draft.days,p_active:draft.active
      });
      if(p.business_id!==contexto.businessId||!p.program)throw new Error("RPC");
      setConfig(p);setDraft(borrador(p.program));setMessage("saved");
    });
  }
  // El cambio de estado de un programa existente es una operacion
  // independiente de la edicion del formulario. Se envian exclusivamente
  // las condiciones persistidas y la version esperada. No se guardan
  // modificaciones pendientes por accidente ni se altera un beneficio ganado.
  function setProgramActive(active:boolean){
    if(!ready||!config||locked.current)return;
    const actual=config.program;
    // Antes de que exista el programa, solo se elige su estado inicial.
    if(!actual){changeDraft("active",active);return;}
    if((actual.state==="active")===active)return;
    if(dirty){setProblem("saveBeforeStatus");return;}
    if(config.currency_code!==actual.currency_code){setProblem("statusCurrencyMismatch");return;}
    if(!active&&!window.confirm(t("disableConfirm")))return;
    void execute(async()=>{
      const p=await api<Config>("fp_referral_guardar_programa",{
        p_expected_version:config.expected_version,
        p_program_name:actual.program_name,
        p_min_purchase_amount:actual.min_purchase_amount,
        p_beneficiary:actual.beneficiary,
        p_reward_type:actual.reward_type,
        p_reward_name:actual.reward_name,
        p_reward_terms:actual.reward_terms,
        p_claim_days:actual.claim_days,
        p_active:active
      });
      if(p.business_id!==contexto.businessId||!p.program||
        p.program.state!==(active?"active":"paused"))throw new Error("RPC");
      // Actualiza simultaneamente el resumen, los botones y el formulario
      // desde el estado devuelto por Supabase. No requiere recargar pagina.
      setConfig(p);setDraft(borrador(p.program));
      setMessage(active?"programEnabled":"programDisabled");
    });
  }
  function searchClients(e:FormEvent<HTMLFormElement>){e.preventDefault();void execute(async()=>{await loadClients(cSearch.trim(),0);setCApplied(cSearch.trim());});}
  function filterReferrals(e:FormEvent<HTMLFormElement>){e.preventDefault();const f={...rInput,offset:0};void execute(async()=>{await loadReferrals(f);setRApplied(f);});}
  function filterBenefits(e:FormEvent<HTMLFormElement>){e.preventDefault();const f={...bInput,offset:0};void execute(async()=>{await loadBenefits(f,attribution);setBApplied(f);});}
  function pageReferrals(offset:number){const f={...rApplied,offset};void execute(async()=>{await loadReferrals(f);setRApplied(f);});}
  function pageBenefits(offset:number){const f={...bApplied,offset};void execute(async()=>{await loadBenefits(f,attribution);setBApplied(f);});}
  function resetReferrals(){void execute(async()=>{await loadReferrals(FILTRO);setRInput(FILTRO);setRApplied(FILTRO);});}
  function resetBenefits(){void execute(async()=>{await loadBenefits(FILTRO,null);setBInput(FILTRO);setBApplied(FILTRO);setAttribution(null);});}
  function openLink(customer:Cliente){
    void execute(async()=>{
      const link=await api<Enlace>("fp_referral_obtener_enlace",{p_customer_id:customer.id});
      if(link.business_id!==contexto.businessId||link.customer_id!==customer.id)throw new Error("RPC");
      setModal({type:"link",customer,link});
      try{setSummary(await api<Resumen>("fp_referral_resumen"));}catch{setMessage("savedPendingRefresh");}
    });
  }
  function openReferral(referral:Referido){
    if(!referral.attribution_id){setModal({type:"referral",referral,rewards:[],total:0});return;}
    void execute(async()=>{
      const r=await api<{rewards:Beneficio[];total:number}>("fp_referral_listar_beneficios",{p_customer_id:null,p_attribution_id:referral.attribution_id,p_search:"",p_state:"all",p_limit:LIMITE,p_offset:0});
      if(!Array.isArray(r.rewards))throw new Error("RPC");
      setModal({type:"referral",referral,rewards:r.rewards,total:r.total});
    });
  }
  function openAllRewards(referral:Referido){
    if(!referral.attribution_id)return;
    const a=referral.attribution_id;
    void execute(async()=>{await loadBenefits(FILTRO,a);setAttribution(a);setBInput(FILTRO);setBApplied(FILTRO);setModal(null);setTab("history");});
  }
  // Seguimiento: la compra y todos los estados vienen de la RPC.
  // Si hay dos beneficiarios, cada uno tiene su accion independiente.
  // Nunca se confirma una entrega directamente desde la fila ni se usa un
  // ID inferido del cliente: se recuperan los beneficios reales primero.
  function openDelivery(referral:Referido){
    if(!referral.attribution_id||!referral.qualification_id||referral.state!=="qualified")return;
    void execute(async()=>{
      const r=await api<{rewards:Beneficio[];total:number}>("fp_referral_listar_beneficios",{
        p_customer_id:null,p_attribution_id:referral.attribution_id,p_search:"",
        p_state:"pending_delivery",p_limit:LIMITE,p_offset:0
      });
      if(!Array.isArray(r.rewards))throw new Error("RPC");
      const eligibles=r.rewards.filter(x=>x.attribution_id===referral.attribution_id&&
        x.qualification_id===referral.qualification_id&&["available","requested"].includes(x.state));
      if(!eligibles.length){
        setProblem("statusChanged");
        await Promise.allSettled([loadReferrals(rApplied),api<Resumen>("fp_referral_resumen").then(setSummary)]);
        return;
      }
      if(eligibles.length===1){openRedeem(eligibles[0]);return;}
      setModal({type:"chooseDelivery",referral,rewards:eligibles});
    });
  }
  function openPendingRewards(){
    const f={...FILTRO,state:"pending_delivery"};
    void execute(async()=>{await loadBenefits(f,null);setAttribution(null);setBInput(f);setBApplied(f);setTab("history");});
  }
  function openRedeem(reward:Beneficio){
    if(!["available","requested"].includes(reward.state))return;
    setChannel("in_person");setSubmittedChannel(null);setConfirmed(false);setProblem(null);setMessage(null);
    setModal({type:"redeem",reward,request:crypto.randomUUID()});
  }
  function confirmRedeem(){
    if(!modal||modal.type!=="redeem"||!confirmed)return;
    const m=modal;
    setSubmittedChannel(channel);
    void execute(async()=>{
      const r=await api<{business_id:string;reward_id:string;customer_id:string;request_id:string;state:string;redeemed_at:string;redeemed_by:string;redemption_id:string;redemption_channel:"in_person"|"digital"}>("fp_referral_confirmar_canje",{
        p_reward_id:m.reward.id,p_customer_id:m.reward.recipient_customer_id,p_request_id:m.request,p_channel:channel,p_delivery_confirmed:confirmed
      });
      if(r.business_id!==contexto.businessId||r.reward_id!==m.reward.id||
        r.customer_id!==m.reward.recipient_customer_id||r.request_id!==m.request||
        r.state!=="redeemed"||r.redemption_channel!==channel||
        r.redeemed_by!==contexto.userId||!r.redemption_id||!r.redeemed_at)throw new Error("RPC");
      const redeemed:Beneficio={...m.reward,state:"redeemed",redemption_id:r.redemption_id,redeemed_at:r.redeemed_at,redeemed_by:r.redeemed_by,redemption_channel:r.redemption_channel};
      setBeneficios(v=>({...v,rows:v.rows.map(x=>x.id===redeemed.id?redeemed:x)}));
      // La confirmacion visual solo aparece tras la respuesta autorizada.
      setModal({type:"delivered",reward:redeemed});setMessage("redeemedOk");
      const refreshed=await Promise.allSettled([loadBenefits(bApplied,attribution),loadReferrals(rApplied),api<Resumen>("fp_referral_resumen").then(setSummary)]);
      if(refreshed.some(x=>x.status==="rejected"))setMessage("savedPendingRefresh");
    },"already");
  }
  function rewardBadge(value:Beneficio){return <Badge state={value.state} label={t(beneficioClave[value.state])}/>;}
  function referralBadge(value:Referido){return <Badge state={value.state} label={t(referidoClave[value.state])}/>;}
  function hasPendingDelivery(value:Referido){
    const r=value.reward_states;
    return value.state==="qualified"&&!!r&&(r.available+r.requested)>0;
  }
  function referralRewards(value:Referido){
    const r=value.reward_states;
    if(value.reward_count===0)return null;
    return <div style={{marginTop:6}}>
      <span className="earned-label"><Gift size={14}/>{t("rewardEarned")}{value.reward_count>1?": "+num(value.reward_count):""}</span>
      {r&&<div className="reward-states">{(["available","requested","redeemed","expired","revoked"] as const).filter(k=>r[k]>0).map(k=><Badge key={k} state={k} label={t(beneficioClave[k])+(r[k]>1?" ("+num(r[k])+")":"")}/>)}</div>}
    </div>;
  }
  function operator(reward:Beneficio){
    return reward.redeemed_by===contexto.userId?t("currentOperator"):reward.redeemed_by??"—";
  }
  function detail(label:string,value:ReactNode){return <div><dt>{label}</dt><dd>{value}</dd></div>;}
  const stats=[
    {key:"total" as Clave,value:summary?.referrals.total,I:Users,tone:""},
    {key:"waiting" as Clave,value:summary?.referrals.awaiting_eligible_purchase,I:Clock,tone:"gold"},
    {key:"qualified" as Clave,value:summary?.referrals.qualified,I:UserPlus,tone:"teal"},
    {key:"availableRewards" as Clave,value:summary?.rewards.pending_delivery,I:Gift,tone:"gold"},
    {key:"redeemed" as Clave,value:summary?.rewards.redeemed,I:CheckCircle,tone:"green"},
    {key:"conversion" as Clave,value:summary?.referrals.conversion_percent,I:Percent,tone:"teal",percent:true}
  ];
  const titleModal=modal?{link:"personal",referral:"referrals",reward:"reward",redeem:"deliveryAction",chooseDelivery:"deliveryAction",delivered:"deliveryAction",notice:"notice",simulate:"simulate"}[modal.type] as Clave:"close";
  return <section ref={root} className="fp-ref" data-ready={ready} aria-busy={busy}>
    <style>{TEMA}</style>
    <header className="head">
      <div><h1><UserPlus size={28} className="accent"/>{t("title")}</h1><p className="muted">{t("subtitle")}</p></div>
      <button className="btn" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={17}/>{t("refresh")}</button>
    </header>
    <div className="metrics">{stats.map(({key,value,I,tone,percent})=><div className="metric" key={key}><span className={"icon "+tone}><I size={20}/></span><div className="label">{t(key)}</div><strong>{value==null?"—":num(value)+(percent?"%":"")}</strong></div>)}</div>
    {ready&&config?.program&&<section className="program-strip" aria-label={t("program")}>
      <span className="icon teal"><Gift size={20}/></span>
      <div className="program-copy"><div className="row"><b>{config.program.program_name}</b><Badge state={config.program.state} label={t(config.program.state)}/></div>
        <p className="muted">{t("min")}: {money(config.program.min_purchase_amount,config.program.currency_code)} · {config.program.reward_name} · {t("days")}: {config.program.claim_days}</p>
        <p className="muted">{config.program.reward_terms}</p>
      </div>
      <button className="btn" disabled={busy} onClick={()=>setTab("config")}><Settings size={16}/>{t("settingsAction")}</button>
    </section>}
    {ready&&summary&&summary.rewards.pending_delivery>0&&<section className="program-strip pending-strip" role="status">
      <span className="icon gold"><Gift size={20}/></span><div className="program-copy"><b>{t("readyDelivery")}: {num(summary.rewards.pending_delivery)}</b><p className="muted">{t("available")}: {num(summary.rewards.available)} · {t("requested")}: {num(summary.rewards.requested)}</p></div>
      <button className="btn" disabled={busy} onClick={openPendingRewards}><Eye size={16}/>{t("viewRewards")}</button>
    </section>}
    {!modal&&problem&&<div style={{marginBottom:14}}><Info error>{t(problem)}</Info></div>}
    {!modal&&message&&<div style={{marginBottom:14}}><Info>{t(message)}</Info></div>}
    {busy&&!ready&&<Info>{t("loading")}</Info>}
    <nav className="tabs" aria-label={t("title")}>{([
      ["config",Settings],["tracking",Users],["history",History]
    ] as const).map(([key,Icon])=><button className="btn tab" key={key} aria-pressed={tab===key} disabled={!ready||busy} onClick={()=>setTab(key)}><Icon size={18}/>{t(key)}</button>)}</nav>
    {ready&&tab==="config"&&<div className="config-grid">
      <form className="panel stack" onSubmit={save}>
        <div className="row between"><h2><Settings size={19}/>{t("program")}</h2><Badge state={config?.program?.state??"unconfigured"} label={t(config?.program?.state??"unconfigured")}/></div>
        {config?.program&&<p className="muted">{t("version")} {config.program.version_number} · {contexto.businessName}</p>}
        <fieldset className="fields" disabled={busy}>
          <Field label={t("name")} wide><input className="control" required maxLength={60} value={draft.name} placeholder={t("placeholderName")} onChange={e=>changeDraft("name",e.target.value)}/></Field>
          <Field label={t("min")+" ("+currency+")"}><input className="control" required type="number" min="0.0001" step="0.0001" max="99999999999999.9999" inputMode="decimal" value={draft.min} onChange={e=>changeDraft("min",e.target.value)}/></Field>
          <Field label={t("beneficiary")}><select className="control" value={draft.beneficiary} onChange={e=>changeDraft("beneficiary",e.target.value as Borrador["beneficiary"])}><option value="referrer">{t("referrer")}</option><option value="new_customer">{t("newCustomer")}</option><option value="both">{t("both")}</option></select></Field>
          <Field label={t("type")}><select className="control" value={draft.type} onChange={e=>changeDraft("type",e.target.value as Borrador["type"])}>{(Object.keys(tipoClave) as Programa["reward_type"][]).map(k=><option key={k} value={k}>{t(tipoClave[k])}</option>)}</select></Field>
          <Field label={t("days")}><select className="control" value={draft.days} onChange={e=>changeDraft("days",Number(e.target.value))}>{[7,15,30,60,90].map(v=><option key={v} value={v}>{v}</option>)}</select></Field>
          <Field label={t("reward")} wide><input className="control" required maxLength={100} value={draft.reward} placeholder={t("placeholderReward")} onChange={e=>changeDraft("reward",e.target.value)}/></Field>
          <Field label={t("terms")} wide><textarea className="control" required maxLength={600} value={draft.terms} placeholder={t("placeholderTerms")} onChange={e=>changeDraft("terms",e.target.value)}/><span className="muted">{draft.terms.length}/600</span></Field>
        </fieldset>
        <div className="status-control">
          <div className="actions">
            <button type="button" className="btn status-enable" aria-pressed={draft.active}
              disabled={busy||draft.active||!!config?.program&&dirty}
              onClick={()=>setProgramActive(true)}><CheckCircle size={16}/>{t("enableProgram")}</button>
            <button type="button" className="btn status-disable" aria-pressed={!draft.active}
              disabled={busy||!draft.active||!!config?.program&&dirty}
              onClick={()=>setProgramActive(false)}><X size={16}/>{t("disableProgram")}</button>
          </div>
          {!config?.program&&<p className="muted">{t("chooseInitialStatus")}</p>}
          {!!config?.program&&dirty&&<p className="muted">{t("saveBeforeStatus")}</p>}
        </div>
        <Info>{t("preserve")}</Info>
        <div className="actions"><button className="btn primary" type="submit" disabled={busy||!dirty}>{t("save")}</button><button className="btn" type="button" disabled={busy||!dirty} onClick={()=>setDraft(borrador(config?.program??null))}>{t("cancel")}</button></div>
      </form>
      <aside className="stack">
        <div className="panel stack">
          <h2><Gift size={20} style={{color:"#d99a17"}}/>{t("preview")}</h2>
          <div className="preview"><span className="icon gold"><Gift size={22}/></span><strong>{draft.reward.trim()||t("unconfigured")}</strong><p className="muted">{draft.terms.trim()}</p><dl className="details">{detail(t("min"),montoValido(draft.min)?money(Number(draft.min)):"—")}{detail(t("days"),draft.days)}{detail(t("beneficiary"),t(draft.beneficiary==="referrer"?"referrer":draft.beneficiary==="both"?"both":"newCustomer"))}</dl></div>
          <button className="btn" disabled={busy} onClick={()=>{setSimAmount("");setModal({type:"simulate"});}}><ShoppingBag size={17}/>{t("simulate")}</button>
        </div>
        <div className="panel stack"><h2><ShieldCheck size={20} className="accent"/>{t("program")}</h2><p className="muted">{t("rules")}</p></div>
      </aside>
    </div>}
    {ready&&tab==="tracking"&&<div className="stack">
      <section className="panel stack">
        <div className="row between"><h2><Link2 size={19} className="accent"/>{t("clients")}</h2><Badge state="active" label={t("links")+": "+num(summary?.active_links??0)}/></div>
        <form className="filter-clients" onSubmit={searchClients}><input className="control" aria-label={t("search")} placeholder={t("search")} maxLength={150} value={cSearch} onChange={e=>setCSearch(e.target.value)}/><button className="btn" type="submit" disabled={busy}><Search size={16}/>{t("apply")}</button></form>
        {clientes.rows.length===0?<div className="empty">{t("empty")}</div>:<div className="client-list">{clientes.rows.map(c=><div className="client-card" key={c.id}><div className="row between"><div className="client"><span className="avatar">{iniciales(c.full_name)}</span><div><b>{c.full_name}</b><p className="muted">{c.phone??"—"}</p></div></div><Badge state="active" label={num(c.referrals_count)+" "+t("title").toLowerCase()}/></div><button className="btn" disabled={busy} onClick={()=>openLink(c)}><Link2 size={16}/>{t("generate")}</button></div>)}</div>}
        <Paginador page={clientes} disabled={busy} t={t} change={o=>void execute(()=>loadClients(cApplied,o))}/>
      </section>
      <section className="panel stack">
        <div className="row between"><h2><Users size={20}/>{t("referrals")}</h2><span className="muted">{t("rejectedAttempts")}: {num(summary?.referrals.rejected_attempts??0)}</span></div>
        <form className="filters" onSubmit={filterReferrals}><input className="control" maxLength={150} aria-label={t("search")} placeholder={t("search")} value={rInput.search} onChange={e=>setRInput(v=>({...v,search:e.target.value}))}/><select className="control" aria-label={t("status")} value={rInput.state} onChange={e=>setRInput(v=>({...v,state:e.target.value}))}><option value="all">{t("all")}</option>{(Object.keys(referidoClave) as Referido["state"][]).map(k=><option key={k} value={k}>{t(referidoClave[k])}</option>)}</select><button className="btn primary" type="submit" disabled={busy}><Search size={16}/>{t("apply")}</button><button className="btn" type="button" disabled={busy} onClick={resetReferrals}>{t("reset")}</button></form>
        {referidos.rows.length===0?<div className="empty">{t("empty")}</div>:<div className="table-wrap"><table><thead><tr>{(["referrer","referred","date","purchase","status","actions"] as Clave[]).map(k=><th key={k}>{t(k)}</th>)}</tr></thead><tbody>{referidos.rows.map(r=><tr key={r.entry_type+":"+r.id}><td><b>{r.referrer_name}</b></td><td>{r.referred_name??"—"}</td><td>{date(r.registered_at)}</td><td>{money(r.purchase_amount,r.currency_code??currency)}</td><td>{referralBadge(r)}{referralRewards(r)}</td><td><div className="actions"><button className="btn" disabled={busy} onClick={()=>openReferral(r)}><Eye size={16}/>{t("view")}</button>{hasPendingDelivery(r)&&<button className="btn deliver delivery-compact" disabled={busy} onClick={()=>openDelivery(r)}><Gift size={14}/>{t("deliveryAction")}</button>}</div></td></tr>)}</tbody></table></div>}
        <Paginador page={referidos} disabled={busy} t={t} change={pageReferrals}/>
      </section>
    </div>}
    {ready&&tab==="history"&&<section className="panel stack">
      <h2><History size={20}/>{t("benefits")}</h2>
      <div className="row">{(["available","requested","redeemed","expired","revoked"] as const).map(k=><Badge key={k} state={k} label={t(beneficioClave[k])+": "+num(summary?.rewards[k]??0)}/>)}</div>
      {attribution&&<div className="row between"><Badge state="active" label={t("referred")}/><button className="btn" disabled={busy} onClick={resetBenefits}>{t("reset")}</button></div>}
      <form className="filters" onSubmit={filterBenefits}><input className="control" maxLength={150} aria-label={t("search")} placeholder={t("search")} value={bInput.search} onChange={e=>setBInput(v=>({...v,search:e.target.value}))}/><select className="control" aria-label={t("status")} value={bInput.state} onChange={e=>setBInput(v=>({...v,state:e.target.value}))}><option value="all">{t("all")}</option><option value="pending_delivery">{t("availableRewards")}</option>{(Object.keys(beneficioClave) as Beneficio["state"][]).map(k=><option key={k} value={k}>{t(beneficioClave[k])}</option>)}</select><button className="btn primary" type="submit" disabled={busy}><Search size={16}/>{t("apply")}</button><button className="btn" type="button" disabled={busy} onClick={resetBenefits}>{t("reset")}</button></form>
      {beneficios.rows.length===0?<div className="empty">{t("empty")}</div>:<div className="table-wrap"><table><thead><tr>{(["recipient","reward","earned","expires","status","actions"] as Clave[]).map(k=><th key={k}>{t(k)}</th>)}</tr></thead><tbody>{beneficios.rows.map(r=><tr key={r.id}><td><b>{r.recipient_name}</b><p className="muted">{t(r.recipient_kind==="referrer"?"referrer":"newCustomer")}</p></td><td><span className="reward-title"><Gift size={17}/><span>{r.reward_name}</span></span></td><td>{date(r.earned_at)}</td><td>{date(r.expires_at)}</td><td>{rewardBadge(r)}</td><td><div className="actions"><button className="btn" disabled={busy} onClick={()=>setModal({type:"reward",reward:r})}><Eye size={16}/>{t("view")}</button>{["available","requested"].includes(r.state)&&<button className="btn deliver delivery-compact" disabled={busy} onClick={()=>openRedeem(r)}><Gift size={14}/>{t("deliveryAction")}</button>}</div></td></tr>)}</tbody></table></div>}
      <Paginador page={beneficios} disabled={busy} t={t} change={pageBenefits}/>
    </section>}
    <dialog ref={dialog} data-theme={theme} aria-labelledby="fp-ref-modal-title" onCancel={e=>{e.preventDefault();closeModal();}} onClick={e=>{if(e.target===e.currentTarget)closeModal();}}>
      {modal&&<div className="content">
        <div className="row between"><h2 id="fp-ref-modal-title">{t(titleModal)}</h2><button className="btn" disabled={busy} aria-label={t("close")} onClick={closeModal}><X size={19}/></button></div>
        {problem&&<Info error>{t(problem)}</Info>}{message&&<Info>{t(message)}</Info>}
        {modal.type==="link"&&<>
          <h3>{modal.customer.full_name}</h3>
          {modal.link.is_active&&modal.link.token?<><div><p className="muted">{t("code")}</p><code className="code">{modal.link.token}</code></div><button className="btn" disabled={busy} onClick={()=>void execute(async()=>{await navigator.clipboard.writeText(modal.link.token!);setMessage("copied");})}><Copy size={17}/>{t("copy")}</button></>:<Info>{t("inactiveLink")}</Info>}
          <Info>{t("sharePending")}</Info><button className="btn primary" disabled><Link2 size={17}/>{t("share")}</button>
        </>}
        {modal.type==="referral"&&<>
          <div className="row between"><b>{modal.referral.referrer_name} <ArrowRight size={15} style={{verticalAlign:"middle"}}/> {modal.referral.referred_name??"—"}</b>{referralBadge(modal.referral)}</div>
          <dl className="details">{detail(t("date"),date(modal.referral.registered_at))}{detail(t("purchase"),money(modal.referral.purchase_amount,modal.referral.currency_code??currency))}{detail(t("qualifiedState"),date(modal.referral.qualified_at))}{modal.referral.program_name&&detail(t("program"),modal.referral.program_name+" · "+t("version")+" "+modal.referral.version_number)}{modal.referral.reversed_at&&detail(t("reversed"),date(modal.referral.reversed_at))}{modal.referral.rejection_reason&&detail(t("reason"),modal.referral.rejection_reason in TEXTOS?t(modal.referral.rejection_reason as Clave):modal.referral.rejection_reason)}</dl>
          {modal.rewards.length===0?<p className="muted">{t("missingReward")}</p>:modal.rewards.map(r=><div className="small-reward" key={r.id}><div className="row between"><b>{r.reward_name}</b>{rewardBadge(r)}</div><p className="muted">{r.recipient_name} · {date(r.expires_at)}</p><div className="actions"><button className="btn" onClick={()=>setModal({type:"reward",reward:r})}><Eye size={16}/>{t("view")}</button>{["available","requested"].includes(r.state)&&<button className="btn deliver delivery-compact" disabled={busy} onClick={()=>openRedeem(r)}><Gift size={14}/>{t("deliveryAction")}</button>}</div></div>)}
          {modal.total>modal.rewards.length&&<button className="btn" disabled={busy} onClick={()=>openAllRewards(modal.referral)}>{t("moreRewards")}</button>}
        </>}
        {modal.type==="reward"&&<>
          <div className="preview"><div className="row between"><strong>{modal.reward.reward_name}</strong>{rewardBadge(modal.reward)}</div><p>{modal.reward.reward_terms}</p></div>
          <dl className="details">{detail(t("recipient"),modal.reward.recipient_name)}{detail(t("referrer"),modal.reward.referrer_name)}{detail(t("referred"),modal.reward.referred_name)}{detail(t("program"),modal.reward.program_name+" · "+t("version")+" "+modal.reward.version_number)}{detail(t("purchase"),money(modal.reward.purchase_amount,modal.reward.currency_code))}{detail(t("earned"),date(modal.reward.earned_at))}{detail(t("expires"),date(modal.reward.expires_at))}{modal.reward.requested_at&&detail(t("requestedAt"),date(modal.reward.requested_at))}{modal.reward.redeemed_at&&detail(t("deliveryDate"),date(modal.reward.redeemed_at))}{modal.reward.redeemed_by&&detail(t("responsible"),operator(modal.reward))}{modal.reward.redemption_channel&&detail(t("channel"),t(modal.reward.redemption_channel==="in_person"?"inPerson":"digital"))}{modal.reward.revocation_reason&&detail(t("reason"),modal.reward.revocation_reason)}</dl>
          <div className="actions">{["available","requested"].includes(modal.reward.state)&&<button className="btn deliver delivery-compact" disabled={busy} onClick={()=>openRedeem(modal.reward)}><Gift size={14}/>{t("deliveryAction")}</button>}{["available","requested","redeemed"].includes(modal.reward.state)&&<button className="btn" disabled={busy} onClick={()=>setModal({type:"notice",reward:modal.reward})}><Eye size={17}/>{t("notice")}</button>}</div>
        </>}
        {modal.type==="chooseDelivery"&&<>
          <Info>{t("chooseReward")}</Info>
          {modal.rewards.map(r=><div className="small-reward" key={r.id}>
            <div className="row between"><b>{r.recipient_name}</b>{rewardBadge(r)}</div>
            <strong>{r.reward_name}</strong><p className="muted">{t("expires")}: {date(r.expires_at)}</p>
            <div className="actions"><button className="btn deliver delivery-compact" disabled={busy} onClick={()=>openRedeem(r)}><Gift size={14}/>{t("deliveryAction")}</button></div>
          </div>)}
          <button className="btn" disabled={busy} onClick={closeModal}>{t("cancel")}</button>
        </>}
        {modal.type==="redeem"&&<>
          <div className="preview"><div className="row between"><strong>{modal.reward.reward_name}</strong>{rewardBadge(modal.reward)}</div><b>{modal.reward.recipient_name}</b><p>{modal.reward.reward_terms}</p></div>
          <dl className="details">{detail(t("recipient"),modal.reward.recipient_name)}{detail(t("referrer"),modal.reward.referrer_name)}{detail(t("referred"),modal.reward.referred_name)}{detail(t("program"),modal.reward.program_name+" · "+t("version")+" "+modal.reward.version_number)}{detail(t("purchase"),money(modal.reward.purchase_amount,modal.reward.currency_code))}{detail(t("earned"),date(modal.reward.earned_at))}{detail(t("expires"),date(modal.reward.expires_at))}</dl>
          <Field label={t("channel")}><select className="control" disabled={busy||submittedChannel!==null} value={channel} onChange={e=>setChannel(e.target.value as typeof channel)}><option value="in_person">{t("inPerson")}</option><option value="digital">{t("online")}</option></select></Field>
          <Info>{t("irreversible")}</Info>
          <label className="check"><input type="checkbox" disabled={busy} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{t("confirmation")}</label>
          <div className="actions"><button className="btn" disabled={busy} onClick={closeModal}>{t("cancel")}</button><button className="btn primary" disabled={busy||!confirmed} onClick={confirmRedeem}><CheckCircle size={18}/>{t("deliverBenefit")}</button></div>
        </>}
        {modal.type==="delivered"&&<>
          <div className="delivery-success" role="status">
            <CheckCircle className="success-icon" size={56}/>
            <h3>{t("rewardDelivered")}</h3><p>{t("deliveryRecorded")}</p>
            <strong>{modal.reward.reward_name}</strong><p>{modal.reward.recipient_name}</p>{rewardBadge(modal.reward)}
          </div>
          <dl className="details">{detail(t("deliveryDate"),date(modal.reward.redeemed_at))}{detail(t("channel"),t(modal.reward.redemption_channel==="in_person"?"inPerson":"online"))}{detail(t("responsible"),operator(modal.reward))}</dl>
          <div className="actions"><button className="btn" disabled={busy} onClick={()=>setModal({type:"reward",reward:modal.reward})}><Eye size={16}/>{t("view")}</button><button className="btn" disabled={busy} onClick={()=>setModal({type:"notice",reward:modal.reward})}><Eye size={16}/>{t("notice")}</button><button className="btn primary" disabled={busy} onClick={closeModal}>{t("close")}</button></div>
        </>}
        {modal.type==="notice"&&<>
          <div className="preview"><span className="icon gold"><Gift size={25}/></span><b>{contexto.businessName}</b><b>{modal.reward.recipient_name}</b><strong>{t(modal.reward.state==="redeemed"?"deliveredNotice":modal.reward.recipient_kind==="new_customer"?"newCustomerCongrats":"congrats")}</strong>{modal.reward.recipient_kind==="referrer"&&modal.reward.state!=="redeemed"&&<p>{t("referred")}: {modal.reward.referred_name}</p>}<p>{modal.reward.reward_name}</p><p>{modal.reward.reward_terms}</p>{modal.reward.state!=="redeemed"&&<p className="muted">{t("expires")}: {date(modal.reward.expires_at)}</p>}</div>
          <Info>{t("previewNotice")}</Info>
          <button className="btn" onClick={()=>setModal({type:"reward",reward:modal.reward})}>{t("previous")}</button>
        </>}
        {modal.type==="simulate"&&<>
          <Info>{t("simulationNote")}</Info>
          <Field label={t("purchase")+" ("+currency+")"}><input className="control" type="number" step="0.0001" min="0" inputMode="decimal" value={simAmount} onChange={e=>setSimAmount(e.target.value)}/></Field>
          {simAmount!==""&&<Info error={!draft.active||!montoValido(simAmount)||!montoValido(draft.min)||Number(simAmount)<Number(draft.min)}>{t(draft.active&&montoValido(simAmount)&&montoValido(draft.min)&&Number(simAmount)>=Number(draft.min)?"eligible":"notEligible")}</Info>}
          {simAmount!==""&&draft.active&&montoValido(draft.min)&&montoValido(simAmount)&&Number(simAmount)>=Number(draft.min)&&draft.reward.trim()&&<div className="preview"><Gift size={24} style={{color:"#d99a17"}}/><strong>{t("congrats")}</strong><b>{draft.reward}</b><p>{draft.terms}</p><p className="muted">{t("previewNotice")}</p></div>}
        </>}
      </div>}
    </dialog>
  </section>;
}
