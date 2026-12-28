"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import { useIdiomaPanel } from "../EstructuraPanel";
import BibliotecaImagenes from "./BibliotecaImagenes";
import { comprimirImagenRecompensa } from "./ImagenesRecompensa";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  guardarProgramaAutorizado,
  consultarSolicitudProgramaAutorizada,
  cancelarSolicitudProgramaAutorizada,
  eliminarProgramaAutorizado,
  consultarAmpliacionAutorizada,
  ampliarReclamacionAutorizada,
} from "./AccionesProgramasAutorizadas";

// NEG-38.4.3.4.2.2 — ciclo de programas con permiso efectivo.


const traduccionesPrograma: Record<string, string[]> = {
  "PASO": ["STEP", "ETAPA", "ÉTAPE", "PASSO"],
  "RESUMEN DEL PROGRAMA": ["PROGRAM SUMMARY", "RESUMO DO PROGRAMA", "RÉSUMÉ DU PROGRAMME", "RIEPILOGO DEL PROGRAMMA"],
  "Ej.": ["E.g.", "Ex.", "Ex.", "Es."],
  "Ej. Compradores VIP": ["E.g. VIP shoppers", "Ex. Compradores VIP", "Ex. Acheteurs VIP", "Es. Acquirenti VIP"],
  "Ej. Completa cinco compras elegibles y recibe un descuento.": ["E.g. Complete five eligible purchases and receive a discount.", "Ex. Complete cinco compras elegíveis e receba um desconto.", "Ex. Effectuez cinq achats admissibles et recevez une réduction.", "Es. Completa cinque acquisti idonei e ricevi uno sconto."],
  "Ej. Un descuento del 20 %": ["E.g. A 20% discount", "Ex. Um desconto de 20%", "Ex. Une réduction de 20 %", "Es. Uno sconto del 20%"],
  "Ej. Cortes VIP": ["E.g. VIP haircuts", "Ex. Cortes VIP", "Ex. Coupes VIP", "Es. Tagli VIP"],
  "Ej. Realiza cinco cortes y recibe uno gratis.": ["E.g. Get five haircuts and receive one free.", "Ex. Faça cinco cortes e receba um grátis.", "Ex. Faites cinq coupes et recevez-en une gratuite.", "Es. Fai cinque tagli e ricevi uno gratis."],
  "Ej. Un corte de cabello gratis": ["E.g. A free haircut", "Ex. Um corte de cabelo grátis", "Ex. Une coupe gratuite", "Es. Un taglio gratuito"],
  "Ej. Almuerzos premiados": ["E.g. Lunch rewards", "Ex. Almoços premiados", "Ex. Déjeuners récompensés", "Es. Pranzi premiati"],
  "Ej. Compra diez almuerzos y recibe uno gratis.": ["E.g. Buy ten lunches and receive one free.", "Ex. Compre dez almoços e receba um grátis.", "Ex. Achetez dix déjeuners et recevez-en un gratuit.", "Es. Acquista dieci pranzi e ricevi uno gratis."],
  "Ej. Un almuerzo gratis": ["E.g. A free lunch", "Ex. Um almoço grátis", "Ex. Un déjeuner gratuit", "Es. Un pranzo gratuito"],
  "Ej. Clientes frecuentes": ["E.g. Regular customers", "Ex. Clientes frequentes", "Ex. Clients réguliers", "Es. Clienti abituali"],
  "Ej. Completa ocho visitas y recibe una sesión gratis.": ["E.g. Complete eight visits and receive a free session.", "Ex. Complete oito visitas e receba uma sessão grátis.", "Ex. Effectuez huit visites et recevez une séance gratuite.", "Es. Completa otto visite e ricevi una sessione gratuita."],
  "Ej. Una sesión gratis": ["E.g. A free session", "Ex. Uma sessão grátis", "Ex. Une séance gratuite", "Es. Una sessione gratuita"],
  "Ej. Socios VIP": ["E.g. VIP members", "Ex. Sócios VIP", "Ex. Membres VIP", "Es. Soci VIP"],
  "Ej. Completa seis mensualidades y recibe un mes gratis.": ["E.g. Complete six monthly payments and receive one month free.", "Ex. Complete seis mensalidades e receba um mês grátis.", "Ex. Payez six mensualités et recevez un mois gratuit.", "Es. Completa sei mensilità e ricevi un mese gratis."],
  "Ej. Un mes de gimnasio gratis": ["E.g. A free month at the gym", "Ex. Um mês de academia grátis", "Ex. Un mois de salle de sport gratuit", "Es. Un mese di palestra gratuito"],
  "Ej. Clientes VIP Templo Barber": ["E.g. Templo Barber VIP customers", "Ex. Clientes VIP Templo Barber", "Ex. Clients VIP Templo Barber", "Es. Clienti VIP Templo Barber"],
  "Ej. Compra diez productos y recibe una cuchilla gratis.": ["E.g. Buy ten products and receive a free blade.", "Ex. Compre dez produtos e receba uma lâmina grátis.", "Ex. Achetez dix produits et recevez une lame gratuite.", "Es. Acquista dieci prodotti e ricevi una lama gratuita."],
  "Ej. Una cuchilla gratis": ["E.g. A free blade", "Ex. Uma lâmina grátis", "Ex. Une lame gratuite", "Es. Una lama gratuita"],
  "Consulta programas pendientes de cierre y finalizados. Las recompensas conservan su plazo individual.": ["View programs awaiting closure and completed programs. Rewards retain their individual claim periods.", "Consulte programas pendentes de encerramento e finalizados. As recompensas mantêm seu prazo individual.", "Consultez les programmes en attente de clôture et terminés. Les récompenses conservent leur délai individuel.", "Consulta i programmi in attesa di chiusura e conclusi. I premi mantengono la propria scadenza individuale."],
  "Consulta programas activos, programados y borradores de tu negocio.": ["View your business’s active, scheduled and draft programs.", "Consulte os programas ativos, agendados e rascunhos do seu negócio.", "Consultez les programmes actifs, planifiés et brouillons de votre établissement.", "Consulta i programmi attivi, pianificati e le bozze della tua attività."],
  "Las operaciones se procesan mediante solicitudes identificadas individualmente. No elimines los datos del navegador mientras exista una solicitud pendiente.": ["Operations are processed using individually identified requests. Do not clear browser data while a request is pending.", "As operações são processadas por solicitações identificadas individualmente. Não apague os dados do navegador enquanto houver uma solicitação pendente.", "Les opérations sont traitées par des demandes identifiées individuellement. N’effacez pas les données du navigateur tant qu’une demande est en attente.", "Le operazioni sono elaborate tramite richieste identificate singolarmente. Non cancellare i dati del browser mentre una richiesta è in sospeso."],
  "Prueba otro filtro o consulta más adelante.": ["Try another filter or check again later.", "Tente outro filtro ou consulte mais tarde.", "Essayez un autre filtre ou revenez plus tard.", "Prova un altro filtro o consulta più tardi."],
  "Configura un programa utilizando el formulario superior.": ["Set up a program using the form above.", "Configure um programa usando o formulário acima.", "Configurez un programme à l’aide du formulaire ci-dessus.", "Configura un programma usando il modulo sopra."],
  "Existe una ampliación pendiente de confirmar. Reintenta la misma solicitud para evitar duplicaciones.": ["An extension is awaiting confirmation. Retry the same request to avoid duplicates.", "Há uma prorrogação pendente de confirmação. Repita a mesma solicitação para evitar duplicações.", "Une prolongation attend confirmation. Réessayez la même demande pour éviter les doublons.", "Una proroga è in attesa di conferma. Riprova la stessa richiesta per evitare duplicati."],
  "Al publicar, la versión anterior finalizará definitivamente. Los puntos incompletos no se transferirán. Las recompensas obtenidas conservarán su plazo individual de reclamación.": ["Publishing permanently ends the previous version. Incomplete points will not transfer. Earned rewards retain their individual claim periods.", "Ao publicar, a versão anterior será encerrada definitivamente. Pontos incompletos não serão transferidos. As recompensas obtidas manterão seu prazo individual de resgate.", "La publication clôture définitivement la version précédente. Les points incomplets ne seront pas transférés. Les récompenses obtenues conservent leur délai individuel de réclamation.", "La pubblicazione termina definitivamente la versione precedente. I punti incompleti non saranno trasferiti. I premi ottenuti manterranno il proprio termine di riscatto."],
  "La acumulación está bloqueada. El cierre histórico está pendiente de confirmación por el sistema.": ["Earning is blocked. Historical closure is awaiting system confirmation.", "O acúmulo está bloqueado. O encerramento histórico aguarda confirmação do sistema.", "Le cumul est bloqué. La clôture historique attend la confirmation du système.", "L’accumulo è bloccato. La chiusura storica attende la conferma del sistema."],
  "Ej. 5": ["E.g. 5", "Ex. 5", "Ex. 5", "Es. 5"],
  "Ej. 8": ["E.g. 8", "Ex. 8", "Ex. 8", "Es. 8"],
  "Ej. 10": ["E.g. 10", "Ex. 10", "Ex. 10", "Es. 10"],
  "Ej. 45": ["E.g. 45", "Ex. 45", "Ex. 45", "Es. 45"],

  "Selecciona una imagen JPG, PNG o WebP de hasta 15 MB.": ["Select a JPG, PNG or WebP image up to 15 MB.", "Selecione uma imagem JPG, PNG ou WebP de até 15 MB.", "Sélectionnez une image JPG, PNG ou WebP de 15 Mo maximum.", "Seleziona un’immagine JPG, PNG o WebP fino a 15 MB."],
  "No se pudo preparar la imagen.": ["The image could not be prepared.", "Não foi possível preparar a imagem.", "Impossible de préparer l’image.", "Impossibile preparare l’immagine."],
  "No se pudo comprimir la imagen al tamaño permitido.": ["The image could not be compressed to the allowed size.", "Não foi possível comprimir a imagem até o tamanho permitido.", "Impossible de compresser l’image à la taille autorisée.", "Impossibile comprimere l’immagine alla dimensione consentita."],

  "Guardar cambios o publicar programa existente": ["Save changes or publish existing program", "Salvar alterações ou publicar programa existente", "Enregistrer les modifications ou publier le programme existant", "Salvare le modifiche o pubblicare il programma esistente"],
  "Guardar y publicar programa": ["Save and publish program", "Salvar e publicar programa", "Enregistrer et publier le programme", "Salvare e pubblicare il programma"],
  "Actualizar borrador": ["Update draft", "Atualizar rascunho", "Mettre à jour le brouillon", "Aggiornare la bozza"],
  "Crear borrador": ["Create draft", "Criar rascunho", "Créer un brouillon", "Creare una bozza"],
  "Crear nueva versión": ["Create new version", "Criar nova versão", "Créer une nouvelle version", "Creare una nuova versione"],
  "Finalizar programa": ["End program", "Encerrar programa", "Clôturer le programme", "Terminare il programma"],
  "No se recibió una respuesta válida.": ["No valid response was received.", "Nenhuma resposta válida foi recebida.", "Aucune réponse valide n’a été reçue.", "Non è stata ricevuta una risposta valida."],
  "La respuesta no corresponde a la solicitud.": ["The response does not match the request.", "A resposta não corresponde à solicitação.", "La réponse ne correspond pas à la demande.", "La risposta non corrisponde alla richiesta."],
  "El programa guardado no coincide con la solicitud.": ["The saved program does not match the request.", "O programa salvo não corresponde à solicitação.", "Le programme enregistré ne correspond pas à la demande.", "Il programma salvato non corrisponde alla richiesta."],
  "La imagen guardada no coincide con la solicitud.": ["The saved image does not match the request.", "A imagem salva não corresponde à solicitação.", "L’image enregistrée ne correspond pas à la demande.", "L’immagine salvata non corrisponde alla richiesta."],
  "No se pudo confirmar la publicación.": ["Could not confirm publication.", "Não foi possível confirmar a publicação.", "Impossible de confirmer la publication.", "Impossibile confermare la pubblicazione."],
  "No se pudo confirmar la nueva versión.": ["Could not confirm the new version.", "Não foi possível confirmar a nova versão.", "Impossible de confirmer la nouvelle version.", "Impossibile confermare la nuova versione."],
  "No se pudo confirmar la finalización definitiva del programa. Una solicitud anterior de transición no confirma un cierre definitivo.": ["Could not confirm permanent program closure. A previous transition request does not confirm permanent closure.", "Não foi possível confirmar o encerramento definitivo do programa. Uma solicitação anterior de transição não confirma o encerramento definitivo.", "Impossible de confirmer la clôture définitive du programme. Une demande de transition antérieure ne confirme pas une clôture définitive.", "Impossibile confermare la chiusura definitiva del programma. Una precedente richiesta di transizione non conferma la chiusura definitiva."],
  "Indica cuántas unidades de {0} debe completar el cliente para obtener su recompensa.": ["Specify how many units of {0} the customer must complete to earn the reward.", "Indique quantas unidades de {0} o cliente deve completar para obter a recompensa.", "Indiquez combien d’unités de {0} le client doit cumuler pour obtenir sa récompense.", "Indica quante unità di {0} il cliente deve completare per ottenere il premio."],
  "La meta se obtiene automáticamente de la regla mensual seleccionada.": ["The target is taken automatically from the selected monthly rule.", "A meta é obtida automaticamente da regra mensal selecionada.", "L’objectif provient automatiquement de la règle mensuelle sélectionnée.", "L’obiettivo deriva automaticamente dalla regola mensile selezionata."],
  "Editando borrador: {0}": ["Editing draft: {0}", "Editando rascunho: {0}", "Modification du brouillon : {0}", "Modifica bozza: {0}"],
  "Editando programa activo: {0}": ["Editing active program: {0}", "Editando programa ativo: {0}", "Modification du programme actif : {0}", "Modifica programma attivo: {0}"],
  "✓ Operación confirmada.": ["✓ Operation confirmed.", "✓ Operação confirmada.", "✓ Opération confirmée.", "✓ Operazione confermata."],
  "Solicitud de ampliación local inválida.": ["Invalid local extension request.", "Solicitação local de extensão inválida.", "Demande locale de prolongation invalide.", "Richiesta locale di proroga non valida."],
  "Existe una solicitud local que no se puede leer. No se iniciará otra operación.": ["A local request cannot be read. No other operation will start.", "Uma solicitação local não pode ser lida. Nenhuma outra operação será iniciada.", "Une demande locale est illisible. Aucune autre opération ne sera lancée.", "Una richiesta locale non è leggibile. Nessun'altra operazione verrà avviata."],
  "La solicitud pendiente no es válida o no pertenece a esta sesión.": ["The pending request is invalid or does not belong to this session.", "A solicitação pendente é inválida ou não pertence a esta sessão.", "La demande en attente est invalide ou ne relève pas de cette session.", "La richiesta in sospeso non è valida o non appartiene a questa sessione."],
  "Este navegador no permite el guardado seguro. Utiliza un navegador actualizado.": ["This browser does not support secure saving. Use an updated browser.", "Este navegador não permite salvar com segurança. Use um navegador atualizado.", "Ce navigateur ne permet pas un enregistrement sécurisé. Utilisez un navigateur à jour.", "Questo browser non supporta il salvataggio sicuro. Usa un browser aggiornato."],
  "No se pudo preparar el guardado seguro.": ["Could not prepare secure saving.", "Não foi possível preparar o salvamento seguro.", "Impossible de préparer l’enregistrement sécurisé.", "Impossibile preparare il salvataggio sicuro."],
  "La sesión cambió. Actualiza la página antes de continuar.": ["The session changed. Refresh the page before continuing.", "A sessão mudou. Atualize a página antes de continuar.", "La session a changé. Actualisez la page avant de continuer.", "La sessione è cambiata. Aggiorna la pagina prima di continuare."],
  "La sesión cambió. Actualiza la página.": ["The session changed. Refresh the page.", "A sessão mudou. Atualize a página.", "La session a changé. Actualisez la page.", "La sessione è cambiata. Aggiorna la pagina."],
  "No se pudo verificar tu sesión. Actualiza la página.": ["Could not verify your session. Refresh the page.", "Não foi possível verificar sua sessão. Atualize a página.", "Impossible de vérifier votre session. Actualisez la page.", "Impossibile verificare la sessione. Aggiorna la pagina."],
  "No se pudo verificar tu identidad.": ["Could not verify your identity.", "Não foi possível verificar sua identidade.", "Impossible de vérifier votre identité.", "Impossibile verificare la tua identità."],
  "El navegador no permite operaciones seguras.": ["The browser does not support secure operations.", "O navegador não permite operações seguras.", "Le navigateur ne permet pas les opérations sécurisées.", "Il browser non supporta operazioni sicure."],
  "Existe otra operación en curso. Espera antes de continuar.": ["Another operation is in progress. Wait before continuing.", "Outra operação está em andamento. Aguarde antes de continuar.", "Une autre opération est en cours. Attendez avant de continuer.", "Un'altra operazione è in corso. Attendi prima di continuare."],
  "Resuelve la ampliación pendiente primero.": ["Resolve the pending extension first.", "Resolva primeiro a extensão pendente.", "Résolvez d'abord la prolongation en attente.", "Risolvi prima la proroga in sospeso."],
  "No se pudo confirmar la operación.": ["Could not confirm the operation.", "Não foi possível confirmar a operação.", "Impossible de confirmer l’opération.", "Impossibile confermare l’operazione."],
  "No se pudo verificar la solicitud pendiente. Actualiza la página.": ["Could not verify the pending request. Refresh the page.", "Não foi possível verificar a solicitação pendente. Atualize a página.", "Impossible de vérifier la demande en attente. Actualisez la page.", "Impossibile verificare la richiesta in sospeso. Aggiorna la pagina."],
  "La solicitud aún no figura como procesada. Puedes reintentar o cancelar.": ["The request is not yet marked as processed. You can retry or cancel.", "A solicitação ainda não consta como processada. Você pode tentar novamente ou cancelar.", "La demande n’est pas encore indiquée comme traitée. Vous pouvez réessayer ou annuler.", "La richiesta non risulta ancora elaborata. Puoi riprovare o annullare."],
  "La solicitud local cambió. Actualiza la página.": ["The local request changed. Refresh the page.", "A solicitação local mudou. Atualize a página.", "La demande locale a changé. Actualisez la page.", "La richiesta locale è cambiata. Aggiorna la pagina."],
  "✓ Solicitud cancelada.": ["✓ Request cancelled.", "✓ Solicitação cancelada.", "✓ Demande annulée.", "✓ Richiesta annullata."],
  "Configura la zona horaria antes de editar.": ["Set the time zone before editing.", "Configure o fuso horário antes de editar.", "Configurez le fuseau horaire avant de modifier.", "Configura il fuso orario prima di modificare."],
  "Resuelve la solicitud pendiente primero.": ["Resolve the pending request first.", "Resolva primeiro a solicitação pendente.", "Résolvez d’abord la demande en attente.", "Risolvi prima la richiesta in sospeso."],
  "No se pudo cargar la imagen.": ["Could not upload the image.", "Não foi possível carregar a imagem.", "Impossible de charger l’image.", "Impossibile caricare l’immagine."],
  "Completa todos los campos obligatorios.": ["Complete all required fields.", "Preencha todos os campos obrigatórios.", "Remplissez tous les champs obligatoires.", "Compila tutti i campi obbligatori."],
  "Un programa activo no puede guardarse como borrador.": ["An active program cannot be saved as a draft.", "Um programa ativo não pode ser salvo como rascunho.", "Un programme actif ne peut pas être enregistré comme brouillon.", "Un programma attivo non può essere salvato come bozza."],
  "Los datos del programa no son válidos.": ["The program data is invalid.", "Os dados do programa são inválidos.", "Les données du programme sont invalides.", "I dati del programma non sono validi."],
  "No existe una solicitud pendiente.": ["There is no pending request.", "Não existe solicitação pendente.", "Aucune demande en attente.", "Non esiste una richiesta in sospeso."],
  "No se pudo consultar la solicitud. Inténtalo nuevamente.": ["Could not check the request. Try again.", "Não foi possível consultar a solicitação. Tente novamente.", "Impossible de consulter la demande. Réessayez.", "Impossibile consultare la richiesta. Riprova."],
  "No existe una solicitud para reintentar.": ["There is no request to retry.", "Não existe solicitação para repetir.", "Aucune demande à réessayer.", "Nessuna richiesta da riprovare."],
  "No se pudo confirmar la cancelación. La solicitud permanece protegida.": ["Could not confirm cancellation. The request remains protected.", "Não foi possível confirmar o cancelamento. A solicitação permanece protegida.", "Impossible de confirmer l’annulation. La demande reste protégée.", "Impossibile confermare l’annullamento. La richiesta rimane protetta."],
  "No se pudo verificar el almacenamiento local.": ["Could not verify local storage.", "Não foi possível verificar o armazenamento local.", "Impossible de vérifier le stockage local.", "Impossibile verificare l’archiviazione locale."],
  "✓ Edición cancelada. El programa guardado se conserva.": ["✓ Editing cancelled. The saved program is retained.", "✓ Edição cancelada. O programa salvo foi mantido.", "✓ Modification annulée. Le programme enregistré est conservé.", "✓ Modifica annullata. Il programma salvato viene conservato."],
  "✓ Programa eliminado correctamente.": ["✓ Program deleted successfully.", "✓ Programa excluído com sucesso.", "✓ Programme supprimé avec succès.", "✓ Programma eliminato correttamente."],
  "Ruta de imagen inválida.": ["Invalid image path.", "Caminho de imagem inválido.", "Chemin d’image invalide.", "Percorso immagine non valido."],
  "Solicitud administrativa inválida.": ["Invalid administrative request.", "Solicitação administrativa inválida.", "Demande administrative invalide.", "Richiesta amministrativa non valida."],
  "La solicitud local cambió.": ["The local request changed.", "A solicitação local mudou.", "La demande locale a changé.", "La richiesta locale è cambiata."],

  "No hay recompensas vigentes pendientes de reclamar en este programa.": ["There are no valid unclaimed rewards in this program.", "Não há recompensas vigentes pendentes de resgate neste programa.", "Aucune récompense valide à réclamer dans ce programme.", "Non ci sono premi validi da riscattare in questo programma."],
  "¿Deseas abandonar los cambios no guardados del formulario?": ["Discard unsaved form changes?", "Descartar alterações não salvas do formulário?", "Abandonner les modifications non enregistrées du formulaire ?", "Abbandonare le modifiche non salvate del modulo?"],
  "¿Confirmas que deseas guardar los cambios? Solo se permitirán modificaciones si el programa no tiene historial ni dependencias.": ["Save changes? Changes are allowed only if the program has no history or dependencies.", "Salvar alterações? Só serão permitidas se o programa não tiver histórico nem dependências.", "Enregistrer les modifications ? Elles ne sont autorisées que si le programme ne possède ni historique ni dépendances.", "Salvare le modifiche? Sono consentite solo se il programma non ha cronologia né dipendenze."],
  "¿Confirmas publicar la nueva versión? La anterior finalizará definitivamente, sin transferir puntos incompletos. Las recompensas obtenidas conservarán su plazo de reclamación.": ["Publish the new version? The previous version will end permanently without transferring incomplete points. Earned rewards retain their claim period.", "Publicar a nova versão? A anterior será encerrada definitivamente, sem transferir pontos incompletos. As recompensas obtidas manterão o prazo de resgate.", "Publier la nouvelle version ? La précédente prendra fin définitivement, sans transfert des points incomplets. Les récompenses obtenues conserveront leur délai de réclamation.", "Pubblicare la nuova versione? La precedente terminerà definitivamente senza trasferire i punti incompleti. I premi ottenuti manterranno il periodo di riscatto."],
  "¿Confirmas que deseas publicar este programa con las condiciones configuradas?": ["Publish this program with the configured conditions?", "Publicar este programa com as condições configuradas?", "Publier ce programme avec les conditions configurées ?", "Pubblicare questo programma con le condizioni configurate?"],
  "¿Deseas cancelar la solicitud pendiente? Si ya fue procesada, se conservará el resultado original.": ["Cancel the pending request? If already processed, the original result will be retained.", "Cancelar a solicitação pendente? Se já processada, o resultado original será mantido.", "Annuler la demande en attente ? Si elle a déjà été traitée, le résultat initial sera conservé.", "Annullare la richiesta in sospeso? Se già elaborata, il risultato originale sarà conservato."],
  "¿Deseas cancelar la edición? Los cambios no guardados se descartarán. El programa guardado se conservará.": ["Cancel editing? Unsaved changes will be discarded. The saved program will be retained.", "Cancelar edição? Alterações não salvas serão descartadas. O programa salvo será mantido.", "Annuler la modification ? Les changements non enregistrés seront perdus. Le programme enregistré sera conservé.", "Annullare la modifica? Le modifiche non salvate saranno scartate. Il programma salvato sarà conservato."],
  "¿Deseas limpiar la información del formulario?": ["Clear the form information?", "Limpar as informações do formulário?", "Effacer les informations du formulaire ?", "Cancellare le informazioni del modulo?"],
  "Ampliación confirmada: {0} recompensas.": ["Extension confirmed: {0} rewards.", "Ampliação confirmada: {0} recompensas.", "Prolongation confirmée : {0} récompenses.", "Estensione confermata: {0} premi."],
  "¿Añadir {0} días a las {1} recompensas vigentes de {2}, versión {3}? Solo se afecta este programa. La cantidad puede cambiar antes de ejecutar.": ["Add {0} days to the {1} valid rewards of {2}, version {3}? Only this program is affected. The quantity may change before execution.", "Adicionar {0} dias às {1} recompensas vigentes de {2}, versão {3}? Apenas este programa será afetado. A quantidade pode mudar antes da execução.", "Ajouter {0} jours aux {1} récompenses valides de {2}, version {3} ? Seul ce programme est concerné. Le nombre peut changer avant exécution.", "Aggiungere {0} giorni ai {1} premi validi di {2}, versione {3}? Solo questo programma sarà interessato. La quantità può cambiare prima dell’esecuzione."],
  "¿Reintentar la misma solicitud de {0} días? Si ya se procesó, no se duplicará.": ["Retry the same {0}-day request? If already processed, it will not be duplicated.", "Repetir a mesma solicitação de {0} dias? Se já processada, não será duplicada.", "Réessayer la même demande de {0} jours ? Si déjà traitée, elle ne sera pas dupliquée.", "Riprovare la stessa richiesta di {0} giorni? Se già elaborata, non sarà duplicata."],

  "Activo": ["Active", "Ativo", "Actif", "Attivo"],
  "Borrador": ["Draft", "Rascunho", "Brouillon", "Bozza"],
  "Programado": ["Scheduled", "Agendado", "Planifié", "Programmato"],
  "Inactivo": ["Inactive", "Inativo", "Inactif", "Inattivo"],
  "Finalizado": ["Completed", "Finalizado", "Terminé", "Concluso"],
  "Pendiente de cierre": ["Awaiting closure", "Aguardando encerramento", "En attente de clôture", "In attesa di chiusura"],
  "Pendiente de cierre automático": ["Awaiting automatic closure", "Aguardando encerramento automático", "En attente de clôture automatique", "In attesa di chiusura automatica"],
  "Activos": ["Active", "Ativos", "Actifs", "Attivi"],
  "Borradores": ["Drafts", "Rascunhos", "Brouillons", "Bozze"],
  "Finalizados": ["Completed", "Finalizados", "Terminés", "Conclusi"],
  "✓ Completado": ["✓ Completed", "✓ Concluído", "✓ Terminé", "✓ Completato"],
  "✓ Campo completado correctamente.": ["✓ Field completed correctly.", "✓ Campo preenchido corretamente.", "✓ Champ correctement rempli.", "✓ Campo compilato correttamente."],
  "Sin fecha": ["No date", "Sem data", "Sans date", "Senza data"],
  "Fecha no disponible": ["Date unavailable", "Data indisponível", "Date indisponible", "Data non disponibile"],
  "Imagen de la recompensa": ["Reward image", "Imagem da recompensa", "Image de la récompense", "Immagine del premio"],
  "compras elegibles": ["eligible purchases", "compras elegíveis", "achats admissibles", "acquisti idonei"],
  "servicios elegibles": ["eligible services", "serviços elegíveis", "services admissibles", "servizi idonei"],
  "compras confirmadas": ["confirmed purchases", "compras confirmadas", "achats confirmés", "acquisti confermati"],
  "visitas confirmadas": ["confirmed visits", "visitas confirmadas", "visites confirmées", "visite confermate"],
  "mensualidades": ["monthly payments", "mensalidades", "mensualités", "mensilità"],
  "productos": ["products", "produtos", "produits", "prodotti"],
  "Según la regla seleccionada": ["Based on the selected rule", "Conforme a regra selecionada", "Selon la règle sélectionnée", "Secondo la regola selezionata"],
  "La meta debe ser un número entero mayor que cero.": ["The target must be a positive integer.", "A meta deve ser um número inteiro positivo.", "L’objectif doit être un entier positif.", "L’obiettivo deve essere un intero positivo."],
  "Ingresa una cantidad válida de días.": ["Enter a valid number of days.", "Digite uma quantidade válida de dias.", "Saisissez un nombre de jours valide.", "Inserisci un numero valido di giorni."],
  "Completa la vigencia del programa.": ["Complete the program validity.", "Complete a validade do programa.", "Complétez la validité du programme.", "Completa la validità del programma."],
  "✓ Todos los campos obligatorios están completos.": ["✓ All required fields are complete.", "✓ Todos os campos obrigatórios estão preenchidos.", "✓ Tous les champs obligatoires sont remplis.", "✓ Tutti i campi obbligatori sono compilati."],
  "✎ Editando programa activo": ["✎ Editing active program", "✎ Editando programa ativo", "✎ Modification du programme actif", "✎ Modifica programma attivo"],
  "✎ Editando borrador existente": ["✎ Editing existing draft", "✎ Editando rascunho existente", "✎ Modification du brouillon existant", "✎ Modifica bozza esistente"],
  "Procesando solicitud segura. No cierres esta página.": ["Processing secure request. Do not close this page.", "Processando solicitação segura. Não feche esta página.", "Traitement sécurisé. Ne fermez pas cette page.", "Elaborazione sicura. Non chiudere questa pagina."],
  "Pendiente de cierre definitivo": ["Awaiting final closure", "Aguardando encerramento definitivo", "En attente de clôture définitive", "In attesa di chiusura definitiva"],
  "Finalizado:": ["Completed:", "Finalizado:", "Terminé :", "Concluso:"],
  "Reintentar ampliación pendiente": ["Retry pending extension", "Repetir ampliação pendente", "Réessayer la prolongation en attente", "Riprova estensione in sospeso"],
  "recompensas elegibles": ["eligible rewards", "recompensas elegíveis", "récompenses admissibles", "premi idonei"],
  "días desde su obtención.": ["days from earning it.", "dias após a obtenção.", "jours après son obtention.", "giorni dal conseguimento."],
  "Disponible durante": ["Available for", "Disponível por", "Disponible pendant", "Disponibile per"],
  "Convierte cada compra en una oportunidad para premiar a tus clientes.": ["Turn every purchase into an opportunity to reward your customers.", "Transforme cada compra em uma oportunidade de premiar seus clientes.", "Transformez chaque achat en occasion de récompenser vos clients.", "Trasforma ogni acquisto in un’occasione per premiare i clienti."],
  "Los meses de gracia se toman de la regla existente.": ["Grace months come from the existing rule.", "Os meses de tolerância vêm da regra existente.", "Les mois de grâce proviennent de la règle existante.", "I mesi di tolleranza derivano dalla regola esistente."],
  "Describe el beneficio que recibirá el cliente al completar la meta.": ["Describe the benefit customers receive upon reaching the target.", "Descreva o benefício recebido ao atingir a meta.", "Décrivez l’avantage obtenu en atteignant l’objectif.", "Descrivi il beneficio ottenuto al raggiungimento dell’obiettivo."],
  "Selecciona el último día de vigencia del programa.": ["Select the last day of program validity.", "Selecione o último dia de validade do programa.", "Sélectionnez le dernier jour de validité du programme.", "Seleziona l’ultimo giorno di validità del programma."],
  "Vista ilustrativa de cómo se presentará el programa al cliente.": ["Illustrative preview of the customer program.", "Prévia ilustrativa do programa para o cliente.", "Aperçu illustratif du programme client.", "Anteprima illustrativa del programma cliente."],
  "Las recompensas obtenidas conservan su plazo individual.": ["Earned rewards retain their individual claim period.", "Recompensas obtidas mantêm seu prazo individual.", "Les récompenses obtenues conservent leur délai individuel.", "I premi ottenuti mantengono il periodo individuale."],
  "Solo se amplían las recompensas vigentes de esta tarjeta. No cambia la acumulación.": ["Only valid rewards on this card are extended. Earning conditions do not change.", "Somente recompensas vigentes deste cartão são prorrogadas. O acúmulo não muda.", "Seules les récompenses valides de cette carte sont prolongées. Le cumul ne change pas.", "Solo i premi validi di questa carta vengono prorogati. L’accumulo non cambia."],

  "Información del programa": [
    "Program information",
    "Informações do programa",
    "Informations du programme",
    "Informazioni sul programma"
  ],
  "Dale identidad a tu programa": [
    "Give your program an identity",
    "Dê identidade ao seu programa",
    "Donnez une identité à votre programme",
    "Dai un'identità al programma"
  ],
  "Condiciones de acumulación": [
    "Earning conditions",
    "Condições de acumulação",
    "Conditions de cumul",
    "Condizioni di accumulo"
  ],
  "Define cómo avanzarán tus clientes": [
    "Define how customers progress",
    "Defina como seus clientes avançam",
    "Définissez la progression des clients",
    "Definisci i progressi dei clienti"
  ],
  "Recompensa del cliente": [
    "Customer reward",
    "Recompensa do cliente",
    "Récompense du client",
    "Premio del cliente"
  ],
  "Premia la fidelidad de tus clientes": [
    "Reward customer loyalty",
    "Premie a fidelidade dos clientes",
    "Récompensez la fidélité des clients",
    "Premia la fedeltà dei clienti"
  ],
  "Vigencia del programa": [
    "Program validity",
    "Validade do programa",
    "Validité du programme",
    "Validità del programma"
  ],
  "Establece la duración del programa": [
    "Set the program duration",
    "Defina a duração do programa",
    "Définissez la durée du programme",
    "Definisci la durata del programma"
  ],
  "Vista previa del programa": [
    "Program preview",
    "Prévia do programa",
    "Aperçu du programme",
    "Anteprima del programma"
  ],
  "Revisa el resultado final": [
    "Review the final result",
    "Confira o resultado final",
    "Vérifiez le résultat final",
    "Controlla il risultato finale"
  ],
  "Nombre del programa": [
    "Program name",
    "Nome do programa",
    "Nom du programme",
    "Nome del programma"
  ],
  "Escribe un nombre atractivo y fácil de reconocer para tus clientes.": [
    "Choose an attractive, recognizable name for your customers.",
    "Escolha um nome atraente e fácil de reconhecer.",
    "Choisissez un nom attrayant et reconnaissable.",
    "Scegli un nome accattivante e riconoscibile."
  ],
  "Debes escribir el nombre del programa.": [
    "Enter the program name.",
    "Digite o nome do programa.",
    "Saisissez le nom du programme.",
    "Inserisci il nome del programma."
  ],
  "Descripción (opcional)": [
    "Description (optional)",
    "Descrição (opcional)",
    "Description (facultative)",
    "Descrizione (facoltativa)"
  ],
  "Explica brevemente cómo funciona el programa y qué beneficio ofrece.": [
    "Briefly explain how the program works and its benefit.",
    "Explique brevemente como funciona o programa e seu benefício.",
    "Expliquez brièvement le fonctionnement et l'avantage du programme.",
    "Spiega brevemente il funzionamento e il vantaggio del programma."
  ],
  "Regla de fidelización": [
    "Loyalty rule",
    "Regra de fidelidade",
    "Règle de fidélité",
    "Regola fedeltà"
  ],
  "Selecciona una regla activa": [
    "Select an active rule",
    "Selecione uma regra ativa",
    "Sélectionnez une règle active",
    "Seleziona una regola attiva"
  ],
  "Primero debes crear y activar una regla de fidelización en la sección correspondiente.": [
    "First create and activate a loyalty rule in the corresponding section.",
    "Primeiro crie e ative uma regra de fidelidade na seção correspondente.",
    "Créez et activez d'abord une règle de fidélité dans la section correspondante.",
    "Crea e attiva prima una regola fedeltà nella sezione corrispondente."
  ],
  "Selecciona una regla de fidelización.": [
    "Select a loyalty rule.",
    "Selecione uma regra de fidelidade.",
    "Sélectionnez une règle de fidélité.",
    "Seleziona una regola fedeltà."
  ],
  "Cantidad de": [
    "Number of",
    "Quantidade de",
    "Nombre de",
    "Numero di"
  ],
  "Condiciones mensuales": [
    "Monthly conditions",
    "Condições mensais",
    "Conditions mensuelles",
    "Condizioni mensili"
  ],
  "Mensualidades requeridas:": [
    "Required monthly payments:",
    "Mensalidades necessárias:",
    "Mensualités requises :",
    "Mensilità richieste:"
  ],
  "Meses de gracia:": [
    "Grace months:",
    "Meses de tolerância:",
    "Mois de grâce :",
    "Mesi di tolleranza:"
  ],
  "✦ Así funcionará": [
    "✦ How it works",
    "✦ Como funciona",
    "✦ Fonctionnement",
    "✦ Come funziona"
  ],
  "El cliente deberá completar": [
    "The customer must complete",
    "O cliente deverá completar",
    "Le client doit effectuer",
    "Il cliente deve completare"
  ],
  "para alcanzar su recompensa.": [
    "to earn their reward.",
    "para obter sua recompensa.",
    "pour obtenir sa récompense.",
    "per ottenere il premio."
  ],
  "Nombre de la recompensa": [
    "Reward name",
    "Nome da recompensa",
    "Nom de la récompense",
    "Nome del premio"
  ],
  "Debes escribir la recompensa.": [
    "Enter the reward.",
    "Digite a recompensa.",
    "Saisissez la récompense.",
    "Inserisci il premio."
  ],
  "Imagen de la recompensa (opcional)": [
    "Reward image (optional)",
    "Imagem da recompensa (opcional)",
    "Image de la récompense (facultative)",
    "Immagine del premio (facoltativa)"
  ],
  "Elegir desde Mis imágenes": [
    "Choose from My images",
    "Escolher em Minhas imagens",
    "Choisir dans Mes images",
    "Scegli da Le mie immagini"
  ],
  "Quitar imagen": [
    "Remove image",
    "Remover imagem",
    "Retirer l’image",
    "Rimuovi immagine"
  ],
  "Plazo de reclamación": [
    "Claim period",
    "Prazo de resgate",
    "Délai de réclamation",
    "Periodo di riscatto"
  ],
  "días": [
    "days",
    "dias",
    "jours",
    "giorni"
  ],
  "Personalizar cantidad de días": [
    "Customize number of days",
    "Personalizar quantidade de dias",
    "Personnaliser le nombre de jours",
    "Personalizza il numero di giorni"
  ],
  "Tu próxima recompensa": [
    "Your next reward",
    "Sua próxima recompensa",
    "Votre prochaine récompense",
    "Il tuo prossimo premio"
  ],
  "Selecciona la vigencia": [
    "Select validity",
    "Selecione a validade",
    "Sélectionnez la validité",
    "Seleziona la validità"
  ],
  "Con fecha de vencimiento": [
    "With expiration date",
    "Com data de vencimento",
    "Avec date d’expiration",
    "Con data di scadenza"
  ],
  "Ideal para campañas temporales.": [
    "Ideal for temporary campaigns.",
    "Ideal para campanhas temporárias.",
    "Idéal pour les campagnes temporaires.",
    "Ideale per campagne temporanee."
  ],
  "Sin fecha de vencimiento": [
    "Without expiration date",
    "Sem data de vencimento",
    "Sans date d’expiration",
    "Senza data di scadenza"
  ],
  "Ideal para programas permanentes.": [
    "Ideal for permanent programs.",
    "Ideal para programas permanentes.",
    "Idéal pour les programmes permanents.",
    "Ideale per programmi permanenti."
  ],
  "Fecha de finalización": [
    "End date",
    "Data de término",
    "Date de fin",
    "Data di fine"
  ],
  "Debes seleccionar una fecha válida.": [
    "Select a valid date.",
    "Selecione uma data válida.",
    "Sélectionnez une date valide.",
    "Seleziona una data valida."
  ],
  "Programa de fidelización": [
    "Loyalty program",
    "Programa de fidelidade",
    "Programme de fidélité",
    "Programma fedeltà"
  ],
  "Próxima recompensa": [
    "Next reward",
    "Próxima recompensa",
    "Prochaine récompense",
    "Prossimo premio"
  ],
  "Recompensa pendiente": [
    "Pending reward",
    "Recompensa pendente",
    "Récompense en attente",
    "Premio in attesa"
  ],
  "Plazo de reclamación:": [
    "Claim period:",
    "Prazo de resgate:",
    "Délai de réclamation :",
    "Periodo di riscatto:"
  ],
  "días.": [
    "days.",
    "dias.",
    "jours.",
    "giorni."
  ],
  "Vigencia:": [
    "Validity:",
    "Validade:",
    "Validité :",
    "Validità:"
  ],
  "Pendiente de configurar": [
    "Not configured",
    "Não configurado",
    "Non configuré",
    "Non configurato"
  ],
  "Mis programas": [
    "My programs",
    "Meus programas",
    "Mes programmes",
    "I miei programmi"
  ],
  "Mis imágenes": [
    "My images",
    "Minhas imagens",
    "Mes images",
    "Le mie immagini"
  ],
  "Historial": [
    "History",
    "Histórico",
    "Historique",
    "Cronologia"
  ],
  "Programas de fidelización": [
    "Loyalty programs",
    "Programas de fidelidade",
    "Programmes de fidélité",
    "Programmi fedeltà"
  ],
  "Publicación de la nueva versión": [
    "Publish new version",
    "Publicar nova versão",
    "Publier la nouvelle version",
    "Pubblica nuova versione"
  ],
  "Progreso de configuración": [
    "Setup progress",
    "Progresso da configuração",
    "Progression de la configuration",
    "Avanzamento configurazione"
  ],
  "de 4 secciones completadas": [
    "of 4 sections completed",
    "de 4 seções concluídas",
    "sections sur 4 terminées",
    "di 4 sezioni completate"
  ],
  "Solicitud pendiente de confirmación": [
    "Request awaiting confirmation",
    "Solicitação aguardando confirmação",
    "Demande en attente de confirmation",
    "Richiesta in attesa di conferma"
  ],
  "Operación:": [
    "Operation:",
    "Operação:",
    "Opération :",
    "Operazione:"
  ],
  "Consultar estado": [
    "Check status",
    "Consultar status",
    "Vérifier le statut",
    "Verifica stato"
  ],
  "Reintentar solicitud": [
    "Retry request",
    "Repetir solicitação",
    "Réessayer la demande",
    "Riprova richiesta"
  ],
  "Cancelar solicitud": [
    "Cancel request",
    "Cancelar solicitação",
    "Annuler la demande",
    "Annulla richiesta"
  ],
  "Pendiente de revisión": [
    "Pending review",
    "Aguardando revisão",
    "À vérifier",
    "Da verificare"
  ],
  "Pendiente de completar": [
    "Incomplete",
    "Incompleto",
    "Incomplet",
    "Incompleto"
  ],
  "Revisar campos pendientes": [
    "Review pending fields",
    "Revisar campos pendentes",
    "Vérifier les champs restants",
    "Controlla i campi mancanti"
  ],
  "Cancelar edición": [
    "Cancel editing",
    "Cancelar edição",
    "Annuler la modification",
    "Annulla modifica"
  ],
  "Limpiar formulario": [
    "Clear form",
    "Limpar formulário",
    "Effacer le formulaire",
    "Svuota modulo"
  ],
  "Guardar borrador": [
    "Save draft",
    "Salvar rascunho",
    "Enregistrer le brouillon",
    "Salva bozza"
  ],
  "Guardar cambios": [
    "Save changes",
    "Salvar alterações",
    "Enregistrer les modifications",
    "Salva modifiche"
  ],
  "Guardar y publicar": [
    "Save and publish",
    "Salvar e publicar",
    "Enregistrer et publier",
    "Salva e pubblica"
  ],
  "Campos obligatorios.": [
    "Required fields.",
    "Campos obrigatórios.",
    "Champs obligatoires.",
    "Campi obbligatori."
  ],
  "Historial de fidelización": [
    "Loyalty history",
    "Histórico de fidelidade",
    "Historique de fidélité",
    "Cronologia fedeltà"
  ],
  "Mis programas de fidelización": [
    "My loyalty programs",
    "Meus programas de fidelidade",
    "Mes programmes de fidélité",
    "I miei programmi fedeltà"
  ],
  "Pendientes de cierre": [
    "Awaiting closure",
    "Aguardando encerramento",
    "En attente de clôture",
    "In attesa di chiusura"
  ],
  "Buscar en historial": [
    "Search history",
    "Buscar no histórico",
    "Rechercher dans l’historique",
    "Cerca nella cronologia"
  ],
  "Programa o recompensa": [
    "Program or reward",
    "Programa ou recompensa",
    "Programme ou récompense",
    "Programma o premio"
  ],
  "Estado": [
    "Status",
    "Status",
    "Statut",
    "Stato"
  ],
  "Todos": [
    "All",
    "Todos",
    "Tous",
    "Tutti"
  ],
  "No hay resultados en el historial": [
    "No history results",
    "Nenhum resultado no histórico",
    "Aucun résultat dans l’historique",
    "Nessun risultato nella cronologia"
  ],
  "Aún no tienes programas activos o borradores": [
    "No active programs or drafts yet",
    "Ainda não há programas ativos ou rascunhos",
    "Aucun programme actif ni brouillon",
    "Nessun programma attivo o bozza"
  ],
  "Versión": [
    "Version",
    "Versão",
    "Version",
    "Versione"
  ],
  "Regla:": [
    "Rule:",
    "Regra:",
    "Règle :",
    "Regola:"
  ],
  "No disponible": [
    "Unavailable",
    "Indisponível",
    "Indisponible",
    "Non disponibile"
  ],
  "Meta:": [
    "Target:",
    "Meta:",
    "Objectif :",
    "Obiettivo:"
  ],
  "Sin vencimiento": [
    "No expiration",
    "Sem vencimento",
    "Sans expiration",
    "Senza scadenza"
  ],
  "Recompensa": [
    "Reward",
    "Recompensa",
    "Récompense",
    "Premio"
  ],
  "Ampliar plazo de reclamación": [
    "Extend claim period",
    "Ampliar prazo de resgate",
    "Prolonger le délai de réclamation",
    "Estendi il periodo di riscatto"
  ],
  "Días adicionales": [
    "Additional days",
    "Dias adicionais",
    "Jours supplémentaires",
    "Giorni aggiuntivi"
  ],
  "Escribe la cantidad de días": [
    "Enter number of days",
    "Digite a quantidade de dias",
    "Saisissez le nombre de jours",
    "Inserisci il numero di giorni"
  ],
  "Cancelar": [
    "Cancel",
    "Cancelar",
    "Annuler",
    "Annulla"
  ],
  "Ampliar plazo": [
    "Extend period",
    "Ampliar prazo",
    "Prolonger le délai",
    "Estendi periodo"
  ],
  "Reutilizar programa": [
    "Reuse program",
    "Reutilizar programa",
    "Réutiliser le programme",
    "Riutilizza programma"
  ],
  "Anterior": [
    "Previous",
    "Anterior",
    "Précédent",
    "Precedente"
  ],
  "Página": [
    "Page",
    "Página",
    "Page",
    "Pagina"
  ],
  "de": [
    "of",
    "de",
    "sur",
    "di"
  ],
  "Siguiente": [
    "Next",
    "Próximo",
    "Suivant",
    "Successivo"
  ]
};
function traducirPrograma(idioma: string, texto: string): string { const indice = ["en", "pt", "fr", "it"].indexOf(idioma.toLowerCase()); return traduccionesPrograma[texto]?.[indice] ?? texto; }

type Regla = {
  id: string;
  name: string;
  rule_type: string;
  is_active: boolean;
  required_months: number | null;
  grace_months: number;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  reglas: Regla[];
  nombreNegocio: string;
  programas?: ProgramaAdministrable[];
  zonaHoraria?: string | null;
  listadoIncompleto?: boolean;
  errorConsultaProgramas?: boolean;
  puedeAmpliarReclamacion?: boolean;
};

import AccionesPrograma, { type AccionPrograma } from "./AccionesPrograma";
import { type SolicitudPrograma as Solicitud, type SolicitudGuardado, solicitudValida as validarSolicitud, validarResultado, nombreOperacion, rutaImagenValida } from "./SolicitudesPrograma";

type ProgramaAdministrable = {
  id: string; name: string; description: string | null; rule_id: string;
  target_quantity: number; reward_name: string; reward_claim_days: number;
  reward_image_path: string | null;
  expires_at: string | null; previous_program_id: string | null; estado: string;
  version_number: number;
  is_active: boolean;
  published_at: string | null;
  closing_at: string | null;
  closed_at: string | null;
  closing_transition_days: number;
  closing_deadline_at: string | null;
};

const colores = {
  fondo: "light-dark(#FFFFFF, #111827)",
  tarjeta: "light-dark(#F1F5F9, #1F2937)",
  turquesa: "#14B8A6",
  claro: "light-dark(#0F766E, #5EEAD4)",
  dorado: "light-dark(#92400E, #F5B942)",
  texto: "light-dark(#111827, #F9FAFB)",
  secundario: "light-dark(#475569, #9CA3AF)",
  borde: "light-dark(#CBD5E1, #374151)",
  verde: "light-dark(#047857, #34D399)",
  rojo: "light-dark(#B91C1C, #FCA5A5)",
};

const ejemplos: Record<
  string,
  {
    unidad: string;
    meta: string;
    nombre: string;
    descripcion: string;
    recompensa: string;
  }
> = {
  purchase_amount: {
    unidad: "compras elegibles",
    meta: "Ej. 5",
    nombre: "Ej. Compradores VIP",
    descripcion:
      "Ej. Completa cinco compras elegibles y recibe un descuento.",
    recompensa: "Ej. Un descuento del 20 %",
  },
  eligible_service: {
    unidad: "servicios elegibles",
    meta: "Ej. 5",
    nombre: "Ej. Cortes VIP",
    descripcion:
      "Ej. Realiza cinco cortes y recibe uno gratis.",
    recompensa: "Ej. Un corte de cabello gratis",
  },
  confirmed_purchase: {
    unidad: "compras confirmadas",
    meta: "Ej. 10",
    nombre: "Ej. Almuerzos premiados",
    descripcion:
      "Ej. Compra diez almuerzos y recibe uno gratis.",
    recompensa: "Ej. Un almuerzo gratis",
  },
  confirmed_visit: {
    unidad: "visitas confirmadas",
    meta: "Ej. 8",
    nombre: "Ej. Clientes frecuentes",
    descripcion:
      "Ej. Completa ocho visitas y recibe una sesión gratis.",
    recompensa: "Ej. Una sesión gratis",
  },
  consecutive_months: {
    unidad: "mensualidades",
    meta: "Según la regla seleccionada",
    nombre: "Ej. Socios VIP",
    descripcion:
      "Ej. Completa seis mensualidades y recibe un mes gratis.",
    recompensa: "Ej. Un mes de gimnasio gratis",
  },
  product_quantity: {
    unidad: "productos",
    meta: "Ej. 10",
    nombre: "Ej. Clientes VIP Templo Barber",
    descripcion:
      "Ej. Compra diez productos y recibe una cuchilla gratis.",
    recompensa: "Ej. Una cuchilla gratis",
  },
};

const secciones = [
  {
    titulo: "Información del programa",
    descripcion: "Dale identidad a tu programa",
    icono: "✦",
  },
  {
    titulo: "Condiciones de acumulación",
    descripcion: "Define cómo avanzarán tus clientes",
    icono: "◎",
  },
  {
    titulo: "Recompensa del cliente",
    descripcion: "Premia la fidelidad de tus clientes",
    icono: "🎁",
  },
  {
    titulo: "Vigencia del programa",
    descripcion: "Establece la duración del programa",
    icono: "◷",
  },
  {
    titulo: "Vista previa del programa",
    descripcion: "Revisa el resultado final",
    icono: "◉",
  },
];

const campo: CSSProperties = {
  width: "100%",
  minHeight: 46,
  boxSizing: "border-box",
  border: `1px solid ${colores.borde}`,
  borderRadius: 10,
  padding: "12px 14px",
  background: colores.fondo,
  color: colores.texto,
  fontSize: 14,
  outlineColor: colores.turquesa,
  colorScheme: "inherit",
};

const etiqueta: CSSProperties = {
  display: "block",
  fontSize: 14,
  fontWeight: 600,
  color: colores.texto,
  marginBottom: 8,
};

const ayuda: CSSProperties = {
  fontSize: 12,
  lineHeight: 1.6,
  color: colores.secundario,
  margin: "7px 0 0",
};

const boton: CSSProperties = {
  minHeight: 44,
  padding: "12px 18px",
  border: 0,
  borderRadius: 10,
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
};

const grupo: CSSProperties = {
  display: "grid",
  gap: 18,
};

const panel: CSSProperties = {
  background: "light-dark(#FFFFFF, #0B1120)",
  border: "1px solid light-dark(#99D5CE, #23504F)",
  borderRadius: 12,
  padding: 16,
};

function enteroPositivo(valor: unknown): boolean {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor > 0 &&
    valor <= 2147483647
  );
}

function fechaCorrecta(valor: unknown): valor is string {
  if (
    typeof valor !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(valor)
  ) {
    return false;
  }

  const tiempo = Date.parse(`${valor}T00:00:00Z`);

  return (
    Number.isFinite(tiempo) &&
    new Date(tiempo).toISOString().slice(0, 10) === valor
  );
}

function coloresEstado(estado: string) {
  switch (estado) {
    case "Activo": return { color: "light-dark(#047857, #6EE7B7)", fondo: "light-dark(#D1FAE5, #123333)" };
    case "Borrador":
    case "Programado": return { color: "light-dark(#1D4ED8, #93C5FD)", fondo: "light-dark(#DBEAFE, #172554)" };
    case "Pendiente de cierre":
    case "En transición": return { color: "light-dark(#92400E, #F5B942)", fondo: "light-dark(#FEF3C7, #422F18)" };
    case "Pendiente de cierre automático": return { color: "light-dark(#B91C1C, #FCA5A5)", fondo: "light-dark(#FEE2E2, #451A1A)" };
    default: return { color: "light-dark(#475569, #9CA3AF)", fondo: "light-dark(#CBD5E1, #374151)" };
  }
}

function formatearFecha(
  fecha: string | null,
  zonaHoraria: string | null, idioma: string
) {
  if (!fecha) return traducirPrograma(idioma, "Sin fecha");

  const valor = new Date(fecha);

  if (!Number.isFinite(valor.getTime())) {
    return traducirPrograma(idioma, "Fecha no disponible");
  }

  try {
    return new Intl.DateTimeFormat(idioma, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: zonaHoraria || "UTC",
    }).format(valor);
  } catch {
    return `${valor.toISOString()} (UTC)`;
  }
}

function Obligatorio() {
  return (
    <span
      style={{
        color: colores.rojo,
        marginLeft: 4,
      }}
    >
      *
    </span>
  );
}

function Validacion({
  correcto,
  mostrar,
  mensaje,
}: {
  correcto: boolean;
  mostrar: boolean;
  mensaje: string;
}) {
  const idioma = useIdiomaPanel();
  if (!correcto && !mostrar) return null;

  return (
    <p
      aria-live="polite"
      style={{
        fontSize: 12,
        lineHeight: 1.5,
        margin: "7px 0 0",
        color: correcto
          ? colores.verde
          : colores.rojo,
      }}
    >
      {correcto
        ? traducirPrograma(idioma, "✓ Campo completado correctamente.")
        : mensaje}
    </p>
  );
}

// M09: las imágenes privadas se leen mediante URLs firmadas de corta duración.
function ImagenRecompensa({ ruta, negocioId, supabase }: { ruta: string | null; negocioId: string; supabase: ReturnType<typeof createClient> }) {
  const idioma = useIdiomaPanel();
  const [vista, setVista] = useState<{ ruta: string; url: string } | null>(null);
  useEffect(() => {
    let activo = true;
    setVista(null);
    if (!ruta || !rutaImagenValida(ruta, negocioId)) return;
    const cargar = async () => {
      try {
        const { data, error } = await supabase.storage.from("reward-images").createSignedUrl(ruta, 300);
        if (activo) setVista(!error && data?.signedUrl ? { ruta, url: data.signedUrl } : null);
      } catch { if (activo) setVista(null); }
    };
    void cargar();
    const intervalo = window.setInterval(cargar, 240000);
    return () => { activo = false; window.clearInterval(intervalo); };
  }, [ruta, negocioId, supabase]);
  if (!vista || vista.ruta !== ruta) return <span aria-hidden="true" style={{fontSize:36}}>🎁</span>;
  return <img src={vista.url} alt={traducirPrograma(idioma, "Imagen de la recompensa")} onError={() => setVista(null)} style={{width:76,height:76,objectFit:"cover",borderRadius:10,flexShrink:0}} />;
}

export default function FormularioProgramas({
  negocioId,
  usuarioId,
  reglas,
  nombreNegocio,
  programas = [],
  zonaHoraria = null,
  listadoIncompleto = false,
  errorConsultaProgramas = false,
  puedeAmpliarReclamacion = true,
}: Props) {
  const router = useRouter();
  const ampliacionPermitida = puedeAmpliarReclamacion &&
    negocioId === "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd";
  const idioma = useIdiomaPanel();
  const t = (texto: string) => traducirPrograma(idioma, texto);
  const tf = (texto: string, ...valores: unknown[]) => t(texto).replace(/\{(\d+)\}/g, (_, indice) => String(valores[Number(indice)]));

  const [supabase] = useState(() => createClient());

  const [seccionAbierta, setSeccionAbierta] =
    useState<number | null>(0);

  const [programaId, setProgramaId] = useState<string | null>(null);
  const [esVersion, setEsVersion] = useState(false);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [reglaId, setReglaId] = useState("");
  const [meta, setMeta] = useState("");
  const [recompensa, setRecompensa] = useState("");
  const [vistaImagenes, setVistaImagenes] = useState(false);
  const [vistaHistorial, setVistaHistorial] = useState(false);
  const [busquedaHistorial, setBusquedaHistorial] = useState("");
  const [filtroHistorial, setFiltroHistorial] = useState("");
  const [paginaHistorial, setPaginaHistorial] = useState(1);
  const esHistorico = (p: ProgramaAdministrable) => !["Activo", "Borrador", "Programado"].includes(p.estado);
  const historicos = programas.filter(esHistorico);
  const filtrados = historicos.filter(p => (!filtroHistorial || p.estado === filtroHistorial) && `${p.name} ${p.reward_name}`.toLocaleLowerCase().includes(busquedaHistorial.trim().toLocaleLowerCase()));
  const paginasHistorial = Math.max(1, Math.ceil(filtrados.length / 6));
  const paginaActual = Math.min(paginaHistorial, paginasHistorial);
  const programasVisibles = vistaHistorial ? filtrados.slice((paginaActual - 1) * 6, paginaActual * 6) : programas.filter(p => !esHistorico(p));
  const [imagenRuta, setImagenRuta] = useState<string | null>(null);
  const [dias, setDias] = useState("30");

  const [vigencia, setVigencia] = useState<
    "" | "con_fecha" | "sin_fecha"
  >("");

  const [fecha, setFecha] = useState("");

  const [tocados, setTocados] = useState<
    Record<string, boolean>
  >({});

  const [pendiente, setPendiente] =
    useState<Solicitud | null>(null);

  const [ocupado, setOcupado] = useState(false);
  const [preparado, setPreparado] = useState(false);
  const [bloqueo, setBloqueo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const [ampliacion, setAmpliacion] = useState<{ id: string; cantidad: number } | null>(null);
  const [diasExtra, setDiasExtra] = useState("");
  const [pendienteExtra, setPendienteExtra] = useState(false);
  const claveExtra = `fidelizapro-ampliacion-${negocioId}-${usuarioId}`;
  type SolicitudExtra = { p_business_id: string; p_program_id: string; p_expected_user_id: string; p_request_id: string; p_additional_days: number };
  function leerExtra(): SolicitudExtra | null {
    const raw = window.localStorage.getItem(claveExtra);
    if (!raw) return null;
    const x = JSON.parse(raw);
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!x || x.p_business_id !== negocioId || x.p_expected_user_id !== usuarioId || !uuid.test(x.p_program_id) || !uuid.test(x.p_request_id) || !enteroPositivo(x.p_additional_days)) throw new Error("Solicitud de ampliación local inválida.");
    return x;
  }
  const ejecutando = useRef(false);
  const sesionInvalidada = useRef(false);

  const clave =
    `fidelizapro-programa-pendiente-${negocioId}-${usuarioId}`;

  const claveBloqueo =
    `fidelizapro-programa-bloqueo-${negocioId}-${usuarioId}`;

  const prefijo = `programa-${negocioId}`;

  const reglasActivas = reglas.filter(
    (regla) =>
      regla.is_active &&
      Object.prototype.hasOwnProperty.call(
        ejemplos,
        regla.rule_type
      )
  );

  const reglaSeleccionada = reglasActivas.find(
    (regla) => regla.id === reglaId
  );

  const ejemplo =
    ejemplos[reglaSeleccionada?.rule_type || ""] ||
    ejemplos.product_quantity;

  const esMensual =
    reglaSeleccionada?.rule_type ===
    "consecutive_months";

  const metaReal = esMensual
    ? reglaSeleccionada?.required_months || 0
    : Number(meta);

  const nombreValido =
    nombre.trim().length > 0 &&
    nombre.trim().length <= 120;

  const descripcionValida =
    descripcion.length <= 1000;

  const metaValida = enteroPositivo(metaReal);

  const recompensaValida =
    recompensa.trim().length > 0 &&
    recompensa.trim().length <= 120;

  const diasValidos = enteroPositivo(Number(dias));

  const fechaValida = fechaCorrecta(fecha);

  const vigenciaValida =
    vigencia === "sin_fecha" ||
    (vigencia === "con_fecha" && fechaValida);

  const completas = [
    nombreValido && descripcionValida,
    Boolean(reglaSeleccionada) && metaValida,
    recompensaValida && diasValidos,
    vigenciaValida,
  ];

  const cantidadCompletas =
    completas.filter(Boolean).length;

  const porcentaje = cantidadCompletas * 25;

  const configuracionCompleta =
    completas.every(Boolean);

  const formularioBloqueado =
    !preparado ||
    ocupado ||
    Boolean(pendiente) ||
    Boolean(bloqueo) || pendienteExtra;

  function solicitudValida(valor: unknown): valor is Solicitud {
    return validarSolicitud(valor, negocioId, usuarioId);
  }

  function leerSolicitud(): Solicitud | null {
    const guardada = window.localStorage.getItem(clave);

    if (!guardada) return null;

    let datos: unknown;

    try {
      datos = JSON.parse(guardada);
    } catch {
      throw new Error(
        "Existe una solicitud local que no se puede leer. No se iniciará otra operación."
      );
    }

    if (!solicitudValida(datos)) {
      throw new Error(
        "La solicitud pendiente no es válida o no pertenece a esta sesión."
      );
    }

    return datos;
  }

  function cargarSolicitud(s: Solicitud) {
    if (!("p_rule_id" in s)) return;
    setProgramaId(s.p_program_id);
    setEsVersion(Boolean(s.p_program_id && programas.find(p => p.id === s.p_program_id)?.previous_program_id));
    setNombre(s.p_name);
    setDescripcion(s.p_description);
    setReglaId(s.p_rule_id);
    setMeta(String(s.p_target_quantity));
    setRecompensa(s.p_reward_name);
    setImagenRuta(s.p_reward_image_path !== undefined ? s.p_reward_image_path : programas.find(p => p.id === s.p_program_id)?.reward_image_path ?? null);
    setDias(String(s.p_reward_claim_days));

    setVigencia(
      s.p_expiration_date
        ? "con_fecha"
        : "sin_fecha"
    );

    setFecha(s.p_expiration_date || "");
    setSeccionAbierta(4);
  }

  useEffect(() => {
    let activo = true;

    function sincronizar() {
      if (!activo) return;

      try {
        if (
          !window.isSecureContext ||
          !navigator.locks ||
          typeof crypto.randomUUID !== "function"
        ) {
          throw new Error(
            "Este navegador no permite el guardado seguro. Utiliza un navegador actualizado."
          );
        }

        const prueba = `${clave}-prueba`;

        window.localStorage.setItem(prueba, "1");
        window.localStorage.removeItem(prueba);

        const solicitud = leerSolicitud();

        setPendiente(solicitud);

        if (solicitud) {
          cargarSolicitud(solicitud);
        }

        setPendienteExtra(Boolean(leerExtra()));
        setPreparado(true);
      } catch (e) {
        setBloqueo(
          e instanceof Error
            ? e.message
            : "No se pudo preparar el guardado seguro."
        );
      }
    }

    sincronizar();

    function cambioAlmacenamiento(e: StorageEvent) {
      if (e.key === clave || e.key === claveExtra || e.key === null) {
        sincronizar();
      }
    }

    window.addEventListener(
      "storage",
      cambioAlmacenamiento
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (
          evento === "SIGNED_OUT" ||
          (
            sesion?.user?.id &&
            sesion.user.id !== usuarioId
          )
        ) {
          sesionInvalidada.current = true;

          if (activo) {
            setBloqueo(
              "La sesión cambió. Actualiza la página antes de continuar."
            );
          }
        }
      }
    );

    return () => {
      activo = false;

      window.removeEventListener(
        "storage",
        cambioAlmacenamiento
      );

      subscription.unsubscribe();
    };

    // La identidad del formulario permanece fija
    // mientras se administra este negocio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, supabase, usuarioId]);

  async function verificarSesion() {
    if (sesionInvalidada.current) {
      throw new Error(
        "La sesión cambió. Actualiza la página."
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (
      authError ||
      !user ||
      user.id !== usuarioId
    ) {
      sesionInvalidada.current = true;

      setBloqueo(
        "No se pudo verificar tu sesión. Actualiza la página."
      );

      throw new Error(
        "No se pudo verificar tu identidad."
      );
    }
  }

  async function ejecutarConBloqueo(
    accion: () => Promise<void>, permitirExtra = false
  ) {
    if (
      ejecutando.current ||
      !preparado ||
      bloqueo ||
      sesionInvalidada.current
    ) {
      return;
    }

    ejecutando.current = true;

    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      if (!navigator.locks) {
        throw new Error(
          "El navegador no permite operaciones seguras."
        );
      }

      await navigator.locks.request(
        claveBloqueo,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            throw new Error(
              "Existe otra operación en curso. Espera antes de continuar."
            );
          }

          await verificarSesion();

          if (!permitirExtra && leerExtra()) { setPendienteExtra(true); throw new Error("Resuelve la ampliación pendiente primero."); }
          await accion();
        }
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "No se pudo confirmar la operación."
      );

      try {
        setPendiente(leerSolicitud());
      } catch {
        setBloqueo(
          "No se pudo verificar la solicitud pendiente. Actualiza la página."
        );
      }
    } finally {
      ejecutando.current = false;
      setOcupado(false);
    }
  }

  function reiniciarCampos() {
    setProgramaId(null);
    setEsVersion(false);
    setNombre("");
    setDescripcion("");
    setReglaId("");
    setMeta("");
    setRecompensa("");
    setImagenRuta(null);
    setDias("30");
    setVigencia("");
    setFecha("");
    setTocados({});
    setSeccionAbierta(0);
  }

  async function confirmarResultado(resultado: unknown, solicitud: Solicitud) {
    await verificarSesion();
    const estado = validarResultado(resultado, solicitud);
    if (estado === "not_found") {
      setMensaje("La solicitud aún no figura como procesada. Puedes reintentar o cancelar.");
      return;
    }
    const actual = leerSolicitud();
    if (!actual || actual.p_request_id !== solicitud.p_request_id) throw new Error("La solicitud local cambió. Actualiza la página.");
    window.localStorage.removeItem(clave);
    setPendiente(null);
    if (estado === "saved") {
      reiniciarCampos();
      setMensaje("✓ Operación confirmada.");
      router.refresh();
    } else {
      setMensaje("✓ Solicitud cancelada.");
    }
  }

  function editarBorrador(p: ProgramaAdministrable) {
    let fechaLocal = "";
    if (p.expires_at) {
      if (!zonaHoraria) throw new Error("Configura la zona horaria antes de editar.");
      const partes = new Intl.DateTimeFormat("en-CA", {timeZone: zonaHoraria, year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"}).formatToParts(new Date(p.expires_at));
      const valor = (tipo: string) => partes.find(x => x.type === tipo)?.value;
      if (valor("hour") !== "00" || valor("minute") !== "00" || valor("second") !== "00") throw new Error("La vigencia existente no corresponde a una fecha de cierre diaria. Requiere revisión.");
      const d = new Date(`${valor("year")}-${valor("month")}-${valor("day")}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate()-1);
      fechaLocal = d.toISOString().slice(0,10);
    }
    setProgramaId(p.id); setEsVersion(Boolean(p.previous_program_id));
    setNombre(p.name); setDescripcion(p.description || ""); setReglaId(p.rule_id);
    setImagenRuta(p.reward_image_path);
    setMeta(String(p.target_quantity)); setRecompensa(p.reward_name); setDias(String(p.reward_claim_days));
    setVigencia(p.expires_at ? "con_fecha" : "sin_fecha"); setFecha(fechaLocal);
    setTocados({}); setSeccionAbierta(0);
        setMensaje(
      p.estado === "Activo"
        ? tf("Editando programa activo: {0}", p.name)
        : tf("Editando borrador: {0}", p.name)
    );
    document.getElementById(prefijo + "-formulario")?.scrollIntoView({behavior:"smooth"});
  }

  async function consultarAmpliacion(p: ProgramaAdministrable) {
    if (!ampliacionPermitida || formularioBloqueado || !esHistorico(p) || !p.published_at) return;
    await ejecutarConBloqueo(async () => {
      if (leerSolicitud() || leerExtra()) throw new Error("Resuelve la solicitud pendiente primero.");
      const { data, error } = await consultarAmpliacionAutorizada({
        p_business_id: negocioId, p_program_id: p.id, p_expected_user_id: usuarioId,
      });
      await verificarSesion();
      if (error || typeof data !== "number" || !Number.isSafeInteger(data) || data < 0) throw new Error("No se pudo consultar la cantidad de recompensas ampliables.");
      setDiasExtra("");
      setAmpliacion(data > 0 ? { id: p.id, cantidad: data } : null);
      if (data === 0) window.alert(t("No hay recompensas vigentes pendientes de reclamar en este programa."));
    });
  }

  async function enviarExtra(solicitud: SolicitudExtra) {
    if (!ampliacionPermitida) throw new Error("No se pudo verificar tu identidad.");
    await verificarSesion();
    const { data, error } = await ampliarReclamacionAutorizada(solicitud);
    if (error) throw new Error("No se confirmó la ampliación. Conservamos la solicitud para reintentar sin duplicarla.");
    await verificarSesion();
    if (!data || data.success !== true || !["extended", "already_processed"].includes(data.status) || data.program_id !== solicitud.p_program_id || data.request_id !== solicitud.p_request_id || !enteroPositivo(data.affected_rewards)) throw new Error("Resultado no confirmado. Reintenta la misma solicitud.");
    if (leerExtra()?.p_request_id !== solicitud.p_request_id) throw new Error("La solicitud local cambió.");
    window.localStorage.removeItem(claveExtra);
    setPendienteExtra(false);
    setAmpliacion(null);
    setDiasExtra("");
    setMensaje("✓ " + tf("Ampliación confirmada: {0} recompensas.", data.affected_rewards));
    window.alert(tf("Ampliación confirmada: {0} recompensas.", data.affected_rewards));
    router.refresh();
  }

  async function confirmarExtra(p: ProgramaAdministrable) {
    if (!ampliacionPermitida || formularioBloqueado || ampliacion?.id !== p.id || !/^[0-9]+$/.test(diasExtra) || !enteroPositivo(Number(diasExtra))) return;
    await ejecutarConBloqueo(async () => {
      if (leerSolicitud() || leerExtra()) throw new Error("Resuelve la solicitud pendiente primero.");
      const { data, error } = await consultarAmpliacionAutorizada({ p_business_id: negocioId, p_program_id: p.id, p_expected_user_id: usuarioId });
      if (error || !enteroPositivo(data)) throw new Error("No hay recompensas ampliables o no se pudo verificar la cantidad.");
      if (!window.confirm(tf("¿Añadir {0} días a las {1} recompensas vigentes de {2}, versión {3}? Solo se afecta este programa. La cantidad puede cambiar antes de ejecutar.", Number(diasExtra), data, p.name, p.version_number))) return;
      await verificarSesion();
      const solicitud: SolicitudExtra = { p_business_id: negocioId, p_program_id: p.id, p_expected_user_id: usuarioId, p_request_id: crypto.randomUUID(), p_additional_days: Number(diasExtra) };
      window.localStorage.setItem(claveExtra, JSON.stringify(solicitud));
      setPendienteExtra(true);
      await enviarExtra(solicitud);
    });
  }

  async function reintentarExtra() {
    if (!ampliacionPermitida) return;
    await ejecutarConBloqueo(async () => {
      const solicitud = leerExtra();
      if (!solicitud) { setPendienteExtra(false); return; }
      if (!window.confirm(tf("¿Reintentar la misma solicitud de {0} días? Si ya se procesó, no se duplicará.", solicitud.p_additional_days))) return;
      await enviarExtra(solicitud);
    }, true);
  }

  async function reutilizarPrograma(p: ProgramaAdministrable) {
    if (formularioBloqueado || !esHistorico(p) || !p.published_at) return;
    if ((nombre || descripcion || reglaId || recompensa || programaId) && !window.confirm(t("¿Deseas abandonar los cambios no guardados del formulario?"))) return;
    await ejecutarConBloqueo(async () => {
      const existente = leerSolicitud();
      if (existente) { setPendiente(existente); cargarSolicitud(existente); throw new Error("Resuelve la solicitud pendiente primero."); }
      if (p.reward_image_path && !rutaImagenValida(p.reward_image_path, negocioId)) throw new Error("La imagen original no tiene una ruta válida.");
      reiniciarCampos();
      setNombre(p.name);
      setDescripcion(p.description || "");
      setReglaId(reglasActivas.some(r => r.id === p.rule_id) ? p.rule_id : "");
      setMeta(String(p.target_quantity));
      setRecompensa(p.reward_name);
      setImagenRuta(p.reward_image_path);
      setDias(String(p.reward_claim_days));
      setVistaHistorial(false);
      setVistaImagenes(false);
      setSeccionAbierta(3);
      setMensaje("Configuración reutilizada. Revisa las condiciones y elige una nueva vigencia antes de guardar. No se han trasladado puntos ni recompensas.");
      requestAnimationFrame(() => document.getElementById(prefijo + "-formulario")?.scrollIntoView({behavior:"smooth"}));
    });
  }

  async function administrar(accion: AccionPrograma | { tipo: "eliminar"; programaId: string }) {
    if (formularioBloqueado) return;
    const p = programas.find(item => item.id === accion.programaId);
    if (!p) return;
    if (accion.tipo === "eliminar") {
      if (!["Borrador", "Activo", "Inactivo", "Programado"].includes(p.estado)) return;
       } else if (accion.tipo === "editar") {
      if (
        p.estado !== "Borrador" &&
        p.estado !== "Activo"
      ) {
        return;
      }
    } else {
      if (p.estado !== "Activo") {
        return;
      }
    }
    if ((nombre || descripcion || reglaId || recompensa || programaId) && !window.confirm(t("¿Deseas abandonar los cambios no guardados del formulario?"))) return;
    await ejecutarConBloqueo(async () => {
      const existente = leerSolicitud();
      if (existente) { setPendiente(existente); cargarSolicitud(existente); throw new Error("Resuelve la solicitud pendiente primero."); }
      if (accion.tipo === "eliminar") {
        const { data, error: rpcError } = await eliminarProgramaAutorizado({
          p_business_id: negocioId,
          p_program_id: p.id,
          p_expected_user_id: usuarioId,
        });
        if (rpcError) {
          router.refresh();
          throw new Error("No se pudo confirmar la eliminación. Verifica las dependencias y los permisos del programa.");
        }
        await verificarSesion();
        if (!data || data.business_id !== negocioId || data.program_id !== p.id || !["deleted", "already_deleted"].includes(data.status)) {
          router.refresh();
          throw new Error("No se pudo confirmar el resultado de la eliminación.");
        }
        if (programaId === p.id) reiniciarCampos();
        setMensaje("✓ Programa eliminado correctamente.");
        router.refresh();
        return;
      }
      if (accion.tipo === "editar") { editarBorrador(p); return; }
      const base = {p_business_id: negocioId, p_expected_user_id: usuarioId, p_request_id: crypto.randomUUID()};
      const solicitud: Solicitud = accion.tipo === "version" ? {...base, p_previous_program_id: p.id} : {...base, p_program_id: p.id, p_transition_days: accion.diasTransicion};
      if (!solicitudValida(solicitud)) throw new Error("Solicitud administrativa inválida.");
      window.localStorage.setItem(clave, JSON.stringify(solicitud));
      setPendiente(solicitud);
      await enviarSolicitud(solicitud);
    });
  }

  async function enviarSolicitud(
    solicitud: Solicitud
  ) {
    await verificarSesion();

    const { data, error: rpcError } =
      await guardarProgramaAutorizado(solicitud);

    if (rpcError) {
      throw new Error(
        "No se pudo confirmar el guardado. La solicitud se conserva para recuperarla o cancelarla."
      );
    }

    await confirmarResultado(data, solicitud);
  }

  async function cargarImagen(archivo: File) {
    if (formularioBloqueado) return;
    await ejecutarConBloqueo(async () => {
      const existente = leerSolicitud();
      if (existente) { setPendiente(existente); cargarSolicitud(existente); throw new Error("Resuelve la solicitud pendiente primero."); }
      const blob = await comprimirImagenRecompensa(archivo);
      await verificarSesion();
      const ruta = `${negocioId}/${crypto.randomUUID()}.webp`;
      if (!rutaImagenValida(ruta, negocioId)) throw new Error("Ruta de imagen inválida.");
      const { error } = await supabase.storage.from("reward-images").upload(ruta, blob, { contentType: "image/webp", upsert: false });
      if (error) throw new Error("No se pudo cargar la imagen.");
      await verificarSesion();
      setImagenRuta(ruta);
    });
  }

  async function guardarPrograma(
    publicar: boolean
  ) {
    if (formularioBloqueado) return;

    if (!configuracionCompleta) {
      const indice =
        completas.findIndex((valor) => !valor);

      setSeccionAbierta(
        indice >= 0 ? indice : 0
      );

      setTocados({
        nombre: true,
        descripcion: true,
        regla: true,
        meta: true,
        recompensa: true,
        dias: true,
        vigencia: true,
        fecha: true,
      });

      setError(
        "Completa todos los campos obligatorios."
      );

      return;
    }

        const programaEnEdicion = programas.find(
      (p) => p.id === programaId
    );

    const editandoActivo =
      programaEnEdicion?.estado === "Activo";

    if (editandoActivo && !publicar) {
      setError(
        "Un programa activo no puede guardarse como borrador."
      );
      return;
    }

    if (
      publicar &&
      !window.confirm(
        editandoActivo
          ? t("¿Confirmas que deseas guardar los cambios? Solo se permitirán modificaciones si el programa no tiene historial ni dependencias.")
          : esVersion
            ? t("¿Confirmas publicar la nueva versión? La anterior finalizará definitivamente, sin transferir puntos incompletos. Las recompensas obtenidas conservarán su plazo de reclamación.")
            : t("¿Confirmas que deseas publicar este programa con las condiciones configuradas?")
      )
    ) {
      return;
    }

    await ejecutarConBloqueo(async () => {
      const existente = leerSolicitud();

      if (existente) {
        setPendiente(existente);
        cargarSolicitud(existente);

        throw new Error(
          "Ya existe una solicitud pendiente. Resuélvela antes de crear otra."
        );
      }

      const solicitud: SolicitudGuardado = {
        p_business_id: negocioId,
        p_expected_user_id: usuarioId,
        p_request_id: crypto.randomUUID(),
        p_rule_id: reglaId,
        p_name: nombre.trim(),
        p_description: descripcion.trim(),
        p_target_quantity: metaReal,
        p_reward_name: recompensa.trim(),
        p_reward_image_path: imagenRuta,
        p_expiration_date:
          vigencia === "con_fecha"
            ? fecha
            : null,
        p_reward_claim_days: Number(dias),
        p_publish: publicar,
        p_program_id: programaId,
        p_transition_days: 30,
      };

      if (!solicitudValida(solicitud)) {
        throw new Error(
          "Los datos del programa no son válidos."
        );
      }

      window.localStorage.setItem(
        clave,
        JSON.stringify(solicitud)
      );

      setPendiente(solicitud);

      await enviarSolicitud(solicitud);
    });
  }

  async function consultarSolicitud() {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);

        throw new Error(
          "No existe una solicitud pendiente."
        );
      }

      const { data, error: rpcError } =
        await consultarSolicitudProgramaAutorizada({
          p_business_id: negocioId,
          p_expected_user_id: usuarioId,
          p_request_id: solicitud.p_request_id,
        });

      if (rpcError) {
        throw new Error(
          "No se pudo consultar la solicitud. Inténtalo nuevamente."
        );
      }

      await confirmarResultado(data, solicitud);
    });
  }

  async function reintentarSolicitud() {
    await ejecutarConBloqueo(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);

        throw new Error(
          "No existe una solicitud para reintentar."
        );
      }

      await enviarSolicitud(solicitud);
    });
  }

  async function cancelarSolicitud() {
    if (
      !window.confirm(
        t("¿Deseas cancelar la solicitud pendiente? Si ya fue procesada, se conservará el resultado original.")
      )
    ) {
      return;
    }

    await ejecutarConBloqueo(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);

        throw new Error(
          "No existe una solicitud pendiente."
        );
      }

      const { data, error: rpcError } =
        await cancelarSolicitudProgramaAutorizada({
          p_business_id: negocioId,
          p_expected_user_id: usuarioId,
          p_request_id: solicitud.p_request_id,
        });

      if (rpcError) {
        throw new Error(
          "No se pudo confirmar la cancelación. La solicitud permanece protegida."
        );
      }

      await confirmarResultado(data, solicitud);
    });
  }

  function marcarCampo(nombreCampo: string) {
    setTocados((anterior) => ({
      ...anterior,
      [nombreCampo]: true,
    }));
  }

  function continuar(indice: number) {
    const camposPorSeccion = [
      ["nombre", "descripcion"],
      ["regla", "meta"],
      ["recompensa", "dias"],
      ["vigencia", "fecha"],
    ];

    const nuevos: Record<string, boolean> = {};

    for (
      const nombreCampo of
      camposPorSeccion[indice] || []
    ) {
      nuevos[nombreCampo] = true;
    }

    setTocados((anterior) => ({
      ...anterior,
      ...nuevos,
    }));

    if (completas[indice]) {
      setSeccionAbierta(indice + 1);
    }
  }

  function limpiarFormulario() {
    if (formularioBloqueado) return;

    try {
      const solicitud = leerSolicitud();

      if (solicitud) {
        setPendiente(solicitud);
        cargarSolicitud(solicitud);
        return;
      }
    } catch {
      setBloqueo(
        "No se pudo verificar el almacenamiento local."
      );
      return;
    }

    if (
      !window.confirm(
        programaId
          ? t("¿Deseas cancelar la edición? Los cambios no guardados se descartarán. El programa guardado se conservará.")
          : t("¿Deseas limpiar la información del formulario?")
      )
    ) {
      return;
    }

    const cancelandoEdicion = programaId !== null;
    reiniciarCampos();

    setMensaje(cancelandoEdicion ? "✓ Edición cancelada. El programa guardado se conserva." : "");
    setError("");
  }

  function renderizarSeccion(indice: number) {
    switch (indice) {
      case 0:
        return (
          <div style={grupo}>
            <div>
              <label
                htmlFor={`${prefijo}-nombre`}
                style={etiqueta}
              >
                {t("Nombre del programa")}<Obligatorio />
              </label>

              <input
                id={`${prefijo}-nombre`}
                style={campo}
                value={nombre}
                maxLength={120}
                placeholder={t(ejemplo.nombre)}
                onChange={(e) =>
                  setNombre(e.target.value)
                }
                onBlur={() =>
                  marcarCampo("nombre")
                }
                required
                aria-invalid={
                  tocados.nombre && !nombreValido
                }
              />

              <p style={ayuda}>
                {t("Escribe un nombre atractivo y fácil de reconocer para tus clientes.")}</p>

              <Validacion
                correcto={nombreValido}
                mostrar={!!tocados.nombre}
                mensaje={t("Debes escribir el nombre del programa.")}
              />
            </div>

            <div>
              <label
                htmlFor={`${prefijo}-descripcion`}
                style={etiqueta}
              >
                {t("Descripción (opcional)")}</label>

              <textarea
                id={`${prefijo}-descripcion`}
                style={{
                  ...campo,
                  minHeight: 100,
                  resize: "vertical",
                }}
                value={descripcion}
                maxLength={1000}
                placeholder={t(ejemplo.descripcion)}
                onChange={(e) =>
                  setDescripcion(e.target.value)
                }
              />

              <p style={ayuda}>
                {t("Explica brevemente cómo funciona el programa y qué beneficio ofrece.")}</p>

              <p
                style={{
                  ...ayuda,
                  textAlign: "right",
                }}
              >
                {descripcion.length}/1000
              </p>
            </div>
          </div>
        );

      case 1:
        return (
          <div style={grupo}>
            <div>
              <label
                htmlFor={`${prefijo}-regla`}
                style={etiqueta}
              >
                {t("Regla de fidelización")}<Obligatorio />
              </label>

              <select
                id={`${prefijo}-regla`}
                style={campo}
                value={reglaId}
                onChange={(e) => {
                  setReglaId(e.target.value);
                  setMeta("");

                  setTocados((anterior) => ({
                    ...anterior,
                    regla: true,
                    meta: false,
                  }));
                }}
                required
              >
                <option value="">
                  {t("Selecciona una regla activa")}</option>

                {reglasActivas.map((regla) => (
                  <option
                    key={regla.id}
                    value={regla.id}
                  >
                    {regla.name}
                  </option>
                ))}
              </select>

              {reglasActivas.length === 0 && (
                <p
                  style={{
                    ...ayuda,
                    color: colores.dorado,
                  }}
                >
                  {t("Primero debes crear y activar una regla de fidelización en la sección correspondiente.")}</p>
              )}

              <Validacion
                correcto={!!reglaSeleccionada}
                mostrar={!!tocados.regla}
                mensaje={t("Selecciona una regla de fidelización.")}
              />
            </div>

            {reglaSeleccionada && (
              <>
                <div>
                  <label
                    htmlFor={`${prefijo}-meta`}
                    style={etiqueta}
                  >
                    {t("Cantidad de")} {t(ejemplo.unidad)}
                    <Obligatorio />
                  </label>

                  <input
                    id={`${prefijo}-meta`}
                    style={campo}
                    type="number"
                    min={1}
                    max={2147483647}
                    step={1}
                    value={
                      esMensual
                        ? metaReal || ""
                        : meta
                    }
                    readOnly={esMensual}
                    placeholder={t(ejemplo.meta)}
                    onChange={(e) =>
                      setMeta(e.target.value)
                    }
                    onBlur={() =>
                      marcarCampo("meta")
                    }
                    required
                  />

                  <p style={ayuda}>
                    {esMensual
                      ? t("La meta se obtiene automáticamente de la regla mensual seleccionada.")
                      : tf("Indica cuántas unidades de {0} debe completar el cliente para obtener su recompensa.", t(ejemplo.unidad))}
                  </p>

                  <Validacion
                    correcto={metaValida}
                    mostrar={
                      !!tocados.meta || esMensual
                    }
                    mensaje={t("La meta debe ser un número entero mayor que cero.")}
                  />
                </div>

                {esMensual && (
                  <div
                    style={{
                      ...panel,
                      background: "light-dark(#D1FAE5, #123333)",
                    }}
                  >
                    <strong
                      style={{
                        color: colores.claro,
                      }}
                    >
                      {t("Condiciones mensuales")}</strong>

                    <p style={ayuda}>
                      {t("Mensualidades requeridas:")}{" "}
                      {metaReal}
                    </p>

                    <p style={ayuda}>
                      {t("Meses de gracia:")}{" "}
                      {reglaSeleccionada.grace_months}
                    </p>

                    <p style={ayuda}>{t("Los meses de gracia se toman de la regla existente.")}</p>
                  </div>
                )}

                <div style={panel}>
                  <strong
                    style={{
                      color: colores.dorado,
                    }}
                  >
                    {t("✦ Así funcionará")}</strong>

                  <p
                    style={{
                      ...ayuda,
                      color: "light-dark(#334155, #CBD5E1)",
                    }}
                  >
                    {t("El cliente deberá completar")}{" "}
                    {metaValida ? metaReal : "—"}{" "}
                    {t(ejemplo.unidad)} {t("para alcanzar su recompensa.")}</p>

                  <div
                    style={{
                      display: "flex",
                      gap: 5,
                      marginTop: 14,
                    }}
                  >
                    {Array.from({
                      length: Math.min(
                        10,
                        metaValida ? metaReal : 10
                      ),
                    }).map((_, i) => (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          height: 8,
                          background: colores.borde,
                          borderRadius: 20,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        );

      case 2:
        return (
          <div style={grupo}>
            <div>
              <label
                htmlFor={`${prefijo}-recompensa`}
                style={etiqueta}
              >
                {t("Nombre de la recompensa")}<Obligatorio />
              </label>

              <input
                id={`${prefijo}-recompensa`}
                style={campo}
                value={recompensa}
                maxLength={120}
                placeholder={t(ejemplo.recompensa)}
                onChange={(e) =>
                  setRecompensa(e.target.value)
                }
                onBlur={() =>
                  marcarCampo("recompensa")
                }
                required
              />

              <p style={ayuda}>{t("Describe el beneficio que recibirá el cliente al completar la meta.")}</p>

              <Validacion
                correcto={recompensaValida}
                mostrar={!!tocados.recompensa}
                mensaje={t("Debes escribir la recompensa.")}
              />
            </div>

            <div>
              <label style={etiqueta} htmlFor={`${prefijo}-imagen`}>{t("Imagen de la recompensa (opcional)")}</label>
              <input id={`${prefijo}-imagen`} type="file" accept="image/jpeg,image/png,image/webp" disabled={formularioBloqueado} style={campo} onChange={e => { const archivo = e.target.files?.[0]; e.target.value = ""; if (archivo) void cargarImagen(archivo); }} />
              <p style={ayuda}>{imagenRuta ? "Selecciona otro archivo para cambiar la imagen." : "Selecciona una imagen para personalizar la recompensa."} Se comprime automáticamente.</p>
              <button type="button" disabled={formularioBloqueado} style={{...campo, color: colores.claro, cursor: "pointer"}} onClick={() => { setVistaHistorial(false); setVistaImagenes(true); }}>{t("Elegir desde Mis imágenes")}</button>
              {imagenRuta && <button type="button" disabled={formularioBloqueado} onClick={() => setImagenRuta(null)} style={{...campo, color: colores.rojo, cursor: "pointer"}}>{t("Quitar imagen")}</button>}
            </div>
            <div>
              <span style={etiqueta}>
                {t("Plazo de reclamación")}<Obligatorio />
              </span>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(65px, 1fr))",
                  gap: 8,
                }}
              >
                {[7, 15, 30, 60, 90].map(
                  (cantidad) => (
                    <button
                      key={cantidad}
                      type="button"
                      aria-pressed={
                        dias === String(cantidad)
                      }
                      onClick={() =>
                        setDias(String(cantidad))
                      }
                      style={{
                        ...boton,
                        background:
                          dias === String(cantidad)
                            ? "light-dark(#CCFBF1, #164E4A)"
                            : colores.tarjeta,
                        color:
                          dias === String(cantidad)
                            ? colores.claro
                            : colores.texto,
                        border: `1px solid ${
                          dias === String(cantidad)
                            ? colores.turquesa
                            : colores.borde
                        }`,
                        padding: "12px 6px",
                      }}
                    >
                      <div style={{ fontSize: 20 }}>
                        {cantidad}
                      </div>

                      <div style={{ fontSize: 11 }}>
                        {t("días")}</div>
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={`${prefijo}-dias`}
                style={etiqueta}
              >
                {t("Personalizar cantidad de días")}</label>

              <input
                id={`${prefijo}-dias`}
                style={campo}
                type="number"
                min={1}
                max={2147483647}
                step={1}
                value={dias}
                placeholder={t("Ej. 45")}
                onChange={(e) =>
                  setDias(e.target.value)
                }
                onBlur={() =>
                  marcarCampo("dias")
                }
                required
              />

              <p style={ayuda}>
                El plazo comienza cuando el
                cliente obtiene su recompensa,
                no cuando inicia el programa.
              </p>

              <Validacion
                correcto={diasValidos}
                mostrar={!!tocados.dias}
                mensaje={t("Ingresa una cantidad válida de días.")}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                background:
                  "linear-gradient(135deg, light-dark(#FFFBEB, #30291B), light-dark(#FEF3C7, #191C25))",
                border: "1px solid light-dark(#D6B66C, #78602F)",
                borderRadius: 14,
                padding: 18,
              }}
            >
              <ImagenRecompensa ruta={imagenRuta} negocioId={negocioId} supabase={supabase} />

              <div>
                <p style={ayuda}>
                  {t("Tu próxima recompensa")}</p>

                <strong
                  style={{
                    display: "block",
                    color: colores.dorado,
                    fontSize: 18,
                    marginTop: 5,
                    overflowWrap: "anywhere",
                  }}
                >
                  {recompensa ||
                    t(ejemplo.recompensa).replace(
                      `${t("Ej.")} `,
                      ""
                    )}
                </strong>

                <p style={ayuda}>{t("Disponible durante")}{" "}
                  {diasValidos ? dias : "—"}{t("días desde su obtención.")}</p>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div style={grupo}>
            <span style={etiqueta}>
              {t("Selecciona la vigencia")}<Obligatorio />
            </span>

            {[
              {
                valor: "con_fecha" as const,
                icono: "◷",
                titulo: t("Con fecha de vencimiento"),
                detalle:
                  t("Ideal para campañas temporales."),
              },
              {
                valor: "sin_fecha" as const,
                icono: "∞",
                titulo: t("Sin fecha de vencimiento"),
                detalle:
                  t("Ideal para programas permanentes."),
              },
            ].map((opcion) => (
              <button
                key={opcion.valor}
                type="button"
                aria-pressed={
                  vigencia === opcion.valor
                }
                onClick={() => {
                  setVigencia(opcion.valor);
                  marcarCampo("vigencia");
                }}
                style={{
                  ...boton,
                  display: "flex",
                  alignItems: "center",
                  textAlign: "left",
                  gap: 12,
                  padding: 16,
                  background:
                    vigencia === opcion.valor
                      ? "light-dark(#D1FAE5, #123333)"
                      : colores.tarjeta,
                  color: colores.texto,
                  border: `1px solid ${
                    vigencia === opcion.valor
                      ? colores.turquesa
                      : colores.borde
                  }`,
                }}
              >
                <span
                  style={{
                    color: colores.claro,
                    fontSize: 28,
                  }}
                >
                  {opcion.icono}
                </span>

                <span style={{ flex: 1 }}>
                  {opcion.titulo}

                  <span
                    style={{
                      ...ayuda,
                      display: "block",
                      fontWeight: 400,
                    }}
                  >
                    {opcion.detalle}
                  </span>
                </span>

                <span
                  style={{
                    color:
                      vigencia === opcion.valor
                        ? colores.verde
                        : colores.secundario,
                    fontSize: 20,
                  }}
                >
                  {vigencia === opcion.valor
                    ? "✓"
                    : "○"}
                </span>
              </button>
            ))}

            {vigencia === "con_fecha" && (
              <div>
                <label
                  htmlFor={`${prefijo}-fecha`}
                  style={etiqueta}
                >
                  {t("Fecha de finalización")}<Obligatorio />
                </label>

                <input
                  id={`${prefijo}-fecha`}
                  type="date"
                  style={campo}
                  value={fecha}
                  onChange={(e) =>
                    setFecha(e.target.value)
                  }
                  onBlur={() =>
                    marcarCampo("fecha")
                  }
                  required
                />

                <p style={ayuda}>{t("Selecciona el último día de vigencia del programa.")}</p>

                <Validacion
                  correcto={fechaValida}
                  mostrar={!!tocados.fecha}
                  mensaje={t("Debes seleccionar una fecha válida.")}
                />
              </div>
            )}

            <Validacion
              correcto={vigenciaValida}
              mostrar={!!tocados.vigencia}
              mensaje={t("Completa la vigencia del programa.")}
            />

            <div
              style={{
                background: "light-dark(#FFFBEB, #25231B)",
                border: "1px solid light-dark(#D6B66C, #78602F)",
                borderRadius: 12,
                padding: 15,
                color: colores.dorado,
                fontSize: 13,
                lineHeight: 1.7,
              }}
            >
              Las recompensas ya obtenidas
              conservarán su propio plazo de
              reclamación. El vencimiento del
              programa no elimina el historial.
            </div>
          </div>
        );

      case 4:
        return (
          <div style={grupo}>
            <p style={ayuda}>{t("Vista ilustrativa de cómo se presentará el programa al cliente.")}</p>

            <div
              style={{
                background:
                  "linear-gradient(145deg, light-dark(#FFFFFF, #080D17), light-dark(#F1F5F9, #1F2937))",
                colorScheme: "dark",
                border: "1px solid light-dark(#D6B66C, #78602F)",
                borderRadius: 18,
                padding: 22,
                overflowWrap: "anywhere",
              }}
            >
              <div
                style={{
                  textAlign: "center",
                  color: colores.dorado,
                  fontSize: 17,
                  fontWeight: 800,
                  letterSpacing: 1,
                }}
              >
                ♛ {nombreNegocio}
              </div>

              <div
                style={{
                  borderTop: "1px solid light-dark(#CBD5E1, #374151)",
                  margin: "18px 0",
                }}
              />

              <h3
                style={{
                  color: colores.texto,
                  fontSize: 20,
                  margin: "0 0 8px",
                  textAlign: "center",
                }}
              >
                {nombre || t("Nombre del programa")}
              </h3>

              <p
                style={{
                  ...ayuda,
                  textAlign: "center",
                }}
              >
                {descripcion ||
                  t("Programa de fidelización")}
              </p>

              <div
                style={{
                  width: 136,
                  height: 136,
                  margin: "24px auto",
                  border: "9px solid light-dark(#CBD5E1, #374151)",
                  borderTopColor: colores.turquesa,
                  borderRadius: "50%",
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <strong
                  style={{
                    fontSize: 24,
                    color: colores.texto,
                  }}
                >
                  0/{metaValida ? metaReal : "—"}
                </strong>

                <span
                  style={{
                    color: colores.secundario,
                    fontSize: 11,
                    textAlign: "center",
                  }}
                >
                  {t(ejemplo.unidad)}
                </span>
              </div>

              <div
                style={{
                  height: 8,
                  borderRadius: 20,
                  background: colores.borde,
                  marginBottom: 20,
                }}
              />

              <div
                style={{
                  background: "light-dark(#FFFBEB, #25231B)",
                  border: "1px solid light-dark(#D6B66C, #78602F)",
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <ImagenRecompensa ruta={imagenRuta} negocioId={negocioId} supabase={supabase} />
                <p style={ayuda}>
                  {t("Próxima recompensa")}</p>

                <strong
                  style={{
                    display: "block",
                    color: colores.dorado,
                    fontSize: 18,
                    marginTop: 6,
                  }}
                >
                  {recompensa ||
                    t("Recompensa pendiente")}
                </strong>

                <p style={ayuda}>
                  {t("Plazo de reclamación:")}{" "}
                  {diasValidos ? dias : "—"} {t("días.")}</p>
              </div>

              <p style={ayuda}>
                {t("Vigencia:")}{" "}
                {vigencia === "sin_fecha"
                  ? t("Sin fecha de vencimiento")
                  : fecha ||
                    t("Pendiente de configurar")}
              </p>
            </div>

            <p
              aria-live="polite"
              style={{
                fontSize: 13,
                color: configuracionCompleta
                  ? colores.verde
                  : colores.rojo,
              }}
            >
              {configuracionCompleta
                ? t("✓ Todos los campos obligatorios están completos.")
                : `Faltan ${
                    4 - cantidadCompletas
                  } secciones por completar.`}
            </p>
          </div>
        );

      default:
        return null;
    }
  }

  return (
    <>
    {pendienteExtra && <div style={{...panel, marginBottom:12}} role="status">
      <p style={ayuda}>{t("Existe una ampliación pendiente de confirmar. Reintenta la misma solicitud para evitar duplicaciones.")}</p>
      <button type="button" style={{...boton,background:"#2563EB",color:"white"}} disabled={!ampliacionPermitida || ocupado || !preparado || Boolean(bloqueo)} onClick={() => void reintentarExtra()}>{t("Reintentar ampliación pendiente")}</button>
    </div>}
    <div style={{display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16}}>
      <button type="button" aria-pressed={!vistaImagenes && !vistaHistorial} style={{...boton, background: !vistaImagenes && !vistaHistorial ? "light-dark(#CCFBF1, #164E4A)" : colores.tarjeta, color: colores.texto}} onClick={() => { setVistaImagenes(false); setVistaHistorial(false); }}>{t("Mis programas")}</button>
      <button type="button" disabled={ocupado} aria-pressed={vistaImagenes} style={{...boton, background: vistaImagenes ? "light-dark(#CCFBF1, #164E4A)" : colores.tarjeta, color: colores.texto}} onClick={() => { setVistaHistorial(false); setVistaImagenes(true); }}>{t("Mis imágenes")}</button>
      <button type="button" disabled={ocupado} aria-pressed={vistaHistorial} style={{...boton, background: vistaHistorial ? "light-dark(#CCFBF1, #164E4A)" : colores.tarjeta, color: colores.texto}} onClick={() => { setVistaImagenes(false); setVistaHistorial(true); }}>{t("Historial")}</button>
    </div>
    {vistaImagenes && <BibliotecaImagenes negocioId={negocioId} usuarioId={usuarioId} rutaEnEdicion={imagenRuta} bloqueado={formularioBloqueado} eliminacionHabilitada={false} onSeleccionar={ruta => {
      if (formularioBloqueado || !rutaImagenValida(ruta, negocioId)) return;
      void ejecutarConBloqueo(async () => {
        const existente = leerSolicitud();
        if (existente) { setPendiente(existente); cargarSolicitud(existente); throw new Error("Resuelve la solicitud pendiente primero."); }
        setImagenRuta(ruta); setSeccionAbierta(2); setVistaImagenes(false);
      });
    }} />}
    <div hidden={vistaImagenes}>
    <div hidden={vistaHistorial}>
    <section
      id={`${prefijo}-formulario`}
      aria-label={t("Programas de fidelización")}
      aria-busy={ocupado}
      style={{
        background: "light-dark(#FFFFFF, #0B1120)",
        color: colores.texto,
        border: "1px solid light-dark(#CBD5E1, #334155)",
        borderRadius: 20,
        padding: "clamp(12px, 3vw, 24px)",
        display: "grid",
        gap: 18,
        boxSizing: "border-box",
        width: "100%",
      }}
    >
            {programaId && (
        <p style={{ color: colores.claro }}>
          {programas.some(
            (p) =>
              p.id === programaId &&
              p.estado === "Activo"
          )
            ? t("✎ Editando programa activo")
            : t("✎ Editando borrador existente")}
        </p>
      )}
           {esVersion &&
        !programas.some(
          (p) =>
            p.id === programaId &&
            p.estado === "Activo"
        ) && (
        <fieldset disabled={formularioBloqueado} style={{border:"1px solid light-dark(#CBD5E1, #374151)", padding:12, borderRadius:12}}>
        <legend>{t("Publicación de la nueva versión")}</legend>
        <p style={ayuda}>{t("Al publicar, la versión anterior finalizará definitivamente. Los puntos incompletos no se transferirán. Las recompensas obtenidas conservarán su plazo individual de reclamación.")}</p>
           </fieldset>)}
      <div
        style={{
          background:
            "linear-gradient(125deg, light-dark(#CFFAFE, #164E63), light-dark(#FFFFFF, #111827) 85%)",
          border: "1px solid light-dark(#99D5CE, #23504F)",
          borderRadius: 16,
          padding: "24px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <span
            style={{
              color: colores.claro,
              fontSize: 11,
              letterSpacing: 2,
              fontWeight: 800,
            }}
          >
            FIDELIZAPRO
          </span>

          <h2
            style={{
              fontSize: "clamp(20px, 4vw, 28px)",
              lineHeight: 1.25,
              margin: "10px 0",
              color: colores.texto,
            }}
          >
            {t("Programas de fidelización")}</h2>

          <p
            style={{
              ...ayuda,
              color: "light-dark(#334155, #CBD5E1)",
            }}
          >{t("Convierte cada compra en una oportunidad para premiar a tus clientes.")}</p>
        </div>

        <span
          aria-hidden="true"
          style={{
            fontSize: 42,
            color: colores.dorado,
          }}
        >
          🎁
        </span>
      </div>

      <div
        style={{
          background: colores.tarjeta,
          borderRadius: 14,
          padding: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <strong>
              {t("Progreso de configuración")}</strong>

            <p style={ayuda}>
              {cantidadCompletas} {t("de 4 secciones completadas")}</p>
          </div>

          <strong
            style={{
              color: colores.claro,
              fontSize: 26,
            }}
          >
            {porcentaje}%
          </strong>
        </div>

        <div
          role="progressbar"
          aria-label={t("Progreso de configuración")}
          aria-valuenow={porcentaje}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{
            display: "flex",
            gap: 5,
            marginTop: 14,
          }}
        >
          {completas.map((completa, indice) => (
            <div
              key={indice}
              style={{
                flex: 1,
                height: 7,
                borderRadius: 20,
                background: completa
                  ? colores.turquesa
                  : colores.borde,
                transition: "background 180ms ease",
              }}
            />
          ))}
        </div>
      </div>

      {bloqueo && (
        <div
          role="alert"
          style={{
            ...panel,
            borderColor: "light-dark(#B91C1C, #991B1B)",
            color: colores.rojo,
          }}
        >
          {t(bloqueo)}
        </div>
      )}

      {pendiente && (
        <div
          style={{
            ...panel,
            background: "light-dark(#FFFBEB, #25231B)",
            borderColor: "light-dark(#D6B66C, #78602F)",
            display: "grid",
            gap: 12,
          }}
        >
          <strong
            style={{
              color: colores.dorado,
            }}
          >
            {t("Solicitud pendiente de confirmación")}</strong>

          <p style={ayuda}>
            {t("Operación:")}{" "}
            {t(nombreOperacion(pendiente))}
          </p>

          <p style={ayuda}>
            La solicitud está protegida. Consulta
            su estado, reintenta con el mismo
            identificador o cancélala antes de
            iniciar otra operación.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 10,
            }}
          >
            <button
              type="button"
              disabled={ocupado || !!bloqueo}
              onClick={consultarSolicitud}
              style={{
                ...boton,
                background: "light-dark(#CCFBF1, #164E4A)",
                color: colores.claro,
              }}
            >
              {t("Consultar estado")}</button>

            <button
              type="button"
              disabled={ocupado || !!bloqueo}
              onClick={reintentarSolicitud}
              style={{
                ...boton,
                background: "light-dark(#CBD5E1, #334155)",
                color: colores.texto,
              }}
            >
              {t("Reintentar solicitud")}</button>

            <button
              type="button"
              disabled={ocupado || !!bloqueo}
              onClick={cancelarSolicitud}
              style={{
                ...boton,
                background: "light-dark(#FEE2E2, #451A1A)",
                color: colores.rojo,
              }}
            >
              {t("Cancelar solicitud")}</button>
          </div>
        </div>
      )}

      {secciones.map((seccion, indice) => {
        const abierta =
          seccionAbierta === indice;

        const completada =
          indice < 4
            ? completas[indice]
            : configuracionCompleta;

        return (
          <div
            key={t(seccion.titulo)}
            style={{
              background: abierta
                ? "light-dark(#E6FFFA, #12252F)"
                : colores.fondo,
              border: `1px solid ${
                abierta
                  ? colores.turquesa
                  : "light-dark(#CBD5E1, #334155)"
              }`,
              borderRadius: 14,
              overflow: "hidden",
              transition: "border-color 180ms ease",
            }}
          >
            <button
              type="button"
              id={`${prefijo}-titulo-${indice}`}
              aria-expanded={abierta}
              aria-controls={`${prefijo}-contenido-${indice}`}
              onClick={() =>
                setSeccionAbierta(
                  abierta ? null : indice
                )
              }
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                textAlign: "left",
                gap: 12,
                padding: 15,
                border: 0,
                background: "transparent",
                color: colores.texto,
                cursor: "pointer",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  flexShrink: 0,
                  width: 44,
                  height: 44,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: 12,
                  background: abierta
                    ? "light-dark(#CCFBF1, #164E4A)"
                    : colores.tarjeta,
                  color:
                    indice === 2
                      ? colores.dorado
                      : colores.claro,
                  fontSize: 24,
                }}
              >
                {seccion.icono}
              </span>

              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                }}
              >
                <strong
                  style={{
                    display: "block",
                    color: abierta
                      ? colores.claro
                      : colores.texto,
                    fontSize: 14,
                  }}
                >
                  {indice + 1}. {t(seccion.titulo)}
                </strong>

                <span
                  style={{
                    ...ayuda,
                    display: "block",
                    marginTop: 4,
                  }}
                >
                  {t(seccion.descripcion)}
                </span>

                <span
                  style={{
                    display: "block",
                    marginTop: 5,
                    fontSize: 11,
                    color: completada
                      ? colores.verde
                      : colores.rojo,
                  }}
                >
                  {completada
                    ? t("✓ Completado")
                    : indice === 4
                    ? t("Pendiente de revisión")
                    : t("Pendiente de completar")}
                </span>
              </span>

              {completada && (
                <span
                  aria-hidden="true"
                  style={{
                    color: colores.verde,
                    fontSize: 20,
                  }}
                >
                  ✓
                </span>
              )}

              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke={colores.turquesa}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  flexShrink: 0,
                  transform: abierta
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition: "transform 180ms ease",
                }}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {abierta && (
              <div
                id={`${prefijo}-contenido-${indice}`}
                role="region"
                aria-labelledby={`${prefijo}-titulo-${indice}`}
                style={{
                  borderTop: "1px solid light-dark(#99D5CE, #23504F)",
                  padding: 18,
                  display: "grid",
                  gap: 18,
                }}
              >
                <span
                  style={{
                    color: colores.claro,
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: 1,
                  }}
                >
                  {indice < 4
                    ? `${t("PASO")} 0${indice + 1} / 04`
                    : t("RESUMEN DEL PROGRAMA")}
                </span>

                <fieldset
                  disabled={formularioBloqueado}
                  style={{
                    border: 0,
                    padding: 0,
                    margin: 0,
                    minWidth: 0,
                  }}
                >
                  {renderizarSeccion(indice)}
                </fieldset>

                {indice < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      continuar(indice)
                    }
                    style={{
                      ...boton,
                      width: "100%",
                      background:
                        completas[indice]
                          ? colores.turquesa
                          : "light-dark(#CBD5E1, #334155)",
                      color:
                        completas[indice]
                          ? "#071D1B"
                          : colores.texto,
                    }}
                  >
                    {completas[indice]
                      ? "Continuar →"
                      : t("Revisar campos pendientes")}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {mensaje && (
        <div
          role="status"
          aria-live="polite"
          style={{
            ...panel,
            background: "light-dark(#D1FAE5, #123333)",
            color: colores.verde,
            lineHeight: 1.6,
          }}
        >
          {t(mensaje)}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            ...panel,
            borderColor: "light-dark(#B91C1C, #991B1B)",
            background: "light-dark(#FEF2F2, #301B24)",
            color: colores.rojo,
            lineHeight: 1.6,
          }}
        >
          {t(error)}
        </div>
      )}

      {ocupado && (
        <p
          role="status"
          style={{
            ...ayuda,
            color: colores.claro,
          }}
        >{t("Procesando solicitud segura. No cierres esta página.")}</p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 10,
        }}
      >
        <button
          type="button"
          disabled={formularioBloqueado}
          onClick={limpiarFormulario}
          style={{
            ...boton,
            background: colores.tarjeta,
            border: "1px solid light-dark(#94A3B8, #475569)",
            color: colores.texto,
            opacity: formularioBloqueado ? 0.5 : 1,
            cursor: formularioBloqueado
              ? "not-allowed"
              : "pointer",
          }}
        >
          {programaId ? t("Cancelar edición") : t("Limpiar formulario")}
        </button>

        <button
          type="button"
                    disabled={
            formularioBloqueado ||
            !configuracionCompleta ||
            programas.some(
              (p) =>
                p.id === programaId &&
                p.estado === "Activo"
            )
          }
          onClick={() => guardarPrograma(false)}
          style={{
            ...boton,
            background:
              formularioBloqueado ||
              !configuracionCompleta
                ? "light-dark(#CBD5E1, #334155)"
                : "light-dark(#CCFBF1, #164E4A)",
            color:
              formularioBloqueado ||
              !configuracionCompleta
                ? colores.secundario
                : colores.claro,
            cursor:
              formularioBloqueado ||
              !configuracionCompleta
                ? "not-allowed"
                : "pointer",
          }}
        >
          {t("Guardar borrador")}</button>

        <button
          type="button"
          disabled={
            formularioBloqueado ||
            !configuracionCompleta
          }
          onClick={() => guardarPrograma(true)}
          style={{
            ...boton,
            background:
              formularioBloqueado ||
              !configuracionCompleta
                ? "light-dark(#CBD5E1, #334155)"
                : colores.turquesa,
            color:
              formularioBloqueado ||
              !configuracionCompleta
                ? colores.secundario
                : "#071D1B",
            cursor:
              formularioBloqueado ||
              !configuracionCompleta
                ? "not-allowed"
                : "pointer",
          }}
        >
                    {programas.some(
            (p) =>
              p.id === programaId &&
              p.estado === "Activo"
          )
            ? t("Guardar cambios")
            : t("Guardar y publicar")}
        </button>
      </div>

      <p style={ayuda}>
        <span style={{ color: colores.rojo }}>
          *
        </span>{" "}
        {t("Campos obligatorios.")}</p>

      <p
        style={{
          ...ayuda,
          color: colores.dorado,
        }}
      >
        {t("Las operaciones se procesan mediante solicitudes identificadas individualmente. No elimines los datos del navegador mientras exista una solicitud pendiente.")}
      </p>
    </section>
    </div>
    <section
      aria-label={vistaHistorial ? t("Historial de fidelización") : t("Mis programas de fidelización")}
      style={{
        marginTop: 24,
        background: "light-dark(#FFFFFF, #0B1120)",
        border: "1px solid light-dark(#CBD5E1, #334155)",
        borderRadius: 20,
        padding: "clamp(12px, 3vw, 24px)",
        display: "grid",
        gap: 18,
        minWidth: 0,
      }}
    >
      <div
        style={{
          background:
            "linear-gradient(125deg, light-dark(#CFFAFE, #164E63), light-dark(#FFFFFF, #111827) 85%)",
          border: "1px solid light-dark(#99D5CE, #23504F)",
          borderRadius: 16,
          padding: 20,
        }}
      >
        <span
          style={{
            color: "light-dark(#0F766E, #5EEAD4)",
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 2,
          }}
        >
          FIDELIZAPRO
        </span>

        <h3
          style={{
            fontSize: 24,
            margin: "10px 0",
          }}
        >
          {vistaHistorial ? t("Historial") : t("Mis programas")}
        </h3>

        <p
          style={{
            color: "light-dark(#334155, #CBD5E1)",
            fontSize: 13,
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          {vistaHistorial ? t("Consulta programas pendientes de cierre y finalizados. Las recompensas conservan su plazo individual.") : t("Consulta programas activos, programados y borradores de tu negocio.")}
        </p>
      </div>

      {errorConsultaProgramas ? (
        <p
          role="alert"
          style={{
            color: "light-dark(#B91C1C, #FCA5A5)",
            lineHeight: 1.6,
          }}
        >
          No se pudieron consultar
          los programas registrados.
          Actualiza la página.
        </p>
      ) : (
        <>
          {listadoIncompleto && (
            <p
              role="alert"
              style={{
                color: "light-dark(#92400E, #F5B942)",
                fontSize: 13,
              }}
            >
              El listado está incompleto.
              No utilices estos resultados
              como un inventario definitivo.
            </p>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 120px), 1fr))",
              gap: 10,
            }}
          >
            {[
              {
                nombre: "Activos",
                cantidad:
                  programas.filter(
                    (programa) =>
                      programa.estado === "Activo"
                  ).length,
                color: "light-dark(#047857, #34D399)",
              },
              {
                nombre: "Borradores",
                cantidad:
                  programas.filter(
                    (programa) =>
                      programa.estado === "Borrador"
                  ).length,
                color: "light-dark(#1D4ED8, #93C5FD)",
              },
              {
                nombre: "Pendientes de cierre",
                cantidad:
                  programas.filter(
                    (programa) =>
                      programa.estado === "En transición" || programa.estado === "Pendiente de cierre automático"
                  ).length,
                color: "light-dark(#92400E, #F5B942)",
              },
              {
                nombre: "Finalizados",
                cantidad:
                  programas.filter(
                    (programa) =>
                      Boolean(
                        programa.closed_at
                      )
                  ).length,
                color: "light-dark(#475569, #9CA3AF)",
              },
            ].filter(r => vistaHistorial ? ["Pendientes de cierre", "Finalizados"].includes(r.nombre) : ["Activos", "Borradores"].includes(r.nombre)).map((resumen) => (
              <div
                key={t(resumen.nombre)}
                style={{
                  background: "light-dark(#F1F5F9, #1F2937)",
                  border: "1px solid light-dark(#CBD5E1, #374151)",
                  borderRadius: 12,
                  padding: 14,
                }}
              >
                <span
                  style={{
                    color: "light-dark(#334155, #CBD5E1)",
                    fontSize: 12,
                  }}
                >
                  {t(resumen.nombre)}
                </span>

                <strong
                  style={{
                    display: "block",
                    fontSize: 26,
                    color: resumen.color,
                    marginTop: 8,
                  }}
                >
                  {resumen.cantidad}
                </strong>
              </div>
            ))}
          </div>

          {vistaHistorial && <div style={grupo}>
            <label>{t("Buscar en historial")}<input style={campo} value={busquedaHistorial} onChange={e => { setBusquedaHistorial(e.target.value); setPaginaHistorial(1); }} placeholder={t("Programa o recompensa")} /></label>
            <label>{t("Estado")}<select style={campo} value={filtroHistorial} onChange={e => { setFiltroHistorial(e.target.value); setPaginaHistorial(1); }}><option value="">{t("Todos")}</option>{Array.from(new Set(historicos.map(p => p.estado))).map(estado => <option key={estado} value={estado}>{t(estado === "En transición" ? "Pendiente de cierre" : estado)}</option>)}</select></label>
          </div>}
          {programasVisibles.length === 0 ? (
            <div
              style={{
                background: "light-dark(#FFFFFF, #111827)",
                border: "1px dashed light-dark(#94A3B8, #475569)",
                borderRadius: 16,
                padding: 28,
                textAlign: "center",
              }}
            >
              <span
                aria-hidden="true"
                style={{ fontSize: 38 }}
              >
                🎁
              </span>

              <h4
                style={{
                  fontSize: 18,
                  margin: "14px 0 8px",
                }}
              >
                {vistaHistorial ? t("No hay resultados en el historial") : t("Aún no tienes programas activos o borradores")}
              </h4>

              <p
                style={{
                  color: "light-dark(#475569, #9CA3AF)",
                  fontSize: 13,
                  lineHeight: 1.6,
                }}
              >
                {vistaHistorial ? t("Prueba otro filtro o consulta más adelante.") : t("Configura un programa utilizando el formulario superior.")}
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
                gap: 14,
              }}
            >
              {programasVisibles.map(
                (programa) => {
                  const estado =
                    coloresEstado(programa.estado);

                  const regla =
                    reglas.find(
                      (item) =>
                        item.id ===
                        programa.rule_id
                    );

                  return (
                    <article
                      key={programa.id}
                      style={{
                        background: "light-dark(#FFFFFF, #111827)",
                        border: "1px solid light-dark(#CBD5E1, #374151)",
                        borderRadius: 16,
                        padding: 18,
                        minWidth: 0,
                        overflowWrap: "anywhere",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent:
                            "space-between",
                          flexWrap: "wrap",
                          gap: 8,
                        }}
                      >
                        <span
                          style={{
                            color: estado.color,
                            background: estado.fondo,
                            borderRadius: 20,
                            padding: "6px 10px",
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {t(programa.estado === "En transición" ? "Pendiente de cierre" : programa.estado)}
                        </span>

                        <span
                          style={{
                            color: "light-dark(#475569, #9CA3AF)",
                            fontSize: 12,
                          }}
                        >
                          {t("Versión")}{" "}
                          {programa.version_number}
                        </span>
                      </div>

                      <h4
                        style={{
                          fontSize: 19,
                          margin: "16px 0 8px",
                          color: "light-dark(#111827, #F9FAFB)",
                        }}
                      >
                        {programa.name}
                      </h4>

                      {programa.description && (
                        <p
                          style={{
                            color: "light-dark(#475569, #9CA3AF)",
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          {programa.description}
                        </p>
                      )}

                      <div
                        style={{
                          background: "light-dark(#F1F5F9, #1F2937)",
                          borderRadius: 12,
                          padding: 12,
                          marginTop: 14,
                          fontSize: 13,
                          lineHeight: 1.7,
                        }}
                      >
                        <p>
                          {t("Regla:")}{" "}
                          <strong>
                            {regla?.name ||
                              t("No disponible")}
                          </strong>
                        </p>

                        <p>
                          {t("Meta:")}{" "}
                          <strong
                            style={{
                              color: "light-dark(#0F766E, #5EEAD4)",
                            }}
                          >
                            {programa.target_quantity}
                          </strong>
                        </p>

                        <p>
                          {t("Vigencia:")}{" "}
                          <strong>
                            {programa.expires_at
                              ? formatearFecha(
                                  programa.expires_at,
                                  zonaHoraria, idioma
                                )
                              : t("Sin vencimiento")}
                          </strong>
                        </p>
                      </div>

                      <div
                        style={{
                          background: "light-dark(#FFFBEB, #25231B)",
                          border: "1px solid light-dark(#D6B66C, #78602F)",
                          borderRadius: 12,
                          padding: 14,
                          marginTop: 12,
                        }}
                      >
                        <div style={{display:"flex",alignItems:"center",gap:12}}>
                        <ImagenRecompensa ruta={programa.reward_image_path} negocioId={negocioId} supabase={supabase} />
                        <div style={{minWidth:0}}>
                        <span
                          style={{
                            color: "light-dark(#92400E, #F5B942)",
                            fontSize: 12,
                          }}
                        >
                          {t("Recompensa")}</span>

                        <strong
                          style={{
                            display: "block",
                            marginTop: 6,
                            color: "light-dark(#92400E, #F5B942)",
                          }}
                        >
                          {programa.reward_name}
                        </strong>

                        <p
                          style={{
                            color: "light-dark(#334155, #CBD5E1)",
                            fontSize: 12,
                            lineHeight: 1.6,
                          }}
                        >
                          {t("Plazo de reclamación:")}{" "}
                          {programa.reward_claim_days}{" "}{t("días desde su obtención.")}</p>
                        </div>
                        </div>
                      </div>

                      {programa.closing_at &&
                        !programa.closed_at && (
                          <div
                            style={{
                              background: "light-dark(#FEF3C7, #422F18)",
                              border: "1px solid light-dark(#D6B66C, #78602F)",
                              borderRadius: 12,
                              padding: 14,
                              marginTop: 12,
                              color: "light-dark(#92400E, #F5B942)",
                              fontSize: 13,
                              lineHeight: 1.6,
                            }}
                          >
                            <strong>{t("Pendiente de cierre definitivo")}</strong>

                            <p>{t("La acumulación está bloqueada. El cierre histórico está pendiente de confirmación por el sistema.")}</p>

                            <p>{t("Las recompensas obtenidas conservan su plazo individual.")}</p>
                          </div>
                        )}

                      {programa.closed_at && (
                        <p
                          style={{
                            color: "light-dark(#475569, #9CA3AF)",
                            fontSize: 12,
                            lineHeight: 1.6,
                          }}
                        >{t("Finalizado:")}{" "}
                          {formatearFecha(
                            programa.closed_at,
                            zonaHoraria, idioma
                          )}
                        </p>
                      )}
                      {vistaHistorial && programa.published_at && (
                        <div style={{display:"grid", gap:10, marginTop:14}}>
                          <button type="button" disabled={formularioBloqueado || !ampliacionPermitida} onClick={() => void consultarAmpliacion(programa)} style={{...boton, background:"#2563EB", color:"#FFFFFF", opacity:formularioBloqueado ? 0.65 : 1}}>
                            {t("Ampliar plazo de reclamación")}</button>
                          {ampliacionPermitida && ampliacion?.id === programa.id && <div style={{...panel, display:"grid", gap:10}}>
                            <strong style={{color:colores.claro}}>{t("Ampliar plazo de reclamación")}</strong>
                            <p style={ayuda}>{t("Versión")}{programa.version_number} · {ampliacion.cantidad}{t("recompensas elegibles")}</p>
                            <label style={etiqueta} htmlFor={`extra-${programa.id}`}>{t("Días adicionales")}</label>
                            <input id={`extra-${programa.id}`} style={campo} type="number" min={1} max={2147483647} step={1} value={diasExtra} disabled={formularioBloqueado} onChange={e => setDiasExtra(e.target.value)} placeholder={t("Escribe la cantidad de días")} />
                            <p style={ayuda}>{t("Solo se amplían las recompensas vigentes de esta tarjeta. No cambia la acumulación.")}</p>
                            <button type="button" style={{...boton, background:colores.borde,color:colores.texto}} disabled={formularioBloqueado} onClick={() => {setAmpliacion(null);setDiasExtra("");}}>{t("Cancelar")}</button>
                            <button type="button" style={{...boton, background:"#2563EB",color:"white"}} disabled={formularioBloqueado || !/^[0-9]+$/.test(diasExtra) || !enteroPositivo(Number(diasExtra))} onClick={() => void confirmarExtra(programa)}>{t("Ampliar plazo")}</button>
                          </div>}
                          <button type="button" disabled={formularioBloqueado} onClick={() => void reutilizarPrograma(programa)} style={{...boton, background:"#0F766E", color:"#FFFFFF", opacity:formularioBloqueado ? 0.65 : 1}}>
                            {t("Reutilizar programa")}</button>
                        </div>
                      )}
                      {!vistaHistorial && <AccionesPrograma
                          programaId={programa.id}
                          nombre={programa.name}
                          estado={programa.estado === "En transición" ? "Pendiente de cierre" : programa.estado}
                          bloqueado={formularioBloqueado}
                          onAccion={administrar}
                        />}
                      </article>
                  );
                }
              )}
            </div>
          )}
          {vistaHistorial && paginasHistorial > 1 && <div style={{display:"flex", gap:12, alignItems:"center", flexWrap:"wrap"}}><button type="button" style={campo} disabled={paginaActual <= 1} onClick={() => setPaginaHistorial(paginaActual - 1)}>{t("Anterior")}</button><span>{t("Página")}{paginaActual} {t("de")}{paginasHistorial}</span><button type="button" style={campo} disabled={paginaActual >= paginasHistorial} onClick={() => setPaginaHistorial(paginaActual + 1)}>{t("Siguiente")}</button></div>}
        </>
      )}
    </section>
    </div>
    </>
  );
}
