"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Users, Phone, Mail, MessageCircle, UserPlus, Copy, ShieldCheck, Settings, History,
  RefreshCw, FileSpreadsheet, Download, LockKeyhole, Bell, Search, X,
  ChevronLeft, ChevronRight, AlertCircle, Loader2, RotateCcw, Save, Share2, Smartphone,
} from "lucide-react";
import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";
import { createClient } from "@/lib/supabase/client";
import {
  IDIOMAS_RESPALDO, FUENTES_PERMISO, consultarContactosRespaldo, consultarMensajesRespaldo,
  guardarMensajesRespaldo, registrarPermisoRespaldo, prepararContactoRespaldo,
  consultarHistorialRespaldo, guardarRecordatorioRespaldo, generarArchivoRespaldo,
  solicitarDescargaRespaldo, comprobarSesionRespaldo, nuevaSolicitudRespaldo,
  telefonoContactoRespaldo, enlaceLlamadaRespaldo, enlaceWhatsAppRespaldo,
  copiarTelefonoRespaldo, validarModelosRespaldo, ErrorRespaldo,
  type IdiomaRespaldo, type IdentidadRespaldo, type ContactoRespaldo,
  type ListaContactosRespaldo, type ConfiguracionRespaldo, type HistorialRespaldo,
  type FormatoRespaldo, type CanalContacto, type FuentePermiso, type ArchivoRespaldo,
  type WhatsAppPreparado, type LlamadaPreparada, type PreparacionContacto,
} from "@/lib/respaldo-contactos";

// NEG-35.2.3.3 | FidelizaPRO.
// Interfaz real: consulta RPC existente y generador NEG-35.2.3.1.
// El layout general aporta cabecera, volver, tema, idioma y navegacion.
// Sin duplicar clientes, sin almacenamiento local de PII, sin envios automaticos.
const LOCALES={ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"} as const;
const TXT={
  title:["Respaldo de contactos","Contact backup","Backup de contatos","Sauvegarde des contacts","Backup contatti"],
  subtitle:["Conserva tu base de clientes y contáctalos en segundos.","Keep your customer list and reach them in seconds.","Preserve sua base de clientes e entre em contato em segundos.","Conservez vos contacts et joignez-les en quelques secondes.","Conserva i tuoi contatti e raggiungili in pochi secondi."],
  total:["Contactos","Contacts","Contatos","Contacts","Contatti"],
  withPhone:["Con teléfono","With phone","Com telefone","Avec téléphone","Con telefono"],
  withEmail:["Con correo","With email","Com e-mail","Avec e-mail","Con e-mail"],
  synced:["Sincronización con Mis clientes","Synced with My customers","Sincronizado com Meus clientes","Synchronisé avec Mes clients","Sincronizzato con I miei clienti"],
  syncNote:["Datos consultados desde el registro original.","Data retrieved from the original records.","Dados consultados no cadastro original.","Données consultées dans les fiches d’origine.","Dati consultati dalle schede originali."],
  refresh:["Actualizar","Refresh","Atualizar","Actualiser","Aggiorna"],
  messages:["Mensajes automáticos","Automatic messages","Mensagens automáticas","Messages automatiques","Messaggi automatici"],
  backups:["Respaldos","Backups","Backups","Sauvegardes","Backup"],
  base:["Base de contactos","Contact list","Base de contatos","Liste de contacts","Elenco contatti"],
  search:["Buscar nombre, teléfono o correo","Search name, phone or email","Buscar nome, telefone ou e-mail","Rechercher nom, téléphone ou e-mail","Cerca nome, telefono o e-mail"],
  find:["Buscar","Search","Buscar","Rechercher","Cerca"],
  clear:["Restablecer filtros","Reset filters","Limpar filtros","Réinitialiser les filtres","Azzera filtri"],
  customer:["Cliente","Customer","Cliente","Client","Cliente"],
  phone:["Teléfono / WhatsApp","Phone / WhatsApp","Telefone / WhatsApp","Téléphone / WhatsApp","Telefono / WhatsApp"],
  email:["Correo","Email","E-mail","E-mail","E-mail"],
  actions:["Acciones","Actions","Ações","Actions","Azioni"],
  call:["Llamar","Call","Ligar","Appeler","Chiama"],
  whatsapp:["WhatsApp","WhatsApp","WhatsApp","WhatsApp","WhatsApp"],
  saveContact:["Guardar contacto","Save contact","Salvar contato","Enregistrer le contact","Salva contatto"],
  saveShort:["Guardar","Save","Salvar","Enregistrer","Salva"],
  copy:["Copiar número","Copy number","Copiar número","Copier le numéro","Copia numero"],
  permissions:["Permisos de contacto","Contact permissions","Permissões de contato","Autorisations de contact","Permessi di contatto"],
  authorized:["Autorizado","Authorized","Autorizado","Autorisé","Autorizzato"],
  notAuthorized:["Sin autorización vigente","No current permission","Sem autorização vigente","Sans autorisation valide","Senza autorizzazione valida"],
  missingPhone:["Sin teléfono","No phone","Sem telefone","Sans téléphone","Senza telefono"],
  missingEmail:["Sin correo","No email","Sem e-mail","Sans e-mail","Senza e-mail"],
  unnamed:["Cliente sin nombre","Unnamed customer","Cliente sem nome","Client sans nom","Cliente senza nome"],
  reviewPhone:["Revisar número","Review number","Revisar número","Numéro à vérifier","Numero da verificare"],
  reviewNote:["El número necesita revisión en Mis clientes antes de llamar, abrir WhatsApp o guardar la tarjeta.","Review the number in My customers before calling, opening WhatsApp or saving the card.","Revise o número em Meus clientes antes de ligar, abrir WhatsApp ou salvar o cartão.","Vérifiez le numéro dans Mes clients avant d’appeler, d’ouvrir WhatsApp ou d’enregistrer la fiche.","Verifica il numero in I miei clienti prima di chiamare, aprire WhatsApp o salvare la scheda."],
  noRecords:["No hay contactos para mostrar.","No contacts to display.","Nenhum contato para exibir.","Aucun contact à afficher.","Nessun contatto da mostrare."],
  records:["Registros","Records","Registros","Résultats","Risultati"],
  of:["de","of","de","sur","di"],
  perPage:["20 por página","20 per page","20 por página","20 par page","20 per pagina"],
  previous:["Página anterior","Previous page","Página anterior","Page précédente","Pagina precedente"],
  next:["Página siguiente","Next page","Próxima página","Page suivante","Pagina successiva"],
  notice:["Contacta únicamente a clientes autorizados. WhatsApp abre el chat con el mensaje listo; tú decides cuándo enviarlo.","Contact only authorized customers. WhatsApp opens the chat with the message ready; you decide when to send it.","Contate apenas clientes autorizados. O WhatsApp abre a conversa com a mensagem pronta; você decide quando enviar.","Contactez uniquement les clients autorisés. WhatsApp ouvre la conversation avec le message prêt ; vous décidez quand l’envoyer.","Contatta solo clienti autorizzati. WhatsApp apre la chat con il messaggio pronto; decidi tu quando inviarlo."],
  templateNote:["Los modelos se asignan en ciclos aleatorios. Puedes personalizarlos y cambiar la variante de cada cliente.","Templates are assigned in random cycles. Personalize them and change each customer's variant.","Os modelos são escolhidos em ciclos aleatórios. Personalize e altere a variante de cada cliente.","Les modèles sont attribués par cycles aléatoires. Personnalisez-les et changez la variante de chaque client.","I modelli sono assegnati in cicli casuali. Personalizzali e cambia la variante di ogni cliente."],
  variables:["Variables:","Variables:","Variáveis:","Variables :","Variabili:"],
  model:["Mensaje","Message","Mensagem","Message","Messaggio"],
  modelsAllowed:["modelos disponibles","templates available","modelos disponíveis","modèles disponibles","modelli disponibili"],
  restore:["Restablecer modelos","Restore templates","Restaurar modelos","Rétablir les modèles","Ripristina modelli"],
  saveMessages:["Guardar mensajes","Save messages","Salvar mensagens","Enregistrer les messages","Salva messaggi"],
  discard:["Descartar cambios","Discard changes","Descartar alterações","Annuler les modifications","Scarta modifiche"],
  invalidModels:["Cada mensaje debe ser distinto e incluir {nombre} y {negocio}. Máximo 1.000 caracteres.","Each message must be distinct and include {nombre} and {negocio}. Up to 1,000 characters.","Cada mensagem deve ser distinta e incluir {nombre} e {negocio}. Máximo de 1.000 caracteres.","Chaque message doit être distinct et inclure {nombre} et {negocio}. 1 000 caractères maximum.","Ogni messaggio deve essere diverso e includere {nombre} e {negocio}. Massimo 1.000 caratteri."],
  savedMessages:["Mensajes guardados.","Messages saved.","Mensagens salvas.","Messages enregistrés.","Messaggi salvati."],
  restored:["Modelos originales cargados. Pulsa Guardar mensajes para aplicarlos.","Original templates loaded. Press Save messages to apply them.","Modelos originais carregados. Salve as mensagens para aplicá-los.","Modèles d’origine chargés. Enregistrez les messages pour les appliquer.","Modelli originali caricati. Salva i messaggi per applicarli."],
  stale:["La configuración cambió. Revisa y descarta el borrador anterior antes de volver a editar.","Settings changed. Review and discard the older draft before editing again.","A configuração mudou. Revise e descarte o rascunho anterior antes de editar.","La configuration a changé. Vérifiez et abandonnez le brouillon précédent avant de modifier.","La configurazione è cambiata. Controlla e scarta la bozza precedente prima di modificare."],
  draft:["Cambios sin guardar","Unsaved changes","Alterações não salvas","Modifications non enregistrées","Modifiche non salvate"],
  excel:["Descargar Excel","Download Excel","Baixar Excel","Télécharger Excel","Scarica Excel"],
  vcf:["Descargar VCF","Download VCF","Baixar VCF","Télécharger VCF","Scarica VCF"],
  history:["Historial de respaldos","Backup history","Histórico de backups","Historique des sauvegardes","Cronologia backup"],
  historyNote:["Consulta cuándo se generaron los archivos completos. No guardamos copias adicionales ni verificamos su descarga o importación.","See when complete files were generated. We do not store extra copies or verify download or import.","Veja quando os arquivos completos foram gerados. Não guardamos cópias nem verificamos download ou importação.","Vérifiez quand les fichiers complets ont été générés. Nous ne conservons pas de copies ni ne vérifions le téléchargement ou l’importation.","Vedi quando sono stati generati i file completi. Non conserviamo copie né verifichiamo download o importazione."],
  monthly:["Mensual","Monthly","Mensal","Mensuel","Mensile"],
  annual:["Anual","Annual","Anual","Annuel","Annuale"],
  lifetime:["Vitalicio","Lifetime","Vitalício","À vie","A vita"],
  premium:["Anual / Vitalicio","Annual / Lifetime","Anual / Vitalício","Annuel / À vie","Annuale / A vita"],
  premiumNote:["El respaldo masivo Excel/VCF, su historial y recordatorio se incluyen en el plan anual y vitalicio. Puedes guardar contactos individualmente en tu plan actual.","Bulk Excel/VCF backup, its history and reminder are included in annual and lifetime plans. You can save individual contacts on your current plan.","Backup em massa Excel/VCF, histórico e lembrete estão nos planos anual e vitalício. Você pode salvar contatos individualmente no seu plano.","La sauvegarde Excel/VCF en masse, l’historique et le rappel sont inclus dans les offres annuelle et à vie. Vous pouvez enregistrer les contacts un par un avec votre offre.","Backup Excel/VCF in blocco, cronologia e promemoria sono inclusi nei piani annuale e a vita. Puoi salvare singoli contatti nel piano attuale."],
  reminder:["Recordarme generar un respaldo cada 30 días","Remind me to generate a backup every 30 days","Lembrar de gerar um backup a cada 30 dias","Me rappeler de créer une sauvegarde tous les 30 jours","Ricordami di creare un backup ogni 30 giorni"],
  reminderInternal:["Aviso dentro del panel. No envía notificaciones externas.","In-panel reminder. No external notifications.","Lembrete no painel. Sem notificações externas.","Rappel dans le panneau. Pas de notifications externes.","Promemoria nel pannello. Nessuna notifica esterna."],
  due:["Es momento de generar un nuevo respaldo de tus contactos.","It's time to generate a new contact backup.","É hora de gerar um novo backup dos contatos.","Il est temps de générer une nouvelle sauvegarde de vos contacts.","È ora di generare un nuovo backup dei contatti."],
  nextReminder:["Próximo recordatorio","Next reminder","Próximo lembrete","Prochain rappel","Prossimo promemoria"],
  reminderSaved:["Preferencia de recordatorio guardada.","Reminder preference saved.","Preferência de lembrete salva.","Préférence de rappel enregistrée.","Preferenza promemoria salvata."],
  noHistory:["Todavía no has generado un respaldo.","You haven't generated a backup yet.","Você ainda não gerou um backup.","Vous n’avez pas encore généré de sauvegarde.","Non hai ancora generato un backup."],
  generated:["Archivo generado","File generated","Arquivo gerado","Fichier généré","File generato"],
  date:["Fecha","Date","Data","Date","Data"],
  format:["Formato","Format","Formato","Format","Formato"],
  valid:["Formato válido","Valid format","Formato válido","Format valide","Formato valido"],
  review:["Por revisar","Needs review","A revisar","À vérifier","Da verificare"],
  missing:["Sin número","No number","Sem número","Sans numéro","Senza numero"],
  size:["Peso","Size","Tamanho","Taille","Dimensione"],
  loading:["Cargando…","Loading…","Carregando…","Chargement…","Caricamento…"],
  processing:["Procesando…","Processing…","Processando…","Traitement…","Elaborazione…"],
  retry:["Reintentar","Try again","Tentar novamente","Réessayer","Riprova"],
  close:["Cerrar","Close","Fechar","Fermer","Chiudi"],
  cancel:["Cancelar","Cancel","Cancelar","Annuler","Annulla"],
  back:["Volver","Back","Voltar","Retour","Indietro"],
  permissionTitle:["Registrar autorización","Record permission","Registrar autorização","Enregistrer l’autorisation","Registra autorizzazione"],
  revokeTitle:["Retirar autorización","Withdraw permission","Retirar autorização","Retirer l’autorisation","Revoca autorizzazione"],
  grant:["Registrar autorización","Record permission","Registrar autorização","Enregistrer l’autorisation","Registra autorizzazione"],
  revoke:["Retirar autorización","Withdraw permission","Retirar autorização","Retirer l’autorisation","Revoca autorizzazione"],
  permissionsNote:["Llamadas y WhatsApp tienen autorizaciones independientes. Guardar un contacto no autoriza mensajes ni llamadas.","Calls and WhatsApp require separate permissions. Saving a contact does not authorize calls or messages.","Ligações e WhatsApp exigem permissões independentes. Salvar um contato não autoriza chamadas ou mensagens.","Appels et WhatsApp nécessitent des autorisations distinctes. Enregistrer un contact n’autorise pas les appels ni les messages.","Chiamate e WhatsApp richiedono permessi separati. Salvare un contatto non autorizza chiamate o messaggi."],
  confirmGrant:["Confirmo que el cliente ha autorizado este canal de contacto comercial.","I confirm that the customer has authorized this commercial contact channel.","Confirmo que o cliente autorizou este canal de contato comercial.","Je confirme que le client a autorisé ce canal de contact commercial.","Confermo che il cliente ha autorizzato questo canale di contatto commerciale."],
  confirmRevoke:["Confirmo que se debe retirar la autorización de este canal.","I confirm that permission for this channel should be withdrawn.","Confirmo que a autorização deste canal deve ser retirada.","Je confirme que l’autorisation de ce canal doit être retirée.","Confermo che il permesso per questo canale va revocato."],
  source:["Origen de la autorización o retiro","Source of permission or withdrawal","Origem da autorização ou retirada","Origine de l’autorisation ou du retrait","Origine del permesso o della revoca"],
  selectSource:["Seleccionar origen","Select source","Selecionar origem","Sélectionner l’origine","Seleziona origine"],
  in_person:["Personalmente","In person","Pessoalmente","En personne","Di persona"],
  sourcePhone:["Teléfono","Phone","Telefone","Téléphone","Telefono"],
  sourceWhatsapp:["WhatsApp","WhatsApp","WhatsApp","WhatsApp","WhatsApp"],
  sourceEmail:["Correo electrónico","Email","E-mail","E-mail","E-mail"],
  web:["Formulario web","Web form","Formulário web","Formulaire web","Modulo web"],
  other:["Otro","Other","Outro","Autre","Altro"],
  evidence:["Nota de evidencia (opcional)","Evidence note (optional)","Nota de evidência (opcional)","Note justificative (facultatif)","Nota di evidenza (facoltativa)"],
  continue:["Guardar y continuar","Save and continue","Salvar e continuar","Enregistrer et continuer","Salva e continua"],
  permissionSaved:["Permiso actualizado.","Permission updated.","Permissão atualizada.","Autorisation mise à jour.","Permesso aggiornato."],
  permissionRequired:["Este canal requiere autorización vigente del cliente.","This channel requires current customer permission.","Este canal exige autorização vigente do cliente.","Ce canal nécessite l’autorisation valide du client.","Questo canale richiede l’autorizzazione valida del cliente."],
  callConfirm:["Se solicitará abrir el marcador de tu dispositivo. El sistema no inicia ni confirma la llamada.","Your device's dialer will be requested. The system does not make or confirm the call.","O discador do dispositivo será aberto. O sistema não inicia nem confirma a ligação.","L’ouverture du composeur sera demandée. Le système ne lance ni ne confirme l’appel.","Verrà richiesta l’apertura del tastierino. Il sistema non avvia né conferma la chiamata."],
  openCall:["Abrir marcador","Open dialer","Abrir discador","Ouvrir le composeur","Apri tastierino"],
  assigned:["Variante asignada automáticamente","Automatically assigned variant","Variante atribuída automaticamente","Variante attribuée automatiquement","Variante assegnata automaticamente"],
  messageEdit:["Mensaje para WhatsApp","WhatsApp message","Mensagem para WhatsApp","Message WhatsApp","Messaggio WhatsApp"],
  another:["Otra variante","Another variant","Outra variante","Autre variante","Altra variante"],
  openWa:["Abrir WhatsApp","Open WhatsApp","Abrir WhatsApp","Ouvrir WhatsApp","Apri WhatsApp"],
  waNote:["Puedes editar este saludo. Debes pulsar Enviar en WhatsApp; no se verifica el envío ni la recepción.","You can edit this greeting. Press Send in WhatsApp; sending and delivery are not verified.","Você pode editar a saudação. Pressione Enviar no WhatsApp; envio e entrega não são verificados.","Vous pouvez modifier ce message. Appuyez sur Envoyer dans WhatsApp ; l’envoi et la réception ne sont pas vérifiés.","Puoi modificare il saluto. Premi Invia in WhatsApp; invio e ricezione non sono verificati."],
  changed:["El cliente o el mensaje cambió. Revisa la nueva información antes de continuar.","The customer or message changed. Review the new information before continuing.","O cliente ou a mensagem mudou. Revise as novas informações antes de continuar.","Le client ou le message a changé. Vérifiez les nouvelles informations avant de continuer.","Il cliente o il messaggio è cambiato. Controlla le nuove informazioni prima di continuare."],
  opened:["Se solicitó abrir la aplicación. No se confirma el contacto.","Opening the app was requested. Contact is not confirmed.","A abertura do aplicativo foi solicitada. O contato não é confirmado.","L’ouverture de l’application a été demandée. Le contact n’est pas confirmé.","È stata richiesta l’apertura dell’app. Il contatto non è confermato."],
  copied:["Número copiado.","Number copied.","Número copiado.","Numéro copié.","Numero copiato."],
  copyFail:["No fue posible copiar el número. Puedes seleccionarlo manualmente.","Could not copy the number. You can select it manually.","Não foi possível copiar o número. Você pode selecioná-lo manualmente.","Impossible de copier le numéro. Vous pouvez le sélectionner manuellement.","Impossibile copiare il numero. Puoi selezionarlo manualmente."],
  bulkTitle:["Generar respaldo completo","Generate full backup","Gerar backup completo","Générer une sauvegarde complète","Genera backup completo"],
  bulkNote:["Incluye todos los clientes de tu negocio, incluso si hay filtros activos. Guarda el archivo en un lugar seguro.","Includes all your business customers, even when filters are active. Store the file securely.","Inclui todos os clientes da empresa, mesmo com filtros ativos. Guarde o arquivo em local seguro.","Inclut tous les clients de votre entreprise, même avec des filtres actifs. Conservez le fichier en lieu sûr.","Include tutti i clienti della tua attività, anche con filtri attivi. Conserva il file in un luogo sicuro."],
  xlsxNote:["Excel conserva nombres, teléfonos originales, teléfonos internacionales y correos, con avisos de revisión.","Excel preserves names, original and international phones and emails, with review warnings.","Excel mantém nomes, telefones originais e internacionais e e-mails, com avisos de revisão.","Excel conserve les noms, téléphones originaux et internationaux et e-mails, avec alertes de vérification.","Excel conserva nomi, telefoni originali e internazionali ed e-mail, con avvisi di verifica."],
  vcfNote:["VCF prepara la agenda con nombre del cliente y negocio. Debes importar el archivo en el teléfono; el sistema omite teléfonos dudosos y no verifica duplicados de la agenda.","VCF prepares the address book with customer and business names. Import the file on your phone; uncertain numbers are omitted and existing contacts are not checked for duplicates.","VCF prepara a agenda com nome do cliente e empresa. Importe o arquivo no telefone; números duvidosos são omitidos e não se verificam duplicatas na agenda.","VCF prépare le carnet avec le nom du client et de l’entreprise. Importez le fichier sur votre téléphone ; les numéros incertains sont omis et les doublons du carnet ne sont pas vérifiés.","VCF prepara la rubrica con nome del cliente e attività. Importa il file sul telefono; i numeri dubbi sono omessi e i duplicati della rubrica non sono verificati."],
  generate:["Generar y descargar","Generate and download","Gerar e baixar","Générer et télécharger","Genera e scarica"],
  fileReady:["Archivo listo","File ready","Arquivo pronto","Fichier prêt","File pronto"],
  downloadAgain:["Descargar archivo","Download file","Baixar arquivo","Télécharger le fichier","Scarica file"],
  requested:["Se solicitó la descarga. Si no aparece, pulsa Descargar archivo.","Download was requested. If it doesn't appear, press Download file.","O download foi solicitado. Se não aparecer, toque em Baixar arquivo.","Le téléchargement a été demandé. S’il n’apparaît pas, appuyez sur Télécharger le fichier.","Il download è stato richiesto. Se non appare, premi Scarica file."],
  importNote:["Abre el archivo VCF en tu dispositivo y confirma la importación. FidelizaPRO no puede confirmar que el contacto se guardó ni eliminar duplicados del teléfono.","Open the VCF file on your device and confirm import. FidelizaPRO cannot confirm saving or remove phone duplicates.","Abra o arquivo VCF no dispositivo e confirme a importação. O FidelizaPRO não confirma o salvamento nem remove duplicatas do telefone.","Ouvrez le fichier VCF sur votre appareil et confirmez l’importation. FidelizaPRO ne peut pas confirmer l’enregistrement ni supprimer les doublons du téléphone.","Apri il file VCF sul dispositivo e conferma l’importazione. FidelizaPRO non può confermare il salvataggio né eliminare i duplicati del telefono."],
  share:["Compartir archivo","Share file","Compartilhar arquivo","Partager le fichier","Condividi file"],
  reviewExport:["Los números dudosos se conservan en Excel y se omiten del VCF. Corrígelos en Mis clientes.","Uncertain numbers are kept in Excel and omitted from VCF. Correct them in My customers.","Números duvidosos são mantidos no Excel e omitidos no VCF. Corrija-os em Meus clientes.","Les numéros incertains restent dans Excel et sont omis du VCF. Corrigez-les dans Mes clients.","I numeri dubbi restano in Excel e sono omessi dal VCF. Correggili in I miei clienti."],
  privateNote:["Contiene datos privados del negocio. Comparte y guarda solo en dispositivos de confianza.","Contains private business data. Share and store only on trusted devices.","Contém dados privados da empresa. Compartilhe e guarde apenas em dispositivos confiáveis.","Contient des données privées de l’entreprise. Partagez et conservez uniquement sur des appareils de confiance.","Contiene dati privati dell’attività. Condividi e conserva solo su dispositivi fidati."],
  access:["No tienes acceso a esta función o tu membresía no permite esta operación.","You do not have access to this feature or your membership does not allow it.","Você não tem acesso a este recurso ou seu plano não permite a operação.","Vous n’avez pas accès à cette fonction ou votre abonnement ne le permet pas.","Non hai accesso a questa funzione o il piano non consente l’operazione."],
  session:["La sesión cambió o terminó. Inicia sesión nuevamente.","The session changed or ended. Sign in again.","A sessão mudou ou terminou. Entre novamente.","La session a changé ou est terminée. Reconnectez-vous.","La sessione è cambiata o terminata. Accedi di nuovo."],
  error:["No fue posible completar la operación. Inténtalo nuevamente.","The operation could not be completed. Try again.","Não foi possível concluir a operação. Tente novamente.","Impossible de terminer l’opération. Réessayez.","Impossibile completare l’operazione. Riprova."],
  limit:["El respaldo completo supera el límite técnico. No se descargó un archivo parcial.","The full backup exceeds the technical limit. No partial file was downloaded.","O backup completo ultrapassa o limite técnico. Nenhum arquivo parcial foi baixado.","La sauvegarde complète dépasse la limite technique. Aucun fichier partiel n’a été téléchargé.","Il backup completo supera il limite tecnico. Nessun file parziale è stato scaricato."],
  noContacts:["No hay contactos para generar un VCF.","There are no contacts to generate a VCF.","Não há contatos para gerar um VCF.","Aucun contact pour générer un VCF.","Nessun contatto per generare un VCF."],
  login:["Iniciar sesión","Sign in","Entrar","Se connecter","Accedi"],
} as const;

type TextKey=keyof typeof TXT;
type T=(key:TextKey)=>string;
type Props={businessId:string;expectedUserId:string};
type Tab="contacts"|"messages"|"backups";
type Prepared=LlamadaPreparada|WhatsAppPreparado;
type ContactDialog={kind:"contact";contact:ContactoRespaldo;channel:CanalContacto;prepared:Prepared|null;message:string};
type PermissionDialog={kind:"permission";contact:ContactoRespaldo;channel:CanalContacto;authorized:boolean;
  resume:boolean;requestId:string;source:FuentePermiso|"";note:string;confirmed:boolean};
type Modal=ContactDialog|PermissionDialog|{kind:"permissions";contact:ContactoRespaldo}
  |{kind:"saving";contact:ContactoRespaldo}|{kind:"export";format:FormatoRespaldo;requestId:string}
  |{kind:"file";file:ArchivoRespaldo;name?:string;requested:boolean}|null;
type Notice={key:TextKey;error?:boolean};
const sourceKey:Record<FuentePermiso,TextKey>={in_person:"in_person",phone:"sourcePhone",whatsapp:"sourceWhatsapp",email:"sourceEmail",web:"web",other:"other"};
const errorKey=(e:unknown):TextKey=>{
  const code=e instanceof ErrorRespaldo?e.code:"";
  switch(code){
    case "SESSION_REQUIRED":return "session";
    case "ACCESS_DENIED":return "access";
    case "STALE_CONFIGURATION":return "stale";
    case "TEMPLATES_INVALID":return "invalidModels";
    case "PHONE_REVIEW_REQUIRED":return "reviewNote";
    case "PHONE_MISSING":return "missingPhone";
    case "CONTACT_PERMISSION_REQUIRED":return "permissionRequired";
    case "EXPORT_TOO_LARGE":return "limit";
    case "NO_CONTACTS":return "noContacts";
    case "COPY_UNAVAILABLE":return "copyFail";
    case "EXPORT_REQUEST_CHANGED":return "changed";
    default:return "error";
  }
};
const nameOf=(c:ContactoRespaldo,t:T)=>c.full_name?.trim()||t("unnamed");
const initials=(name:string)=>name.trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]?.toUpperCase()??"").join("")||"—";
const validMessage=(s:string)=>!!s.trim()&&Array.from(s).length<=2000;
const sameId=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();

function Pager({page,pages,total,onPage,disabled,t}:{
  page:number;pages:number;total:number;onPage:(page:number)=>void;disabled:boolean;t:T;
}){
  const visible=pages<=5?Array.from({length:pages},(_,i)=>i+1):
    Array.from(new Set([1,Math.max(1,page-1),page,Math.min(pages,page+1),pages])).sort((a,b)=>a-b);
  return <div className="fp-rc-pager"><small>{t("records")}: {total?(page-1)*20+1:0}–{Math.min(page*20,total)} {t("of")} {total}</small>
    <div className="fp-rc-group fp-rc-page-controls"><button type="button" className="fp-rc-btn fp-rc-icon" aria-label={t("previous")} title={t("previous")} disabled={disabled||page<=1} onClick={()=>onPage(page-1)}><ChevronLeft size={18}/></button>
      {visible.map((n,i)=><span className="fp-rc-page-slot" key={n}>{i>0&&n-visible[i-1]>1&&<span className="fp-rc-page-index" aria-hidden="true">…</span>}<button type="button" className={"fp-rc-btn fp-rc-page-button"+(n===page?" fp-rc-primary":"")} aria-current={n===page?"page":undefined} disabled={disabled||n===page} onClick={()=>onPage(n)}>{n}</button></span>)}
      <button type="button" className="fp-rc-btn fp-rc-icon" aria-label={t("next")} title={t("next")} disabled={disabled||page>=pages} onClick={()=>onPage(page+1)}><ChevronRight size={18}/></button>
      <span className="fp-rc-page-index">{page} / {pages}</span></div></div>;
}
function NoticeBox({children,error=false}:{children:ReactNode;error?:boolean}){
  return <div className={"fp-rc-notice"+(error?" fp-rc-danger":"")} role={error?"alert":"status"}>{error?<AlertCircle size={17}/>:<ShieldCheck size={17}/>}<div>{children}</div></div>;
}
function DialogShell({title,onClose,busy,children,t}:{title:string;onClose:()=>void;busy:boolean;children:ReactNode;t:T}){
  const ref=useRef<HTMLDialogElement|null>(null),id=useId();
  useEffect(()=>{
    const d=ref.current;const previous=document.activeElement;
    if(d&&!d.open){if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","");}
    return ()=>{if(d?.open&&typeof d.close==="function")d.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};
  },[]);
  return <dialog ref={ref} className="fp-rc-dialog" aria-labelledby={id} onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>
    <div className="fp-rc-dialoghead"><h2 id={id}>{title}</h2><button type="button" className="fp-rc-btn fp-rc-icon" onClick={onClose} aria-label={t("close")} title={t("close")} disabled={busy}><X size={19}/></button></div>
    {children}
  </dialog>;
}

export default function RespaldoContactosPanel(props:Props){
  // Desmontar datos/archivos cuando cambia el negocio o la cuenta protegida.
  return <ContenidoRespaldo key={props.businessId+":"+props.expectedUserId} {...props}/>;
}
function ContenidoRespaldo({businessId,expectedUserId}:Props){
  const panelLang=useIdiomaPanel();
  const lang:IdiomaRespaldo=(IDIOMAS_RESPALDO as readonly string[]).includes(panelLang)?panelLang as IdiomaRespaldo:"ES";
  const locale=LOCALES[lang];
  const t:T=key=>TXT[key][IDIOMAS_RESPALDO.indexOf(lang)];
  const [client]=useState(()=>createClient());
  const identity=useMemo<IdentidadRespaldo>(()=>({negocioId:businessId,usuarioEsperadoId:expectedUserId}),[businessId,expectedUserId]);
  const [tab,setTab]=useState<Tab>("contacts");
  const [search,setSearch]=useState("");
  const [filters,setFilters]=useState({search:"",page:1});
  const [list,setList]=useState<ListaContactosRespaldo|null>(null);
  const [listLoading,setListLoading]=useState(true);
  const [listError,setListError]=useState<TextKey|null>(null);
  const [reload,setReload]=useState(0);
  const [cfg,setCfg]=useState<ConfiguracionRespaldo|null>(null);
  const [draft,setDraft]=useState<string[]>([]);
  const [draftVersion,setDraftVersion]=useState<number|null>(null);
  const [cfgLoading,setCfgLoading]=useState(false);
  const [cfgError,setCfgError]=useState<TextKey|null>(null);
  const [cfgReload,setCfgReload]=useState(0);
  const drafts=useRef<Partial<Record<IdiomaRespaldo,{version:number;values:string[]}>>>({});
  const [hist,setHist]=useState<HistorialRespaldo|null>(null);
  const [histPage,setHistPage]=useState(1);
  const [histLoading,setHistLoading]=useState(false);
  const [histError,setHistError]=useState<TextKey|null>(null);
  const [histReload,setHistReload]=useState(0);
  const [modal,setModal]=useState<Modal>(null);
  const [modalError,setModalError]=useState<TextKey|null>(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState<Notice|null>(null);
  const [sessionInvalid,setSessionInvalid]=useState(false);
  const alive=useRef(false),blocked=useRef(false),lock=useRef(false);
  const listSeq=useRef(0),cfgSeq=useRef(0),histSeq=useRef(0),opSeq=useRef(0);
  const abortRef=useRef<AbortController|null>(null),popupRef=useRef<Window|null>(null);
  const langRef=useRef(lang);langRef.current=lang;
  const closePopup=()=>{try{popupRef.current?.close();}catch{}popupRef.current=null;};
  const premium=list?.capabilities.excel_export===true;
  const activePlan=list?.plan;
  const still=(seq:number)=>alive.current&&!blocked.current&&opSeq.current===seq;
  const begin=()=>{
    if(lock.current||blocked.current||!alive.current)return null;
    lock.current=true;setBusy(true);setModalError(null);setNotice(null);
    return ++opSeq.current;
  };
  const end=(seq:number)=>{if(still(seq)){lock.current=false;setBusy(false);abortRef.current=null;}};
  const blockSession=useCallback(()=>{
    blocked.current=true;listSeq.current++;cfgSeq.current++;histSeq.current++;opSeq.current++;
    abortRef.current?.abort();abortRef.current=null;
    try{popupRef.current?.close();}catch{}popupRef.current=null;lock.current=false;
    drafts.current={};setList(null);setCfg(null);setDraft([]);setDraftVersion(null);setHist(null);
    setModal(null);setModalError(null);setNotice(null);setBusy(false);setListLoading(false);
    setCfgLoading(false);setHistLoading(false);setSessionInvalid(true);setListError("session");
  },[]);
  const fail=(e:unknown,inModal=false)=>{
    const key=errorKey(e);
    if(key==="session"){blockSession();return;}
    if(inModal)setModalError(key);else setNotice({key,error:true});
    if(key==="access"){setReload(n=>n+1);setHistReload(n=>n+1);}
  };
  const closeModal=()=>{
    if(lock.current)return;
    setModal(null);setModalError(null);
  };

  useEffect(()=>{
    alive.current=true;
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
      if(event==="SIGNED_OUT"||!session?.user||!sameId(session.user.id,expectedUserId))blockSession();
    });
    return ()=>{
      alive.current=false;listSeq.current++;cfgSeq.current++;histSeq.current++;opSeq.current++;
      abortRef.current?.abort();try{popupRef.current?.close();}catch{}
      popupRef.current=null;lock.current=false;subscription.unsubscribe();
    };
  },[client,expectedUserId,blockSession]);

  // Busqueda en vivo con pausa, y boton/Enter para consulta inmediata.
  useEffect(()=>{
    if(sessionInvalid)return;
    const value=search.trim();
    const timeout=window.setTimeout(()=>setFilters(old=>old.search===value?old:{search:value,page:1}),350);
    return()=>window.clearTimeout(timeout);
  },[search,sessionInvalid]);

  useEffect(()=>{
    if(sessionInvalid||blocked.current)return;
    const seq=++listSeq.current;
    setListLoading(true);setListError(null);
    void(async()=>{
      try{
        const value=await consultarContactosRespaldo(client,identity,filters.search,filters.page);
        if(!alive.current||blocked.current||listSeq.current!==seq)return;
        setList(value);
        if(!value.capabilities.excel_export){setHist(null);setHistLoading(false);}
      }catch(e){
        if(!alive.current||blocked.current||listSeq.current!==seq)return;
        const key=errorKey(e);if(key==="session"){blockSession();return;}
        setList(null);setListError(key);setHist(null);setCfg(null);
        if(key==="access"){cfgSeq.current++;histSeq.current++;opSeq.current++;abortRef.current?.abort();try{popupRef.current?.close();}catch{}popupRef.current=null;lock.current=false;setModal(null);setBusy(false);drafts.current={};setDraft([]);setDraftVersion(null);}
      }finally{if(alive.current&&!blocked.current&&listSeq.current===seq)setListLoading(false);}
    })();
    return()=>{listSeq.current++;};
  },[client,identity,filters,reload,sessionInvalid,blockSession]);

  // La configuracion se consulta al abrir la pestaña o cambiar idioma.
  // Los borradores solo viven en memoria; una version obsoleta no se guarda.
  useEffect(()=>{
    if(tab!=="messages"||!activePlan||sessionInvalid||blocked.current)return;
    const seq=++cfgSeq.current;
    setCfgLoading(true);setCfgError(null);setCfg(null);
    void(async()=>{
      try{
        const value=await consultarMensajesRespaldo(client,identity,lang);
        if(!alive.current||blocked.current||cfgSeq.current!==seq)return;
        const previous=drafts.current[lang];
        const usable=previous?.values.length===value.capabilities.templates;
        if(previous&&!usable)delete drafts.current[lang];
        setCfg(value);setDraft(usable?[...previous!.values]:[...value.templates]);
        setDraftVersion(usable?previous!.version:value.version);
      }catch(e){
        if(alive.current&&!blocked.current&&cfgSeq.current===seq){
          if(errorKey(e)==="session")blockSession();else setCfgError(errorKey(e));
        }
      }finally{if(alive.current&&!blocked.current&&cfgSeq.current===seq)setCfgLoading(false);}
    })();
    return()=>{cfgSeq.current++;};
  },[tab,activePlan,client,identity,lang,cfgReload,sessionInvalid,blockSession]);

  // Historial se consulta una vez al detectar plan premium, tambien para
  // mostrar el recordatorio al llegar a Contactos; no activa cron ni push.
  useEffect(()=>{
    if(!premium||sessionInvalid||blocked.current)return;
    const seq=++histSeq.current;
    setHistLoading(true);setHistError(null);
    void(async()=>{
      try{
        const value=await consultarHistorialRespaldo(client,identity,histPage);
        if(alive.current&&!blocked.current&&histSeq.current===seq)setHist(value);
      }catch(e){
        if(alive.current&&!blocked.current&&histSeq.current===seq){
          if(errorKey(e)==="session")blockSession();else{setHist(null);setHistError(errorKey(e));}
        }
      }finally{if(alive.current&&!blocked.current&&histSeq.current===seq)setHistLoading(false);}
    })();
    return()=>{histSeq.current++;};
  },[premium,client,identity,histPage,histReload,sessionInvalid,blockSession]);

  const refresh=()=>{
    if(busy||sessionInvalid)return;
    setNotice(null);setReload(n=>n+1);setCfgReload(n=>n+1);setHistReload(n=>n+1);
  };
  const applySearch=(e:FormEvent)=>{e.preventDefault();setFilters({search:search.trim(),page:1});};
  const resetSearch=()=>{setSearch("");setFilters({search:"",page:1});};
  const selectTab=(value:Tab)=>{if(!busy){setTab(value);setNotice(null);}};
  const date=(value:string|null|undefined)=>{
    if(!value)return "—";
    try{
      return new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:list?.time_zone??undefined}).format(new Date(value));
    }catch{return new Date(value).toLocaleString(locale,{timeZone:"UTC"});}
  };
  const num=(value:number|undefined)=>value===undefined?"—":new Intl.NumberFormat(locale).format(value);
  const listReady=!!list&&!listLoading&&!sessionInvalid;
  const editDraft=(i:number,text:string)=>{
    if(!cfg||draftVersion===null||busy)return;
    const next=draft.map((v,j)=>i===j?text:v);
    setDraft(next);drafts.current[cfg.locale]={version:draftVersion,values:next};
  };
  const loadModels=(defaults:boolean)=>{
    if(!cfg||busy)return;
    const next=[...(defaults?cfg.default_templates:cfg.templates)];
    setDraft(next);setDraftVersion(cfg.version);
    if(defaults){drafts.current[cfg.locale]={version:cfg.version,values:next};setNotice({key:"restored"});}
    else{delete drafts.current[cfg.locale];setNotice(null);}
  };
  const stale=cfg!==null&&draftVersion!==cfg.version;
  const dirty=!!cfg&&JSON.stringify(draft)!==JSON.stringify(cfg.templates);
  const validModels=!!cfg&&validarModelosRespaldo(draft,cfg.capabilities.templates);
  async function saveModels(){
    if(!cfg||cfg.locale!==lang||stale||!validModels||!dirty)return;
    const seq=begin();if(seq===null)return;
    const original=cfg;
    try{
      const result=await guardarMensajesRespaldo(client,identity,original,draft);
      if(!still(seq))return;
      delete drafts.current[original.locale];
      if(langRef.current===original.locale){setCfg(result);setDraft([...result.templates]);setDraftVersion(result.version);}
      setNotice({key:"savedMessages"});setHistReload(n=>n+1);
    }catch(e){if(still(seq)){fail(e);if(errorKey(e)==="stale")setCfgReload(n=>n+1);}}
    finally{end(seq);}
  }
  async function changeReminder(enabled:boolean){
    if(!hist||histLoading||!premium)return;
    const seq=begin();if(seq===null)return;
    try{
      const value=await guardarRecordatorioRespaldo(client,identity,hist,enabled);
      if(!still(seq))return;
      setHist(value);setHistPage(1);setNotice({key:"reminderSaved"});setCfgReload(n=>n+1);
    }catch(e){if(still(seq)){fail(e);if(errorKey(e)==="stale")setHistReload(n=>n+1);}}
    finally{end(seq);}
  }

  function permissionModal(contact:ContactoRespaldo,channel:CanalContacto,authorized:boolean,resume:boolean){
    setModal({kind:"permission",contact,channel,authorized,resume,
      requestId:nuevaSolicitudRespaldo(),source:"",note:"",confirmed:false});
  }
  function applyPreparation(c:ContactoRespaldo,result:PreparacionContacto){
    if(!result.ok){
      if(result.error==="CONTACT_PERMISSION_REQUIRED"){
        permissionModal(c,result.channel,true,true);
      }else{
        setModal(null);setNotice({key:result.error==="PHONE_MISSING"?"missingPhone":"reviewNote",error:true});
      }
      return;
    }
    setModal({kind:"contact",contact:c,channel:result.channel,prepared:result,message:result.channel==="whatsapp"?result.message:""});
  }
  async function openContact(c:ContactoRespaldo,channel:CanalContacto){
    if(!listReady)return;
    const phone=telefonoContactoRespaldo(c.phone_raw,list!.business_country);
    if(phone.status!=="valid"){setNotice({key:phone.status==="missing"?"missingPhone":"reviewNote",error:true});return;}
    const seq=begin();if(seq===null)return;
    setModal({kind:"contact",contact:c,channel,prepared:null,message:""});
    try{
      const value=await prepararContactoRespaldo(client,identity,{customerId:c.customer_id,channel,locale:lang});
      if(still(seq))applyPreparation(c,value);
    }catch(e){if(still(seq)){setModal(null);fail(e);}}
    finally{end(seq);}
  }
  async function anotherVariant(){
    if(modal?.kind!=="contact"||modal.prepared?.channel!=="whatsapp")return;
    const current=modal,prepared=modal.prepared;
    const seq=begin();if(seq===null)return;
    try{
      const value=await prepararContactoRespaldo(client,identity,{customerId:current.contact.customer_id,
        channel:"whatsapp",locale:prepared.locale,previousAssignmentId:prepared.assignment_id});
      if(still(seq))applyPreparation(current.contact,value);
    }catch(e){if(still(seq))fail(e,true);}
    finally{end(seq);}
  }
  async function confirmContact(){
    if(modal?.kind!=="contact"||!modal.prepared)return;
    const current=modal,prepared=modal.prepared;
    if(prepared.channel==="whatsapp"&&!validMessage(current.message))return;
    const seq=begin();if(seq===null)return;
    // Abrir una ventana vacia a partir de la pulsacion (evita bloqueo en
    // navegadores). No navegar a WhatsApp hasta revalidar el permiso.
    if(prepared.channel==="whatsapp"){
      try{popupRef.current=window.open("about:blank","_blank");if(popupRef.current)popupRef.current.opener=null;}catch{popupRef.current=null;}
    }
    try{
      const fresh=await prepararContactoRespaldo(client,identity,{customerId:current.contact.customer_id,
        channel:prepared.channel,locale:prepared.channel==="whatsapp"?prepared.locale:lang});
      if(!still(seq)){closePopup();return;}
      if(!fresh.ok){closePopup();applyPreparation(current.contact,fresh);return;}
      if(fresh.channel!==prepared.channel||fresh.phone_international!==prepared.phone_international||
        (fresh.channel==="whatsapp"&&prepared.channel==="whatsapp"&&
          (fresh.assignment_id!==prepared.assignment_id||fresh.message!==prepared.message))){
        closePopup();applyPreparation(current.contact,fresh);setModalError("changed");return;
      }
      await comprobarSesionRespaldo(client,identity);
      if(!still(seq)){closePopup();return;}
      if(fresh.channel==="whatsapp"){
        const url=enlaceWhatsAppRespaldo(fresh,current.message);
        const popup=popupRef.current;popupRef.current=null;
        if(popup&&!popup.closed){try{popup.location.replace(url);}catch{try{popup.close();}catch{}window.location.assign(url);}}
        else window.location.assign(url);
      }else window.location.assign(enlaceLlamadaRespaldo(fresh));
      setModal(null);setNotice({key:"opened"});
    }catch(e){closePopup();if(still(seq))fail(e,true);}
    finally{end(seq);}
  }
  async function savePermission(){
    if(modal?.kind!=="permission"||!modal.confirmed||!modal.source)return;
    const current=modal;
    const seq=begin();if(seq===null)return;
    try{
      const value=await registrarPermisoRespaldo(client,identity,{customerId:current.contact.customer_id,
        channel:current.channel,requestId:current.requestId,authorized:current.authorized,
        source:current.source as FuentePermiso,evidenceNote:current.note});
      if(!still(seq))return;
      const updated:ContactoRespaldo={...current.contact,...(current.channel==="call"?
        {call_authorized:value.authorized,call_permission_event_id:value.permission_event_id}:
        {whatsapp_authorized:value.authorized,whatsapp_permission_event_id:value.permission_event_id})};
      setReload(n=>n+1);
      if(current.resume&&value.authorized){
        const next=await prepararContactoRespaldo(client,identity,{customerId:updated.customer_id,channel:current.channel,locale:langRef.current});
        if(still(seq))applyPreparation(updated,next);
      }else{
        setModal({kind:"permissions",contact:updated});setNotice({key:"permissionSaved"});
      }
    }catch(e){if(still(seq))fail(e,true);}
    finally{end(seq);}
  }
  async function copyNumber(c:ContactoRespaldo){
    if(!listReady||busy)return;
    try{await copiarTelefonoRespaldo(telefonoContactoRespaldo(c.phone_raw,list!.business_country));if(alive.current&&!blocked.current)setNotice({key:"copied"});}
    catch(e){if(alive.current&&!blocked.current)fail(e);}
  }
  function openExport(format:FormatoRespaldo){
    if(!premium||!listReady||busy){setTab("backups");return;}
    try{setModalError(null);setModal({kind:"export",format,requestId:nuevaSolicitudRespaldo()});}
    catch(e){fail(e);}
  }
  async function generateFile(request:{modo:"individual";contact:ContactoRespaldo}|{modo:"masivo";format:FormatoRespaldo;requestId:string}){
    if(!listReady||(request.modo==="masivo"&&!premium))return;
    const seq=begin();if(seq===null)return;
    const abort=new AbortController();abortRef.current=abort;
    if(request.modo==="individual")setModal({kind:"saving",contact:request.contact});
    try{
      const file=await generarArchivoRespaldo(client,identity,request.modo==="individual"?
        {modo:"individual",formato:"vcf",clienteId:request.contact.customer_id,idioma:lang,signal:abort.signal}:
        {modo:"masivo",formato:request.format,solicitudId:request.requestId,idioma:lang,signal:abort.signal});
      if(!still(seq))return;
      let requested=false;
      try{solicitarDescargaRespaldo(file);requested=true;}catch{}
      setModal({kind:"file",file,requested,...(request.modo==="individual"?{name:nameOf(request.contact,t)}:{})});
      if(request.modo==="masivo"){setHistPage(1);setHistReload(n=>n+1);}
    }catch(e){
      if(still(seq)){
        if(request.modo==="individual"){setModal(null);fail(e);}
        else{fail(e,true);if(errorKey(e)==="changed")setModal({kind:"export",format:request.format,requestId:nuevaSolicitudRespaldo()});}
      }
    }finally{end(seq);}
  }
  async function downloadAgain(){
    if(modal?.kind!=="file")return;
    const current=modal,seq=begin();if(seq===null)return;
    try{await comprobarSesionRespaldo(client,identity);if(still(seq)){solicitarDescargaRespaldo(current.file);setModal({...current,requested:true});}}
    catch(e){if(still(seq))fail(e,true);}finally{end(seq);}
  }
  function canShareFile(file:ArchivoRespaldo){
    try{return typeof navigator!=="undefined"&&typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&
      navigator.canShare({files:[new File([file.blob],file.nombre,{type:file.blob.type})]});}
    catch{return false;}
  }
  async function shareFile(){
    if(modal?.kind!=="file"||lock.current||blocked.current||!canShareFile(modal.file))return;
    // Share se inicia directamente en la pulsacion. El archivo ya fue
    // autorizado y verificado al obtenerlo; no enviar a ningun destino sin
    // seleccion del usuario en el dialogo nativo.
    const current=modal,seq=begin();if(seq===null)return;
    try{await navigator.share({files:[new File([current.file.blob],current.file.nombre,{type:current.file.blob.type})]});}
    catch(e){if(still(seq)&&!(e instanceof DOMException&&e.name==="AbortError"))fail(e,true);}
    finally{end(seq);}
  }
  const planLabel=activePlan?t(activePlan):null;
  const modalTitle=modal?.kind==="contact"?(modal.channel==="call"?t("call"):t("whatsapp")):
    modal?.kind==="permission"?t(modal.authorized?"permissionTitle":"revokeTitle"):
    modal?.kind==="permissions"?t("permissions"):modal?.kind==="export"?t("bulkTitle"):
    modal?.kind==="saving"?t("saveContact"):t("fileReady");

  return <section className="fp-rc" lang={lang.toLowerCase()} aria-labelledby="fp-rc-title">
    <div className="fp-rc-header">
      <div className="fp-rc-titleblock"><h1 id="fp-rc-title"><Users size={27} aria-hidden="true"/>{t("title")}</h1>
        <p>{t("subtitle")}</p></div>
      <div className="fp-rc-group fp-rc-head-actions">
        {planLabel&&<span className="fp-rc-tag">{planLabel}</span>}
        <button type="button" className="fp-rc-btn" disabled={busy||sessionInvalid||listLoading} onClick={refresh}><RefreshCw size={16}/>{t("refresh")}</button>
        <button type="button" className="fp-rc-btn fp-rc-primary" disabled={busy||!listReady} onClick={()=>openExport("xlsx")}>
          {premium?<FileSpreadsheet size={17}/>:<LockKeyhole size={17}/>} {t("excel")}</button>
        <button type="button" className="fp-rc-btn fp-rc-teal" disabled={busy||!listReady} onClick={()=>openExport("vcf")}>
          {premium?<Smartphone size={17}/>:<LockKeyhole size={17}/>} {t("vcf")}</button>
      </div>
    </div>
    {sessionInvalid?<NoticeBox error>{t("session")} <a href="/login" className="fp-rc-link">{t("login")}</a></NoticeBox>:<>
      <div className="fp-rc-kpis">
        {([{label:"total",value:list?.summary.total_contacts,Icon:Users},
          {label:"withPhone",value:list?.summary.with_phone,Icon:Phone},
          {label:"withEmail",value:list?.summary.with_email,Icon:Mail}] as const).map(({label,value,Icon})=>
            <div className="fp-rc-kpi" key={label}><span className="fp-rc-kpi-icon"><Icon size={21}/></span><span>{t(label)}</span>
              <strong>{num(value)}</strong></div>)}
      </div>
      <div className="fp-rc-sync">
        <RefreshCw size={19}/><div><b>{t("synced")}</b><small>{t("syncNote")}</small></div>
        {listLoading&&<Loader2 size={17} className="fp-rc-spin" aria-label={t("loading")}/>}
      </div>
      {premium&&hist?.reminder_due&&<div className="fp-rc-reminder-banner">
        <Bell size={20}/><div><strong>{t("due")}</strong><small>{t("reminderInternal")}</small></div>
        <button type="button" className="fp-rc-btn fp-rc-primary" onClick={()=>openExport("xlsx")} disabled={!listReady||busy}><FileSpreadsheet size={16}/>{t("excel")}</button>
      </div>}
      <nav aria-label={t("title")} className="fp-rc-tabs">
        {([{key:"contacts",label:"total",Icon:Users},{key:"messages",label:"messages",Icon:Settings},
          {key:"backups",label:"backups",Icon:History}] as const).map(({key,label,Icon})=>
          <button key={key} type="button" className="fp-rc-btn" aria-pressed={tab===key} disabled={busy}
            onClick={()=>selectTab(key)}><Icon size={17}/>{t(label)}{key==="backups"&&list&&!premium&&<LockKeyhole size={14}/>}</button>)}
      </nav>
      {listError?<div className="fp-rc-card fp-rc-block"><NoticeBox error>{t(listError)}</NoticeBox>
        <button type="button" className="fp-rc-btn" onClick={refresh} disabled={busy||listLoading}><RefreshCw size={16}/>{t("retry")}</button></div>
        : tab==="contacts"?<section className="fp-rc-card" aria-label={t("base")}>
          <div className="fp-rc-card-head"><h2>{t("base")}</h2><small>{num(list?.total_filtered)} {t("total").toLowerCase()} · {t("perPage")}</small></div>
          <form className="fp-rc-search" onSubmit={applySearch}>
            <label className="fp-rc-searchbox"><Search size={17}/><input type="search" value={search} maxLength={150}
              onChange={e=>setSearch(e.target.value)} placeholder={t("search")} aria-label={t("search")} disabled={busy}/></label>
            <button type="submit" className="fp-rc-btn fp-rc-primary" disabled={busy}><Search size={15}/>{t("find")}</button>
            <button type="button" className="fp-rc-btn" onClick={resetSearch} disabled={busy}>{t("clear")}</button>
          </form>
          <div role="table" aria-label={t("base")} className="fp-rc-table">
            <div role="row" className="fp-rc-listhead"><div role="columnheader">{t("customer")}</div><div role="columnheader">{t("phone")}</div>
              <div role="columnheader">{t("email")}</div><div role="columnheader" className="fp-rc-align-end">{t("actions")}</div></div>
            {listLoading?<div className="fp-rc-empty" role="status"><Loader2 className="fp-rc-spin" size={20}/>{t("loading")}</div>:
              !list?.items.length?<div className="fp-rc-empty">{t("noRecords")}</div>:
              list.items.map(c=>{
                const name=nameOf(c,t),phone=telefonoContactoRespaldo(c.phone_raw,list.business_country);
                return <div role="row" className="fp-rc-record" key={c.customer_id}>
                  <div role="cell" className="fp-rc-person"><span className="fp-rc-avatar" aria-hidden="true">{initials(name)}</span>
                    <div><strong>{name}</strong><div className="fp-rc-permission-labels">
                      <span title={t("call")+": "+t(c.call_authorized?"authorized":"notAuthorized")} className={c.call_authorized?"fp-rc-good":"fp-rc-muted"}><Phone size={12}/>{t(c.call_authorized?"authorized":"notAuthorized")}</span>
                      <span title={t("whatsapp")+": "+t(c.whatsapp_authorized?"authorized":"notAuthorized")} className={c.whatsapp_authorized?"fp-rc-good":"fp-rc-muted"}><MessageCircle size={12}/>{t(c.whatsapp_authorized?"authorized":"notAuthorized")}</span>
                    </div></div></div>
                  <div role="cell" className="fp-rc-phone">
                    <span className={phone.status==="valid"?"":"fp-rc-muted"}>{phone.international??c.phone_raw??t("missingPhone")}</span>
                    {phone.status==="review"&&<a href="/panel/clientes" className="fp-rc-warn-text" title={t("reviewNote")}><AlertCircle size={13}/>{t("reviewPhone")}</a>}
                  </div>
                  <div role="cell" className={"fp-rc-email"+(!c.email?" fp-rc-muted":"")}>{c.email||t("missingEmail")}</div>
                  <div role="cell" className="fp-rc-row-actions">
                    <button type="button" className="fp-rc-btn" disabled={busy||phone.status!=="valid"} onClick={()=>void openContact(c,"call")}><Phone size={15}/>{t("call")}</button>
                    <button type="button" className="fp-rc-btn fp-rc-teal" disabled={busy||phone.status!=="valid"} onClick={()=>void openContact(c,"whatsapp")}><MessageCircle size={15}/>{t("whatsapp")}</button>
                    <button type="button" className="fp-rc-btn" disabled={busy||phone.status!=="valid"} onClick={()=>void generateFile({modo:"individual",contact:c})} title={t("saveContact")}><UserPlus size={15}/>{t("saveShort")}</button>
                    <button type="button" className="fp-rc-btn fp-rc-icon" disabled={busy||phone.status!=="valid"} title={t("copy")} aria-label={t("copy")} onClick={()=>void copyNumber(c)}><Copy size={15}/></button>
                    <button type="button" className="fp-rc-btn fp-rc-icon" disabled={busy} title={t("permissions")} aria-label={t("permissions")} onClick={()=>{setModalError(null);setModal({kind:"permissions",contact:c});}}><ShieldCheck size={16}/></button>
                  </div>
                </div>;
              })}
          </div>
          {list&&<Pager page={list.page} pages={list.total_pages} total={list.total_filtered} disabled={busy||listLoading} t={t} onPage={page=>setFilters(old=>({...old,page}))}/>}
          <div className="fp-rc-footnote"><ShieldCheck size={16}/>{t("notice")}</div>
        </section>
        :tab==="messages"?<section className="fp-rc-card fp-rc-block" aria-label={t("messages")}>
          <div className="fp-rc-spread"><h2>{t("messages")}</h2>{cfg&&<span className="fp-rc-tag">{cfg.capabilities.templates} {t("modelsAllowed")}</span>}</div>
          <p className="fp-rc-muted">{t("templateNote")}</p>
          <div className="fp-rc-variables"><span className="fp-rc-muted">{t("variables")}</span> <code>{"{nombre}"}</code> <code>{"{negocio}"}</code>{dirty&&<span className="fp-rc-warn-text">{t("draft")}</span>}</div>
          {cfgLoading||!activePlan?<div className="fp-rc-empty"><Loader2 size={19} className="fp-rc-spin"/>{t("loading")}</div>:
            cfgError?<><NoticeBox error>{t(cfgError)}</NoticeBox><button type="button" className="fp-rc-btn" onClick={()=>setCfgReload(n=>n+1)}><RefreshCw size={16}/>{t("retry")}</button></>:
            cfg&&cfg.locale===lang?<>
              {stale&&<NoticeBox error>{t("stale")}</NoticeBox>}
              <div className="fp-rc-template-list">{draft.map((value,i)=><label key={i} className="fp-rc-template">
                <span className="fp-rc-spread"><strong>{t("model")} {i+1}</strong><small>{Array.from(value).length} / 1000</small></span>
                <textarea rows={3} maxLength={2000} value={value} disabled={busy||stale} onChange={e=>editDraft(i,e.target.value)}/></label>)}</div>
              {!validModels&&!stale&&<NoticeBox error>{t("invalidModels")}</NoticeBox>}
              <div className="fp-rc-tools">
                <div className="fp-rc-group"><button type="button" className="fp-rc-btn" disabled={busy} onClick={()=>loadModels(true)}><RotateCcw size={16}/>{t("restore")}</button>
                  {(dirty||stale)&&<button type="button" className="fp-rc-btn" disabled={busy} onClick={()=>loadModels(false)}>{t("discard")}</button>}</div>
                <button type="button" className="fp-rc-btn fp-rc-primary" disabled={busy||stale||!dirty||!validModels} onClick={()=>void saveModels()}>
                  {busy?<Loader2 size={17} className="fp-rc-spin"/>:<Save size={17}/>} {t("saveMessages")}</button>
              </div>
            </>:null}
        </section>:<section className="fp-rc-card fp-rc-block" aria-label={t("history")}>
          <div className="fp-rc-spread"><h2>{t("history")}</h2><span className="fp-rc-tag">{t("premium")}</span></div>
          {!list?<div className="fp-rc-empty"><Loader2 size={19} className="fp-rc-spin"/>{t("loading")}</div>:
            !premium?<div className="fp-rc-locked"><LockKeyhole size={26}/><div><strong>{t("premium")}</strong><p>{t("premiumNote")}</p></div></div>:
            <>
              <p className="fp-rc-muted">{t("historyNote")}</p>
              {histError?<><NoticeBox error>{t(histError)}</NoticeBox><button type="button" className="fp-rc-btn" onClick={()=>setHistReload(n=>n+1)}><RefreshCw size={16}/>{t("retry")}</button></>:
                histLoading&&!hist?<div className="fp-rc-empty"><Loader2 className="fp-rc-spin" size={19}/>{t("loading")}</div>:
                hist?<>
                  <div className="fp-rc-sync fp-rc-reminder-control"><Bell size={20}/><div>
                    <label><input type="checkbox" checked={hist.reminder_enabled} disabled={busy||histLoading}
                      onChange={e=>void changeReminder(e.target.checked)}/><strong>{t("reminder")}</strong></label>
                    <small>{t("reminderInternal")}</small>
                    {hist.reminder_enabled&&hist.next_reminder_at&&<small>{t("nextReminder")}: {date(hist.next_reminder_at)}</small>}
                  </div></div>
                  {histLoading?<div className="fp-rc-empty"><Loader2 className="fp-rc-spin" size={19}/>{t("loading")}</div>:
                    hist.items.length===0?<div className="fp-rc-empty">{t("noHistory")}</div>:
                      <div className="fp-rc-history">
                        {hist.items.map(e=><article className="fp-rc-history-row" key={e.export_id}>
                          <div className="fp-rc-history-icon">{e.format==="xlsx"?<FileSpreadsheet size={23}/>:<Smartphone size={23}/>}</div>
                          <div className="fp-rc-history-main"><strong>{t("generated")} · {e.format.toUpperCase()}</strong><small>{date(e.generated_at)} · {num(e.contact_count)} {t("total").toLowerCase()}</small>
                            <div className="fp-rc-history-counts"><span className="fp-rc-good">{t("valid")}: {num(e.phone_valid_count)}</span><span className={e.phone_review_count?"fp-rc-warn-text":"fp-rc-muted"}>{t("review")}: {num(e.phone_review_count)}</span><span className="fp-rc-muted">{t("missing")}: {num(e.phone_missing_count)}</span></div></div>
                          <span className="fp-rc-muted fp-rc-file-size">{new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(e.file_bytes/1024)} KB</span>
                        </article>)}</div>}
                  <Pager page={hist.page} pages={hist.total_pages} total={hist.total} disabled={busy||histLoading} t={t} onPage={setHistPage}/>
                </>:null}
              <div className="fp-rc-tools"><button type="button" className="fp-rc-btn fp-rc-primary" disabled={busy||!listReady} onClick={()=>openExport("xlsx")}><FileSpreadsheet size={17}/>{t("excel")}</button>
                <button type="button" className="fp-rc-btn fp-rc-teal" disabled={busy||!listReady} onClick={()=>openExport("vcf")}><Smartphone size={17}/>{t("vcf")}</button></div>
            </>}
        </section>}
      {notice&&<NoticeBox error={notice.error}>{t(notice.key)} <button type="button" className="fp-rc-dismiss" aria-label={t("close")} onClick={()=>setNotice(null)}><X size={14}/></button></NoticeBox>}
    </>}
    {modal&&!sessionInvalid&&<DialogShell title={modalTitle} busy={busy} t={t} onClose={closeModal}>
      {modal.kind==="saving"?<div className="fp-rc-empty"><Loader2 size={21} className="fp-rc-spin"/>{t("processing")}</div>:
       modal.kind==="contact"?<>
        <div className="fp-rc-dialog-customer"><span className="fp-rc-avatar">{initials(nameOf(modal.contact,t))}</span><div><strong>{nameOf(modal.contact,t)}</strong>
          {modal.prepared&&<small>{modal.prepared.phone_international}</small>}</div></div>
        {!modal.prepared?<div className="fp-rc-empty"><Loader2 size={20} className="fp-rc-spin"/>{t("processing")}</div>:
          modal.prepared.channel==="call"?<>
            <NoticeBox>{t("callConfirm")}</NoticeBox>
            <div className="fp-rc-dialog-actions"><button type="button" className="fp-rc-btn" disabled={busy} onClick={closeModal}>{t("cancel")}</button>
              <button type="button" className="fp-rc-btn fp-rc-primary" disabled={busy} onClick={()=>void confirmContact()}><Phone size={17}/>{t("openCall")}</button></div>
          </>:<>
            <span className="fp-rc-tag">{t("assigned")}: {modal.prepared.template_number} / {modal.prepared.template_limit}</span>
            <label className="fp-rc-dialog-label">{t("messageEdit")}<textarea rows={6} maxLength={4000} value={modal.message}
              disabled={busy} onChange={e=>setModal({...modal,message:e.target.value})}/><small className="fp-rc-muted">{Array.from(modal.message).length} / 2000</small></label>
            <NoticeBox>{t("waNote")}</NoticeBox>
            <div className="fp-rc-dialog-actions"><button type="button" className="fp-rc-btn" disabled={busy} onClick={()=>void anotherVariant()}><RotateCcw size={16}/>{t("another")}</button>
              <button type="button" className="fp-rc-btn fp-rc-primary" disabled={busy||!validMessage(modal.message)} onClick={()=>void confirmContact()}><MessageCircle size={17}/>{t("openWa")}</button></div>
          </>}
       </>:modal.kind==="permissions"?<>
         <strong>{nameOf(modal.contact,t)}</strong><NoticeBox>{t("permissionsNote")}</NoticeBox>
         {(["call","whatsapp"] as const).map(channel=>{
           const yes=channel==="call"?modal.contact.call_authorized:modal.contact.whatsapp_authorized;
           return <div className="fp-rc-permission-row" key={channel}><div><strong>{t(channel)}</strong><small className={yes?"fp-rc-good":"fp-rc-muted"}>{t(yes?"authorized":"notAuthorized")}</small></div>
             <button type="button" className={"fp-rc-btn"+(yes?"":" fp-rc-teal")} disabled={busy}
               onClick={()=>{setModalError(null);try{permissionModal(modal.contact,channel,!yes,false);}catch(e){fail(e,true);}}}>{t(yes?"revoke":"grant")}</button></div>;
         })}
       </>:modal.kind==="permission"?<>
         <div className="fp-rc-spread"><strong>{nameOf(modal.contact,t)}</strong><span className="fp-rc-tag">{t(modal.channel)}</span></div>
         <NoticeBox>{t("permissionsNote")}</NoticeBox>
         <label className="fp-rc-dialog-label">{t("source")}<select value={modal.source} disabled={busy}
           onChange={e=>setModal({...modal,source:e.target.value as FuentePermiso|""})}>
           <option value="">{t("selectSource")}</option>{FUENTES_PERMISO.map(s=><option key={s} value={s}>{t(sourceKey[s])}</option>)}</select></label>
         <label className="fp-rc-dialog-label">{t("evidence")}<textarea value={modal.note} rows={2} maxLength={250}
           disabled={busy} onChange={e=>setModal({...modal,note:e.target.value})}/></label>
         <label className="fp-rc-confirm-check"><input type="checkbox" checked={modal.confirmed} disabled={busy}
           onChange={e=>setModal({...modal,confirmed:e.target.checked})}/><span>{t(modal.authorized?"confirmGrant":"confirmRevoke")}</span></label>
         <div className="fp-rc-dialog-actions"><button type="button" className="fp-rc-btn" disabled={busy}
           onClick={()=>modal.resume?closeModal():setModal({kind:"permissions",contact:modal.contact})}>{t("back")}</button>
           <button type="button" className="fp-rc-btn fp-rc-primary" disabled={busy||!modal.source||!modal.confirmed} onClick={()=>void savePermission()}>
             <ShieldCheck size={16}/>{t(modal.resume?"continue":modal.authorized?"grant":"revoke")}</button></div>
       </>:modal.kind==="export"?<>
         <div className="fp-rc-export-summary"><div className="fp-rc-kpi-icon">{modal.format==="xlsx"?<FileSpreadsheet size={23}/>:<Smartphone size={23}/>}</div>
           <div><strong>{num(list?.summary.total_contacts)} {t("total").toLowerCase()} · {modal.format.toUpperCase()}</strong><p>{t("bulkNote")}</p></div></div>
         <NoticeBox>{t(modal.format==="xlsx"?"xlsxNote":"vcfNote")}</NoticeBox>
         <p className="fp-rc-muted">{t("privateNote")}</p>
         <div className="fp-rc-dialog-actions"><button type="button" className="fp-rc-btn" disabled={busy} onClick={closeModal}>{t("cancel")}</button>
           <button type="button" className="fp-rc-btn fp-rc-primary" disabled={busy||!listReady||!premium}
             onClick={()=>void generateFile({modo:"masivo",format:modal.format,requestId:modal.requestId})}>
             {busy?<Loader2 size={16} className="fp-rc-spin"/>:<Download size={16}/>} {t("generate")}</button></div>
       </>:modal.kind==="file"?<>
         <div className="fp-rc-export-summary"><div className="fp-rc-kpi-icon">{modal.file.formato==="xlsx"?<FileSpreadsheet size={23}/>:<Smartphone size={23}/>}</div>
           <div><strong>{modal.name?modal.name+" - "+t("customer")+" "+(list?.business_name??""):modal.file.nombre}</strong>
             <p>{modal.file.contactos} {t("total").toLowerCase()} · {modal.file.formato.toUpperCase()}</p></div></div>
         {modal.file.modo==="masivo"&&<div className="fp-rc-file-counts">{([{key:"valid",n:modal.file.validos},{key:"review",n:modal.file.revisar},{key:"missing",n:modal.file.sinTelefono}] as const).map(x=>
           <div key={x.key}><small>{t(x.key)}</small><strong>{num(x.n)}</strong></div>)}</div>}
         {modal.file.revisar>0&&<NoticeBox>{t("reviewExport")}</NoticeBox>}
         {modal.requested&&<NoticeBox>{t("requested")}</NoticeBox>}
         {modal.file.formato==="vcf"&&<NoticeBox>{t("importNote")}</NoticeBox>}
         <p className="fp-rc-muted">{t("privateNote")}</p>
         <div className="fp-rc-dialog-actions">
           {canShareFile(modal.file)&&<button type="button" className="fp-rc-btn" disabled={busy} onClick={()=>void shareFile()}><Share2 size={16}/>{t("share")}</button>}
           <button type="button" className="fp-rc-btn fp-rc-primary" disabled={busy} onClick={()=>void downloadAgain()}><Download size={16}/>{t("downloadAgain")}</button></div>
       </>:null}
      {modalError&&<NoticeBox error>{t(modalError)}</NoticeBox>}
      {busy&&<small className="fp-rc-busy" role="status"><Loader2 className="fp-rc-spin" size={15}/>{t("processing")}</small>}
    </DialogShell>}
    <style>{CSS}</style>
  </section>;
}

const CSS=`
.fp-rc{--rc-blue:#2563eb;--rc-accent:#14b8a6;--rc-teal:color-mix(in srgb,var(--fp-text,#111827) 18%,#0f9f93);--rc-soft:color-mix(in srgb,var(--rc-accent) 9%,var(--fp-surface,#fff));width:100%;max-width:1450px;min-width:0;box-sizing:border-box;margin:0 auto;padding:20px 16px 40px;display:flex;flex-direction:column;gap:13px;color:var(--fp-text,#111827);font-size:14px;line-height:1.42;container-type:inline-size;container-name:fp-respaldo}
.fp-rc *{box-sizing:border-box;min-width:0}
.fp-rc svg{flex-shrink:0}
.fp-rc h1,.fp-rc h2,.fp-rc p{margin:0}
.fp-rc h1{font-size:26px;line-height:1.25;font-weight:750;display:flex;gap:9px;align-items:center;overflow-wrap:anywhere}
.fp-rc h1 svg{color:var(--rc-accent)}
.fp-rc h2{font-size:16px;font-weight:750;line-height:1.35;overflow-wrap:anywhere}
.fp-rc p,.fp-rc small{overflow-wrap:anywhere}
.fp-rc small,.fp-rc-muted{color:var(--fp-muted,#475569);font-size:12px}
.fp-rc p.fp-rc-muted{font-size:13px}
.fp-rc-header{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.fp-rc-titleblock{flex:1 1 260px}
.fp-rc-titleblock p{margin-top:5px;color:var(--fp-muted,#475569)}
.fp-rc-group,.fp-rc-tools,.fp-rc-spread,.fp-rc-dialog-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fp-rc-spread,.fp-rc-tools{justify-content:space-between}
.fp-rc-btn{font:inherit;line-height:1.25;font-weight:650;min-height:38px;padding:8px 11px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:8px;border:1px solid var(--fp-border,#cbd5e1);background:var(--fp-surface,#fff);color:var(--fp-text,#111827);cursor:pointer;text-align:center;overflow-wrap:anywhere;max-width:100%;white-space:normal;transition:background .12s ease,border-color .12s ease}
.fp-rc-btn:hover:not(:disabled){background:var(--fp-surface-alt,#f1f5f9);border-color:var(--rc-blue)}
.fp-rc-btn:disabled{opacity:.52;cursor:not-allowed}
.fp-rc-btn:focus-visible,.fp-rc input:focus-visible,.fp-rc textarea:focus-visible,.fp-rc select:focus-visible{outline:2px solid #60a5fa;outline-offset:2px}
.fp-rc-primary,.fp-rc-primary:hover:not(:disabled){background:var(--rc-blue);color:white;border-color:var(--rc-blue)}
.fp-rc-primary:hover:not(:disabled){background:#1d4ed8}
.fp-rc-teal{color:var(--rc-teal);border-color:color-mix(in srgb,var(--rc-accent),var(--fp-border,#cbd5e1) 40%)}
.fp-rc-icon{padding:6px;width:36px;min-height:36px;flex:none}
.fp-rc-tag{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:5px 9px;border-radius:7px;background:var(--rc-soft);color:var(--rc-teal);font-weight:650;font-size:12px;overflow-wrap:anywhere}
.fp-rc-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
.fp-rc-kpi{border:1px solid var(--fp-border,#cbd5e1);border-radius:11px;background:var(--fp-surface,#fff);padding:13px;display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-height:110px}
.fp-rc-kpi-icon,.fp-rc-history-icon{width:39px;height:39px;border-radius:10px;background:var(--rc-soft);color:var(--rc-teal);display:grid;place-items:center;flex:0 0 auto}
.fp-rc-kpi>span:nth-child(2){font-size:13px;color:var(--fp-muted,#475569);overflow-wrap:anywhere}
.fp-rc-kpi strong{font-size:27px;line-height:1.1;font-variant-numeric:tabular-nums;font-weight:750}
.fp-rc-sync,.fp-rc-reminder-banner,.fp-rc-notice{border:1px solid color-mix(in srgb,var(--rc-accent) 38%,var(--fp-border,#cbd5e1));background:var(--rc-soft);color:var(--rc-teal);border-radius:9px;padding:10px 12px;display:flex;align-items:center;gap:10px;overflow-wrap:anywhere}
.fp-rc-sync>div,.fp-rc-reminder-banner>div{flex:1}
.fp-rc-sync small,.fp-rc-reminder-banner small{display:block;margin-top:2px}
.fp-rc-reminder-banner{background:color-mix(in srgb,#f5b942 10%,var(--fp-surface,#fff));color:var(--fp-text,#111827);border-color:color-mix(in srgb,#f5b942 55%,var(--fp-border,#cbd5e1));flex-wrap:wrap}
.fp-rc-reminder-banner>svg{color:#c28a11}
.fp-rc-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;border-bottom:1px solid var(--fp-border,#cbd5e1);padding-bottom:10px}
.fp-rc-tabs button{display:flex;min-height:40px}
.fp-rc-tabs button[aria-pressed=true]{background:var(--rc-blue);color:#fff;border-color:var(--rc-blue)}
.fp-rc-card{background:var(--fp-surface,#fff);border:1px solid var(--fp-border,#cbd5e1);border-radius:11px;overflow:hidden;min-width:0}
.fp-rc-block{display:flex;flex-direction:column;gap:13px;padding:15px}
.fp-rc-card-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:14px}
.fp-rc-search{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:0 14px 13px}
.fp-rc-searchbox{display:flex;align-items:center;gap:7px;flex:1 1 210px;border:1px solid var(--fp-border,#cbd5e1);border-radius:8px;background:var(--fp-field,#fff);padding:0 10px;color:var(--fp-muted,#475569);min-height:40px}
.fp-rc-search input{background:transparent;border:none;width:100%;padding:9px 0;color:var(--fp-text,#111827);font:inherit;min-width:0;outline:none}
.fp-rc input::placeholder,.fp-rc textarea::placeholder{color:var(--fp-muted,#475569)}
.fp-rc-searchbox:focus-within{outline:2px solid #60a5fa;outline-offset:1px}
.fp-rc-table{width:100%;min-width:0}
.fp-rc-listhead,.fp-rc-record{display:grid;grid-template-columns:minmax(130px,1.3fr) minmax(115px,1fr) minmax(110px,1fr) auto;align-items:center;gap:11px;border-top:1px solid var(--fp-border,#cbd5e1);padding:10px 14px;min-width:0}
.fp-rc-listhead{font-size:12px;font-weight:700;color:var(--fp-muted,#475569);background:var(--fp-surface-alt,#f1f5f9);padding-top:8px;padding-bottom:8px}
.fp-rc-align-end{text-align:right}
.fp-rc-person{display:flex;align-items:center;gap:9px;overflow-wrap:anywhere}
.fp-rc-avatar{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--rc-blue) 12%,var(--fp-surface,#fff));color:color-mix(in srgb,var(--rc-blue) 82%,var(--fp-text,#111827));font-size:12px;font-weight:750}
.fp-rc-person strong{font-size:14px}
.fp-rc-permission-labels{display:flex;flex-wrap:wrap;gap:2px 7px;margin-top:3px}
.fp-rc-permission-labels>span{display:flex;align-items:center;gap:3px;font-size:10px;line-height:1.25}
.fp-rc-phone,.fp-rc-email{font-size:12px;overflow-wrap:anywhere;word-break:break-word}
.fp-rc-phone{font-variant-numeric:tabular-nums;display:flex;flex-direction:column;gap:3px}
.fp-rc-warn-text{color:color-mix(in srgb,#d97706 68%,var(--fp-text,#111827));display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:650;overflow-wrap:anywhere}
.fp-rc-good{color:var(--rc-teal)}
.fp-rc-row-actions{display:flex;align-items:center;justify-content:flex-end;gap:5px;flex-wrap:wrap;max-width:100%}
.fp-rc-row-actions .fp-rc-btn{font-size:11px;min-height:33px;padding:6px 7px;gap:4px}
.fp-rc-row-actions .fp-rc-icon{width:31px;padding:5px}
.fp-rc-pager{border-top:1px solid var(--fp-border,#cbd5e1);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:12px 14px}
.fp-rc-page-index{font-size:12px;min-width:16px;text-align:center;font-variant-numeric:tabular-nums;color:var(--fp-muted,#475569)}
.fp-rc-page-controls{gap:5px;max-width:100%}.fp-rc-page-slot{display:inline-flex;align-items:center;gap:3px}.fp-rc-page-button{min-width:32px;min-height:34px;padding:5px 7px;font-size:12px}.fp-rc-page-button[aria-current=page]{opacity:1}
.fp-rc-footnote{display:flex;align-items:flex-start;gap:7px;padding:10px 14px;border-top:1px solid var(--fp-border,#cbd5e1);color:var(--fp-muted,#475569);font-size:12px}
.fp-rc-footnote svg{color:var(--rc-accent)}
.fp-rc-empty{min-height:95px;display:flex;justify-content:center;align-items:center;gap:9px;text-align:center;padding:20px;color:var(--fp-muted,#475569);font-size:13px}
.fp-rc-template-list{display:flex;flex-direction:column}
.fp-rc-template{border-top:1px solid var(--fp-border,#cbd5e1);display:flex;flex-direction:column;gap:7px;padding:12px 0}
.fp-rc textarea,.fp-rc select{font:inherit;color:var(--fp-text,#111827);background:var(--fp-field,#fff);border:1px solid var(--fp-border,#cbd5e1);border-radius:8px;padding:10px;width:100%;max-width:100%;line-height:1.45}
.fp-rc textarea{resize:vertical;min-height:88px;overflow-wrap:anywhere}
.fp-rc-variables{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.fp-rc-variables code{font-size:12px;background:var(--rc-soft);color:var(--rc-teal);padding:4px 6px;border-radius:5px}
.fp-rc-locked{display:flex;align-items:flex-start;gap:13px;padding:15px;border-radius:9px;background:var(--fp-surface-alt,#f1f5f9);border:1px solid var(--fp-border,#cbd5e1)}
.fp-rc-locked>svg{color:#d29a27}
.fp-rc-locked p{margin-top:5px;color:var(--fp-muted,#475569)}
.fp-rc-reminder-control{align-items:flex-start}
.fp-rc-reminder-control label,.fp-rc-confirm-check{display:flex;align-items:flex-start;gap:8px;cursor:pointer}
.fp-rc input[type=checkbox]{width:17px;height:17px;flex:none;accent-color:var(--rc-blue);margin:2px 0 0}
.fp-rc-history-row{display:flex;align-items:center;gap:12px;border-top:1px solid var(--fp-border,#cbd5e1);padding:12px 0}
.fp-rc-history-main{flex:1;overflow-wrap:anywhere}
.fp-rc-history-main small{display:block;margin:3px 0}
.fp-rc-history-counts{display:flex;flex-wrap:wrap;gap:5px 12px;font-size:12px}
.fp-rc-file-size{flex:none}
.fp-rc-block>.fp-rc-pager{padding:11px 0 0}
.fp-rc-notice{align-items:flex-start;line-height:1.45;font-size:13px}
.fp-rc-notice>div{flex:1}
.fp-rc-danger{background:color-mix(in srgb,#dc2626 8%,var(--fp-surface,#fff));border-color:color-mix(in srgb,#dc2626 42%,var(--fp-border,#cbd5e1));color:color-mix(in srgb,#dc2626 55%,var(--fp-text,#111827))}
.fp-rc-dismiss{border:0;background:transparent;color:inherit;padding:2px;vertical-align:middle;cursor:pointer;float:right}
.fp-rc-link{color:var(--rc-blue);font-weight:700}
.fp-rc-dialog{color:var(--fp-text,#111827);background:var(--fp-surface,#fff);border:1px solid var(--fp-border,#cbd5e1);border-radius:13px;padding:19px;margin:auto;width:min(500px,calc(100% - 30px));max-width:100%;max-height:calc(100vh - 36px);max-height:calc(100dvh - 36px);overflow:auto;overscroll-behavior:contain;box-shadow:0 20px 60px #0004;font:inherit}
.fp-rc-dialog[open]{display:flex;flex-direction:column;gap:13px}
.fp-rc-dialog::backdrop{background:rgba(0,0,0,.55)}
.fp-rc-dialoghead{display:flex;justify-content:space-between;align-items:center;gap:10px}
.fp-rc-dialoghead h2{font-size:18px}
.fp-rc-dialog-customer,.fp-rc-export-summary{display:flex;align-items:center;gap:10px;overflow-wrap:anywhere}
.fp-rc-dialog-customer small{display:block;margin-top:3px}
.fp-rc-dialog-label{display:flex;flex-direction:column;font-size:13px;gap:6px;font-weight:600}
.fp-rc-dialog-label textarea{font-weight:400}
.fp-rc-dialog-actions{justify-content:flex-end;margin-top:3px}
.fp-rc-dialog-actions .fp-rc-btn{min-height:40px}
.fp-rc-permission-row{border-top:1px solid var(--fp-border,#cbd5e1);padding-top:11px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.fp-rc-permission-row small{display:block;margin-top:2px}
.fp-rc-file-counts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.fp-rc-file-counts>div{border-radius:8px;border:1px solid var(--fp-border,#cbd5e1);padding:9px;background:var(--fp-surface-alt,#f1f5f9);display:flex;flex-direction:column;gap:4px}
.fp-rc-file-counts strong{font-size:21px}
.fp-rc-busy{display:flex;align-items:center;gap:6px}
.fp-rc-spin{animation:fpRcSpin 1s linear infinite}
@keyframes fpRcSpin{to{transform:rotate(360deg)}}
@container fp-respaldo (max-width:1000px){
  .fp-rc-listhead,.fp-rc-record{grid-template-columns:minmax(120px,1fr) minmax(110px,.9fr) minmax(115px,1fr)}
  .fp-rc-listhead>div:last-child{display:none}
  .fp-rc-row-actions{grid-column:1/-1;justify-content:flex-start;padding-left:43px}
}
@container fp-respaldo (max-width:600px){
  .fp-rc-header{align-items:stretch}
  .fp-rc-head-actions{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
  .fp-rc-head-actions .fp-rc-tag{justify-content:center}
  .fp-rc-tabs{gap:6px}
  .fp-rc-tabs .fp-rc-btn{font-size:12px;flex-wrap:wrap;padding:8px 5px;min-height:48px}
  .fp-rc-kpis{gap:7px}
  .fp-rc-kpi{padding:10px;min-height:106px;gap:6px}
  .fp-rc-kpi-icon{width:34px;height:34px}
  .fp-rc-kpi strong{font-size:22px}
  .fp-rc-kpi>span:nth-child(2){font-size:12px}
  .fp-rc-listhead{display:none}
  .fp-rc-record{grid-template-columns:minmax(0,1fr);gap:5px;padding:12px}
  .fp-rc-phone,.fp-rc-email{padding-left:43px}
  .fp-rc-row-actions{grid-column:auto;padding-left:0;padding-top:6px;display:flex;justify-content:flex-start;gap:5px}
  .fp-rc-row-actions .fp-rc-btn{flex:1 1 auto;min-height:38px;font-size:12px}
  .fp-rc-row-actions .fp-rc-icon{flex:0 0 37px;width:37px}
  .fp-rc-page-controls{gap:4px}.fp-rc-page-button{min-width:28px;padding:5px 6px}.fp-rc-page-controls .fp-rc-icon{width:32px}
  .fp-rc-searchbox{flex-basis:100%}
  .fp-rc-search>button{flex:1}
  .fp-rc-history-row{gap:8px;align-items:flex-start;flex-wrap:wrap}
  .fp-rc-tools>.fp-rc-btn{flex:1 1 auto}
  .fp-rc-block{padding:12px}
}
@media(max-width:680px){.fp-rc{padding:16px 16px 36px;gap:11px}.fp-rc h1{font-size:23px}.fp-rc-btn{min-height:40px}.fp-rc-titleblock p{font-size:13px}.fp-rc-dialog{padding:15px}}
@media(prefers-reduced-motion:reduce){.fp-rc-spin{animation:none}.fp-rc-btn{transition:none}}
`;
