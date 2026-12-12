"use client";

import { useEffect, useRef, useState } from "react";
import { useIdiomaPanel } from "../EstructuraPanel";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Regla = {
  id: string;
  name: string;
  rule_type: string;
  is_active: boolean;
  minimum_amount: number | null;
  maximum_amount: number | null;
  currency_code: string | null;
  service_name: string | null;
  required_months: number | null;
  grace_months: number;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  moneda: string;
  reglas: Regla[];
};

const traducciones: Record<string, readonly string[]> = {
  "Valor de compra": [
    "Valor de compra",
    "Purchase amount",
    "Valor da compra",
    "Montant d’achat",
    "Importo di acquisto"
  ],
  "Acumula según el importe de la compra.": [
    "Acumula según el importe de la compra.",
    "Earn based on purchase amount.",
    "Acumula conforme o valor da compra.",
    "Cumule selon le montant d’achat.",
    "Accumula in base all’importo di acquisto."
  ],
  "Compras superiores a un importe determinado.": [
    "Compras superiores a un importe determinado.",
    "Purchases above a specified amount.",
    "Compras acima de um valor definido.",
    "Achats au-dessus d’un montant défini.",
    "Acquisti superiori a un importo definito."
  ],
  "Ej. Compras frecuentes": [
    "Ej. Compras frecuentes",
    "E.g. Frequent purchases",
    "Ex. Compras frequentes",
    "Ex. Achats fréquents",
    "Es. Acquisti frequenti"
  ],
  "Servicio elegible": [
    "Servicio elegible",
    "Eligible service",
    "Serviço elegível",
    "Service éligible",
    "Servizio idoneo"
  ],
  "Acumula por un servicio específico.": [
    "Acumula por un servicio específico.",
    "Earn for a specific service.",
    "Acumula por um serviço específico.",
    "Cumule pour un service précis.",
    "Accumula per un servizio specifico."
  ],
  "Cortes de cabello, reparaciones o servicios de mensajería.": [
    "Cortes de cabello, reparaciones o servicios de mensajería.",
    "Haircuts, repairs or courier services.",
    "Cortes de cabelo, reparos ou entregas.",
    "Coupes de cheveux, réparations ou livraisons.",
    "Tagli di capelli, riparazioni o consegne."
  ],
  "Ej. Servicios de mensajería": [
    "Ej. Servicios de mensajería",
    "E.g. Courier services",
    "Ex. Serviços de entrega",
    "Ex. Services de livraison",
    "Es. Servizi di consegna"
  ],
  "Compra confirmada": [
    "Compra confirmada",
    "Confirmed purchase",
    "Compra confirmada",
    "Achat confirmé",
    "Acquisto confermato"
  ],
  "Acumula por cada compra confirmada.": [
    "Acumula por cada compra confirmada.",
    "Earn for each confirmed purchase.",
    "Acumula por cada compra confirmada.",
    "Cumule pour chaque achat confirmé.",
    "Accumula per ogni acquisto confermato."
  ],
  "Cada compra válida cuenta para obtener una recompensa.": [
    "Cada compra válida cuenta para obtener una recompensa.",
    "Each valid purchase counts toward a reward.",
    "Cada compra válida conta para uma recompensa.",
    "Chaque achat valide compte pour une récompense.",
    "Ogni acquisto valido conta per un premio."
  ],
  "Ej. Clientes compradores": [
    "Ej. Clientes compradores",
    "E.g. Purchasing customers",
    "Ex. Clientes compradores",
    "Ex. Clients acheteurs",
    "Es. Clienti acquirenti"
  ],
  "Visita confirmada": [
    "Visita confirmada",
    "Confirmed visit",
    "Visita confirmada",
    "Visite confirmée",
    "Visita confermata"
  ],
  "Acumula por cada visita confirmada.": [
    "Acumula por cada visita confirmada.",
    "Earn for each confirmed visit.",
    "Acumula por cada visita confirmada.",
    "Cumule pour chaque visite confirmée.",
    "Accumula per ogni visita confermata."
  ],
  "Premia a los clientes que visitan frecuentemente tu negocio.": [
    "Premia a los clientes que visitan frecuentemente tu negocio.",
    "Reward frequent visitors.",
    "Premia clientes que visitam frequentemente seu negócio.",
    "Récompense les visiteurs réguliers.",
    "Premia i clienti che visitano spesso il negozio."
  ],
  "Ej. Visitas frecuentes": [
    "Ej. Visitas frecuentes",
    "E.g. Frequent visits",
    "Ex. Visitas frequentes",
    "Ex. Visites fréquentes",
    "Es. Visite frequenti"
  ],
  "Renovaciones mensuales": [
    "Renovaciones mensuales",
    "Monthly renewals",
    "Renovações mensais",
    "Renouvellements mensuels",
    "Rinnovi mensili"
  ],
  "Premia la continuidad de pagos mensuales.": [
    "Premia la continuidad de pagos mensuales.",
    "Reward consecutive monthly payments.",
    "Premia a continuidade dos pagamentos mensais.",
    "Récompense la continuité des paiements mensuels.",
    "Premia la continuità dei pagamenti mensili."
  ],
  "Completar seis mensualidades para obtener un beneficio.": [
    "Completar seis mensualidades para obtener un beneficio.",
    "Complete six monthly payments to earn a benefit.",
    "Complete seis mensalidades para obter um benefício.",
    "Effectuez six paiements mensuels pour obtenir un avantage.",
    "Completa sei mensilità per ottenere un vantaggio."
  ],
  "Ej. Membresía mensual": [
    "Ej. Membresía mensual",
    "E.g. Monthly membership",
    "Ex. Mensalidade",
    "Ex. Abonnement mensuel",
    "Es. Abbonamento mensile"
  ],
  "Cantidad de productos": [
    "Cantidad de productos",
    "Product quantity",
    "Quantidade de produtos",
    "Quantité de produits",
    "Quantità di prodotti"
  ],
  "Acumula según las unidades adquiridas.": [
    "Acumula según las unidades adquiridas.",
    "Earn based on units purchased.",
    "Acumula conforme as unidades adquiridas.",
    "Cumule selon les unités achetées.",
    "Accumula in base alle unità acquistate."
  ],
  "Comprar diez unidades para obtener una recompensa.": [
    "Comprar diez unidades para obtener una recompensa.",
    "Buy ten units to earn a reward.",
    "Compre dez unidades para obter uma recompensa.",
    "Achetez dix unités pour obtenir une récompense.",
    "Acquista dieci unità per ottenere un premio."
  ],
  "Ej. Compras por unidades": [
    "Ej. Compras por unidades",
    "E.g. Unit purchases",
    "Ex. Compras por unidades",
    "Ex. Achats par unité",
    "Es. Acquisti per unità"
  ],
  "Reglas de fidelización": [
    "Reglas de fidelización",
    "Loyalty rules",
    "Regras de fidelidade",
    "Règles de fidélité",
    "Regole fedeltà"
  ],
  "Selecciona el tipo de regla que deseas crear para premiar a tus clientes.": [
    "Selecciona el tipo de regla que deseas crear para premiar a tus clientes.",
    "Choose the rule type to reward your customers.",
    "Selecione o tipo de regra para premiar seus clientes.",
    "Choisissez le type de règle pour récompenser vos clients.",
    "Scegli il tipo di regola per premiare i clienti."
  ],
  "Tipos de reglas de fidelización": [
    "Tipos de reglas de fidelización",
    "Loyalty rule types",
    "Tipos de regras de fidelidade",
    "Types de règles de fidélité",
    "Tipi di regole fedeltà"
  ],
  "✓ Seleccionada": [
    "✓ Seleccionada",
    "✓ Selected",
    "✓ Selecionada",
    "✓ Sélectionnée",
    "✓ Selezionata"
  ],
  "Seleccionar regla": [
    "Seleccionar regla",
    "Select rule",
    "Selecionar regra",
    "Sélectionner la règle",
    "Seleziona regola"
  ],
  "Editar regla": [
    "Editar regla",
    "Edit rule",
    "Editar regra",
    "Modifier la règle",
    "Modifica regola"
  ],
  "Crear nueva regla": [
    "Crear nueva regla",
    "Create new rule",
    "Criar nova regra",
    "Créer une règle",
    "Crea nuova regola"
  ],
  "Tipo de regla seleccionado": [
    "Tipo de regla seleccionado",
    "Selected rule type",
    "Tipo de regra selecionado",
    "Type de règle sélectionné",
    "Tipo di regola selezionato"
  ],
  "Nombre personalizado de la regla": [
    "Nombre personalizado de la regla",
    "Custom rule name",
    "Nome personalizado da regra",
    "Nom personnalisé de la règle",
    "Nome personalizzato della regola"
  ],
  "Escribe el nombre de tu regla": [
    "Escribe el nombre de tu regla",
    "Enter your rule name",
    "Digite o nome da regra",
    "Saisissez le nom de la règle",
    "Inserisci il nome della regola"
  ],
  "Moneda del negocio:": [
    "Moneda del negocio:",
    "Business currency:",
    "Moeda do negócio:",
    "Devise du commerce :",
    "Valuta dell’attività:"
  ],
  "Compra mínima": [
    "Compra mínima",
    "Minimum purchase",
    "Compra mínima",
    "Achat minimum",
    "Acquisto minimo"
  ],
  "Compra máxima (opcional)": [
    "Compra máxima (opcional)",
    "Maximum purchase (optional)",
    "Compra máxima (opcional)",
    "Achat maximum (facultatif)",
    "Acquisto massimo (facoltativo)"
  ],
  "Ingresa el importe mínimo": [
    "Ingresa el importe mínimo",
    "Enter minimum amount",
    "Insira o valor mínimo",
    "Saisissez le montant minimum",
    "Inserisci l’importo minimo"
  ],
  "Ingresa el importe máximo": [
    "Ingresa el importe máximo",
    "Enter maximum amount",
    "Insira o valor máximo",
    "Saisissez le montant maximum",
    "Inserisci l’importo massimo"
  ],
  "Si no deseas establecer un límite máximo, deja ese campo vacío.": [
    "Si no deseas establecer un límite máximo, deja ese campo vacío.",
    "Leave blank if no maximum applies.",
    "Deixe vazio se não houver limite máximo.",
    "Laissez vide si aucun maximum ne s’applique.",
    "Lascia vuoto se non vuoi un limite massimo."
  ],
  "Nombre del servicio elegible": [
    "Nombre del servicio elegible",
    "Eligible service name",
    "Nome do serviço elegível",
    "Nom du service éligible",
    "Nome del servizio idoneo"
  ],
  "Ej. Corte de cabello o servicio de entrega": [
    "Ej. Corte de cabello o servicio de entrega",
    "E.g. Haircut or delivery",
    "Ex. Corte de cabelo ou entrega",
    "Ex. Coupe de cheveux ou livraison",
    "Es. Taglio di capelli o consegna"
  ],
  "Cada compra confirmada podrá generar una acumulación según el programa.": [
    "Cada compra confirmada podrá generar una acumulación según el programa.",
    "Each confirmed purchase can earn progress according to the program.",
    "Cada compra confirmada poderá gerar acúmulo conforme o programa.",
    "Chaque achat confirmé peut générer un cumul selon le programme.",
    "Ogni acquisto confermato può generare accumulo secondo il programma."
  ],
  "Cada visita confirmada podrá generar una acumulación según el programa.": [
    "Cada visita confirmada podrá generar una acumulación según el programa.",
    "Each confirmed visit can earn progress according to the program.",
    "Cada visita confirmada poderá gerar acúmulo conforme o programa.",
    "Chaque visite confirmée peut générer un cumul selon le programme.",
    "Ogni visita confermata può generare accumulo secondo il programma."
  ],
  "Cada unidad adquirida contará para el progreso del programa. Por ejemplo, cuatro productos equivalen a cuatro unidades.": [
    "Cada unidad adquirida contará para el progreso del programa. Por ejemplo, cuatro productos equivalen a cuatro unidades.",
    "Each purchased unit counts toward program progress. Four products equal four units.",
    "Cada unidade adquirida conta para o progresso. Quatro produtos equivalem a quatro unidades.",
    "Chaque unité achetée compte pour la progression. Quatre produits valent quatre unités.",
    "Ogni unità acquistata conta per il progresso. Quattro prodotti equivalgono a quattro unità."
  ],
  "Meses requeridos para obtener el beneficio": [
    "Meses requeridos para obtener el beneficio",
    "Months required to earn the benefit",
    "Meses necessários para obter o benefício",
    "Mois requis pour obtenir l’avantage",
    "Mesi richiesti per ottenere il vantaggio"
  ],
  "Cantidad de meses requeridos": [
    "Cantidad de meses requeridos",
    "Required number of months",
    "Quantidade de meses necessários",
    "Nombre de mois requis",
    "Numero di mesi richiesti"
  ],
  "meses": [
    "meses",
    "months",
    "meses",
    "mois",
    "mesi"
  ],
  "Cantidad personalizada de meses": [
    "Cantidad personalizada de meses",
    "Custom number of months",
    "Quantidade personalizada de meses",
    "Nombre personnalisé de mois",
    "Numero personalizzato di mesi"
  ],
  "Meses de gracia permitidos por ciclo": [
    "Meses de gracia permitidos por ciclo",
    "Grace months allowed per cycle",
    "Meses de tolerância permitidos por ciclo",
    "Mois de grâce autorisés par cycle",
    "Mesi di tolleranza consentiti per ciclo"
  ],
  "Sin meses de gracia": [
    "Sin meses de gracia",
    "No grace months",
    "Sem meses de tolerância",
    "Aucun mois de grâce",
    "Nessun mese di tolleranza"
  ],
  "1 mes de gracia": [
    "1 mes de gracia",
    "1 grace month",
    "1 mês de tolerância",
    "1 mois de grâce",
    "1 mese di tolleranza"
  ],
  "2 meses de gracia": [
    "2 meses de gracia",
    "2 grace months",
    "2 meses de tolerância",
    "2 mois de grâce",
    "2 mesi di tolleranza"
  ],
  "Los meses de gracia son acumulativos durante el ciclo. Si se supera el límite, se reinicia el progreso incompleto. El historial y los beneficios ya obtenidos se conservan.": [
    "Los meses de gracia son acumulativos durante el ciclo. Si se supera el límite, se reinicia el progreso incompleto. El historial y los beneficios ya obtenidos se conservan.",
    "Grace months accumulate during the cycle. Exceeding the limit resets incomplete progress. History and earned benefits are retained.",
    "Os meses de tolerância são cumulativos no ciclo. Se o limite for excedido, o progresso incompleto é reiniciado. O histórico e os benefícios obtidos são mantidos.",
    "Les mois de grâce se cumulent pendant le cycle. Au-delà de la limite, la progression incomplète est réinitialisée. L’historique et les avantages acquis sont conservés.",
    "I mesi di tolleranza si cumulano nel ciclo. Superato il limite, il progresso incompleto si azzera. Lo storico e i vantaggi ottenuti restano."
  ],
  "Procesando...": [
    "Procesando...",
    "Processing...",
    "Processando...",
    "Traitement...",
    "Elaborazione..."
  ],
  "Guardar cambios": [
    "Guardar cambios",
    "Save changes",
    "Salvar alterações",
    "Enregistrer les modifications",
    "Salva modifiche"
  ],
  "Crear regla": [
    "Crear regla",
    "Create rule",
    "Criar regra",
    "Créer la règle",
    "Crea regola"
  ],
  "Limpiar formulario": [
    "Limpiar formulario",
    "Clear form",
    "Limpar formulário",
    "Effacer le formulaire",
    "Svuota modulo"
  ],
  "Solicitud de guardado pendiente": [
    "Solicitud de guardado pendiente",
    "Pending save request",
    "Solicitação de salvamento pendente",
    "Demande d’enregistrement en attente",
    "Richiesta di salvataggio in sospeso"
  ],
  "No crees otra solicitud hasta confirmar el resultado de la anterior.": [
    "No crees otra solicitud hasta confirmar el resultado de la anterior.",
    "Do not create another request until the previous result is confirmed.",
    "Não crie outra solicitação até confirmar o resultado anterior.",
    "Ne créez pas de nouvelle demande avant de confirmer le résultat précédent.",
    "Non creare un’altra richiesta prima di confermare il risultato precedente."
  ],
  "Consultar estado": [
    "Consultar estado",
    "Check status",
    "Consultar status",
    "Consulter le statut",
    "Verifica stato"
  ],
  "Reintentar guardado": [
    "Reintentar guardado",
    "Retry save",
    "Tentar salvar novamente",
    "Réessayer l’enregistrement",
    "Riprova salvataggio"
  ],
  "Cancelar solicitud pendiente": [
    "Cancelar solicitud pendiente",
    "Cancel pending request",
    "Cancelar solicitação pendente",
    "Annuler la demande en attente",
    "Annulla richiesta in sospeso"
  ],
  "Reglas registradas": [
    "Reglas registradas",
    "Registered rules",
    "Regras cadastradas",
    "Règles enregistrées",
    "Regole registrate"
  ],
  "Todavía no hay reglas registradas.": [
    "Todavía no hay reglas registradas.",
    "No rules registered yet.",
    "Ainda não há regras cadastradas.",
    "Aucune règle enregistrée pour le moment.",
    "Nessuna regola registrata."
  ],
  "Activa": [
    "Activa",
    "Active",
    "Ativa",
    "Active",
    "Attiva"
  ],
  "Inactiva": [
    "Inactiva",
    "Inactive",
    "Inativa",
    "Inactive",
    "Inattiva"
  ],
  "Desactivar regla": [
    "Desactivar regla",
    "Deactivate rule",
    "Desativar regra",
    "Désactiver la règle",
    "Disattiva regola"
  ],
  "Activar regla": [
    "Activar regla",
    "Activate rule",
    "Ativar regra",
    "Activer la règle",
    "Attiva regola"
  ],
  "Eliminar regla": [
    "Eliminar regla",
    "Delete rule",
    "Excluir regra",
    "Supprimer la règle",
    "Elimina regola"
  ],
  "La solicitud guardada no es válida.": [
    "La solicitud guardada no es válida.",
    "The saved request is invalid.",
    "A solicitação salva é inválida.",
    "La demande enregistrée est invalide.",
    "La richiesta salvata non è valida."
  ],
  "No se pudo recuperar el estado local. Actualiza la página antes de continuar.": [
    "No se pudo recuperar el estado local. Actualiza la página antes de continuar.",
    "Could not recover local state. Refresh before continuing.",
    "Não foi possível recuperar o estado local. Atualize a página antes de continuar.",
    "Impossible de récupérer l’état local. Actualisez la page avant de continuer.",
    "Impossibile recuperare lo stato locale. Aggiorna la pagina prima di continuare."
  ],
  "La sesión cambió. Actualiza la página.": [
    "La sesión cambió. Actualiza la página.",
    "Your session changed. Refresh the page.",
    "A sessão mudou. Atualize a página.",
    "La session a changé. Actualisez la page.",
    "La sessione è cambiata. Aggiorna la pagina."
  ],
  "Utiliza un navegador compatible con el guardado seguro.": [
    "Utiliza un navegador compatible con el guardado seguro.",
    "Use a browser that supports secure saving.",
    "Use um navegador compatível com o salvamento seguro.",
    "Utilisez un navigateur compatible avec l’enregistrement sécurisé.",
    "Usa un browser compatibile con il salvataggio sicuro."
  ],
  "No se pudo confirmar la operación.": [
    "No se pudo confirmar la operación.",
    "Could not confirm the operation.",
    "Não foi possível confirmar a operação.",
    "Impossible de confirmer l’opération.",
    "Impossibile confermare l’operazione."
  ],
  "La solicitud pendiente no es válida.": [
    "La solicitud pendiente no es válida.",
    "The pending request is invalid.",
    "A solicitação pendente é inválida.",
    "La demande en attente est invalide.",
    "La richiesta in sospeso non è valida."
  ],
  "Existe otra solicitud pendiente.": [
    "Existe otra solicitud pendiente.",
    "Another request is pending.",
    "Existe outra solicitação pendente.",
    "Une autre demande est en attente.",
    "Un’altra richiesta è in sospeso."
  ],
  "No se pudo confirmar el resultado original.": [
    "No se pudo confirmar el resultado original.",
    "Could not confirm the original result.",
    "Não foi possível confirmar o resultado original.",
    "Impossible de confirmer le résultat initial.",
    "Impossibile confermare il risultato originale."
  ],
  "La regla confirmada no coincide con la solicitud.": [
    "La regla confirmada no coincide con la solicitud.",
    "The confirmed rule does not match the request.",
    "A regra confirmada não corresponde à solicitação.",
    "La règle confirmée ne correspond pas à la demande.",
    "La regola confermata non corrisponde alla richiesta."
  ],
  "Regla guardada correctamente.": [
    "Regla guardada correctamente.",
    "Rule saved successfully.",
    "Regra salva com sucesso.",
    "Règle enregistrée avec succès.",
    "Regola salvata correttamente."
  ],
  "Solicitud cancelada correctamente.": [
    "Solicitud cancelada correctamente.",
    "Request cancelled successfully.",
    "Solicitação cancelada com sucesso.",
    "Demande annulée avec succès.",
    "Richiesta annullata correttamente."
  ],
  "No hay un guardado confirmado. Puedes reintentar o cancelar la solicitud.": [
    "No hay un guardado confirmado. Puedes reintentar o cancelar la solicitud.",
    "No confirmed save. You can retry or cancel the request.",
    "Não há salvamento confirmado. Você pode tentar novamente ou cancelar.",
    "Aucun enregistrement confirmé. Vous pouvez réessayer ou annuler la demande.",
    "Nessun salvataggio confermato. Puoi riprovare o annullare la richiesta."
  ],
  "El servidor devolvió un estado no reconocido.": [
    "El servidor devolvió un estado no reconocido.",
    "The server returned an unknown status.",
    "O servidor retornou um estado desconhecido.",
    "Le serveur a renvoyé un état inconnu.",
    "Il server ha restituito uno stato sconosciuto."
  ],
  "No se confirmó el guardado. Consulta el estado o reintenta la solicitud original.": [
    "No se confirmó el guardado. Consulta el estado o reintenta la solicitud original.",
    "Save not confirmed. Check status or retry the original request.",
    "Salvamento não confirmado. Consulte o status ou tente novamente a solicitação original.",
    "Enregistrement non confirmé. Consultez le statut ou réessayez la demande initiale.",
    "Salvataggio non confermato. Verifica lo stato o riprova la richiesta originale."
  ],
  "Primero debes resolver la solicitud pendiente.": [
    "Primero debes resolver la solicitud pendiente.",
    "Resolve the pending request first.",
    "Resolva primeiro a solicitação pendente.",
    "Résolvez d’abord la demande en attente.",
    "Risolvi prima la richiesta in sospeso."
  ],
  "Escribe un nombre válido para la regla.": [
    "Escribe un nombre válido para la regla.",
    "Enter a valid rule name.",
    "Digite um nome válido para a regra.",
    "Saisissez un nom de règle valide.",
    "Inserisci un nome valido per la regola."
  ],
  "Tipo de regla no válido.": [
    "Tipo de regla no válido.",
    "Invalid rule type.",
    "Tipo de regra inválido.",
    "Type de règle invalide.",
    "Tipo di regola non valido."
  ],
  "Revisa los importes mínimo y máximo.": [
    "Revisa los importes mínimo y máximo.",
    "Check the minimum and maximum amounts.",
    "Revise os valores mínimo e máximo.",
    "Vérifiez les montants minimum et maximum.",
    "Controlla gli importi minimo e massimo."
  ],
  "Escribe un servicio válido.": [
    "Escribe un servicio válido.",
    "Enter a valid service.",
    "Digite um serviço válido.",
    "Saisissez un service valide.",
    "Inserisci un servizio valido."
  ],
  "Revisa los meses requeridos y los meses de gracia.": [
    "Revisa los meses requeridos y los meses de gracia.",
    "Check required and grace months.",
    "Revise os meses necessários e de tolerância.",
    "Vérifiez les mois requis et de grâce.",
    "Controlla i mesi richiesti e di tolleranza."
  ],
  "No se pudo consultar la solicitud.": [
    "No se pudo consultar la solicitud.",
    "Could not check the request.",
    "Não foi possível consultar a solicitação.",
    "Impossible de consulter la demande.",
    "Impossibile consultare la richiesta."
  ],
  "¿Deseas cancelar la solicitud pendiente? Si ya fue guardada, se conservará el resultado original.": [
    "¿Deseas cancelar la solicitud pendiente? Si ya fue guardada, se conservará el resultado original.",
    "Cancel the pending request? If already saved, the original result will be retained.",
    "Cancelar a solicitação pendente? Se já foi salva, o resultado original será mantido.",
    "Annuler la demande en attente ? Si elle a déjà été enregistrée, le résultat initial sera conservé.",
    "Annullare la richiesta in sospeso? Se già salvata, il risultato originale sarà conservato."
  ],
  "No se pudo confirmar la cancelación.": [
    "No se pudo confirmar la cancelación.",
    "Could not confirm cancellation.",
    "Não foi possível confirmar o cancelamento.",
    "Impossible de confirmer l’annulation.",
    "Impossibile confermare l’annullamento."
  ],
  "Resuelve primero la solicitud pendiente.": [
    "Resuelve primero la solicitud pendiente.",
    "Resolve the pending request first.",
    "Resolva primeiro a solicitação pendente.",
    "Résolvez d’abord la demande en attente.",
    "Risolvi prima la richiesta in sospeso."
  ],
  "No se pudo confirmar el cambio de estado. Revisa las dependencias de la regla.": [
    "No se pudo confirmar el cambio de estado. Revisa las dependencias de la regla.",
    "Could not confirm status change. Check rule dependencies.",
    "Não foi possível confirmar a alteração de status. Revise as dependências da regra.",
    "Impossible de confirmer le changement d’état. Vérifiez les dépendances de la règle.",
    "Impossibile confermare il cambio di stato. Controlla le dipendenze della regola."
  ],
  "El estado recibido no coincide con el solicitado.": [
    "El estado recibido no coincide con el solicitado.",
    "The returned status does not match the requested status.",
    "O estado recebido não corresponde ao solicitado.",
    "L’état reçu ne correspond pas à celui demandé.",
    "Lo stato ricevuto non corrisponde a quello richiesto."
  ],
  "Regla activada correctamente.": [
    "Regla activada correctamente.",
    "Rule activated successfully.",
    "Regra ativada com sucesso.",
    "Règle activée avec succès.",
    "Regola attivata correttamente."
  ],
  "Regla desactivada correctamente.": [
    "Regla desactivada correctamente.",
    "Rule deactivated successfully.",
    "Regra desativada com sucesso.",
    "Règle désactivée avec succès.",
    "Regola disattivata correttamente."
  ],
  "No se pudo eliminar la regla. Verifica sus dependencias y permisos.": [
    "No se pudo eliminar la regla. Verifica sus dependencias y permisos.",
    "Could not delete the rule. Check dependencies and permissions.",
    "Não foi possível excluir a regra. Verifique dependências e permissões.",
    "Impossible de supprimer la règle. Vérifiez les dépendances et autorisations.",
    "Impossibile eliminare la regola. Verifica dipendenze e autorizzazioni."
  ],
  "No se pudo confirmar la eliminación.": [
    "No se pudo confirmar la eliminación.",
    "Could not confirm deletion.",
    "Não foi possível confirmar a exclusão.",
    "Impossible de confirmer la suppression.",
    "Impossibile confermare l’eliminazione."
  ],
  "Regla eliminada correctamente.": [
    "Regla eliminada correctamente.",
    "Rule deleted successfully.",
    "Regra excluída com sucesso.",
    "Règle supprimée avec succès.",
    "Regola eliminata correttamente."
  ],
  "¿Deseas activar la regla {nombre}?": [
    "¿Deseas activar la regla {nombre}?",
    "Activate rule {nombre}?",
    "Ativar a regra {nombre}?",
    "Activer la règle {nombre} ?",
    "Attivare la regola {nombre}?"
  ],
  "¿Deseas desactivar la regla {nombre}?": [
    "¿Deseas desactivar la regla {nombre}?",
    "Deactivate rule {nombre}?",
    "Desativar a regra {nombre}?",
    "Désactiver la règle {nombre} ?",
    "Disattivare la regola {nombre}?"
  ],
  "¿Deseas eliminar la regla {nombre}? Esta acción no se puede deshacer.": [
    "¿Deseas eliminar la regla {nombre}? Esta acción no se puede deshacer.",
    "Delete rule {nombre}? This cannot be undone.",
    "Excluir a regra {nombre}? Esta ação não pode ser desfeita.",
    "Supprimer la règle {nombre} ? Cette action est irréversible.",
    "Eliminare la regola {nombre}? Questa azione è irreversibile."
  ]
};

const tiposReglas = [
  {
    id: "purchase_amount",
    nombre: "Valor de compra",
    icono: "💰",
    descripcion: "Acumula según el importe de la compra.",
    ejemplo: "Compras superiores a un importe determinado.",
    nombreEjemplo: "Ej. Compras frecuentes",
  },
  {
    id: "eligible_service",
    nombre: "Servicio elegible",
    icono: "✂️",
    descripcion: "Acumula por un servicio específico.",
    ejemplo: "Cortes de cabello, reparaciones o servicios de mensajería.",
    nombreEjemplo: "Ej. Servicios de mensajería",
  },
  {
    id: "confirmed_purchase",
    nombre: "Compra confirmada",
    icono: "🛍️",
    descripcion: "Acumula por cada compra confirmada.",
    ejemplo: "Cada compra válida cuenta para obtener una recompensa.",
    nombreEjemplo: "Ej. Clientes compradores",
  },
  {
    id: "confirmed_visit",
    nombre: "Visita confirmada",
    icono: "📍",
    descripcion: "Acumula por cada visita confirmada.",
    ejemplo: "Premia a los clientes que visitan frecuentemente tu negocio.",
    nombreEjemplo: "Ej. Visitas frecuentes",
  },
  {
    id: "consecutive_months",
    nombre: "Renovaciones mensuales",
    icono: "📅",
    descripcion: "Premia la continuidad de pagos mensuales.",
    ejemplo: "Completar seis mensualidades para obtener un beneficio.",
    nombreEjemplo: "Ej. Membresía mensual",
  },
  {
    id: "product_quantity",
    nombre: "Cantidad de productos",
    icono: "📦",
    descripcion: "Acumula según las unidades adquiridas.",
    ejemplo: "Comprar diez unidades para obtener una recompensa.",
    nombreEjemplo: "Ej. Compras por unidades",
  },
];

const estiloCampo = {
  width: "100%",
  boxSizing: "border-box" as const,
  background: "var(--fp-field)",
  color: "var(--fp-text)",
  border: "1px solid var(--fp-border)",
  borderRadius: "8px",
  padding: "12px",
  marginTop: "8px",
  marginBottom: "18px",
  fontSize: "14px",
  fontFamily: "inherit",
  minHeight: "44px",
  colorScheme: "inherit" as const,
};

type SolicitudRegla = {
  p_business_id: string;
  p_expected_user_id: string;
  p_request_id: string;
  p_rule_id: string | null;
  p_rule_type: string;
  p_name: string;
  p_minimum_amount: number | null;
  p_maximum_amount: number | null;
  p_service_name: string | null;
  p_required_months: number | null;
  p_grace_months: number;
};

export default function FormularioReglas({
  negocioId,
  usuarioId,
  moneda,
  reglas,
}: Props) {
  const router = useRouter();
  const idioma = useIdiomaPanel();
  const indice = Math.max(0, ["es", "en", "pt", "fr", "it"].indexOf(idioma.toLowerCase()));
  const t = (texto: string) => traducciones[texto]?.[indice] ?? texto;

  const [supabase] = useState(() => createClient());

  const [reglaId, setReglaId] = useState("");
  const [tipo, setTipo] = useState("confirmed_purchase");
  const [nombre, setNombre] = useState("");
  const [minimo, setMinimo] = useState("");
  const [maximo, setMaximo] = useState("");
  const [servicio, setServicio] = useState("");
  const [meses, setMeses] = useState("3");
  const [gracia, setGracia] = useState("0");

  const [ocupado, setOcupado] = useState(false);
  const [preparado, setPreparado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const [pendiente, setPendiente] =
    useState<SolicitudRegla | null>(null);

  const bloqueo = useRef(false);

  const clave =
    `fidelizapro-regla-pendiente-${negocioId}-${usuarioId}`;

  const bloqueado =
    ocupado || !preparado || pendiente !== null;

  const reglaSeleccionada = tiposReglas.find(
    (regla) => regla.id === tipo
  );

  useEffect(() => {
    setPreparado(false);
    setPendiente(null);

    function cargarPendiente() {
      try {
        const guardado = localStorage.getItem(clave);

        if (guardado) {
          const solicitud = JSON.parse(guardado);

          if (
            solicitud.p_business_id !== negocioId ||
            solicitud.p_expected_user_id !== usuarioId ||
            typeof solicitud.p_request_id !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              solicitud.p_request_id
            )
          ) {
            throw new Error(
              "La solicitud guardada no es válida."
            );
          }

          setPendiente(solicitud);
        } else {
          setPendiente(null);
        }

        setPreparado(true);
      } catch {
        setPreparado(false);
        setError(
          "No se pudo recuperar el estado local. Actualiza la página antes de continuar."
        );
      }
    }

    cargarPendiente();

    function actualizarDesdeOtraPestana(
      evento: StorageEvent
    ) {
      if (
        evento.key === clave ||
        evento.key === null
      ) {
        cargarPendiente();
      }
    }

    window.addEventListener(
      "storage",
      actualizarDesdeOtraPestana
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (
          evento === "SIGNED_OUT" ||
          (
            sesion &&
            sesion.user.id !== usuarioId
          )
        ) {
          setPreparado(false);
          setError(
            "La sesión cambió. Actualiza la página."
          );
        }
      }
    );

    return () => {
      window.removeEventListener(
        "storage",
        actualizarDesdeOtraPestana
      );
      subscription.unsubscribe();
    };
  }, [clave, negocioId, usuarioId, supabase]);

  function limpiarFormulario() {
    setReglaId("");
    setTipo("confirmed_purchase");
    setNombre("");
    setMinimo("");
    setMaximo("");
    setServicio("");
    setMeses("3");
    setGracia("0");
  }

  function editarRegla(regla: Regla) {
    if (bloqueado) return;

    setMensaje("");
    setError("");
    setReglaId(regla.id);
    setTipo(regla.rule_type);
    setNombre(regla.name);
    setMinimo(
      regla.minimum_amount === null
        ? ""
        : String(regla.minimum_amount)
    );
    setMaximo(
      regla.maximum_amount === null
        ? ""
        : String(regla.maximum_amount)
    );
    setServicio(regla.service_name || "");
    setMeses(String(regla.required_months || 3));
    setGracia(String(regla.grace_months || 0));
  }

  async function verificarSesion() {
    const { data, error } =
      await supabase.auth.getUser();

    if (
      error ||
      !data.user ||
      data.user.id !== usuarioId
    ) {
      throw new Error(
        "La sesión cambió. Actualiza la página."
      );
    }
  }

  async function ejecutarAccion(
    accion: () => Promise<void>
  ) {
    if (bloqueo.current || !preparado) return;

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      if (!navigator.locks) {
        throw new Error(
          "Utiliza un navegador compatible con el guardado seguro."
        );
      }

      await navigator.locks.request(
        clave,
        async () => {
          await verificarSesion();
          await accion();
        }
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? (Object.prototype.hasOwnProperty.call(traducciones, e.message) ? e.message : "No se pudo confirmar la operación.")
          : "No se pudo confirmar la operación."
      );
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  function leerSolicitud(): SolicitudRegla | null {
    const guardado = localStorage.getItem(clave);

    if (!guardado) return null;

    const solicitud = JSON.parse(guardado);

    if (
      solicitud.p_business_id !== negocioId ||
      solicitud.p_expected_user_id !== usuarioId ||
      typeof solicitud.p_request_id !== "string"
    ) {
      throw new Error(
        "La solicitud pendiente no es válida."
      );
    }

    return solicitud;
  }

  function finalizarSolicitud(
    solicitud: SolicitudRegla
  ) {
    const actual = leerSolicitud();

    if (
      actual &&
      actual.p_request_id !== solicitud.p_request_id
    ) {
      throw new Error(
        "Existe otra solicitud pendiente."
      );
    }

    localStorage.removeItem(clave);
    setPendiente(null);
  }

  function confirmarResultado(
    data: any,
    solicitud: SolicitudRegla
  ) {
    if (
      !data ||
      data.business_id !== negocioId ||
      data.request_id !== solicitud.p_request_id
    ) {
      throw new Error(
        "No se pudo confirmar el resultado original."
      );
    }

    if (data.status === "saved") {
      if (
        typeof data.rule_id !== "string" ||
        data.rule_type !== solicitud.p_rule_type ||
        data.grace_months !== solicitud.p_grace_months ||
        (
          solicitud.p_rule_id &&
          data.rule_id !== solicitud.p_rule_id
        )
      ) {
        throw new Error(
          "La regla confirmada no coincide con la solicitud."
        );
      }

      finalizarSolicitud(solicitud);
      limpiarFormulario();
      setMensaje("Regla guardada correctamente.");
      router.refresh();
      return;
    }

    if (
      data.status === "cancelled" ||
      data.status === "already_cancelled"
    ) {
      finalizarSolicitud(solicitud);
      setMensaje(
        "Solicitud cancelada correctamente."
      );
      router.refresh();
      return;
    }

    if (data.status === "not_found") {
      setMensaje(
        "No hay un guardado confirmado. Puedes reintentar o cancelar la solicitud."
      );
      return;
    }

    throw new Error(
      "El servidor devolvió un estado no reconocido."
    );
  }

  async function enviarSolicitud(
    solicitud: SolicitudRegla
  ) {
    const { data, error } = await supabase.rpc(
      "guardar_regla_fidelizacion_segura",
      solicitud
    );

    if (error) {
      throw new Error(
        "No se confirmó el guardado. Consulta el estado o reintenta la solicitud original."
      );
    }

    confirmarResultado(data, solicitud);
  }

  async function guardarRegla() {
    await ejecutarAccion(async () => {
      const existente = leerSolicitud();

      if (existente) {
        setPendiente(existente);

        throw new Error(
          "Primero debes resolver la solicitud pendiente."
        );
      }

      if (
        !nombre.trim() ||
        nombre.trim().length > 120
      ) {
        throw new Error(
          "Escribe un nombre válido para la regla."
        );
      }

      if (
        !tiposReglas.some(
          (regla) => regla.id === tipo
        )
      ) {
        throw new Error("Tipo de regla no válido.");
      }

      let valorMinimo: number | null = null;
      let valorMaximo: number | null = null;
      let nombreServicio: string | null = null;
      let cantidadMeses: number | null = null;
      let mesesGracia = 0;

      if (tipo === "purchase_amount") {
        valorMinimo = Number(minimo);

        valorMaximo =
          maximo.trim() === ""
            ? null
            : Number(maximo);

        if (
          minimo.trim() === "" ||
          !Number.isFinite(valorMinimo) ||
          valorMinimo < 0 ||
          (
            valorMaximo !== null &&
            (
              !Number.isFinite(valorMaximo) ||
              valorMaximo < valorMinimo
            )
          )
        ) {
          throw new Error(
            "Revisa los importes mínimo y máximo."
          );
        }
      }

      if (tipo === "eligible_service") {
        nombreServicio = servicio.trim();

        if (
          !nombreServicio ||
          nombreServicio.length > 120
        ) {
          throw new Error(
            "Escribe un servicio válido."
          );
        }
      }

      if (tipo === "consecutive_months") {
        cantidadMeses = Number(meses);
        mesesGracia = Number(gracia);

        if (
          !Number.isInteger(cantidadMeses) ||
          cantidadMeses < 1 ||
          cantidadMeses > 2147483647 ||
          ![0, 1, 2].includes(mesesGracia)
        ) {
          throw new Error(
            "Revisa los meses requeridos y los meses de gracia."
          );
        }
      }

      const solicitud: SolicitudRegla = {
        p_business_id: negocioId,
        p_expected_user_id: usuarioId,
        p_request_id: crypto.randomUUID(),
        p_rule_id: reglaId || null,
        p_rule_type: tipo,
        p_name: nombre.trim(),
        p_minimum_amount: valorMinimo,
        p_maximum_amount: valorMaximo,
        p_service_name: nombreServicio,
        p_required_months: cantidadMeses,
        p_grace_months: mesesGracia,
      };

      localStorage.setItem(
        clave,
        JSON.stringify(solicitud)
      );

      setPendiente(solicitud);

      await enviarSolicitud(solicitud);
    });
  }

  async function recuperarSolicitud() {
    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);
        router.refresh();
        return;
      }

      const { data, error } = await supabase.rpc(
        "consultar_estado_guardado_regla",
        {
          p_business_id: negocioId,
          p_expected_user_id: usuarioId,
          p_request_id: solicitud.p_request_id,
        }
      );

      if (error) {
        throw new Error(
          "No se pudo consultar la solicitud."
        );
      }

      confirmarResultado(data, solicitud);
    });
  }

  async function reintentarSolicitud() {
    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);
        router.refresh();
        return;
      }

      await enviarSolicitud(solicitud);
    });
  }

  async function cancelarSolicitud() {
    if (
      !window.confirm(
        t("¿Deseas cancelar la solicitud pendiente? Si ya fue guardada, se conservará el resultado original.")
      )
    ) {
      return;
    }

    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (!solicitud) {
        setPendiente(null);
        router.refresh();
        return;
      }

      const { data, error } = await supabase.rpc(
        "cancelar_solicitud_guardado_regla",
        {
          p_business_id: negocioId,
          p_expected_user_id: usuarioId,
          p_request_id: solicitud.p_request_id,
          p_reason: "Cancelada por el administrador",
        }
      );

      if (error) {
        throw new Error(
          "No se pudo confirmar la cancelación."
        );
      }

      confirmarResultado(data, solicitud);
    });
  }

  async function cambiarEstado(regla: Regla) {
    if (bloqueado) return;

    const nuevoEstado = !regla.is_active;

    if (
      !window.confirm(
        t(nuevoEstado ? "¿Deseas activar la regla {nombre}?" : "¿Deseas desactivar la regla {nombre}?").replace("{nombre}", () => `"${regla.name}"`)
      )
    ) {
      return;
    }

    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (solicitud) {
        setPendiente(solicitud);

        throw new Error(
          "Resuelve primero la solicitud pendiente."
        );
      }

      const { data, error } = await supabase.rpc(
        "configurar_estado_regla_fidelizacion",
        {
          p_business_id: negocioId,
          p_rule_id: regla.id,
          p_is_active: nuevoEstado,
          p_expected_user_id: usuarioId,
        }
      );

      if (error) {
        router.refresh();

        throw new Error(
          "No se pudo confirmar el cambio de estado. Revisa las dependencias de la regla."
        );
      }

      if (data !== nuevoEstado) {
        router.refresh();

        throw new Error(
          "El estado recibido no coincide con el solicitado."
        );
      }

      setMensaje(
        nuevoEstado
          ? "Regla activada correctamente."
          : "Regla desactivada correctamente."
      );

           router.refresh();
    });
  }

  async function eliminarRegla(regla: Regla) {
    if (bloqueado || regla.is_active) return;

    if (
      !window.confirm(
        t("¿Deseas eliminar la regla {nombre}? Esta acción no se puede deshacer.").replace("{nombre}", () => `"${regla.name}"`)
      )
    ) {
      return;
    }

    await ejecutarAccion(async () => {
      const solicitud = leerSolicitud();

      if (solicitud) {
        setPendiente(solicitud);

        throw new Error(
          "Resuelve primero la solicitud pendiente."
        );
      }

      const { data, error } = await supabase.rpc(
        "eliminar_regla_fidelizacion_segura",
        {
          p_business_id: negocioId,
          p_rule_id: regla.id,
          p_expected_user_id: usuarioId,
        }
      );

      if (error) {
        router.refresh();

        throw new Error(
          "No se pudo eliminar la regla. Verifica sus dependencias y permisos."
        );
      }

      if (
        !data ||
        data.business_id !== negocioId ||
        data.rule_id !== regla.id ||
        !["deleted", "already_deleted"].includes(
          data.status
        )
      ) {
        router.refresh();

        throw new Error(
          "No se pudo confirmar la eliminación."
        );
      }

      setMensaje("Regla eliminada correctamente.");

      router.refresh();
    });
  }

  return (
    <section
      style={{
        background: "var(--fp-surface-alt)",
        border: "1px solid var(--fp-border)",
        borderRadius: "16px",
        padding: "clamp(14px, 3vw, 24px)",
        marginTop: "24px",
        boxSizing: "border-box",
        minWidth: 0,
        width: "100%",
      }}
    >
      <h3
        style={{
          fontSize: "22px",
          color: "var(--fp-text)",
          margin: "0 0 12px",
        }}
      >{t("Reglas de fidelización")}</h3>

      <p
        style={{
          color: "var(--fp-muted)",
          fontSize: "14px",
          lineHeight: 1.6,
          margin: "0 0 20px",
        }}
      >{t("Selecciona el tipo de regla que deseas crear para premiar a tus clientes.")}</p>

      <div
        role="group"
        aria-label={t("Tipos de reglas de fidelización")}
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, max(200px, calc((100% - 24px) / 3))), 1fr))",
          gap: "12px",
          margin: "24px 0",
          alignItems: "stretch",
        }}
      >
        {tiposReglas.map((regla) => {
          const seleccionada = tipo === regla.id;

          return (
            <button
              key={regla.id}
              type="button"
              disabled={bloqueado}
              aria-pressed={seleccionada}
              onClick={() => setTipo(regla.id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                gap: "10px",
                background: seleccionada
                  ? "light-dark(#E0F7F3, #123333)"
                  : "var(--fp-field)",
                color: "var(--fp-text)",
                border: seleccionada
                  ? "2px solid #14B8A6"
                  : "2px solid var(--fp-border)",
                borderRadius: "14px",
                padding: "16px",
                cursor: bloqueado
                  ? "not-allowed"
                  : "pointer",
                opacity: bloqueado ? 0.6 : 1,
                textAlign: "left",
                fontFamily: "inherit",
                minWidth: 0,
                minHeight: "172px",
                boxSizing: "border-box",
                transition:
                  "background 150ms ease, border-color 150ms ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    fontSize: "29px",
                    lineHeight: 1.2,
                  }}
                >
                  {regla.icono}
                </span>

                <span
                  aria-hidden="true"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "23px",
                    height: "23px",
                    minWidth: "23px",
                    boxSizing: "border-box",
                    borderRadius: "50%",
                    border: seleccionada
                      ? "2px solid #14B8A6"
                      : "2px solid #6B7280",
                    background: seleccionada
                      ? "#14B8A6"
                      : "transparent",
                    color: "#111827",
                    fontSize: "15px",
                    fontWeight: 800,
                  }}
                >
                  {seleccionada ? "✓" : ""}
                </span>
              </div>

              <strong
                style={{
                  fontSize: "14px",
                  lineHeight: 1.5,
                  color: seleccionada
                    ? "light-dark(#0F766E, #5EEAD4)"
                    : "var(--fp-text)",
                }}
              >
                {t(regla.nombre)}
              </strong>

              <span
                style={{
                  color: "var(--fp-muted)",
                  fontSize: "13px",
                  lineHeight: 1.6,
                  flex: 1,
                }}
              >
                {t(regla.descripcion)}
              </span>

              <span
                style={{
                  color: seleccionada
                    ? "light-dark(#0F766E, #5EEAD4)"
                    : "var(--fp-muted)",
                  fontSize: "12px",
                  fontWeight: 600,
                  paddingTop: "8px",
                  borderTop: seleccionada
                    ? "1px solid rgba(20,184,166,0.25)"
                    : "1px solid var(--fp-border)",
                }}
              >
                {seleccionada
                  ? t("✓ Seleccionada")
                  : t("Seleccionar regla")}
              </span>
            </button>
          );
        })}
      </div>

      <div
        style={{
          background: "var(--fp-field)",
          border: "1px solid var(--fp-border)",
          borderRadius: "14px",
          padding: "clamp(14px, 3vw, 24px)",
          minWidth: 0,
          boxSizing: "border-box",
        }}
      >
        <h4
          style={{
            color: "#14B8A6",
            fontSize: "17px",
            margin: "0 0 18px",
          }}
        >
          {reglaId ? t("Editar regla") : t("Crear nueva regla")}
        </h4>

        {reglaSeleccionada && (
          <div
            aria-live="polite"
            style={{
              background: "rgba(20,184,166,0.08)",
              border: "1px solid rgba(20,184,166,0.30)",
              borderRadius: "12px",
              padding: "16px",
              marginBottom: "24px",
            }}
          >
            <p
              style={{
                color: "var(--fp-muted)",
                fontSize: "12px",
                margin: "0 0 8px",
              }}
            >{t("Tipo de regla seleccionado")}</p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "8px",
              }}
            >
              <span
                aria-hidden="true"
                style={{ fontSize: "24px" }}
              >
                {reglaSeleccionada.icono}
              </span>

              <strong
                style={{
                  color: "light-dark(#0F766E, #5EEAD4)",
                  fontSize: "16px",
                }}
              >
                {t(reglaSeleccionada.nombre)}
              </strong>
            </div>

            <p
              style={{
                color: "var(--fp-text)",
                fontSize: "13px",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              {t(reglaSeleccionada.ejemplo)}
            </p>
          </div>
        )}

        <fieldset
          disabled={bloqueado}
          style={{
            border: "none",
            padding: 0,
            margin: 0,
            minWidth: 0,
            opacity: bloqueado ? 0.7 : 1,
          }}
        >
          <label htmlFor={`nombre-regla-${negocioId}`}>{t("Nombre personalizado de la regla")}</label>

          <input
            id={`nombre-regla-${negocioId}`}
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder={
              (reglaSeleccionada ? t(reglaSeleccionada.nombreEjemplo) : "") ||
              t("Escribe el nombre de tu regla")
            }
            maxLength={120}
            style={estiloCampo}
          />

          {tipo === "purchase_amount" && (
            <>
              <p
                style={{
                  color: "light-dark(#92400E, #F5B942)",
                  fontWeight: 600,
                  fontSize: "14px",
                  margin: "12px 0 20px",
                }}
              >
                {t("Moneda del negocio:")} {moneda}
              </p>

              <label htmlFor={`minimo-${negocioId}`}>{t("Compra mínima")}</label>

              <input
                id={`minimo-${negocioId}`}
                type="number"
                min="0"
                step="0.01"
                value={minimo}
                onChange={(e) => setMinimo(e.target.value)}
                placeholder={t("Ingresa el importe mínimo")}
                style={estiloCampo}
              />

              <label htmlFor={`maximo-${negocioId}`}>{t("Compra máxima (opcional)")}</label>

              <input
                id={`maximo-${negocioId}`}
                type="number"
                min="0"
                step="0.01"
                value={maximo}
                onChange={(e) => setMaximo(e.target.value)}
                placeholder={t("Ingresa el importe máximo")}
                style={estiloCampo}
              />

              <p
                style={{
                  color: "var(--fp-muted)",
                  fontSize: "12px",
                  lineHeight: 1.6,
                  margin: "0 0 12px",
                }}
              >{t("Si no deseas establecer un límite máximo, deja ese campo vacío.")}</p>
            </>
          )}

          {tipo === "eligible_service" && (
            <>
              <label htmlFor={`servicio-${negocioId}`}>{t("Nombre del servicio elegible")}</label>

              <input
                id={`servicio-${negocioId}`}
                type="text"
                value={servicio}
                maxLength={120}
                onChange={(e) => setServicio(e.target.value)}
                placeholder={t("Ej. Corte de cabello o servicio de entrega")}
                style={estiloCampo}
              />
            </>
          )}

          {tipo === "confirmed_purchase" && (
            <p
              style={{
                color: "light-dark(#047857, #6EE7B7)",
                fontSize: "14px",
                lineHeight: 1.6,
              }}
            >{t("Cada compra confirmada podrá generar una acumulación según el programa.")}</p>
          )}

          {tipo === "confirmed_visit" && (
            <p
              style={{
                color: "light-dark(#047857, #6EE7B7)",
                fontSize: "14px",
                lineHeight: 1.6,
              }}
            >{t("Cada visita confirmada podrá generar una acumulación según el programa.")}</p>
          )}

          {tipo === "product_quantity" && (
            <p
              style={{
                color: "light-dark(#047857, #6EE7B7)",
                fontSize: "14px",
                lineHeight: 1.6,
              }}
            >{t("Cada unidad adquirida contará para el progreso del programa. Por ejemplo, cuatro productos equivalen a cuatro unidades.")}</p>
          )}

          {tipo === "consecutive_months" && (
            <>
              <label>{t("Meses requeridos para obtener el beneficio")}</label>

              <div
                role="group"
                aria-label={t("Cantidad de meses requeridos")}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  margin: "12px 0",
                }}
              >
                {[3, 6, 9, 12].map((cantidad) => (
                  <button
                    key={cantidad}
                    type="button"
                    aria-pressed={
                      meses === String(cantidad)
                    }
                    onClick={() => setMeses(String(cantidad))}
                    style={{
                      background:
                        meses === String(cantidad)
                          ? "#14B8A6"
                          : "var(--fp-surface-alt)",
                      color:
                        meses === String(cantidad)
                          ? "#111827"
                          : "var(--fp-text)",
                      border: "1px solid var(--fp-border)",
                      borderRadius: "8px",
                      padding: "10px 16px",
                      cursor: bloqueado
                        ? "not-allowed"
                        : "pointer",
                    }}
                  >
                    {cantidad} {t("meses")}
                  </button>
                ))}
              </div>

              <label htmlFor={`meses-${negocioId}`}>{t("Cantidad personalizada de meses")}</label>

              <input
                id={`meses-${negocioId}`}
                type="number"
                min="1"
                step="1"
                value={meses}
                onChange={(e) => setMeses(e.target.value)}
                style={estiloCampo}
              />

              <label htmlFor={`gracia-${negocioId}`}>{t("Meses de gracia permitidos por ciclo")}</label>

              <select
                id={`gracia-${negocioId}`}
                value={gracia}
                onChange={(e) => setGracia(e.target.value)}
                style={estiloCampo}
              >
                <option value="0">{t("Sin meses de gracia")}</option>

                <option value="1">{t("1 mes de gracia")}</option>

                <option value="2">{t("2 meses de gracia")}</option>
              </select>

              <p
                style={{
                  color: "light-dark(#92400E, #F5B942)",
                  fontSize: "13px",
                  lineHeight: 1.6,
                }}
              >{t("Los meses de gracia son acumulativos durante el ciclo. Si se supera el límite, se reinicia el progreso incompleto. El historial y los beneficios ya obtenidos se conservan.")}</p>
            </>
          )}
        </fieldset>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            marginTop: "20px",
          }}
        >
          <button
            type="button"
            disabled={bloqueado}
            onClick={guardarRegla}
            style={{
              flex: "1 1 200px",
              background: "#14B8A6",
              color: "#111827",
              border: "none",
              borderRadius: "10px",
              padding: "14px",
              minHeight: "48px",
              fontSize: "14px",
              fontWeight: 700,
              fontFamily: "inherit",
              opacity: bloqueado ? 0.5 : 1,
              cursor: bloqueado
                ? "not-allowed"
                : "pointer",
            }}
          >
            {ocupado
              ? t("Procesando...")
              : reglaId
                ? t("Guardar cambios")
                : t("Crear regla")}
          </button>

          <button
            type="button"
            disabled={bloqueado}
            onClick={limpiarFormulario}
            style={{
              flex: "0 1 auto",
              background: "var(--fp-surface-alt)",
              color: "var(--fp-text)",
              border: "none",
              borderRadius: "10px",
              padding: "14px",
              minHeight: "48px",
              fontSize: "14px",
              fontFamily: "inherit",
              opacity: bloqueado ? 0.5 : 1,
              cursor: bloqueado
                ? "not-allowed"
                : "pointer",
            }}
          >{t("Limpiar formulario")}</button>
        </div>

        {mensaje && (
          <p
            role="status"
            style={{
              color: "light-dark(#047857, #6EE7B7)",
              lineHeight: 1.6,
            }}
          >
            {t(mensaje)}
          </p>
        )}

        {error && (
          <p
            role="alert"
            style={{
              color: "light-dark(#B91C1C, #FCA5A5)",
              lineHeight: 1.6,
            }}
          >
            {t(error)}
          </p>
        )}

        {pendiente && (
          <div
            style={{
              background: "var(--fp-surface-alt)",
              border: "1px solid light-dark(#92400E, #F5B942)",
              borderRadius: "10px",
              padding: "16px",
              marginTop: "16px",
            }}
          >
            <strong style={{ color: "light-dark(#92400E, #F5B942)" }}>{t("Solicitud de guardado pendiente")}</strong>

            <p>{t("No crees otra solicitud hasta confirmar el resultado de la anterior.")}</p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <button
                type="button"
                disabled={ocupado || !preparado}
                onClick={recuperarSolicitud}
                style={{
                  ...estiloCampo,
                  cursor:
                    ocupado || !preparado
                      ? "not-allowed"
                      : "pointer",
                }}
              >{t("Consultar estado")}</button>

              <button
                type="button"
                disabled={ocupado || !preparado}
                onClick={reintentarSolicitud}
                style={{
                  ...estiloCampo,
                  cursor:
                    ocupado || !preparado
                      ? "not-allowed"
                      : "pointer",
                }}
              >{t("Reintentar guardado")}</button>

              <button
                type="button"
                disabled={ocupado || !preparado}
                onClick={cancelarSolicitud}
                style={{
                  ...estiloCampo,
                  color: "light-dark(#B91C1C, #FCA5A5)",
                  cursor:
                    ocupado || !preparado
                      ? "not-allowed"
                      : "pointer",
                }}
              >{t("Cancelar solicitud pendiente")}</button>
            </div>
          </div>
        )}
      </div>

      <h4
        style={{
          marginTop: "32px",
          fontSize: "17px",
          color: "var(--fp-text)",
        }}
      >{t("Reglas registradas")}</h4>

      {reglas.length === 0 ? (
        <p style={{ color: "var(--fp-muted)" }}>{t("Todavía no hay reglas registradas.")}</p>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {reglas.map((regla) => (
            <article
              key={regla.id}
              style={{
                background: "var(--fp-field)",
                border: "1px solid var(--fp-border)",
                borderRadius: "12px",
                padding: "16px",
                minWidth: 0,
                overflowWrap: "anywhere",
              }}
            >
              <strong>{regla.name}</strong>

              <p style={{ color: "var(--fp-muted)" }}>
                {t(tiposReglas.find(
                  (tipoRegla) =>
                    tipoRegla.id === regla.rule_type
                )?.nombre || regla.rule_type)}
              </p>

              <p
                style={{
                  color: regla.is_active
                    ? "light-dark(#047857, #6EE7B7)"
                    : "light-dark(#92400E, #F5B942)",
                }}
              >
                {regla.is_active ? t("Activa") : t("Inactiva")}
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  disabled={bloqueado}
                  onClick={() => editarRegla(regla)}
                  style={{
                    background: "#2563EB",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    cursor: bloqueado
                      ? "not-allowed"
                      : "pointer",
                    opacity: bloqueado ? 0.5 : 1,
                  }}
                >{t("Editar regla")}</button>

                <button
                  type="button"
                  disabled={bloqueado}
                  onClick={() => cambiarEstado(regla)}
                  style={{
                    background: regla.is_active
                      ? "#92400E"
                      : "#047857",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    cursor: bloqueado
                      ? "not-allowed"
                      : "pointer",
                    opacity: bloqueado ? 0.5 : 1,
                  }}
                >
                                    {regla.is_active
                    ? t("Desactivar regla")
                    : t("Activar regla")}
                </button>

                {!regla.is_active && (
                  <button
                    type="button"
                    disabled={bloqueado}
                    onClick={() => eliminarRegla(regla)}
                    style={{
                      background: "#991B1B",
                      color: "#FFFFFF",
                      border: "1px solid #DC2626",
                      borderRadius: "8px",
                      padding: "10px 16px",
                      cursor: bloqueado
                        ? "not-allowed"
                        : "pointer",
                      opacity: bloqueado ? 0.5 : 1,
                    }}
                  >{t("Eliminar regla")}</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
