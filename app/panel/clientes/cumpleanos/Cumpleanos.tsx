"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { normalizarTelefono } from "@/lib/telefonia";
import { useIdiomaPanel } from "../../EstructuraPanel";
import {
  Cake, CalendarDays, CalendarClock, Users, UserRound, Gift, Bell, BellRing,
  Settings, History, Search, RefreshCw, Eye, ChevronLeft, ChevronRight,
  MessageCircle, ShieldCheck, AlertCircle, CheckCircle, X, Save, Send
} from "lucide-react";

// NEG-31.4.1 — Componente de Cumpleaños del panel del negocio.
// Conserva la distribución aprobada; se utiliza el encabezado universal
// del PanelLayout. Todas las lecturas y escrituras pasan por las RPC
// instaladas en NEG-31.3.3 y .3.4. Sin fechas de prueba ni datos simulados
// en los registros reales. No llama al motor interno ni a pg_cron.
export type ContextoCumpleanos = {
  businessId: string;
  userId: string;
  businessName: string;
  timeZone: string;
};
export type EstadoCumpleanos = "ok" | "acceso" | "error";
type Props = { contexto: ContextoCumpleanos | null; estado: EstadoCumpleanos };
type Tab = "clients" | "calendar" | "config" | "history";
type ClientFilter = "all" | "today" | "soon" | "month" | "none" | "calendar";
type Kind = "all" | "birthday" | "whatsapp";
type Templates = [string, string, string];
type Config = { business_id: string; business_name: string; time_zone: string; local_date: string;
  configured: boolean; enabled: boolean; template_version: number; template_1: string;
  template_2: string; template_3: string; invitation: string; terms: string; updated_at: string | null };
type Summary = { business_id: string; local_date: string; total_customers: number; today: number;
  next_7_days: number; this_month: number; without_date: number; generated_today: number; enabled: boolean };
type Client = { id: string; full_name: string; birth_date: string | null; is_today: boolean;
  is_soon: boolean; is_month: boolean; notification_id: string | null; template_number: number | null; greeting_date: string | null };
type HistoryItem = { id: string; customer_id: string; full_name: string; kind: "birthday" | "whatsapp";
  local_date: string; created_at: string; status: "generated" | "prepared" | "manual_confirmed";
  title: string; message: string; template_number: number | null; template_version: number | null; confirmed_at: string | null };
type Page<T> = { total: number; items: T[]; offset: number };
type Month = { year: number; month: number; days: { date: string; count: number }[] };
type Preview = { customer_name: string; customer_id: string | null; message: string; template_number: number };
type Generated = { id: string; customer_id: string; customer_name: string; date: string; message: string; template_number: number };
type Contact = { id: string; customer_id: string; customer_name: string; phone: string | null; country_code: string | null;
  request_id: string; message: string; prepared_at: string; confirmed_at: string | null; status: "prepared" | "manual_confirmed" };
type Confirmation = { id: string; confirmed_at: string; status: "manual_confirmed" };
type EventType = "birthday" | "reward" | "referral" | "delivered";
type Modal =
  | { type: "date"; client: Client; value: string }
  | { type: "preview"; name: string; message: string; variant: number; customerId: string | null; original: boolean; date?: string; localDraft?: boolean }
  | { type: "history"; item: HistoryItem; declared: boolean }
  | { type: "choose"; page: Page<Client>; search: string; applied: string }
  | { type: "authorize"; client: Client; authorized: boolean; request: string }
  | { type: "whatsapp"; contact: Contact; phone: string; opened: boolean; declared: boolean }
  | { type: "notice"; event: EventType }
  | { type: "disable" };
type Rpc =
  | "fp_birthday_consultar_configuracion" | "fp_birthday_guardar_mensajes" | "fp_birthday_habilitar"
  | "fp_birthday_consultar_fecha" | "fp_birthday_guardar_fecha" | "fp_birthday_resumen"
  | "fp_birthday_listar_clientes" | "fp_birthday_calendario" | "fp_birthday_historial"
  | "fp_birthday_previsualizar" | "fp_birthday_ver_aviso"
  | "fp_birthday_preparar_whatsapp" | "fp_birthday_confirmar_whatsapp";

const LOCALES: Record<string,string> = { ES:"es-CO", EN:"en-US", PT:"pt-BR", FR:"fr-FR", IT:"it-IT" };
const LANGS = ["ES","EN","PT","FR","IT"];
// Los mensajes y sus condiciones guardados en Supabase se muestran en
// su idioma original; solo se traduce la interfaz, igual que Referidos.
const TEXT = {
  title:["Cumpleaños","Birthdays","Aniversários","Anniversaires","Compleanni"],
  subtitle:["Celebra las fechas especiales de tus clientes y fortalece su fidelidad.","Celebrate your customers’ special days and strengthen loyalty.","Celebre as datas especiais dos seus clientes e fortaleça a fidelidade.","Célébrez les dates spéciales de vos clients et renforcez leur fidélité.","Celebra le date speciali dei clienti e rafforza la fedeltà."],
  clients:["Clientes","Customers","Clientes","Clients","Clienti"],
  calendar:["Calendario","Calendar","Calendário","Calendrier","Calendario"],
  config:["Configuración","Settings","Configuração","Configuration","Impostazioni"],
  history:["Historial","History","Histórico","Historique","Storico"],
  refresh:["Actualizar","Refresh","Atualizar","Actualiser","Aggiorna"],
  configure:["Configurar","Configure","Configurar","Configurer","Configura"],
  today:["Cumpleaños hoy","Birthdays today","Aniversários hoje","Anniversaires aujourd’hui","Compleanni oggi"],
  soon:["Próximos 7 días","Next 7 days","Próximos 7 dias","7 prochains jours","Prossimi 7 giorni"],
  month:["Este mes","This month","Este mês","Ce mois-ci","Questo mese"],
  none:["Sin fecha registrada","No date registered","Sem data cadastrada","Date non renseignée","Data non registrata"],
  todayNone:["Hoy no hay cumpleaños","No birthdays today","Nenhum aniversário hoje","Aucun anniversaire aujourd’hui","Nessun compleanno oggi"],
  todayOne:["¡Hoy cumple años 1 cliente!","One customer has a birthday today!","Hoje 1 cliente faz aniversário!","Un client fête son anniversaire aujourd’hui !","Un cliente compie gli anni oggi!"],
  todayMany:["¡Hoy cumplen años {n} clientes!","{n} customers have birthdays today!","Hoje {n} clientes fazem aniversário!","{n} clients fêtent leur anniversaire aujourd’hui !","{n} clienti compiono gli anni oggi!"],
  generatedToday:["felicitaciones generadas","greetings generated","felicitações geradas","messages générés","auguri generati"],
  enabled:["Habilitado","Enabled","Ativado","Activé","Attivo"],
  disabled:["Deshabilitado","Disabled","Desativado","Désactivé","Disattivato"],
  enable:["Habilitar programa","Enable program","Ativar programa","Activer le programme","Attiva programma"],
  disable:["Deshabilitar programa","Disable program","Desativar programa","Désactiver le programme","Disattiva programma"],
  enableOk:["Programa habilitado correctamente.","Program enabled.","Programa ativado.","Programme activé.","Programma attivato."],
  disableOk:["Programa deshabilitado. El historial se conserva.","Program disabled. History is preserved.","Programa desativado. Histórico preservado.","Programme désactivé. Historique conservé.","Programma disattivato. Storico conservato."],
  disableQuestion:["¿Deshabilitar las felicitaciones automáticas? Se conservarán los avisos ya generados.","Disable automatic greetings? Existing notices will be preserved.","Desativar felicitações automáticas? Os avisos existentes serão mantidos.","Désactiver les messages automatiques ? Les avis existants seront conservés.","Disattivare gli auguri automatici? Gli avvisi esistenti saranno conservati."],
  notices:["Ver avisos","View notices","Ver avisos","Voir les avis","Vedi avvisi"],
  clientTitle:["Clientes y cumpleaños","Customers and birthdays","Clientes e aniversários","Clients et anniversaires","Clienti e compleanni"],
  search:["Buscar cliente por nombre","Search customer by name","Buscar cliente por nome","Chercher par nom","Cerca cliente per nome"],
  searchBtn:["Buscar","Search","Buscar","Rechercher","Cerca"],
  reset:["Restablecer filtros","Reset filters","Limpar filtros","Réinitialiser","Azzera filtri"],
  all:["Todos los clientes","All customers","Todos os clientes","Tous les clients","Tutti i clienti"],
  clientDate:["Cliente / fecha de nacimiento","Customer / date of birth","Cliente / nascimento","Client / date de naissance","Cliente / nascita"],
  greetingStatus:["Estado de felicitación","Greeting status","Estado da felicitação","État du message","Stato degli auguri"],
  actions:["Acciones","Actions","Ações","Actions","Azioni"],
  editDate:["Editar fecha","Edit date","Editar data","Modifier la date","Modifica data"],
  addDate:["Registrar fecha","Add date","Registrar data","Ajouter une date","Registra data"],
  dateLabel:["Fecha de tu cumpleaños (opcional)","Your birthday (optional)","Data do seu aniversário (opcional)","Date de votre anniversaire (facultative)","Data del tuo compleanno (facoltativa)"],
  dateInvitation:["¡Celebra con nosotros, premiamos tu día!","Celebrate with us — we reward your special day!","Celebre conosco, premiamos o seu dia!","Fêtez avec nous, nous récompensons votre journée !","Festeggia con noi, premiamo il tuo giorno speciale!"],
  dateHint:["Comparte la fecha de tu cumpleaños y, si realizas una compra durante ese mes, no olvides consultar tu obsequio especial.","Share your birthday and, if you make a purchase during that month, ask about your special gift.","Compartilhe a data do seu aniversário e, se realizar uma compra durante esse mês, consulte seu presente especial.","Indiquez votre date d’anniversaire et, si vous effectuez un achat durant ce mois, renseignez-vous sur votre cadeau spécial.","Condividi la data del tuo compleanno e, se effettui un acquisto durante quel mese, chiedi del tuo regalo speciale."],
  dateFormat:["Día, mes y año. Es un dato voluntario.","Day, month and year. Providing this information is voluntary.","Dia, mês e ano. O fornecimento deste dado é voluntário.","Jour, mois et année. Cette information est facultative.","Giorno, mese e anno. Questa informazione è facoltativa."],
  dateConditions:["Obsequios sujetos a las políticas, condiciones y disponibilidad del negocio.","Gifts are subject to the business’s policies, conditions and availability.","Presentes sujeitos às políticas, condições e disponibilidade do negócio.","Cadeaux soumis aux politiques, conditions et disponibilités de l’entreprise.","Regali soggetti alle politiche, alle condizioni e alla disponibilità dell’attività."],
  optional:["Compartir la fecha es voluntario. Puedes dejarla vacía.","Sharing the date is voluntary. You may leave it blank.","Compartilhar a data é voluntário. Pode deixá-la vazia.","Le partage de la date est facultatif. Vous pouvez la laisser vide.","Condividere la data è facoltativo. Puoi lasciarla vuota."],
  dateSaved:["Fecha guardada correctamente.","Date saved.","Data salva.","Date enregistrée.","Data salvata."],
  dateRemoved:["Fecha retirada. El historial anterior se conserva.","Date removed. Previous history is preserved.","Data removida. Histórico preservado.","Date retirée. Historique conservé.","Data rimossa. Storico conservato."],
  noDate:["Dejar sin fecha","Leave blank","Deixar sem data","Laisser vide","Lascia senza data"],
  scheduled:["Programado","Scheduled","Programado","Programmé","Programmato"],
  automatic:["Automática","Automatic","Automática","Automatique","Automatica"],
  generated:["Felicitación generada","Greeting generated","Felicitação gerada","Message généré","Auguri generati"],
  pending:["Pendiente de generación","Pending generation","Aguardando geração","En attente de génération","In attesa di generazione"],
  view:["Ver","View","Ver","Voir","Vedi"],
  viewGreeting:["Ver felicitación","View greeting","Ver felicitação","Voir le message","Vedi auguri"],
  invite:["Invitar por WhatsApp","Invite via WhatsApp","Convidar pelo WhatsApp","Inviter par WhatsApp","Invita via WhatsApp"],
  waTitle:["Invitaciones por WhatsApp","WhatsApp invitations","Convites pelo WhatsApp","Invitations WhatsApp","Inviti WhatsApp"],
  waDesc:["Personaliza la invitación y abre WhatsApp para enviarla manualmente al cliente.","Prepare a personalized invitation and open WhatsApp to send it manually.","Prepare o convite e abra o WhatsApp para enviá-lo manualmente.","Préparez une invitation et ouvrez WhatsApp pour l’envoyer manuellement.","Prepara l’invito e apri WhatsApp per inviarlo manualmente."],
  waSend:["Enviar invitación por WhatsApp","Send WhatsApp invitation","Enviar convite pelo WhatsApp","Envoyer une invitation WhatsApp","Invia invito WhatsApp"],
  waManual:["Envío manual","Manual sending","Envio manual","Envoi manuel","Invio manuale"],
  waChoose:["Selecciona un cliente de este mes","Select a customer from this month","Selecione um cliente deste mês","Choisissez un client de ce mois","Seleziona un cliente di questo mese"],
  waAuthorization:["Confirmo que cuento con autorización para contactar a este cliente por WhatsApp.","I confirm I am authorized to contact this customer via WhatsApp.","Confirmo que tenho autorização para contatar este cliente pelo WhatsApp.","Je confirme être autorisé à contacter ce client par WhatsApp.","Confermo di essere autorizzato a contattare il cliente su WhatsApp."],
  waPrepare:["Preparar mensaje","Prepare message","Preparar mensagem","Préparer le message","Prepara messaggio"],
  waOpen:["Abrir WhatsApp","Open WhatsApp","Abrir WhatsApp","Ouvrir WhatsApp","Apri WhatsApp"],
  waExplain:["El mensaje queda preparado. Debes pulsar Enviar dentro de WhatsApp. FidelizaPRO no confirma la entrega ni la recepción.","The message is prepared. Press Send in WhatsApp. FidelizaPRO cannot confirm delivery or receipt.","A mensagem está preparada. Toque Enviar no WhatsApp. FidelizaPRO não confirma entrega ou recebimento.","Le message est préparé. Appuyez sur Envoyer dans WhatsApp. FidelizaPRO ne confirme pas la livraison ou la réception.","Il messaggio è pronto. Premi Invia in WhatsApp. FidelizaPRO non conferma consegna o ricezione."],
  waInvalid:["El teléfono registrado no tiene un indicativo internacional inequívoco o válido. No se abrirá WhatsApp; corrige el teléfono del cliente.","The registered phone has no unambiguous valid international format. WhatsApp will not open; correct the customer’s phone.","O telefone cadastrado não tem formato internacional inequívoco e válido. O WhatsApp não será aberto; corrija o telefone.","Le numéro ne possède pas de format international valide et non ambigu. Corrigez-le avant d’ouvrir WhatsApp.","Il numero non ha un formato internazionale valido e univoco. Correggi il telefono prima di aprire WhatsApp."],
  waDeclared:["Confirmo que pulsé Enviar en WhatsApp.","I confirm I pressed Send in WhatsApp.","Confirmo que toquei Enviar no WhatsApp.","Je confirme avoir appuyé sur Envoyer dans WhatsApp.","Confermo di aver premuto Invia su WhatsApp."],
  waConfirm:["Confirmar contacto manual","Confirm manual contact","Confirmar contato manual","Confirmer le contact manuel","Conferma contatto manuale"],
  waConfirmed:["Contacto manual confirmado. No acredita recepción del mensaje.","Manual contact confirmed. Message receipt is not verified.","Contato manual confirmado. Recebimento não verificado.","Contact manuel confirmé. Réception non vérifiée.","Contatto manuale confermato. Ricezione non verificata."],
  waPrepared:["Mensaje preparado","Message prepared","Mensagem preparada","Message préparé","Messaggio preparato"],
  manualConfirmed:["Contacto manual confirmado","Manual contact confirmed","Contato manual confirmado","Contact manuel confirmé","Contatto manuale confermato"],
  prev:["Anterior","Previous","Anterior","Précédent","Precedente"],
  next:["Siguiente","Next","Próximo","Suivant","Successivo"],
  viewMonth:["Ver mes","View month","Ver mês","Voir le mois","Vedi mese"],
  monthBirthdays:["Cumpleaños del mes","Birthdays this month","Aniversários do mês","Anniversaires du mois","Compleanni del mese"],
  noResults:["No hay registros para mostrar.","No records to display.","Nenhum registro para exibir.","Aucun résultat à afficher.","Nessun record da mostrare."],
  records:["Registros","Records","Registros","Résultats","Risultati"],
  greetingSettings:["Felicitaciones automáticas","Automatic greetings","Felicitações automáticas","Messages automatiques","Auguri automatici"],
  greetingRule:["Se generan el día exacto de cumpleaños, una vez por cliente y año.","Generated on the exact birthday, once per customer per year.","Geradas no dia exato, uma vez por cliente e ano.","Générés le jour exact, une fois par client et par an.","Generati il giorno esatto, una volta per cliente all’anno."],
  messages:["Mensajes personalizados","Personalized messages","Mensagens personalizadas","Messages personnalisés","Messaggi personalizzati"],
  random:["Selección automática aleatoria","Random automatic selection","Seleção automática aleatória","Sélection aléatoire automatique","Selezione automatica casuale"],
  placeholders:["Usa [cliente] y [negocio] para personalizar los nombres. Puedes editar los tres mensajes cuando quieras.","Use [cliente] and [negocio] to insert names. Edit the three messages at any time.","Use [cliente] e [negocio] para personalizar nomes. Edite as três mensagens quando quiser.","Utilisez [cliente] et [negocio] pour les noms. Modifiez les trois messages à tout moment.","Usa [cliente] e [negocio] per i nomi. Modifica i tre messaggi quando vuoi."],
  message:["Mensaje","Message","Mensagem","Message","Messaggio"],
  saveMessages:["Guardar mensajes","Save messages","Salvar mensagens","Enregistrer les messages","Salva messaggi"],
  messagesSaved:["Tres mensajes guardados correctamente.","Three messages saved.","Três mensagens salvas.","Trois messages enregistrés.","Tre messaggi salvati."],
  cancelChanges:["Cancelar cambios","Discard changes","Cancelar alterações","Annuler les modifications","Annulla modifiche"],
  unsaved:["Guarda o cancela los cambios antes de actualizar o cambiar el estado.","Save or discard changes before refreshing or changing status.","Salve ou cancele as alterações antes de atualizar ou mudar o estado.","Enregistrez ou annulez les modifications avant de changer l’état.","Salva o annulla le modifiche prima di aggiornare o cambiare stato."],
  requiredMarkers:["Los tres mensajes deben incluir [cliente] y [negocio] y tener hasta 1000 caracteres.","All three messages must include [cliente] and [negocio] and be at most 1000 characters.","As três mensagens devem incluir [cliente] e [negocio] e ter até 1000 caracteres.","Chaque message doit contenir [cliente] et [negocio] et avoir 1000 caractères au maximum.","Tutti e tre i messaggi devono includere [cliente] e [negocio] e avere massimo 1000 caratteri."],
  fixedInvite:["Invitación incluida en los tres mensajes","Invitation included in all three messages","Convite incluído nas três mensagens","Invitation incluse dans les trois messages","Invito incluso nei tre messaggi"],
  giftPolicy:["Obsequio definido por el negocio","Gift determined by the business","Presente definido pela empresa","Cadeau défini par le commerce","Regalo definito dall’attività"],
  pushTitle:["Avisos al cliente (push)","Customer notices (push)","Avisos ao cliente (push)","Notifications client (push)","Avvisi al cliente (push)"],
  pushPending:["El historial de avisos está preparado. La activación de push y permisos del dispositivo se completará en el portal del cliente.","Notice history is ready. Push and device permissions will be connected in the customer portal.","O histórico de avisos está preparado. Push e permissões serão conectados no portal do cliente.","L’historique est prêt. Le push et les autorisations seront connectés dans le portail client.","Lo storico è pronto. Push e autorizzazioni saranno collegati nel portale cliente."],
  previewNotification:["Vista previa del aviso","Notice preview","Prévia do aviso","Aperçu de la notification","Anteprima avviso"],
  soundTest:["Probar sonido local","Test local sound","Testar som local","Tester le son local","Prova suono locale"],
  localOnly:["Solo vista previa local: no envía una notificación, no solicita permisos ni contacta al cliente.","Local preview only: no notification is sent, no permissions requested, and no customer contacted.","Somente prévia local: não envia aviso, solicita permissões nem contata o cliente.","Aperçu local uniquement : aucun envoi, aucune autorisation demandée, aucun contact client.","Solo anteprima locale: nessun invio, permesso o contatto cliente."],
  soundAttempt:["Prueba de sonido reproducida si el navegador y el dispositivo lo permiten.","Sound test played if browser and device allow it.","Teste de som reproduzido se permitido pelo navegador e aparelho.","Test sonore joué si le navigateur et l’appareil le permettent.","Prova audio riprodotta se browser e dispositivo lo consentono."],
  soundFailed:["El dispositivo no permitió reproducir el sonido.","The device did not allow sound playback.","O aparelho não permitiu reproduzir o som.","L’appareil n’a pas permis la lecture du son.","Il dispositivo non ha consentito la riproduzione."],
  birthEvent:["Cumpleaños","Birthday","Aniversário","Anniversaire","Compleanno"],
  rewardEvent:["Recompensa disponible","Reward available","Recompensa disponível","Récompense disponible","Premio disponibile"],
  referralEvent:["Beneficio por referido obtenido","Referral reward earned","Benefício por indicação obtido","Avantage de parrainage obtenu","Premio referral ottenuto"],
  deliveredEvent:["Beneficio entregado","Benefit delivered","Benefício entregue","Avantage remis","Beneficio consegnato"],
  eventBirthday:["¡Feliz cumpleaños! Tu negocio tiene una felicitación especial para ti.","Happy birthday! Your business has a special greeting for you.","Feliz aniversário! Sua loja tem uma mensagem especial para você.","Joyeux anniversaire ! Votre commerce a un message spécial pour vous.","Buon compleanno! Il negozio ha un augurio speciale per te."],
  eventReward:["¡Felicidades! Tienes una recompensa disponible. Consulta tu portal.","Congratulations! You have a reward available. Check your portal.","Parabéns! Você tem uma recompensa disponível. Consulte o portal.","Félicitations ! Vous avez une récompense disponible. Consultez le portail.","Congratulazioni! Hai un premio disponibile. Consulta il portale."],
  eventReferral:["¡Felicidades! Tu referido realizó una compra válida. Has ganado un beneficio.","Congratulations! Your referral made a qualifying purchase. You earned a reward.","Parabéns! Sua indicação fez uma compra válida. Você ganhou um benefício.","Félicitations ! Votre filleul a effectué un achat admissible. Vous avez gagné un avantage.","Congratulazioni! Il tuo referral ha effettuato un acquisto valido. Hai ottenuto un premio."],
  eventDelivered:["Tu beneficio ha sido entregado. Consulta el comprobante en tu portal.","Your benefit has been delivered. Check your receipt in the portal.","Seu benefício foi entregue. Consulte o comprovante no portal.","Votre avantage a été remis. Consultez le justificatif dans le portail.","Il tuo beneficio è stato consegnato. Consulta la ricevuta nel portale."],
  greetingHistory:["Historial de felicitaciones","Greeting history","Histórico de felicitações","Historique des messages","Storico degli auguri"],
  waHistory:["Historial de WhatsApp","WhatsApp history","Histórico do WhatsApp","Historique WhatsApp","Storico WhatsApp"],
  preview:["Vista del cliente","Customer view","Vista do cliente","Vue client","Vista cliente"],
  previewOnly:["Vista previa — no se ha enviado ningún aviso.","Preview — no notice has been sent.","Prévia — nenhum aviso foi enviado.","Aperçu — aucun avis envoyé.","Anteprima — nessun avviso inviato."],
  actualNotice:["Aviso generado en el sistema. No acredita entrega push.","Notice generated in the system. Push delivery is not verified.","Aviso gerado no sistema. Entrega push não verificada.","Avis généré dans le système. Livraison push non vérifiée.","Avviso generato nel sistema. Consegna push non verificata."],
  save:["Guardar fecha","Save date","Salvar data","Enregistrer la date","Salva data"],
  cancel:["Cancelar","Cancel","Cancelar","Annuler","Annulla"],
  close:["Cerrar","Close","Fechar","Fermer","Chiudi"],
  loading:["Cargando…","Loading…","Carregando…","Chargement…","Caricamento…"],
  error:["No se pudo completar la solicitud. Actualiza e inténtalo de nuevo.","Unable to complete the request. Refresh and try again.","Não foi possível concluir. Atualize e tente novamente.","Impossible de terminer. Actualisez et réessayez.","Impossibile completare. Aggiorna e riprova."],
  access:["No tienes acceso autorizado a este negocio.","You are not authorized to access this business.","Você não tem acesso autorizado a esta empresa.","Vous n’avez pas accès à ce commerce.","Non sei autorizzato ad accedere a questa attività."],
  invalid:["No se pudo validar la información. Revisa los datos y configuración regional.","The information could not be validated. Check your data and regional settings.","Não foi possível validar as informações. Verifique os dados e configurações regionais.","Impossible de valider les informations. Vérifiez les données et les paramètres régionaux.","Impossibile convalidare le informazioni. Verifica i dati e le impostazioni regionali."],
  conflict:["Los mensajes cambiaron en otra sesión. Cancela tus cambios y actualiza antes de guardar de nuevo.","Messages changed in another session. Discard changes and refresh before saving again.","As mensagens mudaram em outra sessão. Cancele as mudanças e atualize antes de salvar.","Les messages ont changé dans une autre session. Annulez vos modifications et actualisez.","I messaggi sono cambiati in un’altra sessione. Annulla le modifiche e aggiorna."],
  readError:["El cambio se guardó, pero no fue posible actualizar la vista. Pulsa Actualizar.","The change was saved but the view could not refresh. Press Refresh.","A alteração foi salva, mas a tela não atualizou. Toque Atualizar.","Modification enregistrée, mais affichage non actualisé. Actualisez.","Modifica salvata, ma vista non aggiornata. Premi Aggiorna."],
  badDate:["Ingresa una fecha válida entre 01/01/1900 y hoy, o déjala vacía.","Enter a valid date between 01/01/1900 and today, or leave blank.","Insira uma data válida de 01/01/1900 até hoje ou deixe em branco.","Saisissez une date valide entre le 01/01/1900 et aujourd’hui ou laissez vide.","Inserisci una data valida dal 01/01/1900 a oggi o lascia vuoto."],
  version:["Versión","Version","Versão","Version","Versione"],
  noticeType:["Tipo de aviso","Notice type","Tipo de aviso","Type de notification","Tipo di avviso"],
  date:["Fecha","Date","Data","Date","Data"]
} as const;
type Key=keyof typeof TEXT;
type T=(key:Key)=>string;
function translator(lingua:string):T { const index=Math.max(0,LANGS.indexOf(lingua)); return k=>TEXT[k][index]??TEXT[k][0]; }
const LIMIT=25;
const emptyPage=<T,>():Page<T>=>({total:0,items:[],offset:0});
const drafts=(c:Config):Templates=>[c.template_1,c.template_2,c.template_3];
const isCount=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
function isCivil(v:unknown):v is string { if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false; const d=new Date(v+"T12:00:00Z"); return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v; }
function civilDate(v:string|null,locale:string){return v&&isCivil(v)?new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(v+"T12:00:00Z")):"—";}
function monthLabel(m:Month,locale:string){return new Intl.DateTimeFormat(locale,{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(Date.UTC(m.year,m.month-1,1)));}
function getError(value:unknown):Key{const code=typeof value==="object"&&value!==null&&"code" in value?String(value.code):"";return code==="42501"?"access":code==="40001"?"conflict":code==="22023"||code==="23514"?"invalid":"error";}
function initials(value:string){return value.trim().split(/\s+/).slice(0,2).map(s=>s[0]??"").join("").toUpperCase();}
function safePage<T>(r:{items:T[];total:number},offset:number):Page<T>{if(!Array.isArray(r.items)||!isCount(r.total))throw new Error("RPC");return{items:r.items,total:r.total,offset};}
function safeMonth(r:Month,y:number,m:number){if(r.year!==y||r.month!==m||!Array.isArray(r.days)||r.days.some(d=>!isCivil(d.date)||!isCount(d.count)))throw new Error("RPC");return r;}
function safeConfig(c:Config,id:string){if(c.business_id!==id||!isCivil(c.local_date)||!isCount(c.template_version)||typeof c.enabled!=="boolean"||[c.template_1,c.template_2,c.template_3,c.invitation,c.terms].some(x=>typeof x!=="string"))throw new Error("RPC");return c;}
function safeSummary(s:Summary,id:string){if(s.business_id!==id||!isCivil(s.local_date)||[s.total_customers,s.today,s.next_7_days,s.this_month,s.without_date,s.generated_today].some(x=>!isCount(x)))throw new Error("RPC");return s;}
function whatsappPhone(phone:string|null,country:string|null):string {
  // Mismo criterio de normalización regional que el CRM aprobado.
  const raw=(phone??"").trim(); if(!raw)return "";
  let result:string;
  if(raw.startsWith("+")||raw.startsWith("00"))result=normalizarTelefono(raw,country).whatsapp??"";
  else {
    const local=normalizarTelefono(raw,country),international=normalizarTelefono("+"+raw,null);
    if(local.valido&&international.valido&&local.whatsapp!==international.whatsapp)return "";
    result=local.whatsapp??international.whatsapp??"";
  }
  return /^[1-9][0-9]{6,14}$/.test(result)?result:"";
}
function previewText(template:string,customer:string,config:Config){
  return template.replace(/\[(cliente|negocio)\]/g,(_,name:string)=>name==="cliente"?customer:config.business_name)+"\n\n"+config.invitation+"\n\n"+config.terms;
}
function Info({children,error=false}:{children:ReactNode;error?:boolean}){return <div className={"fp-bd-info"+(error?" fail":"")} role={error?"alert":"status"}>{error?<AlertCircle size={18}/>:<ShieldCheck size={18}/>}<div>{children}</div></div>;}
function Badge({children,tone=""}:{children:ReactNode;tone?:string}){return <span className="fp-bd-badge" data-tone={tone}>{children}</span>;}
function Pager<Item>({page,t,busy,onPage}:{page:Page<Item>;t:T;busy:boolean;onPage:(offset:number)=>void}) {
  return page.total>0?<div className="fp-bd-spread fp-bd-pager"><span className="fp-bd-muted">{t("records")}: {page.items.length?page.offset+1:0}–{Math.min(page.offset+page.items.length,page.total)} / {page.total}</span>
    <div className="fp-bd-row"><button className="fp-bd-btn" disabled={busy||page.offset===0} onClick={()=>onPage(Math.max(0,page.offset-LIMIT))} aria-label={t("prev")}><ChevronLeft size={17}/></button><button className="fp-bd-btn" disabled={busy||page.offset+page.items.length>=page.total} onClick={()=>onPage(page.offset+LIMIT)} aria-label={t("next")}><ChevronRight size={17}/></button></div></div>:null;
}

export default function Cumpleanos({contexto,estado}:Props){
  const idioma=String(useIdiomaPanel()),t=translator(idioma);
  if(estado!=="ok"||!contexto)return <section className="fp-bd"><style>{CSS}</style><h1><Cake size={27}/>{t("title")}</h1><Info error>{t(estado==="acceso"?"access":"error")}</Info></section>;
  return <Panel key={contexto.businessId+":"+contexto.userId} contexto={contexto} idioma={idioma}/>;
}

function Panel({contexto,idioma}:{contexto:ContextoCumpleanos;idioma:string}) {
  const t=translator(idioma), locale=LOCALES[idioma]??LOCALES.ES;
  const [supabase]=useState(()=>createClient());
  const [config,setConfig]=useState<Config|null>(null);
  const [summary,setSummary]=useState<Summary|null>(null);
  const [draft,setDraft]=useState<Templates>(["","",""]);
  const [tab,setTab]=useState<Tab>("clients");
  const [clients,setClients]=useState<Page<Client>>(()=>emptyPage<Client>());
  const [search,setSearch]=useState("");
  const [applied,setApplied]=useState("");
  const [filter,setFilter]=useState<ClientFilter>("all");
  const [calendar,setCalendar]=useState<Month|null>(null);
  const [calendarPage,setCalendarPage]=useState<Page<Client>>(()=>emptyPage<Client>());
  const [selectedDay,setSelectedDay]=useState<string|null>(null);
  const [history,setHistory]=useState<Page<HistoryItem>>(()=>emptyPage<HistoryItem>());
  const [hSearch,setHSearch]=useState("");
  const [hApplied,setHApplied]=useState("");
  const [waHistory,setWaHistory]=useState<Page<HistoryItem>>(()=>emptyPage<HistoryItem>());
  const [waSearch,setWaSearch]=useState("");
  const [waApplied,setWaApplied]=useState("");
  const [noticeType,setNoticeType]=useState<EventType>("birthday");
  const [modal,setModal]=useState<Modal|null>(null);
  const [busy,setBusy]=useState(true);
  const [ready,setReady]=useState(false);
  const [problem,setProblem]=useState<Key|null>(null);
  const [message,setMessage]=useState<Key|null>(null);
  const [theme,setTheme]=useState<"light"|"dark">("dark");
  const locked=useRef(false),root=useRef<HTMLElement|null>(null),dialog=useRef<HTMLDialogElement|null>(null);
  const dirty=!!config&&draft.some((v,i)=>v!==drafts(config)[i]);

  const api=useCallback(async <T,>(name:Rpc,args:Record<string,unknown>={})=>{
    const {data,error}=await supabase.rpc(name,{...args,p_business_id:contexto.businessId,p_expected_user_id:contexto.userId});
    if(error||data===null||data===undefined)throw error??new Error("RPC");
    return data as T;
  },[supabase,contexto.businessId,contexto.userId]);

  const readOverview=useCallback(async()=>{
    const [c,s]=await Promise.all([api<Config>("fp_birthday_consultar_configuracion"),api<Summary>("fp_birthday_resumen")]);
    return {c:safeConfig(c,contexto.businessId),s:safeSummary(s,contexto.businessId)};
  },[api,contexto.businessId]);
  const readClients=useCallback(async(f:ClientFilter,q:string,offset:number,day:string|null=null,limit=LIMIT)=>{
    const r=await api<{items:Client[];total:number}>("fp_birthday_listar_clientes",{p_search:q,p_filter:f,p_calendar_day:day,p_limit:limit,p_offset:offset});
    return safePage(r,offset);
  },[api]);
  const readHistory=useCallback(async(kind:Kind,q:string,offset:number)=>{
    const r=await api<{items:HistoryItem[];total:number}>("fp_birthday_historial",{p_kind:kind,p_search:q,p_limit:LIMIT,p_offset:offset});
    return safePage(r,offset);
  },[api]);
  const readMonth=useCallback(async(y:number,m:number)=>safeMonth(await api<Month>("fp_birthday_calendario",{p_year:y,p_month:m}),y,m),[api]);

  // Paginar la vista mensual con los totales del calendario, utilizando
  // las RPC existentes sin recuperar toda la base ni inventar fechas.
  const readCalendarPage=useCallback(async(m:Month,day:string|null,offset:number):Promise<Page<Client>>=>{
    if(day)return readClients("calendar","",offset,day);
    const total=m.days.reduce((s,d)=>s+d.count,0),jobs:Promise<Page<Client>>[]=[];
    let skip=offset,left=LIMIT;
    for(const d of m.days){
      if(left===0)break;
      if(skip>=d.count){skip-=d.count;continue;}
      const take=Math.min(left,d.count-skip);
      if(take>0)jobs.push(readClients("calendar","",skip,d.date,take));
      left-=take;skip=0;
    }
    const parts=await Promise.all(jobs);
    return {total,offset,items:parts.flatMap(p=>p.items)};
  },[readClients]);

  const execute=useCallback(async(fn:()=>Promise<void>)=>{
    if(locked.current)return;
    locked.current=true;setBusy(true);setProblem(null);setMessage(null);
    try{await fn();}catch(error){setProblem(getError(error));}finally{locked.current=false;setBusy(false);}
  },[]);

  useEffect(()=>{
    let active=true;
    locked.current=true;setBusy(true);
    void Promise.all([readOverview(),readClients("all","",0)]).then(([o,c])=>{
      if(!active)return;setConfig(o.c);setDraft(drafts(o.c));setSummary(o.s);setClients(c);setReady(true);setProblem(null);
    }).catch(()=>{if(active)setProblem("error");}).finally(()=>{if(active){locked.current=false;setBusy(false);}});
    return()=>{active=false;};
  },[readOverview,readClients]);

  useEffect(()=>{
    const anchor=root.current?.parentElement;
    if(!anchor)return;
    const update=()=>{
      const channels=getComputedStyle(anchor).color.match(/\d+(?:\.\d+)?/g)?.map(Number);
      if(channels&&channels.length>=3)setTheme(channels[0]*.299+channels[1]*.587+channels[2]*.114>150?"dark":"light");
    };
    update();
    const observer=new MutationObserver(update);
    let current:HTMLElement|null=anchor;
    while(current){observer.observe(current,{attributes:true,attributeFilter:["class","style","data-theme","data-tema"]});current=current.parentElement;}
    const media=window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change",update);
    return()=>{observer.disconnect();media.removeEventListener("change",update);};
  },[]);

  useEffect(()=>{
    if(!modal){if(dialog.current?.open)dialog.current.close();return;}
    if(dialog.current&&!dialog.current.open)dialog.current.showModal();
  },[modal]);

  // Lecturas periódicas visibles. No toca las plantillas ni el interruptor
  // mientras hay un borrador; no invoca ninguna operación de escritura.
  useEffect(()=>{
    if(!ready||modal||dirty)return;
    async function sync(){
      if(document.visibilityState!=="visible"||locked.current)return;
      locked.current=true;setBusy(true);
      try{
        const overview=await readOverview();
        setSummary(overview.s);setConfig(overview.c);setDraft(drafts(overview.c));
        if(tab==="clients")setClients(await readClients(filter,applied,clients.offset));
        if(tab==="history"){const [h,w]=await Promise.all([readHistory("birthday",hApplied,history.offset),readHistory("whatsapp",waApplied,waHistory.offset)]);setHistory(h);setWaHistory(w);}
        if(tab==="calendar"&&calendar){
          const m=await readMonth(calendar.year,calendar.month);setCalendar(m);
          setCalendarPage(await readCalendarPage(m,selectedDay,calendarPage.offset));
        }
      }catch{/* la última lectura confirmada sigue visible; Actualizar reintenta */}
      finally{locked.current=false;setBusy(false);}
    }
    const timer=window.setInterval(()=>void sync(),60000);
    window.addEventListener("focus",sync);document.addEventListener("visibilitychange",sync);
    return()=>{window.clearInterval(timer);window.removeEventListener("focus",sync);document.removeEventListener("visibilitychange",sync);};
  },[ready,modal,dirty,tab,filter,applied,clients.offset,hApplied,history.offset,waApplied,waHistory.offset,calendar,selectedDay,calendarPage.offset,readOverview,readClients,readHistory,readMonth,readCalendarPage]);

  const today=summary?.local_date??config?.local_date??"";
  const num=(v:number)=>new Intl.NumberFormat(locale).format(v);
  const dt=(v:string|null)=>{if(!v)return "—";try{return new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"short",timeZone:contexto.timeZone}).format(new Date(v));}catch{return v;}};

  async function refreshVisible(){
    const s=safeSummary(await api<Summary>("fp_birthday_resumen"),contexto.businessId);
    setSummary(s);
    if(tab==="clients")setClients(await readClients(filter,applied,clients.offset));
    if(tab==="history"){const [h,w]=await Promise.all([readHistory("birthday",hApplied,history.offset),readHistory("whatsapp",waApplied,waHistory.offset)]);setHistory(h);setWaHistory(w);}
    if(tab==="calendar"&&calendar){const m=await readMonth(calendar.year,calendar.month);setCalendar(m);setCalendarPage(await readCalendarPage(m,selectedDay,calendarPage.offset));}
  }
  async function afterMutation(ok:Key){
    setMessage(ok);
    try{await refreshVisible();}catch{setProblem("readError");}
  }
  function refresh(){
    if(dirty){setProblem("unsaved");return;}
    void execute(async()=>{
      const o=await readOverview();
      setConfig(o.c);setDraft(drafts(o.c));setSummary(o.s);
      if(!ready){setClients(await readClients("all","",0));setReady(true);return;}
      await refreshVisible();
    });
  }
  function clientsFilter(f:ClientFilter,q:string="",offset=0){
    void execute(async()=>{const r=await readClients(f,q,offset);setClients(r);setFilter(f);setSearch(q);setApplied(q);setTab("clients");});
  }
  function goTab(next:Tab){
    if(next==="config"){setTab(next);return;}
    if(next==="clients"){void execute(async()=>{setClients(await readClients(filter,applied,clients.offset));setTab(next);});return;}
    if(next==="history"){void execute(async()=>{const [h,w]=await Promise.all([readHistory("birthday",hApplied,history.offset),readHistory("whatsapp",waApplied,waHistory.offset)]);setHistory(h);setWaHistory(w);setTab(next);});return;}
    if(!today)return;
    void execute(async()=>{
      const m=await readMonth(calendar?.year??Number(today.slice(0,4)),calendar?.month??Number(today.slice(5,7)));
      const page=await readCalendarPage(m,selectedDay,0);setCalendar(m);setCalendarPage(page);setTab("calendar");
    });
  }
  function changeMonth(step:number){
    if(!calendar)return;
    const next=new Date(Date.UTC(calendar.year,calendar.month-1+step,1)), y=next.getUTCFullYear(),m=next.getUTCMonth()+1;
    if(y<1900||y>9999)return;
    void execute(async()=>{const result=await readMonth(y,m);const page=await readCalendarPage(result,null,0);setCalendar(result);setSelectedDay(null);setCalendarPage(page);});
  }
  function selectCalendar(day:string|null,offset=0){
    if(!calendar)return;void execute(async()=>{setCalendarPage(await readCalendarPage(calendar,day,offset));setSelectedDay(day);});
  }
  function historyFilter(kind:Kind,q:string,offset=0){
    void execute(async()=>{
      if(kind==="whatsapp"){setWaHistory(await readHistory("whatsapp",q,offset));setWaSearch(q);setWaApplied(q);if(tab!=="history")setHistory(await readHistory("birthday",hApplied,0));}
      else {setHistory(await readHistory("birthday",q,offset));setHSearch(q);setHApplied(q);if(tab!=="history")setWaHistory(await readHistory("whatsapp",waApplied,0));}
      setTab("history");
    });
  }
  function setOne(index:number,value:string){setDraft(old=>old.map((v,i)=>i===index?value:v) as Templates);}
  function saveMessages(){
    if(!config)return;
    if(draft.some(v=>!v.trim()||Array.from(v).length>1000||!v.includes("[cliente]")||!v.includes("[negocio]"))){setProblem("requiredMarkers");return;}
    void execute(async()=>{
      const r=safeConfig(await api<Config>("fp_birthday_guardar_mensajes",{p_expected_version:config.template_version,p_template_1:draft[0],p_template_2:draft[1],p_template_3:draft[2]}),contexto.businessId);
      setConfig(r);setDraft(drafts(r));setMessage("messagesSaved");
    });
  }
  function toggleEnabled(value:boolean){
    if(dirty){setProblem("unsaved");return;}
    void execute(async()=>{
      const r=safeConfig(await api<Config>("fp_birthday_habilitar",{p_enabled:value}),contexto.businessId);
      setConfig(r);setDraft(drafts(r));setSummary(s=>s?{...s,enabled:r.enabled}:s);setModal(null);
      await afterMutation(value?"enableOk":"disableOk");
    });
  }
  function editDate(c:Client){
    void execute(async()=>{
      const r=await api<{customer_id:string;birth_date:string|null}>("fp_birthday_consultar_fecha",{p_customer_id:c.id});
      if(r.customer_id!==c.id||r.birth_date!==null&&!isCivil(r.birth_date))throw new Error("RPC");
      setModal({type:"date",client:c,value:r.birth_date??""});
    });
  }
  function saveDate(value:string){
    if(modal?.type!=="date")return;
    if(value&&(!isCivil(value)||value<"1900-01-01"||value>today)){setProblem("badDate");return;}
    const id=modal.client.id;
    void execute(async()=>{
      const r=await api<{success:boolean;customer_id:string;birth_date:string|null}>("fp_birthday_guardar_fecha",{p_customer_id:id,p_birth_date:value||null});
      if(!r.success||r.customer_id!==id||r.birth_date!==(value||null))throw new Error("RPC");
      setModal(null);await afterMutation(value?"dateSaved":"dateRemoved");
    });
  }
  function previewClient(c:Client){
    if(c.notification_id){
      void execute(async()=>{
        const r=await api<Generated>("fp_birthday_ver_aviso",{p_notification_id:c.notification_id});
        if(r.customer_id!==c.id||typeof r.message!=="string")throw new Error("RPC");
        setModal({type:"preview",name:r.customer_name,message:r.message,variant:r.template_number,customerId:r.customer_id,original:true,date:r.date});
      });
    }else previewSaved(c.id,1);
  }
  function previewSaved(id:string|null,variant:number){
    void execute(async()=>{
      const r=await api<Preview>("fp_birthday_previsualizar",{p_customer_id:id,p_template_number:variant});
      if(r.customer_id!==id||r.template_number!==variant||typeof r.message!=="string")throw new Error("RPC");
      setModal({type:"preview",name:r.customer_name,message:r.message,variant,customerId:id,original:false});
    });
  }
  function previewDraft(variant:number){
    if(!config)return;
    setProblem(null);setMessage(null);
    const name="Cliente de ejemplo";
    setModal({type:"preview",name,message:previewText(draft[variant-1],name,config),variant,customerId:null,original:false,localDraft:true});
  }
  function openWaChooser(q="",offset=0){
    void execute(async()=>{const r=await readClients("month",q,offset);setModal({type:"choose",page:r,search:q,applied:q});});
  }
  function authorize(c:Client){
    setProblem(null);setMessage(null);
    if(!c.is_month){setProblem("invalid");return;}
    try{setModal({type:"authorize",client:c,authorized:false,request:crypto.randomUUID()});}
    catch{setProblem("error");}
  }
  function prepareWhatsapp(){
    if(modal?.type!=="authorize"||!modal.authorized)return;
    const current=modal;
    void execute(async()=>{
      const r=await api<Contact>("fp_birthday_preparar_whatsapp",{p_customer_id:current.client.id,p_request_id:current.request,p_contact_authorized:true});
      if(r.customer_id!==current.client.id||r.request_id!==current.request||typeof r.message!=="string"||typeof r.id!=="string")throw new Error("RPC");
      const tel=whatsappPhone(r.phone,r.country_code);
      setModal({type:"whatsapp",contact:r,phone:tel,opened:false,declared:false});
      if(!tel)setProblem("waInvalid");
    });
  }
  function confirmContact(id:string){
    void execute(async()=>{
      const r=await api<Confirmation>("fp_birthday_confirmar_whatsapp",{p_contact_id:id,p_confirmed:true});
      if(r.id!==id||r.status!=="manual_confirmed"||!r.confirmed_at)throw new Error("RPC");
      if(modal?.type==="whatsapp")setModal({...modal,contact:{...modal.contact,confirmed_at:r.confirmed_at,status:"manual_confirmed"},declared:false});
      if(modal?.type==="history")setModal({...modal,item:{...modal.item,confirmed_at:r.confirmed_at,status:"manual_confirmed"},declared:false});
      await afterMutation("waConfirmed");
    });
  }
  function closeModal(){if(busy)return;setModal(null);setProblem(null);}
  async function playSound(){
    try{
      const AC=window.AudioContext||(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if(!AC)throw new Error("sound");
      const audio=new AC();
      await audio.resume();
      const now=audio.currentTime;
      [660,880].forEach((hz,i)=>{const oscillator=audio.createOscillator(),gain=audio.createGain(),start=now+i*.16;oscillator.frequency.value=hz;oscillator.connect(gain);gain.connect(audio.destination);gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.06,start+.03);gain.gain.exponentialRampToValueAtTime(.0001,start+.20);oscillator.start(start);oscillator.stop(start+.22);});
      window.setTimeout(()=>{void audio.close().catch(()=>{});},800);
      setProblem(null);setMessage("soundAttempt");
    }catch{setMessage(null);setProblem("soundFailed");}
  }

  const eventLabels:Record<EventType,Key>={birthday:"birthEvent",reward:"rewardEvent",referral:"referralEvent",delivered:"deliveredEvent"};
  const eventBody:Record<EventType,Key>={birthday:"eventBirthday",reward:"eventReward",referral:"eventReferral",delivered:"eventDelivered"};
  const metrics:[ClientFilter,Key,number|undefined,typeof Cake,string][]=[
    ["today","today",summary?.today,Cake,"teal"],["soon","soon",summary?.next_7_days,CalendarClock,"gold"],
    ["month","month",summary?.this_month,CalendarDays,"blue"],["none","none",summary?.without_date,UserRound,"purple"]
  ];

  function clientTable(page:Page<Client>,change:(offset:number)=>void){
    return <>
      <div className="fp-bd-tablehead"><span>{t("clientDate")}</span><span>{t("greetingStatus")}</span><span>{t("actions")}</span></div>
      {page.items.length===0?<p className="fp-bd-empty">{t("noResults")}</p>:page.items.map(c=><div className="fp-bd-client" key={c.id}>
        <div className="fp-bd-person"><span className="fp-bd-avatar">{initials(c.full_name)}</span><div className="fp-bd-grow"><strong>{c.full_name}</strong><div className="fp-bd-muted">{c.birth_date?civilDate(c.birth_date,locale):t("none")}</div></div></div>
        <div className="fp-bd-status">{c.notification_id?<Badge tone="teal">{t("automatic")} · M{c.template_number}</Badge>:c.birth_date?<Badge tone={c.is_today?"gold":"blue"}>{t(c.is_today?"pending":"scheduled")}</Badge>:<Badge>{t("none")}</Badge>}{c.is_today&&<small className="fp-bd-muted">{t("today")}</small>}{c.greeting_date&&<small className="fp-bd-muted">{civilDate(c.greeting_date,locale)}</small>}</div>
        <div className="fp-bd-actions"><button className="fp-bd-btn compact" disabled={busy} onClick={()=>editDate(c)}><CalendarDays size={14}/>{t(c.birth_date?"editDate":"addDate")}</button>
        {c.birth_date&&<button className="fp-bd-btn compact" disabled={busy} onClick={()=>previewClient(c)}><Eye size={14}/>{t("viewGreeting")}</button>}
        {c.is_month&&<button className="fp-bd-btn compact wa" disabled={busy} onClick={()=>authorize(c)}><MessageCircle size={14}/>{t("invite")}</button>}</div>
      </div>)}
      <Pager page={page} t={t} busy={busy} onPage={change}/>
    </>;
  }

  function greetingCard(body:string,original:boolean,name:string,variant:number,date?:string){
    const parts=config?[config.invitation,config.terms]:[];
    // Separamos el pie original si existe al final del texto. No se
    // recompone un historial con las condiciones actuales ni se usa HTML.
    let main=body;
    let conditions:string|null=null,invite:string|null=null;
    if(parts.length===2&&body.endsWith("\n\n"+parts[0]+"\n\n"+parts[1])){
      main=body.slice(0,-("\n\n"+parts[0]+"\n\n"+parts[1]).length);invite=parts[0];conditions=parts[1];
    }
    return <><div className="fp-bd-spread"><Badge tone="purple">{t("message")} {variant}</Badge><span className="fp-bd-muted">{name}{date?" · "+civilDate(date,locale):""}</span></div>
      <div className="fp-bd-customer-card"><div className="fp-bd-brand">{config?.business_name??contexto.businessName}</div><Cake size={34}/><h2>{t("birthEvent")}</h2><p className="fp-bd-paragraph">{main}</p>{invite&&<div className="fp-bd-gift-copy">{invite}</div>}{conditions&&<p className="fp-bd-terms">{conditions}</p>}<small>FidelizaPRO</small></div>
      <p className="fp-bd-muted">{t(original?"actualNotice":"previewOnly")}</p></>;
  }

  const modalTitle=modal?({date:"dateLabel",preview:"preview",history:"history",choose:"waSend",authorize:"waSend",whatsapp:"waSend",notice:"previewNotification",disable:"disable"} as const)[modal.type]:"close";

  return <section ref={root} className="fp-bd" data-theme={theme}>
    <style>{CSS}</style>
    <div className="fp-bd-head fp-bd-spread"><div><h1><Cake size={28}/>{t("title")}</h1><p className="fp-bd-muted">{t("subtitle")}</p></div><div className="fp-bd-row"><button className="fp-bd-btn" disabled={busy} onClick={refresh}><RefreshCw size={16}/>{t("refresh")}</button><button className="fp-bd-btn" disabled={busy||!ready} onClick={()=>goTab("config")}><Settings size={16}/>{t("configure")}</button></div></div>
    {!modal&&problem&&<Info error>{t(problem)}</Info>}{!modal&&message&&<Info>{t(message)}</Info>}
    {!ready?<div className="fp-bd-panel fp-bd-muted">{busy?t("loading"):t("error")}</div>:<>
      <div className="fp-bd-today fp-bd-spread"><div className="fp-bd-person"><span className="fp-bd-icon teal"><Cake size={22}/></span><div><h2>{summary?.today===0?t("todayNone"):summary?.today===1?t("todayOne"):t("todayMany").replace("{n}",num(summary?.today??0))}</h2><p className="fp-bd-muted">{num(summary?.generated_today??0)} {t("generatedToday")} · {civilDate(today,locale)} · <Badge tone={summary?.enabled?"teal":""}>{t(summary?.enabled?"enabled":"disabled")}</Badge></p></div></div><button className="fp-bd-btn" disabled={busy} onClick={()=>historyFilter("birthday","",0)}><Bell size={16}/>{t("notices")}</button></div>
      <div className="fp-bd-kpis">{metrics.map(([value,label,count,Icon,tone])=><button key={value} type="button" className="fp-bd-kpi" aria-pressed={tab==="clients"&&filter===value} disabled={busy} onClick={()=>clientsFilter(filter===value&&tab==="clients"?"all":value)}>
        <span className={"fp-bd-icon "+tone}><Icon size={18}/></span><span className="fp-bd-muted">{t(label)}</span><strong>{count===undefined?"—":num(count)}</strong>
      </button>)}</div>
      <nav className="fp-bd-tabs" aria-label={t("title")}>{([["clients","clients",Users],["calendar","calendar",CalendarDays],["config","config",Settings],["history","history",History]] as const).map(([value,label,Icon])=><button key={value} className="fp-bd-btn" aria-pressed={tab===value} disabled={busy} onClick={()=>goTab(value)}><Icon size={17}/>{t(label)}</button>)}</nav>

      {tab==="clients"&&<>
        <section className="fp-bd-panel fp-bd-stack"><div className="fp-bd-spread"><h2><Users size={17}/>{t("clientTitle")}</h2><span className="fp-bd-muted">{t("records")}: {num(clients.total)} / {num(summary?.total_customers??0)}</span></div>
          <form className="fp-bd-filters" onSubmit={e=>{e.preventDefault();clientsFilter(filter,search,0);}}><input className="fp-bd-input" type="search" value={search} onChange={e=>setSearch(e.target.value)} maxLength={150} placeholder={t("search")} aria-label={t("search")} disabled={busy}/><select className="fp-bd-input" value={filter} onChange={e=>clientsFilter(e.target.value as ClientFilter,search,0)} disabled={busy} aria-label={t("greetingStatus")}>{(["all","today","soon","month","none"] as const).map(v=><option key={v} value={v}>{t(v)}</option>)}</select><button className="fp-bd-btn primary" type="submit" disabled={busy}><Search size={16}/>{t("searchBtn")}</button><button className="fp-bd-btn" type="button" disabled={busy} onClick={()=>clientsFilter("all","")}>{t("reset")}</button></form>
          {clientTable(clients,offset=>clientsFilter(filter,applied,offset))}
        </section>
        <section className="fp-bd-panel fp-bd-spread"><div className="fp-bd-grow"><h2><MessageCircle size={18}/>{t("waTitle")}</h2><p className="fp-bd-muted">{t("waDesc")}</p></div><button className="fp-bd-btn wa" disabled={busy} onClick={()=>openWaChooser()}><MessageCircle size={16}/>{t("waSend")}</button></section>
      </>}

      {tab==="calendar"&&calendar&&<>
        <section className="fp-bd-panel fp-bd-stack"><div className="fp-bd-spread"><h2><CalendarDays size={20}/><span className="fp-bd-month">{monthLabel(calendar,locale)}</span></h2><div className="fp-bd-row"><button className="fp-bd-btn" disabled={busy||calendar.year===1900&&calendar.month===1} onClick={()=>changeMonth(-1)} aria-label={t("prev")}><ChevronLeft size={18}/></button><button className="fp-bd-btn" disabled={busy||calendar.year===9999&&calendar.month===12} onClick={()=>changeMonth(1)} aria-label={t("next")}><ChevronRight size={18}/></button></div></div>
          <div className="fp-bd-calendar">{Array.from({length:7},(_,i)=><span key={"weekday"+i} className="fp-bd-muted">{new Intl.DateTimeFormat(locale,{weekday:"short",timeZone:"UTC"}).format(new Date(Date.UTC(2024,0,1+i)))}</span>)}
            {Array.from({length:(new Date(Date.UTC(calendar.year,calendar.month-1,1)).getUTCDay()+6)%7},(_,i)=><span key={"empty"+i}/>)}
            {calendar.days.map(d=><button type="button" className="fp-bd-day" key={d.date} data-today={d.date===today} aria-pressed={selectedDay===d.date} aria-label={civilDate(d.date,locale)+" · "+num(d.count)+" "+t("birthEvent")} disabled={busy} onClick={()=>selectCalendar(d.date)}><strong>{Number(d.date.slice(8))}</strong>{d.count>0&&<span><Cake size={13}/>{num(d.count)}</span>}</button>)}
          </div>
          <div className="fp-bd-spread"><h3>{selectedDay?civilDate(selectedDay,locale):t("monthBirthdays")} · {num(calendarPage.total)}</h3><button className="fp-bd-btn" disabled={busy||selectedDay===null} onClick={()=>selectCalendar(null)}>{t("viewMonth")}</button></div>
          {clientTable(calendarPage,offset=>selectCalendar(selectedDay,offset))}
        </section>
      </>}

      {tab==="config"&&config&&<>
        <section className="fp-bd-panel fp-bd-stack">
          <div className="fp-bd-spread"><div className="fp-bd-grow"><h2>{t("greetingSettings")} <Badge tone={config.enabled?"teal":""}>{t(config.enabled?"enabled":"disabled")}</Badge></h2><p className="fp-bd-muted">{t("greetingRule")}</p></div>
            <div className="fp-bd-row"><button className="fp-bd-btn enable" disabled={busy||config.enabled} onClick={()=>toggleEnabled(true)}><CheckCircle size={16}/>{t("enable")}</button><button className="fp-bd-btn disable" disabled={busy||!config.enabled} onClick={()=>dirty?setProblem("unsaved"):setModal({type:"disable"})}>{t("disable")}</button></div></div>
          <Info>{t("optional")}</Info>
          <div className="fp-bd-spread"><h3>{t("messages")}</h3><Badge tone="purple">{t("random")}</Badge></div>
          <p className="fp-bd-muted">{t("placeholders")}</p>
          <div className="fp-bd-messages">{draft.map((v,i)=><div className="fp-bd-template" key={i}><div className="fp-bd-spread"><strong>{t("message")} {i+1}</strong><button className="fp-bd-btn compact" disabled={busy} onClick={()=>previewDraft(i+1)}><Eye size={15}/>{t("view")}</button></div><label className="fp-bd-field">{t("message")}<textarea className="fp-bd-input" rows={6} value={v} maxLength={1000} disabled={busy} onChange={e=>setOne(i,e.target.value)}/><small className="fp-bd-muted">{Array.from(v).length}/1000</small></label></div>)}</div>
          <div className="fp-bd-template"><h3><Gift size={17}/>{t("fixedInvite")}</h3><p>{config.invitation}</p><p className="fp-bd-terms">{config.terms}</p><div><Badge tone="gold">{t("giftPolicy")}</Badge></div></div>
          <div className="fp-bd-spread"><div className="fp-bd-row"><button className="fp-bd-btn primary" disabled={busy||!dirty} onClick={saveMessages}><Save size={16}/>{t("saveMessages")}</button>{dirty&&<button className="fp-bd-btn" disabled={busy} onClick={()=>{setDraft(drafts(config));setProblem(null);}}>{t("cancelChanges")}</button>}</div><span className="fp-bd-muted">{t("version")}: {config.template_version}</span></div>
        </section>
        <section className="fp-bd-panel fp-bd-stack"><div className="fp-bd-spread"><h2><MessageCircle size={18}/>{t("waTitle")}</h2><Badge tone="teal">{t("waManual")}</Badge></div><p className="fp-bd-muted">{t("waDesc")}</p><div><button className="fp-bd-btn wa" disabled={busy} onClick={()=>openWaChooser()}><MessageCircle size={16}/>{t("waSend")}</button></div></section>
        <section className="fp-bd-panel fp-bd-stack"><h2><BellRing size={18}/>{t("pushTitle")}</h2><p className="fp-bd-muted">{t("pushPending")}</p><label className="fp-bd-field">{t("noticeType")}<select className="fp-bd-input" value={noticeType} disabled={busy} onChange={e=>setNoticeType(e.target.value as EventType)}>{(Object.keys(eventLabels) as EventType[]).map(key=><option key={key} value={key}>{t(eventLabels[key])}</option>)}</select></label><div className="fp-bd-row"><button className="fp-bd-btn" disabled={busy} onClick={()=>{setModal({type:"notice",event:noticeType});setProblem(null);setMessage(null);}}><Bell size={16}/>{t("previewNotification")}</button><button className="fp-bd-btn teal-action" disabled={busy} onClick={()=>void playSound()}><BellRing size={16}/>{t("soundTest")}</button></div><p className="fp-bd-terms">{t("localOnly")}</p></section>
      </>}

      {tab==="history"&&<>
        {(["birthday","whatsapp"] as const).map(kind=>{
          const page=kind==="birthday"?history:waHistory;
          const input=kind==="birthday"?hSearch:waSearch;
          const q=kind==="birthday"?hApplied:waApplied;
          return <section className="fp-bd-panel fp-bd-stack" key={kind}>
            <div className="fp-bd-spread"><h2>{kind==="birthday"?<History size={18}/>:<MessageCircle size={18}/>} {t(kind==="birthday"?"greetingHistory":"waHistory")}</h2><span className="fp-bd-muted">{t("records")}: {num(page.total)}</span></div>
            <form className="fp-bd-filters history" onSubmit={e=>{e.preventDefault();historyFilter(kind,input);}}><input className="fp-bd-input" type="search" placeholder={t("search")} aria-label={t("search")} value={input} onChange={e=>kind==="birthday"?setHSearch(e.target.value):setWaSearch(e.target.value)} maxLength={150} disabled={busy}/><button className="fp-bd-btn primary" type="submit" disabled={busy}><Search size={16}/>{t("searchBtn")}</button><button className="fp-bd-btn" type="button" disabled={busy} onClick={()=>historyFilter(kind,"")}>{t("reset")}</button></form>
            {page.items.length===0?<p className="fp-bd-empty">{t("noResults")}</p>:page.items.map(item=><div className="fp-bd-history fp-bd-spread" key={item.kind+item.id}><div className="fp-bd-person"><span className="fp-bd-avatar">{initials(item.full_name)}</span><div><strong>{item.full_name}</strong><p className="fp-bd-muted">{dt(item.created_at)}{item.template_number?" · "+t("message")+" "+item.template_number:""}</p><Badge tone={item.status==="prepared"?"gold":"teal"}>{t(item.status==="generated"?"generated":item.status==="prepared"?"waPrepared":"manualConfirmed")}</Badge></div></div><button className="fp-bd-btn" disabled={busy} onClick={()=>{setModal({type:"history",item,declared:false});setProblem(null);setMessage(null);}}><Eye size={16}/>{t("view")}</button></div>)}
            <Pager page={page} t={t} busy={busy} onPage={offset=>historyFilter(kind,q,offset)}/>
          </section>;
        })}
      </>}
    </>}

    <dialog ref={dialog} className="fp-bd-dialog" aria-labelledby="fp-bd-modal-title" onCancel={e=>{e.preventDefault();closeModal();}} onClick={e=>{if(e.target===e.currentTarget)closeModal();}}>
      {modal&&<div className="fp-bd-stack"><div className="fp-bd-spread"><h2 id="fp-bd-modal-title">{t(modalTitle)}</h2><button className="fp-bd-btn icon-btn" disabled={busy} onClick={closeModal} aria-label={t("close")}><X size={20}/></button></div>
        {problem&&<Info error>{t(problem)}</Info>}{message&&<Info>{t(message)}</Info>}
        {modal.type==="date"&&<><div className="fp-bd-person"><span className="fp-bd-avatar">{initials(modal.client.full_name)}</span><strong>{modal.client.full_name}</strong></div><label className="fp-bd-field">{t("dateLabel")}<input type="date" className="fp-bd-input" min="1900-01-01" max={today||undefined} value={modal.value} disabled={busy} onChange={e=>setModal({...modal,value:e.target.value})}/></label><div className="fp-bd-gift-hint"><Gift size={18} aria-hidden="true"/><p><strong>{t("dateInvitation")}</strong><br/>{t("dateHint")}<br/><small className="fp-bd-muted">{t("dateConditions")}</small></p></div><small className="fp-bd-muted">{t("dateFormat")}</small><div className="fp-bd-row"><button className="fp-bd-btn primary" disabled={busy} onClick={()=>saveDate(modal.value)}><Save size={16}/>{t("save")}</button><button className="fp-bd-btn" disabled={busy} onClick={()=>setModal({...modal,value:""})}>{t("noDate")}</button><button className="fp-bd-btn" disabled={busy} onClick={closeModal}>{t("cancel")}</button></div></>}
        {modal.type==="preview"&&<>{greetingCard(modal.message,modal.original,modal.name,modal.variant,modal.date)}{!modal.original&&<div className="fp-bd-row">{[1,2,3].map(i=><button key={i} className="fp-bd-btn" aria-pressed={modal.variant===i} disabled={busy} onClick={()=>modal.localDraft?previewDraft(i):previewSaved(modal.customerId,i)}>{t("message")} {i}</button>)}</div>}<button className="fp-bd-btn" disabled={busy} onClick={closeModal}>{t("close")}</button></>}
        {modal.type==="history"&&<>
          {modal.item.kind==="birthday"?greetingCard(modal.item.message,true,modal.item.full_name,modal.item.template_number??1,modal.item.local_date):<><div className="fp-bd-spread"><strong>{modal.item.full_name}</strong><Badge tone={modal.item.status==="prepared"?"gold":"teal"}>{t(modal.item.status==="prepared"?"waPrepared":"manualConfirmed")}</Badge></div><div className="fp-bd-template"><p className="fp-bd-paragraph">{modal.item.message}</p></div><p className="fp-bd-muted">{dt(modal.item.created_at)}{modal.item.confirmed_at?" · "+dt(modal.item.confirmed_at):""}</p><p className="fp-bd-terms">{t("waExplain")}</p>{modal.item.status==="prepared"&&<><label className="fp-bd-check"><input type="checkbox" checked={modal.declared} disabled={busy} onChange={e=>setModal({...modal,declared:e.target.checked})}/>{t("waDeclared")}</label><button className="fp-bd-btn teal-action" disabled={busy||!modal.declared} onClick={()=>confirmContact(modal.item.id)}><CheckCircle size={16}/>{t("waConfirm")}</button></>}</>}<button className="fp-bd-btn" disabled={busy} onClick={closeModal}>{t("close")}</button></>}
        {modal.type==="choose"&&<><p className="fp-bd-muted">{t("waChoose")}</p><form className="fp-bd-row" onSubmit={e=>{e.preventDefault();openWaChooser(modal.search);}}><input className="fp-bd-input fp-bd-grow" type="search" aria-label={t("search")} placeholder={t("search")} value={modal.search} maxLength={150} disabled={busy} onChange={e=>setModal({...modal,search:e.target.value})}/><button type="submit" className="fp-bd-btn primary" disabled={busy}><Search size={16}/>{t("searchBtn")}</button></form>{modal.page.items.length?modal.page.items.map(c=><div className="fp-bd-history fp-bd-spread" key={c.id}><div className="fp-bd-person"><span className="fp-bd-avatar">{initials(c.full_name)}</span><div><strong>{c.full_name}</strong><small className="fp-bd-muted">{civilDate(c.birth_date,locale)}</small></div></div><button className="fp-bd-btn wa" disabled={busy} onClick={()=>authorize(c)}><MessageCircle size={15}/>{t("invite")}</button></div>):<p className="fp-bd-empty">{t("noResults")}</p>}<Pager page={modal.page} t={t} busy={busy} onPage={offset=>openWaChooser(modal.applied,offset)}/></>}
        {modal.type==="authorize"&&<><div className="fp-bd-person"><span className="fp-bd-avatar">{initials(modal.client.full_name)}</span><strong>{modal.client.full_name}</strong></div><p className="fp-bd-muted">{t("waExplain")}</p><label className="fp-bd-check"><input type="checkbox" checked={modal.authorized} disabled={busy} onChange={e=>setModal({...modal,authorized:e.target.checked})}/>{t("waAuthorization")}</label><div className="fp-bd-row"><button className="fp-bd-btn teal-action" disabled={busy||!modal.authorized} onClick={prepareWhatsapp}><MessageCircle size={16}/>{t("waPrepare")}</button><button className="fp-bd-btn" disabled={busy} onClick={closeModal}>{t("cancel")}</button></div></>}
        {modal.type==="whatsapp"&&<><div className="fp-bd-spread"><strong>{modal.contact.customer_name}</strong><Badge tone={modal.contact.status==="prepared"?"gold":"teal"}>{t(modal.contact.status==="prepared"?"waPrepared":"manualConfirmed")}</Badge></div><div className="fp-bd-template"><p className="fp-bd-paragraph">{modal.contact.message}</p></div><p className="fp-bd-muted">{t("waExplain")}</p>{modal.phone&&modal.contact.status==="prepared"&&<><a className="fp-bd-btn teal-action" target="_blank" rel="noopener noreferrer" href={"https://wa.me/"+modal.phone+"?text="+encodeURIComponent(modal.contact.message)} onClick={e=>{if(busy){e.preventDefault();return;}setModal({...modal,opened:true});}}><Send size={16}/>{t("waOpen")}</a>{modal.opened&&<><label className="fp-bd-check"><input type="checkbox" checked={modal.declared} disabled={busy} onChange={e=>setModal({...modal,declared:e.target.checked})}/>{t("waDeclared")}</label><button className="fp-bd-btn primary" disabled={busy||!modal.declared} onClick={()=>confirmContact(modal.contact.id)}><CheckCircle size={16}/>{t("waConfirm")}</button></>}</>}<button className="fp-bd-btn" disabled={busy} onClick={closeModal}>{t("close")}</button></>}
        {modal.type==="notice"&&<><div className="fp-bd-notice-preview"><span className="fp-bd-icon blue"><Bell size={22}/></span><div className="fp-bd-grow"><div className="fp-bd-muted">FidelizaPRO · {config?.business_name??contexto.businessName}</div><h3>{t(eventLabels[modal.event])}</h3><p>{t(eventBody[modal.event])}</p></div></div><p className="fp-bd-terms">{t("localOnly")}</p><div className="fp-bd-row"><button className="fp-bd-btn teal-action" onClick={()=>void playSound()}><BellRing size={16}/>{t("soundTest")}</button><button className="fp-bd-btn" onClick={closeModal}>{t("close")}</button></div></>}
        {modal.type==="disable"&&<><p>{t("disableQuestion")}</p><div className="fp-bd-row"><button className="fp-bd-btn disable" disabled={busy} onClick={()=>toggleEnabled(false)}>{t("disable")}</button><button className="fp-bd-btn" disabled={busy} onClick={closeModal}>{t("cancel")}</button></div></>}
      </div>}
    </dialog>
  </section>;
}

const CSS=`
.fp-bd { --bd-surface:#141d2d;--bd-panel:#192333;--bd-border:#344154;--bd-text:#f4f7fb;--bd-sub:#b0bdcf;--bd-teal:#14b8a6;--bd-gold:#f5b942;--bd-blue:#81adff;--bd-purple:#a78bfa;
 width:100%;max-width:1440px;margin:0 auto;padding:22px 16px 96px;color:var(--fp-text,inherit);font:inherit;line-height:1.45;display:grid;gap:14px;}
.fp-bd[data-theme=light]{--bd-surface:#fff;--bd-panel:#f1f5f9;--bd-border:#cbd5e1;--bd-text:#172033;--bd-sub:#475569;--bd-teal:#087f75;--bd-gold:#946400;--bd-blue:#1d4ed8;--bd-purple:#7044ba;}
.fp-bd,.fp-bd *,.fp-bd *::before,.fp-bd *::after{box-sizing:border-box;}
.fp-bd h1,.fp-bd h2,.fp-bd h3,.fp-bd p{margin:0;}
.fp-bd h1{font-size:clamp(24px,3vw,30px);font-weight:750;display:flex;align-items:center;gap:10px;}
.fp-bd h1 svg{color:var(--bd-teal);flex:none;}
.fp-bd h2{font-size:17px;font-weight:700;display:flex;align-items:center;gap:7px;flex-wrap:wrap;}
.fp-bd h3{font-size:15px;font-weight:650;display:flex;align-items:center;gap:7px;}
.fp-bd p{overflow-wrap:anywhere;}
.fp-bd .fp-bd-muted{font-size:12px;color:var(--bd-sub);line-height:1.5;display:block;}
.fp-bd .fp-bd-head p{margin-top:5px;}
.fp-bd .fp-bd-row,.fp-bd .fp-bd-spread,.fp-bd .fp-bd-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}
.fp-bd .fp-bd-spread{justify-content:space-between;gap:12px;}
.fp-bd .fp-bd-actions{justify-content:flex-end;gap:5px;}
.fp-bd .fp-bd-stack{display:grid;gap:12px;}
.fp-bd .fp-bd-grow{flex:1;min-width:0;}
.fp-bd .fp-bd-person{display:flex;align-items:center;gap:9px;min-width:0;}
.fp-bd .fp-bd-person strong{overflow-wrap:anywhere;}
.fp-bd button,.fp-bd input,.fp-bd select,.fp-bd textarea{font:inherit;}
.fp-bd .fp-bd-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;background:var(--bd-surface);border:1px solid var(--bd-border);border-radius:8px;color:var(--bd-text);padding:9px 12px;min-height:42px;text-align:center;font-size:13px;font-weight:650;cursor:pointer;text-decoration:none;line-height:1.3;white-space:normal;}
.fp-bd .fp-bd-btn svg{flex:none;}
.fp-bd .fp-bd-btn:hover:not(:disabled){background:var(--bd-panel);border-color:#60a5fa;}
.fp-bd .fp-bd-btn.primary,.fp-bd .fp-bd-btn[aria-pressed=true]{background:#2563eb;color:#fff;border-color:#2563eb;}
.fp-bd .fp-bd-btn.primary:hover:not(:disabled),.fp-bd .fp-bd-btn[aria-pressed=true]:hover:not(:disabled){background:#1d4ed8;color:#fff;}
.fp-bd .fp-bd-btn.teal-action{background:#14b8a6;color:#082b2a;border-color:#14b8a6;}
.fp-bd .fp-bd-btn.teal-action:hover:not(:disabled){background:#0f766e;color:#fff;border-color:#0f766e;}
.fp-bd .fp-bd-btn.wa,.fp-bd .fp-bd-btn.enable{color:var(--bd-teal);border-color:#14b8a66b;}
.fp-bd .fp-bd-btn.disable{color:var(--bd-gold);border-color:#f5b94275;}
.fp-bd .fp-bd-btn.compact{font-size:12px;min-height:36px;padding:7px 9px;}
.fp-bd .fp-bd-btn.icon-btn{padding:8px;}
.fp-bd button:disabled{opacity:.48;cursor:not-allowed;}
.fp-bd :is(button,a,input,textarea,select):focus-visible{outline:2px solid #60a5fa;outline-offset:2px;}
.fp-bd .fp-bd-panel,.fp-bd .fp-bd-today{background:var(--bd-surface);border:1px solid var(--bd-border);border-radius:11px;padding:15px;min-width:0;color:var(--bd-text);}
.fp-bd .fp-bd-today{background:color-mix(in srgb,var(--bd-teal) 8%,var(--bd-surface));border-color:color-mix(in srgb,var(--bd-teal) 35%,var(--bd-border));}
.fp-bd .fp-bd-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;}
.fp-bd .fp-bd-kpi{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:7px;padding:13px;min-width:0;border-radius:11px;border:1px solid var(--bd-border);background:var(--bd-surface);color:var(--bd-text);cursor:pointer;}
.fp-bd .fp-bd-kpi[aria-pressed=true]{border-color:#60a5fa;box-shadow:inset 0 0 0 1px #2563eb;}
.fp-bd .fp-bd-kpi:hover:not(:disabled){border-color:#60a5fa;}
.fp-bd .fp-bd-kpi strong{font-size:25px;font-variant-numeric:tabular-nums;line-height:1.2;}
.fp-bd .fp-bd-icon{height:34px;width:34px;border-radius:9px;display:grid;place-items:center;flex:none;--tone:var(--bd-blue);color:var(--tone);background:color-mix(in srgb,var(--tone) 13%,var(--bd-surface));}
.fp-bd .fp-bd-icon.teal{--tone:var(--bd-teal);}
.fp-bd .fp-bd-icon.gold{--tone:var(--bd-gold);}
.fp-bd .fp-bd-icon.purple{--tone:var(--bd-purple);}
.fp-bd .fp-bd-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding-bottom:10px;border-bottom:1px solid var(--bd-border);}
.fp-bd .fp-bd-filters{display:grid;grid-template-columns:minmax(120px,1fr) minmax(130px,auto) auto auto;gap:8px;align-items:center;}
.fp-bd .fp-bd-filters.history{grid-template-columns:minmax(120px,1fr) auto auto;}
.fp-bd .fp-bd-input{min-width:0;width:100%;background:var(--bd-surface);color:var(--bd-text);border:1px solid var(--bd-border);border-radius:8px;padding:9px 10px;min-height:42px;color-scheme:dark;}
.fp-bd[data-theme=light] .fp-bd-input{color-scheme:light;}
.fp-bd .fp-bd-input::placeholder{color:var(--bd-sub);}
.fp-bd textarea.fp-bd-input{resize:vertical;min-height:104px;}
.fp-bd .fp-bd-tablehead,.fp-bd .fp-bd-client{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.95fr) minmax(0,1.45fr);gap:12px;align-items:center;padding:11px 7px;border-bottom:1px solid var(--bd-border);}
.fp-bd .fp-bd-tablehead{font-size:12px;color:var(--bd-sub);font-weight:650;padding-top:8px;padding-bottom:8px;}
.fp-bd .fp-bd-tablehead span:last-child{text-align:right;}
.fp-bd .fp-bd-avatar{width:34px;height:34px;flex:none;border-radius:50%;background:#2563eb24;color:var(--bd-blue);display:grid;place-items:center;font-size:12px;font-weight:700;}
.fp-bd .fp-bd-status{display:flex;flex-wrap:wrap;align-items:center;gap:4px;min-width:0;}
.fp-bd .fp-bd-status small{width:100%;}
.fp-bd .fp-bd-badge{display:inline-block;--tone:var(--bd-sub);color:var(--tone);background:color-mix(in srgb,var(--tone) 9%,var(--bd-surface));border:1px solid color-mix(in srgb,var(--tone) 32%,var(--bd-border));border-radius:999px;font-size:11px;font-weight:650;line-height:1.45;padding:2px 7px;}
.fp-bd .fp-bd-badge[data-tone=teal]{--tone:var(--bd-teal);}
.fp-bd .fp-bd-badge[data-tone=gold]{--tone:var(--bd-gold);}
.fp-bd .fp-bd-badge[data-tone=blue]{--tone:var(--bd-blue);}
.fp-bd .fp-bd-badge[data-tone=purple]{--tone:var(--bd-purple);}
.fp-bd .fp-bd-calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;text-align:center;}
.fp-bd .fp-bd-day{height:64px;min-width:0;border:1px solid var(--bd-border);border-radius:8px;background:var(--bd-surface);color:var(--bd-text);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:7px 3px;font-size:14px;}
.fp-bd .fp-bd-day[data-today=true]{border-color:var(--bd-teal);}
.fp-bd .fp-bd-day[aria-pressed=true]{background:#2563eb;border-color:#2563eb;color:#fff;}
.fp-bd .fp-bd-day span{display:flex;align-items:center;gap:3px;color:var(--bd-teal);font-size:11px;}
.fp-bd .fp-bd-day[aria-pressed=true] span{color:#fff;}
.fp-bd .fp-bd-month{text-transform:capitalize;}
.fp-bd .fp-bd-messages{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
.fp-bd .fp-bd-template{background:var(--bd-panel);border:1px solid var(--bd-border);border-radius:9px;padding:12px;display:grid;gap:9px;min-width:0;}
.fp-bd .fp-bd-field{display:grid;gap:5px;font-size:13px;font-weight:600;}
.fp-bd .fp-bd-field small{font-weight:400;}
.fp-bd .fp-bd-terms{font-size:12px;line-height:1.5;color:var(--bd-sub);}
.fp-bd .fp-bd-check{display:flex;align-items:flex-start;gap:8px;padding:10px;border:1px solid var(--bd-border);border-radius:8px;font-size:13px;}
.fp-bd .fp-bd-check input{width:18px;height:18px;flex:none;accent-color:#14b8a6;}
.fp-bd .fp-bd-info{display:flex;align-items:flex-start;gap:9px;border:1px solid #14b8a66b;background:color-mix(in srgb,#14b8a6 8%,var(--bd-surface));color:var(--bd-text);padding:11px;border-radius:8px;font-size:13px;}
.fp-bd .fp-bd-info svg{flex:none;color:var(--bd-teal);}
.fp-bd .fp-bd-info.fail{border-color:#ef444477;background:color-mix(in srgb,#ef4444 7%,var(--bd-surface));}
.fp-bd .fp-bd-info.fail svg{color:#ef4444;}
.fp-bd .fp-bd-gift-hint{display:flex;gap:8px;align-items:flex-start;border:1px solid #f5b94255;border-radius:8px;background:color-mix(in srgb,#f5b942 8%,var(--bd-surface));padding:10px;color:var(--bd-gold);font-size:13px;}
.fp-bd .fp-bd-gift-hint svg{flex:none;}
.fp-bd .fp-bd-history{padding:10px 0;border-bottom:1px solid var(--bd-border);}
.fp-bd .fp-bd-empty{padding:25px 8px;text-align:center;color:var(--bd-sub);}
.fp-bd .fp-bd-pager{padding-top:9px;}
.fp-bd .fp-bd-paragraph{white-space:pre-wrap;overflow-wrap:anywhere;}
.fp-bd .fp-bd-dialog{width:min(590px,calc(100vw - 24px));max-height:calc(100dvh - 32px);overflow:auto;border:1px solid var(--bd-border);border-radius:14px;padding:17px;background:var(--bd-surface);color:var(--bd-text);box-shadow:0 24px 70px #0008;}
.fp-bd .fp-bd-dialog::backdrop{background:#060c16b8;}
.fp-bd .fp-bd-customer-card{background:#15161c;color:#f8f5ed;border:1px solid #554629;border-radius:14px;padding:22px 17px;text-align:center;display:grid;justify-items:center;gap:10px;}
.fp-bd .fp-bd-customer-card svg{color:#f5b942;}
.fp-bd .fp-bd-brand{font-size:13px;letter-spacing:1.6px;text-transform:uppercase;font-weight:750;color:#f5c86d;overflow-wrap:anywhere;}
.fp-bd .fp-bd-gift-copy{border-top:1px solid #594b34;padding-top:12px;color:#e9d8b6;font-size:12px;}
.fp-bd .fp-bd-customer-card .fp-bd-terms,.fp-bd .fp-bd-customer-card small{color:#b6b3ae;font-size:11px;}
.fp-bd .fp-bd-notice-preview{background:var(--bd-panel);border:1px solid var(--bd-border);border-radius:13px;padding:14px;display:flex;align-items:flex-start;gap:10px;}
.fp-bd .fp-bd-notice-preview h3{margin:5px 0 3px;}
@media(max-width:900px){.fp-bd .fp-bd-messages{grid-template-columns:1fr;}.fp-bd .fp-bd-tablehead,.fp-bd .fp-bd-client{grid-template-columns:1fr 1fr;}.fp-bd .fp-bd-tablehead span:last-child{display:none;}.fp-bd .fp-bd-actions{grid-column:1/-1;justify-content:flex-start;}.fp-bd .fp-bd-filters{grid-template-columns:1fr 1fr;}.fp-bd .fp-bd-filters.history{grid-template-columns:1fr 1fr;}.fp-bd .fp-bd-filters input{grid-column:1/-1;}}
@media(max-width:560px){.fp-bd{padding:13px 10px 96px;gap:10px;}.fp-bd .fp-bd-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;}.fp-bd .fp-bd-tabs{grid-template-columns:repeat(2,minmax(0,1fr));}.fp-bd .fp-bd-panel,.fp-bd .fp-bd-today{padding:11px;}.fp-bd .fp-bd-filters{grid-template-columns:1fr 1fr;}.fp-bd .fp-bd-filters select{grid-column:1/-1;}.fp-bd .fp-bd-client{padding:10px 0;gap:8px;}.fp-bd .fp-bd-tablehead{padding:7px 0;}.fp-bd .fp-bd-day{height:49px;}.fp-bd .fp-bd-calendar{gap:4px;}.fp-bd .fp-bd-kpi strong{font-size:23px;}.fp-bd .fp-bd-input{font-size:16px;}.fp-bd .fp-bd-dialog{padding:13px;}.fp-bd .fp-bd-actions .fp-bd-btn{min-height:40px;}}
`;
