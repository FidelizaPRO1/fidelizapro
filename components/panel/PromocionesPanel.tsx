
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import { useIdiomaPanel } from "@/app/panel/EstructuraPanel";

import {
  Tag,
  Plus,
  RefreshCw,
  Image as ImageIcon,
  Eye,
  Pencil,
  Pause,
  Play,
  Archive,
  Trash2,
  CalendarDays,
  Clock,
  MessageCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Upload,
  Search,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  obtenerResumenPromociones,
  listarPromociones,
  guardarPromocion,
  cambiarEstadoPromocion,
  listarImagenesPromociones,
  subirImagenPromocion,
  eliminarImagenPromocion,
  urlImagenPromocion,
  calcularDescuento,
  nuevaSolicitud,
  nuevaSolicitudImagen,
  nuevaSolicitudEliminacion,
} from "@/lib/promociones/acciones";

import type {
  FiltroPromocion,
  AccionPromocion,
  SolicitudImagen,
  SolicitudEliminacion,
} from "@/lib/promociones/acciones";

type Registro = Record<string, unknown>;

type Pestana = "promociones" | "imagenes" | "cliente";

type Editor = {
  id: string | null;
  title: string;
  conditions: string;
  normalPrice: string;
  offerPrice: string;
  startDate: string;
  endDate: string;
  imagenExistente: boolean;
};

type Confirmacion =
  | {
      tipo: "estado";
      item: Registro;
      accion: AccionPromocion;
      titulo: string;
      mensaje: string;
    }
  | {
      tipo: "imagen";
      item: Registro;
      titulo: string;
      mensaje: string;
    };

const FILTROS: {
  value: FiltroPromocion;
  label: string;
}[] = [
  { value: "all", label: "Todas las promociones" },
  { value: "active", label: "Activas" },
  { value: "scheduled", label: "Programadas" },
  { value: "draft", label: "Borradores" },
  { value: "paused", label: "Pausadas" },
  { value: "ended", label: "Finalizadas" },
  { value: "expired", label: "Vencidas" },
  { value: "archived", label: "Archivadas" },
];

const ESTADOS: Record<string, string> = {
  active: "Activa",
  scheduled: "Programada",
  draft: "Borrador",
  paused: "Pausada",
  ended: "Finalizada",
  expired: "Vencida",
  archived: "Archivada",
  ready: "Disponible",
  reserved: "Pendiente de carga",
  deletion_pending: "Eliminación pendiente",
  deleted: "Eliminada",
};


// NEG-19.5.4: reuse the panel language context; no independent preferences.
const IDIOMAS_PROMO = ["EN", "PT", "FR", "IT"] as const;
const TEXTOS_PROMO: Record<string, readonly string[]> = {
  "Promociones": ["Promotions", "Promoções", "Promotions", "Promozioni"],
  "Crea ofertas atractivas e impulsa nuevas compras.": ["Create attractive offers and encourage new purchases.", "Crie ofertas atrativas e incentive novas compras.", "Créez des offres attractives et encouragez de nouveaux achats.", "Crea offerte interessanti e incentiva nuovi acquisti."],
  "Actualizar": ["Refresh", "Atualizar", "Actualiser", "Aggiorna"],
  "Nueva promoción": ["New promotion", "Nova promoção", "Nouvelle promotion", "Nuova promozione"],
  "Todas las promociones": ["All promotions", "Todas as promoções", "Toutes les promotions", "Tutte le promozioni"],
  "Activas": ["Active", "Ativas", "Actives", "Attive"],
  "Programadas": ["Scheduled", "Agendadas", "Planifiées", "Programmate"],
  "Borradores": ["Drafts", "Rascunhos", "Brouillons", "Bozze"],
  "Pausadas": ["Paused", "Pausadas", "En pause", "In pausa"],
  "Finalizadas": ["Ended", "Encerradas", "Terminées", "Concluse"],
  "Vencidas": ["Expired", "Expiradas", "Expirées", "Scadute"],
  "Archivadas": ["Archived", "Arquivadas", "Archivées", "Archiviate"],
  "Activa": ["Active", "Ativa", "Active", "Attiva"],
  "Programada": ["Scheduled", "Agendada", "Planifiée", "Programmata"],
  "Borrador": ["Draft", "Rascunho", "Brouillon", "Bozza"],
  "Pausada": ["Paused", "Pausada", "En pause", "In pausa"],
  "Finalizada": ["Ended", "Encerrada", "Terminée", "Conclusa"],
  "Vencida": ["Expired", "Expirada", "Expirée", "Scaduta"],
  "Archivada": ["Archived", "Arquivada", "Archivée", "Archiviata"],
  "Disponible": ["Available", "Disponível", "Disponible", "Disponibile"],
  "Pendiente de carga": ["Upload pending", "Envio pendente", "Téléversement en attente", "Caricamento in sospeso"],
  "Eliminación pendiente": ["Deletion pending", "Exclusão pendente", "Suppression en attente", "Eliminazione in sospeso"],
  "Eliminada": ["Deleted", "Excluída", "Supprimée", "Eliminata"],
  "Promociones activas": ["Active promotions", "Promoções ativas", "Promotions actives", "Promozioni attive"],
  "Próximas a vencer": ["Expiring soon", "Prestes a expirar", "Bientôt expirées", "In scadenza"],
  "Imágenes utilizadas: {used} de {max}": ["Images used: {used} of {max}", "Imagens usadas: {used} de {max}", "Images utilisées : {used} sur {max}", "Immagini utilizzate: {used} di {max}"],
  "{available} cupos disponibles · Optimización automática hasta 300 KB.": ["Available slots: {available} · Automatic optimization up to 300 KB.", "Vagas disponíveis: {available} · Otimização automática até 300 KB.", "Places disponibles : {available} · Optimisation automatique jusqu’à 300 Ko.", "Posti disponibili: {available} · Ottimizzazione automatica fino a 300 KB."],
  "Alcanzaste el límite. Elimina una imagen autorizada para liberar un cupo.": ["You have reached the limit. Delete an eligible image to free a slot.", "Limite atingido. Exclua uma imagem permitida para liberar uma vaga.", "Limite atteinte. Supprimez une image autorisée pour libérer une place.", "Limite raggiunto. Elimina un’immagine consentita per liberare un posto."],
  "Gestionar imágenes": ["Manage images", "Gerenciar imagens", "Gérer les images", "Gestisci immagini"],
  "Biblioteca de imágenes": ["Image library", "Biblioteca de imagens", "Bibliothèque d’images", "Libreria immagini"],
  "Vista del cliente": ["Customer view", "Visão do cliente", "Vue client", "Vista cliente"],
  "Buscar por nombre del producto": ["Search by product name", "Buscar por nome do produto", "Rechercher par nom de produit", "Cerca per nome del prodotto"],
  "Buscar": ["Search", "Buscar", "Rechercher", "Cerca"],
  "Restablecer filtros": ["Reset filters", "Redefinir filtros", "Réinitialiser les filtres", "Reimposta filtri"],
  "Cargando promociones...": ["Loading promotions...", "Carregando promoções...", "Chargement des promotions…", "Caricamento promozioni…"],
  "No hay promociones para mostrar": ["No promotions to display", "Nenhuma promoção para exibir", "Aucune promotion à afficher", "Nessuna promozione da mostrare"],
  "Crea una promoción o modifica los filtros.": ["Create a promotion or change the filters.", "Crie uma promoção ou altere os filtros.", "Créez une promotion ou modifiez les filtres.", "Crea una promozione o modifica i filtri."],
  "Crear promoción": ["Create promotion", "Criar promoção", "Créer une promotion", "Crea promozione"],
  "Administra las imágenes individuales de tus promociones y libera cupos cuando lo necesites.": ["Manage individual promotion images and free up slots when needed.", "Gerencie as imagens de suas promoções e libere vagas quando necessário.", "Gérez les images de vos promotions et libérez des places si nécessaire.", "Gestisci le immagini delle promozioni e libera posti quando necessario."],
  "Cargando imágenes...": ["Loading images...", "Carregando imagens...", "Chargement des images…", "Caricamento immagini…"],
  "No hay imágenes registradas": ["No images registered", "Nenhuma imagem cadastrada", "Aucune image enregistrée", "Nessuna immagine registrata"],
  "Las imágenes aparecerán aquí después de incorporarlas a una promoción.": ["Images will appear here after you add them to a promotion.", "As imagens aparecerão aqui depois de adicionadas a uma promoção.", "Les images apparaîtront ici après leur ajout à une promotion.", "Le immagini appariranno qui dopo essere state aggiunte a una promozione."],
  "Eliminar imagen": ["Delete image", "Excluir imagem", "Supprimer l’image", "Elimina immagine"],
  "Pausa o finaliza la promoción antes de eliminar su imagen.": ["Pause or end the promotion before deleting its image.", "Pause ou encerre a promoção antes de excluir sua imagem.", "Mettez la promotion en pause ou terminez-la avant de supprimer son image.", "Metti in pausa o termina la promozione prima di eliminarne l’immagine."],
  "Vista previa del cliente": ["Customer preview", "Prévia do cliente", "Aperçu client", "Anteprima cliente"],
  "Solo aparecen las promociones activas dentro de su vigencia.": ["Only active promotions within their validity dates appear.", "Apenas promoções ativas dentro do período de validade aparecem.", "Seules les promotions actives pendant leur période de validité apparaissent.", "Vengono mostrate solo le promozioni attive nel periodo di validità."],
  "Cargando vista previa...": ["Loading preview...", "Carregando prévia...", "Chargement de l’aperçu…", "Caricamento anteprima…"],
  "No hay promociones vigentes": ["No current promotions", "Nenhuma promoção vigente", "Aucune promotion en cours", "Nessuna promozione in corso"],
  "Registros: {total} · Página {page} de {pages}": ["Records: {total} · Page {page} of {pages}", "Registros: {total} · Página {page} de {pages}", "Enregistrements : {total} · Page {page} sur {pages}", "Record: {total} · Pagina {page} di {pages}"],
  "Página anterior": ["Previous page", "Página anterior", "Page précédente", "Pagina precedente"],
  "Página siguiente": ["Next page", "Próxima página", "Page suivante", "Pagina successiva"],
  "Editor de promoción": ["Promotion editor", "Editor de promoção", "Éditeur de promotion", "Editor promozione"],
  "Editar promoción": ["Edit promotion", "Editar promoção", "Modifier la promotion", "Modifica promozione"],
  "Cerrar": ["Close", "Fechar", "Fermer", "Chiudi"],
  "Nombre del producto *": ["Product name *", "Nome do produto *", "Nom du produit *", "Nome del prodotto *"],
  "Nombre del producto en oferta": ["Name of product on offer", "Nome do produto em oferta", "Nom du produit en offre", "Nome del prodotto in offerta"],
  "Precio normal ({currency}) *": ["Regular price ({currency}) *", "Preço normal ({currency}) *", "Prix normal ({currency}) *", "Prezzo normale ({currency}) *"],
  "Precio en oferta ({currency}) *": ["Offer price ({currency}) *", "Preço da oferta ({currency}) *", "Prix promotionnel ({currency}) *", "Prezzo in offerta ({currency}) *"],
  "Descuento automático:": ["Automatic discount:", "Desconto automático:", "Remise automatique :", "Sconto automatico:"],
  "Fecha de inicio *": ["Start date *", "Data de início *", "Date de début *", "Data di inizio *"],
  "Fecha de vencimiento *": ["Expiration date *", "Data de vencimento *", "Date d’expiration *", "Data di scadenza *"],
  "La promoción dejará de estar disponible automáticamente al finalizar su vigencia.": ["The promotion will automatically become unavailable when it expires.", "A promoção ficará indisponível automaticamente ao fim da validade.", "La promotion ne sera plus disponible automatiquement à son expiration.", "La promozione non sarà più disponibile automaticamente alla scadenza."],
  "Condiciones de la promoción": ["Promotion terms", "Condições da promoção", "Conditions de la promotion", "Condizioni della promozione"],
  "Condiciones, disponibilidad y restricciones.": ["Terms, availability and restrictions.", "Condições, disponibilidade e restrições.", "Conditions, disponibilité et restrictions.", "Condizioni, disponibilità e restrizioni."],
  "Imagen del producto": ["Product image", "Imagem do produto", "Image du produit", "Immagine del prodotto"],
  "Vista previa del encuadre de la promoción": ["Promotion image framing preview", "Prévia do enquadramento da promoção", "Aperçu du cadrage de la promotion", "Anteprima inquadratura della promozione"],
  "La promoción ya tiene una imagen asignada. Para cambiarla, elimina primero la anterior desde la biblioteca.": ["The promotion already has an image. To replace it, first delete the previous image from the library.", "A promoção já tem uma imagem. Para alterá-la, exclua primeiro a anterior na biblioteca.", "La promotion possède déjà une image. Pour la remplacer, supprimez d’abord l’ancienne dans la bibliothèque.", "La promozione ha già un’immagine. Per sostituirla, elimina prima quella precedente dalla libreria."],
  "Seleccionar imagen": ["Select image", "Selecionar imagem", "Sélectionner une image", "Seleziona immagine"],
  "1200 × 900 px · Formato horizontal recomendado (4:3)": ["1200 × 900 px · Recommended landscape format (4:3)", "1200 × 900 px · Formato horizontal recomendado (4:3)", "1200 × 900 px · Format paysage recommandé (4:3)", "1200 × 900 px · Formato orizzontale consigliato (4:3)"],
  "JPG, PNG o WebP. Hasta 10 MB originales. Optimización automática hasta 300 KB. Las imágenes de otras proporciones se ajustan al cuadro sin deformarse y pueden recortarse en los bordes.": ["JPG, PNG or WebP. Up to 10 MB before optimization. Automatic optimization up to 300 KB. Other aspect ratios fit the frame without distortion and may be cropped at the edges.", "JPG, PNG ou WebP. Até 10 MB originais. Otimização automática até 300 KB. Imagens de outras proporções se ajustam ao quadro sem distorção e podem ser cortadas nas bordas.", "JPG, PNG ou WebP. Jusqu’à 10 Mo à l’origine. Optimisation automatique jusqu’à 300 Ko. Les autres proportions sont adaptées sans déformation et peuvent être recadrées sur les bords.", "JPG, PNG o WebP. Fino a 10 MB originali. Ottimizzazione automatica fino a 300 KB. Le immagini con altre proporzioni si adattano senza deformazioni e possono essere ritagliate ai bordi."],
  "No hay cupos disponibles.": ["No slots available.", "Não há vagas disponíveis.", "Aucune place disponible.", "Nessun posto disponibile."],
  "Cancelar": ["Cancel", "Cancelar", "Annuler", "Annulla"],
  "Guardar promoción": ["Save promotion", "Salvar promoção", "Enregistrer la promotion", "Salva promozione"],
  "Guardando y procesando...": ["Saving and processing...", "Salvando e processando...", "Enregistrement et traitement…", "Salvataggio ed elaborazione…"],
  "Procesando...": ["Processing...", "Processando...", "Traitement…", "Elaborazione…"],
  "Confirmar": ["Confirm", "Confirmar", "Confirmer", "Conferma"],
  "Sin imagen registrada": ["No image registered", "Sem imagem cadastrada", "Aucune image enregistrée", "Nessuna immagine registrata"],
  "Ahorras": ["You save", "Você economiza", "Vous économisez", "Risparmi"],
  "Me interesa por WhatsApp": ["Ask on WhatsApp", "Tenho interesse pelo WhatsApp", "Je suis intéressé via WhatsApp", "Mi interessa su WhatsApp"],
  "Editar": ["Edit", "Editar", "Modifier", "Modifica"],
  "Publicar": ["Publish", "Publicar", "Publier", "Pubblica"],
  "Pausar": ["Pause", "Pausar", "Mettre en pause", "Metti in pausa"],
  "Finalizar": ["End", "Encerrar", "Terminer", "Termina"],
  "Archivar": ["Archive", "Arquivar", "Archiver", "Archivia"],
  "Publicar promoción": ["Publish promotion", "Publicar promoção", "Publier la promotion", "Pubblica promozione"],
  "Pausar promoción": ["Pause promotion", "Pausar promoção", "Mettre la promotion en pause", "Metti in pausa la promozione"],
  "Finalizar promoción": ["End promotion", "Encerrar promoção", "Terminer la promotion", "Termina promozione"],
  "Archivar promoción": ["Archive promotion", "Arquivar promoção", "Archiver la promotion", "Archivia promozione"],
  "La promoción estará visible durante su vigencia.": ["The promotion will be visible during its validity period.", "A promoção ficará visível durante sua validade.", "La promotion sera visible pendant sa période de validité.", "La promozione sarà visibile durante la sua validità."],
  "La promoción dejará de mostrarse al cliente.": ["The promotion will no longer be shown to customers.", "A promoção deixará de ser exibida ao cliente.", "La promotion ne sera plus affichée au client.", "La promozione non sarà più mostrata al cliente."],
  "La promoción finalizará y dejará de estar disponible.": ["The promotion will end and become unavailable.", "A promoção será encerrada e ficará indisponível.", "La promotion prendra fin et ne sera plus disponible.", "La promozione terminerà e non sarà più disponibile."],
  "La promoción quedará conservada en el archivo.": ["The promotion will be kept in the archive.", "A promoção será mantida no arquivo.", "La promotion sera conservée dans les archives.", "La promozione sarà conservata nell’archivio."],
  "La imagen se eliminará del almacenamiento y el cupo se liberará cuando el sistema confirme la eliminación.": ["The image will be deleted from storage and the slot freed when deletion is confirmed.", "A imagem será excluída do armazenamento e a vaga será liberada quando o sistema confirmar a exclusão.", "L’image sera supprimée du stockage et la place libérée après confirmation de la suppression.", "L’immagine verrà eliminata dall’archivio e il posto sarà liberato dopo la conferma dell’eliminazione."],
  "Escribe el nombre del producto.": ["Enter the product name.", "Digite o nome do produto.", "Saisissez le nom du produit.", "Inserisci il nome del prodotto."],
  "El precio de oferta debe ser mayor que cero y menor que el precio normal.": ["The offer price must be greater than zero and lower than the regular price.", "O preço da oferta deve ser maior que zero e menor que o preço normal.", "Le prix promotionnel doit être supérieur à zéro et inférieur au prix normal.", "Il prezzo in offerta deve essere maggiore di zero e inferiore al prezzo normale."],
  "Comprueba las fechas de vigencia.": ["Check the validity dates.", "Confira as datas de validade.", "Vérifiez les dates de validité.", "Controlla le date di validità."],
  "No se recibió el identificador de la promoción.": ["The promotion ID was not received.", "O identificador da promoção não foi recebido.", "L’identifiant de la promotion n’a pas été reçu.", "L’identificativo della promozione non è stato ricevuto."],
  "Promoción guardada correctamente.": ["Promotion saved successfully.", "Promoção salva com sucesso.", "Promotion enregistrée avec succès.", "Promozione salvata correttamente."],
  "Estado de la promoción actualizado.": ["Promotion status updated.", "Status da promoção atualizado.", "Statut de la promotion mis à jour.", "Stato della promozione aggiornato."],
  "Imagen eliminada y cupo liberado.": ["Image deleted and slot freed.", "Imagem excluída e vaga liberada.", "Image supprimée et place libérée.", "Immagine eliminata e posto liberato."],
  "Configura el WhatsApp del negocio con su código internacional.": ["Set up the business WhatsApp number with its international country code.", "Configure o WhatsApp da empresa com o código internacional.", "Configurez le numéro WhatsApp de l’entreprise avec son indicatif international.", "Configura il numero WhatsApp dell’attività con il prefisso internazionale."],
  "No fue posible completar la operación.": ["The operation could not be completed.", "Não foi possível concluir a operação.", "Impossible de terminer l’opération.", "Impossibile completare l’operazione."],
  "La promoción quedó guardada.": ["The promotion was saved.", "A promoção foi salva.", "La promotion a été enregistrée.", "La promozione è stata salvata."],
  "Sin fecha": ["No date", "Sem data", "Sans date", "Senza data"],
  "su negocio": ["your business", "seu negócio", "votre entreprise", "la vostra attività"],
  "¡Hola! 👋 Me interesa el producto \"{product}\" que vi en las promociones de {business}. Precio en oferta: {price}. ¿Está disponible?": ["Hello! 👋 I’m interested in \"{product}\", which I saw in the promotions from {business}. Offer price: {price}. Is it available?", "Olá! 👋 Tenho interesse no produto \"{product}\" que vi nas promoções de {business}. Preço da oferta: {price}. Está disponível?", "Bonjour ! 👋 Je suis intéressé par le produit « {product} » que j’ai vu dans les promotions de {business}. Prix promotionnel : {price}. Est-il disponible ?", "Ciao! 👋 Mi interessa il prodotto \"{product}\" che ho visto nelle promozioni di {business}. Prezzo in offerta: {price}. È disponibile?"],
  "Acceso no autorizado": ["Unauthorized access", "Acesso não autorizado", "Accès non autorisé", "Accesso non autorizzato"],
  "Sesion no valida": ["Invalid session", "Sessão inválida", "Session non valide", "Sessione non valida"],
  "Sesión no válida": ["Invalid session", "Sessão inválida", "Session non valide", "Sessione non valida"],
  "La reserva requiere una imagen nueva": ["The reservation requires a new image", "A reserva exige uma nova imagem", "La réservation nécessite une nouvelle image", "La prenotazione richiede una nuova immagine"],
  "La promoción ya ocupa un espacio de imagen": ["The promotion already uses an image slot", "A promoção já ocupa uma vaga de imagem", "La promotion occupe déjà une place d’image", "La promozione occupa già un posto immagine"],
  "Límite de imágenes alcanzado. Libere un espacio": ["Image limit reached. Free up a slot", "Limite de imagens atingido. Libere uma vaga", "Limite d’images atteinte. Libérez une place", "Limite immagini raggiunto. Libera un posto"],
  "Formato de imagen no permitido": ["Image format not allowed", "Formato de imagem não permitido", "Format d’image non autorisé", "Formato immagine non consentito"],
  "La imagen supera el peso permitido": ["The image exceeds the allowed size", "A imagem excede o tamanho permitido", "L’image dépasse la taille autorisée", "L’immagine supera la dimensione consentita"],
  "La imagen no pudo ser validada u optimizada.": ["The image could not be validated or optimized.", "Não foi possível validar ou otimizar a imagem.", "L’image n’a pas pu être validée ou optimisée.", "Impossibile convalidare o ottimizzare l’immagine."],
};

function traducirPromocion(
  idioma: string,
  clave: string,
  valores?: Record<string, string | number>
): string {
  const indice = IDIOMAS_PROMO.findIndex((valor) => valor === idioma);
  const opciones = Object.prototype.hasOwnProperty.call(TEXTOS_PROMO, clave)
    ? TEXTOS_PROMO[clave]
    : undefined;
  const mensaje = indice >= 0 ? (opciones?.[indice] ?? clave) : clave;
  return valores
    ? mensaje.replace(/\{([a-zA-Z]+)\}/g, (original, campo: string) =>
        Object.prototype.hasOwnProperty.call(valores, campo)
          ? String(valores[campo])
          : original
      )
    : mensaje;
}

function errorVisible(idioma: string, mensaje: string): string {
  if (!mensaje) return "";
  const prefijo = "La promoción quedó guardada.";
  if (mensaje.startsWith(prefijo + " ")) {
    return traducirPromocion(idioma, prefijo) + " " +
      errorVisible(idioma, mensaje.slice(prefijo.length + 1));
  }
  const clave = Object.prototype.hasOwnProperty.call(TEXTOS_PROMO, mensaje)
    ? mensaje
    : mensaje.endsWith(".") && Object.prototype.hasOwnProperty.call(TEXTOS_PROMO, mensaje.slice(0, -1))
      ? mensaje.slice(0, -1)
      : mensaje;
  if (IDIOMAS_PROMO.findIndex((valor) => valor === idioma) < 0) return mensaje;
  return Object.prototype.hasOwnProperty.call(TEXTOS_PROMO, clave)
    ? traducirPromocion(idioma, clave)
    : traducirPromocion(idioma, "No fue posible completar la operación.");
}

function registro(valor: unknown): Registro {
  return (
    valor !== null &&
    typeof valor === "object" &&
    !Array.isArray(valor)
  )
    ? (valor as Registro)
    : {};
}

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

function numero(valor: unknown): number {
  const resultado = Number(valor ?? 0);
  return Number.isFinite(resultado) ? resultado : 0;
}

function registros(valor: unknown): Registro[] {
  return Array.isArray(valor)
    ? valor.map(registro)
    : [];
}

function fechaVisible(valor: unknown): string {
  const fecha = texto(valor).slice(0, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return "Sin fecha";
  }

  const [ano, mes, dia] = fecha.split("-");
  return `${dia}/${mes}/${ano}`;
}

function fechaHoy(zona: string): string {
  try {
    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: zona || "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const parte = (tipo: string) =>
      partes.find((p) => p.type === tipo)?.value ?? "";

    return `${parte("year")}-${parte("month")}-${parte("day")}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function dinero(
  valor: unknown,
  moneda: string
): string {
  try {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: moneda || "COP",
    }).format(numero(valor));
  } catch {
    return `${moneda} ${numero(valor).toLocaleString("es-CO")}`;
  }
}

function obtenerWhatsApp(valor: unknown): string {
  const original = texto(valor).trim();

  if (!original) return "";

  let telefono = original;

  try {
    if (original.startsWith("https://")) {
      const url = new URL(original);

      if (url.hostname === "wa.me") {
        telefono = url.pathname.slice(1);
      } else if (url.hostname === "api.whatsapp.com") {
        telefono = url.searchParams.get("phone") ?? "";
      } else {
        return "";
      }
    }
  } catch {
    return "";
  }

  if (!/^[+\d\s()-]+$/.test(telefono)) {
    return "";
  }

  telefono = telefono.replace(/\D/g, "");

  return /^[1-9]\d{7,14}$/.test(telefono)
    ? telefono
    : "";
}

function mensajeError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "No fue posible completar la operación.";
}

function Estado({ valor }: { valor: string }) {
  const idioma = String(useIdiomaPanel());
  return (
    <span className={`fp-promo-estado ${valor}`}>
      {traducirPromocion(idioma, ESTADOS[valor] || valor)}
    </span>
  );
}

// NEG-38.4.3.4.3.4 — interfaz con permisos efectivos.
export default function PromocionesPanel({
  businessId,
  permisoGestion,
}: {
  businessId: string;
  permisoGestion?: boolean;
}) {
  const idioma = String(useIdiomaPanel());
  const t = (clave: string, valores?: Record<string, string | number>) =>
    traducirPromocion(idioma, clave, valores);

  const [resumen, setResumen] = useState<Registro>({});
  const [promociones, setPromociones] =
    useState<Registro[]>([]);
  const [imagenes, setImagenes] =
    useState<Registro[]>([]);

  const [pestana, setPestana] =
    useState<Pestana>("promociones");

  const [filtro, setFiltro] =
    useState<FiltroPromocion>("all");

  const [busqueda, setBusqueda] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] =
    useState("");

  const [pagina, setPagina] = useState(1);
  const [paginas, setPaginas] = useState(1);
  const [total, setTotal] = useState(0);

  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const [editor, setEditor] =
    useState<Editor | null>(null);

  const [archivo, setArchivo] =
    useState<File | null>(null);

  const [vistaArchivo, setVistaArchivo] =
    useState("");

  const [confirmacion, setConfirmacion] =
    useState<Confirmacion | null>(null);

  const secuencia = useRef(0);

  const solicitudes = useRef(
    new Map<string, string>()
  );

  const solicitudesImagen = useRef(
    new Map<string, SolicitudImagen>()
  );

  const solicitudesEliminar = useRef(
    new Map<string, SolicitudEliminacion>()
  );

  const moneda = texto(resumen.currency_code) || "COP";

  const rolVerificado = texto(resumen.role);
  const puedeGestionar = permisoGestion === undefined
    ? ["owner", "admin"].includes(rolVerificado)
    : permisoGestion && ["owner", "admin", "employee"].includes(rolVerificado);

  const imagenesUsadas = numero(resumen.images_used);
  const maxImagenes = numero(resumen.max_images);

  const disponibles = Math.max(
    0,
    maxImagenes - imagenesUsadas
  );

  function requestId(clave: string): string {
    let id = solicitudes.current.get(clave);

    if (!id) {
      id = nuevaSolicitud();
      solicitudes.current.set(clave, id);
    }

    return id;
  }

  const cargar = useCallback(async () => {
    const actual = ++secuencia.current;

    setCargando(true);

    try {
      const [datos, lista, biblioteca] =
        await Promise.all([
          obtenerResumenPromociones(businessId),

          listarPromociones(
            businessId,
            pestana === "cliente" ? "active" : filtro,
            pestana === "cliente" ? "" : busquedaAplicada,
            pagina
          ),

          listarImagenesPromociones(businessId),
        ]);

      if (actual !== secuencia.current) return;

      setResumen(datos);
      setPromociones(registros(lista.items));
      setImagenes(registros(biblioteca.items));
      setTotal(numero(lista.total));
      setPaginas(Math.max(1, numero(lista.pages)));

      const ultimaPagina = Math.max(
        1,
        numero(lista.pages)
      );

      if (pagina > ultimaPagina) {
        setPagina(ultimaPagina);
      }
    } catch (e) {
      if (actual === secuencia.current) {
        setResumen({});
        setPromociones([]);
        setImagenes([]);
        setTotal(0);
        setPaginas(1);
        setError(mensajeError(e));
      }
    } finally {
      if (actual === secuencia.current) {
        setCargando(false);
      }
    }
  }, [
    businessId,
    pestana,
    filtro,
    pagina,
    busquedaAplicada,
  ]);

  useEffect(() => {
    void cargar();

    return () => {
      secuencia.current++;
    };
  }, [cargar]);

  useEffect(() => {
    if (!archivo) {
      setVistaArchivo("");
      return;
    }

    const url = URL.createObjectURL(archivo);
    setVistaArchivo(url);

    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  function cambiarPestana(valor: Pestana) {
    setPestana(valor);
    setPagina(1);
    setError("");
  }

  function seleccionarFiltro(valor: FiltroPromocion) {
    setPestana("promociones");
    setFiltro(valor);
    setPagina(1);
  }

  function nuevaPromocion() {
    if (!puedeGestionar) return;
    setArchivo(null);
    setError("");
    setAviso("");

    setEditor({
      id: null,
      title: "",
      conditions: "",
      normalPrice: "",
      offerPrice: "",
      startDate: fechaHoy(texto(resumen.time_zone)),
      endDate: "",
      imagenExistente: false,
    });
  }

  function editarPromocion(item: Registro) {
    if (!puedeGestionar) return;
    setArchivo(null);
    setError("");
    setAviso("");

    const id = texto(item.id);

    setEditor({
      id,
      title: texto(item.title),
      conditions: texto(item.conditions),
      normalPrice: String(item.normal_price ?? ""),
      offerPrice: String(item.offer_price ?? ""),
      startDate: texto(item.start_date),
      endDate: texto(item.end_date),

      imagenExistente: Boolean(
        registro(item.image).id ||
        imagenes.some(
          (imagen) =>
            imagen.promotion_id === id &&
            imagen.image_status !== "deleted"
        )
      ),
    });
  }

  function actualizarEditor(
    campo: keyof Editor,
    valor: string
  ) {
    setEditor((anterior) =>
      anterior
        ? { ...anterior, [campo]: valor }
        : null
    );
  }

  function cerrarEditor() {
    if (ocupado) return;

    setEditor(null);
    setArchivo(null);
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();

    if (!editor || ocupado || !puedeGestionar) {
      return;
    }

    const precioNormal = Number(editor.normalPrice);
    const precioOferta = Number(editor.offerPrice);

    if (!editor.title.trim()) {
      setError("Escribe el nombre del producto.");
      return;
    }

    if (
      !Number.isFinite(precioNormal) ||
      !Number.isFinite(precioOferta) ||
      precioNormal <= 0 ||
      precioOferta <= 0 ||
      precioOferta >= precioNormal
    ) {
      setError(
        "El precio de oferta debe ser mayor que cero y menor que el precio normal."
      );

      return;
    }

    if (
      !editor.startDate ||
      !editor.endDate ||
      editor.endDate < editor.startDate
    ) {
      setError("Comprueba las fechas de vigencia.");
      return;
    }

    setOcupado(true);
    setError("");
    setAviso("");

    let promocionGuardada = false;

    try {
      const datos = {
        promotionId: editor.id,
        title: editor.title,
        conditions: editor.conditions,
        normalPrice: precioNormal,
        offerPrice: precioOferta,
        startDate: editor.startDate,
        endDate: editor.endDate,
      };

      const clave = `guardar:${JSON.stringify(datos)}`;

      const resultado = await guardarPromocion(
        businessId,
        datos,
        requestId(clave)
      );

      const promotionId =
        texto(resultado.promotion_id) || editor.id;

      if (!promotionId) {
        throw new Error(
          "No se recibió el identificador de la promoción."
        );
      }

      solicitudes.current.delete(clave);
      promocionGuardada = true;

      setEditor((anterior) =>
        anterior
          ? { ...anterior, id: promotionId }
          : null
      );

      if (archivo && !editor.imagenExistente) {
        const claveImagen = [
          promotionId,
          archivo.name,
          archivo.size,
          archivo.lastModified,
        ].join(":");

        let solicitud =
          solicitudesImagen.current.get(claveImagen);

        if (!solicitud) {
          solicitud = nuevaSolicitudImagen();

          solicitudesImagen.current.set(
            claveImagen,
            solicitud
          );
        }

        await subirImagenPromocion(
          businessId,
          promotionId,
          archivo,
          solicitud
        );

        solicitudesImagen.current.delete(claveImagen);
      }

      setEditor(null);
      setArchivo(null);
      setAviso("Promoción guardada correctamente.");

      await cargar();
    } catch (e) {
      setError(
        promocionGuardada
          ? `La promoción quedó guardada. ${mensajeError(e)}`
          : mensajeError(e)
      );

      await cargar();
    } finally {
      setOcupado(false);
    }
  }

  function solicitarEstado(
    item: Registro,
    accion: AccionPromocion
  ) {
    if (!puedeGestionar) return;
    const titulos: Record<AccionPromocion, string> = {
      publish: "Publicar promoción",
      pause: "Pausar promoción",
      end: "Finalizar promoción",
      archive: "Archivar promoción",
    };

    const mensajes: Record<AccionPromocion, string> = {
      publish:
        "La promoción estará visible durante su vigencia.",
      pause:
        "La promoción dejará de mostrarse al cliente.",
      end:
        "La promoción finalizará y dejará de estar disponible.",
      archive:
        "La promoción quedará conservada en el archivo.",
    };

    setConfirmacion({
      tipo: "estado",
      item,
      accion,
      titulo: titulos[accion],
      mensaje: mensajes[accion],
    });
  }

  function solicitarEliminarImagen(item: Registro) {
    if (!puedeGestionar || item.can_delete !== true) return;
    setConfirmacion({
      tipo: "imagen",
      item,
      titulo: "Eliminar imagen",
      mensaje:
        "La imagen se eliminará del almacenamiento y el cupo se liberará cuando el sistema confirme la eliminación.",
    });
  }

  async function ejecutarConfirmacion() {
    if (!confirmacion || ocupado || !puedeGestionar) {
      return;
    }

    setOcupado(true);
    setError("");
    setAviso("");

    try {
      if (confirmacion.tipo === "estado") {
        const id = texto(confirmacion.item.id);
        const clave = `${id}:${confirmacion.accion}`;

        await cambiarEstadoPromocion(
          businessId,
          id,
          confirmacion.accion,
          requestId(clave)
        );

        solicitudes.current.delete(clave);

        setAviso(
          "Estado de la promoción actualizado."
        );
      } else {
        const id = texto(confirmacion.item.image_id);

        let solicitud =
          solicitudesEliminar.current.get(id);

        if (!solicitud) {
          solicitud = nuevaSolicitudEliminacion();

          solicitudesEliminar.current.set(
            id,
            solicitud
          );
        }

        await eliminarImagenPromocion(
          businessId,
          texto(confirmacion.item.promotion_id),
          id,
          solicitud
        );

        solicitudesEliminar.current.delete(id);

        setAviso("Imagen eliminada y cupo liberado.");
      }

      setConfirmacion(null);

      await cargar();
    } catch (e) {
      setError(mensajeError(e));
      await cargar();
    } finally {
      setOcupado(false);
    }
  }

  function abrirWhatsApp(item: Registro) {
    const telefono = obtenerWhatsApp(resumen.whatsapp);

    if (!telefono) {
      setError(
        "Configura el WhatsApp del negocio con su código internacional."
      );

      return;
    }

    const mensaje = t("¡Hola! 👋 Me interesa el producto \"{product}\" que vi en las promociones de {business}. Precio en oferta: {price}. ¿Está disponible?", {
      product: texto(item.title),
      business: texto(resumen.business_name) || t("su negocio"),
      price: dinero(item.offer_price, texto(item.currency_code) || moneda),
    });

    window.open(
      `https://wa.me/${telefono}?text=${encodeURIComponent(
        mensaje
      )}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function tarjeta(
    item: Registro,
    vistaCliente = false
  ) {
    const id = texto(item.id);
    const estado = texto(item.effective_status);
    const imagen = registro(item.image);

    const imagenDisponible =
      imagen.status === "ready" &&
      Boolean(imagen.id);

    const descuento = calcularDescuento(
      numero(item.normal_price),
      numero(item.offer_price)
    );

    const monedaItem =
      texto(item.currency_code) || moneda;

    const editable =
      ["draft", "paused"].includes(estado);

    return (
      <article key={id} className="fp-promo-card">
        <div className="fp-promo-foto">
          {imagenDisponible ? (
            <img
              src={urlImagenPromocion(
                businessId,
                texto(imagen.id)
              )}
              alt={texto(item.title)}
              loading="lazy"
            />
          ) : (
            <div className="fp-promo-sin-foto">
              <ImageIcon size={34} />
              <span>{t("Sin imagen registrada")}</span>
            </div>
          )}

          {descuento > 0 && (
            <span className="fp-promo-descuento">
              -{descuento}%
            </span>
          )}

          {!vistaCliente && (
            <div className="fp-promo-foto-estado">
              <Estado valor={estado} />
            </div>
          )}
        </div>

        <div className="fp-promo-card-body">
          <h3>{texto(item.title)}</h3>

          <div className="fp-promo-precios">
            <div className="fp-promo-normal">
              {dinero(item.normal_price, monedaItem)}
            </div>

            <strong>
              {dinero(item.offer_price, monedaItem)}
            </strong>
          </div>

          <div className="fp-promo-ahorro">
            {t("Ahorras")}{" "}
            {dinero(
              numero(item.normal_price) -
                numero(item.offer_price),
              monedaItem
            )}
          </div>

          <div className="fp-promo-vigencia">
            <CalendarDays size={15} />

            {t(fechaVisible(item.start_date))} —{" "}
            {t(fechaVisible(item.end_date))}
          </div>

          {texto(item.conditions) && (
            <p className="fp-promo-condiciones">
              {texto(item.conditions)}
            </p>
          )}

          {vistaCliente ? (
            <button
              className="fp-promo-btn whatsapp"
              onClick={() => abrirWhatsApp(item)}
            >
              <MessageCircle size={17} />
              {t("Me interesa por WhatsApp")}
            </button>
          ) : puedeGestionar ? (
            <div className="fp-promo-card-actions">
              {editable && (
                <>
                  <button
                    className="fp-promo-btn"
                    disabled={ocupado}
                    onClick={() => editarPromocion(item)}
                  >
                    <Pencil size={15} />
                    {t("Editar")}
                  </button>

                  <button
                    className="fp-promo-btn principal"
                    disabled={ocupado || !imagenDisponible}
                    onClick={() =>
                      solicitarEstado(item, "publish")
                    }
                  >
                    <Play size={15} />
                    {t("Publicar")}
                  </button>
                </>
              )}

              {["active", "scheduled"].includes(estado) && (
                <button
                  className="fp-promo-btn"
                  disabled={ocupado}
                  onClick={() =>
                    solicitarEstado(item, "pause")
                  }
                >
                  <Pause size={15} />
                  {t("Pausar")}
                </button>
              )}

              {["active", "scheduled", "paused"].includes(
                estado
              ) && (
                <button
                  className="fp-promo-btn advertencia"
                  disabled={ocupado}
                  onClick={() =>
                    solicitarEstado(item, "end")
                  }
                >
                  {t("Finalizar")}
                </button>
              )}

              {["draft", "ended", "expired"].includes(
                estado
              ) && (
                <button
                  className="fp-promo-btn"
                  disabled={ocupado}
                  onClick={() =>
                    solicitarEstado(item, "archive")
                  }
                >
                  <Archive size={15} />
                  {t("Archivar")}
                </button>
              )}
            </div>
          ) : null}
        </div>
      </article>
    );
  }

  const descuentoEditor = editor
    ? calcularDescuento(
        Number(editor.normalPrice),
        Number(editor.offerPrice)
      )
    : 0;

  return (
    <section className="fp-promo" lang={(idioma || "ES").toLowerCase()}>
      <style>{CSS}</style>

      <header className="fp-promo-header">
        <div>
          <h1>
            <Tag size={28} />
            {t("Promociones")}
          </h1>

          <p>
            {t("Crea ofertas atractivas e impulsa nuevas compras.")}
          </p>
        </div>

        <div className="fp-promo-actions">
          <button
            className="fp-promo-btn"
            disabled={cargando || ocupado}
            onClick={() => {
              setError("");
              void cargar();
            }}
          >
            <RefreshCw size={16} />
            {t("Actualizar")}
          </button>

          <button
            className="fp-promo-btn principal"
            disabled={cargando || ocupado || !puedeGestionar}
            onClick={nuevaPromocion}
          >
            <Plus size={18} />
            {t("Nueva promoción")}
          </button>
        </div>
      </header>

      {error && (
        <div className="fp-promo-mensaje error" role="alert">
          <AlertCircle size={18} />
          <span>{errorVisible(idioma, error)}</span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {aviso && (
        <div className="fp-promo-mensaje exito" role="status">
          <CheckCircle2 size={18} />
          <span>{t(aviso)}</span>
          <button onClick={() => setAviso("")}>
            <X size={17} />
          </button>
        </div>
      )}

      <div className="fp-promo-kpis">
        {[
          {
            titulo: "Promociones activas",
            valor: resumen.active,
            filtro: "active",
            icono: <Tag size={20} />,
          },
          {
            titulo: "Programadas",
            valor: resumen.scheduled,
            filtro: "scheduled",
            icono: <CalendarDays size={20} />,
          },
          {
            titulo: "Borradores",
            valor: resumen.draft,
            filtro: "draft",
            icono: <Pencil size={20} />,
          },
          {
            titulo: "Próximas a vencer",
            valor: resumen.expiring_soon,
            filtro: "active",
            icono: <Clock size={20} />,
          },
        ].map((kpi) => (
          <button
            key={kpi.titulo}
            className="fp-promo-kpi"
            disabled={ocupado}
            onClick={() =>
              seleccionarFiltro(
                kpi.filtro as FiltroPromocion
              )
            }
          >
            <span className="fp-promo-kpi-icon">
              {kpi.icono}
            </span>

            <span>{t(kpi.titulo)}</span>

            <strong>{numero(kpi.valor)}</strong>
          </button>
        ))}
      </div>

      <div className="fp-promo-cupo">
        <ImageIcon size={24} />

        <div className="fp-promo-cupo-info">
          <strong>
            {t("Imágenes utilizadas: {used} de {max}", { used: imagenesUsadas, max: maxImagenes })}
          </strong>

          <div className="fp-promo-progreso">
            <div
              style={{
                width: `${Math.min(
                  100,
                  maxImagenes
                    ? (imagenesUsadas / maxImagenes) * 100
                    : 0
                )}%`,
              }}
            />
          </div>

          <small>
            {t("{available} cupos disponibles · Optimización automática hasta 300 KB.", { available: disponibles })}
          </small>

          {maxImagenes > 0 && disponibles === 0 && (
            <small className="fp-promo-texto-rojo">
              {t("Alcanzaste el límite. Elimina una imagen autorizada para liberar un cupo.")}
            </small>
          )}
        </div>

        <button
          className="fp-promo-btn"
          onClick={() => cambiarPestana("imagenes")}
        >
          {t("Gestionar imágenes")}
        </button>
      </div>

      <nav className="fp-promo-tabs">
        <button
          className={
            pestana === "promociones" ? "seleccion" : ""
          }
          onClick={() => cambiarPestana("promociones")}
        >
          <Tag size={17} />
          {t("Promociones")}
        </button>

        <button
          className={
            pestana === "imagenes" ? "seleccion" : ""
          }
          onClick={() => cambiarPestana("imagenes")}
        >
          <ImageIcon size={17} />
          {t("Biblioteca de imágenes")}
        </button>

        <button
          className={
            pestana === "cliente" ? "seleccion" : ""
          }
          onClick={() => cambiarPestana("cliente")}
        >
          <Eye size={17} />
          {t("Vista del cliente")}
        </button>
      </nav>

      {pestana === "promociones" && (
        <>
          <form
            className="fp-promo-filtros"
            onSubmit={(e) => {
              e.preventDefault();
              setPagina(1);
              setBusquedaAplicada(busqueda.trim());
            }}
          >
            <input
              placeholder={t("Buscar por nombre del producto")}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />

            <select
              value={filtro}
              onChange={(e) =>
                seleccionarFiltro(
                  e.target.value as FiltroPromocion
                )
              }
            >
              {FILTROS.map((opcion) => (
                <option
                  key={opcion.value}
                  value={opcion.value}
                >
                  {t(opcion.label)}
                </option>
              ))}
            </select>

            <button className="fp-promo-btn principal">
              <Search size={16} />
              {t("Buscar")}
            </button>

            <button
              type="button"
              className="fp-promo-btn"
              onClick={() => {
                setBusqueda("");
                setBusquedaAplicada("");
                setFiltro("all");
                setPagina(1);
              }}
            >
              {t("Restablecer filtros")}
            </button>
          </form>

          {cargando ? (
            <div className="fp-promo-vacio">
              {t("Cargando promociones...")}
            </div>
          ) : promociones.length === 0 ? (
            <div className="fp-promo-vacio">
              <Tag size={42} />

              <strong>{t("No hay promociones para mostrar")}</strong>

              <p>
                {t("Crea una promoción o modifica los filtros.")}
              </p>

              {puedeGestionar && (
                <button
                  className="fp-promo-btn principal"
                  onClick={nuevaPromocion}
                >
                  <Plus size={17} />
                  {t("Crear promoción")}
                </button>
              )}
            </div>
          ) : (
            <div className="fp-promo-grid">
              {promociones.map((item) => tarjeta(item))}
            </div>
          )}
        </>
      )}

      {pestana === "imagenes" && (
        <>
          <div className="fp-promo-bloque-titulo">
            <h2>{t("Biblioteca de imágenes")}</h2>

            <p>
              {t("Administra las imágenes individuales de tus promociones y libera cupos cuando lo necesites.")}
            </p>
          </div>

          {cargando ? (
            <div className="fp-promo-vacio">
              {t("Cargando imágenes...")}
            </div>
          ) : imagenes.length === 0 ? (
            <div className="fp-promo-vacio">
              <ImageIcon size={42} />
              <strong>{t("No hay imágenes registradas")}</strong>
              <p>
                {t("Las imágenes aparecerán aquí después de incorporarlas a una promoción.")}
              </p>
            </div>
          ) : (
            <div className="fp-promo-grid">
              {imagenes.map((item) => (
                <article
                  key={texto(item.image_id)}
                  className="fp-promo-card"
                >
                  <div className="fp-promo-foto">
                    {item.image_status === "ready" ? (
                      <img
                        src={urlImagenPromocion(
                          businessId,
                          texto(item.image_id)
                        )}
                        alt={texto(item.title)}
                        loading="lazy"
                      />
                    ) : (
                      <div className="fp-promo-sin-foto">
                        <ImageIcon size={32} />
                      </div>
                    )}
                  </div>

                  <div className="fp-promo-card-body">
                    <h3>{texto(item.title)}</h3>

                    <Estado
                      valor={texto(item.image_status)}
                    />

                    <small>
                      {(
                        numero(item.size_bytes) / 1024
                      ).toFixed(1)}{" "}
                      KB
                    </small>

                    {puedeGestionar && (
                      <button
                        className="fp-promo-btn peligro"
                        disabled={
                          ocupado || item.can_delete !== true
                        }
                        onClick={() =>
                          solicitarEliminarImagen(item)
                        }
                      >
                        <Trash2 size={15} />
                        {t("Eliminar imagen")}
                      </button>
                    )}

                    {item.can_delete !== true && (
                      <small>
                        {t("Pausa o finaliza la promoción antes de eliminar su imagen.")}
                      </small>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {pestana === "cliente" && (
        <>
          <div className="fp-promo-bloque-titulo">
            <h2>{t("Vista previa del cliente")}</h2>

            <p>
              {t("Solo aparecen las promociones activas dentro de su vigencia.")}
            </p>
          </div>

          {cargando ? (
            <div className="fp-promo-vacio">
              {t("Cargando vista previa...")}
            </div>
          ) : promociones.length === 0 ? (
            <div className="fp-promo-vacio">
              <Tag size={42} />
              <strong>{t("No hay promociones vigentes")}</strong>
            </div>
          ) : (
            <div className="fp-promo-grid">
              {promociones
                .filter(
                  (item) =>
                    item.effective_status === "active"
                )
                .map((item) => tarjeta(item, true))}
            </div>
          )}
        </>
      )}

      {pestana !== "imagenes" && total > 0 && (
        <div className="fp-promo-paginacion">
          <span>
            {t("Registros: {total} · Página {page} de {pages}", { total, page: pagina, pages: paginas })}
          </span>

          <div>
            <button
              className="fp-promo-btn"
              disabled={pagina <= 1 || cargando}
              onClick={() => setPagina((p) => p - 1)}
              aria-label={t("Página anterior")}
            >
              <ChevronLeft size={18} />
            </button>

            <button
              className="fp-promo-btn"
              disabled={pagina >= paginas || cargando}
              onClick={() => setPagina((p) => p + 1)}
              aria-label={t("Página siguiente")}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {editor && (
        <div className="fp-promo-overlay">
          <section
            className="fp-promo-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t("Editor de promoción")}
          >
            <div className="fp-promo-modal-header">
              <h2>
                {editor.id
                  ? t("Editar promoción")
                  : t("Nueva promoción")}
              </h2>

              <button
                type="button"
                className="fp-promo-btn"
                disabled={ocupado}
                onClick={cerrarEditor}
                aria-label={t("Cerrar")}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="fp-promo-editor"
              onSubmit={guardar}
            >
              <label>
                {t("Nombre del producto *")}
                <input
                  required
                  value={editor.title}
                  disabled={ocupado}
                  onChange={(e) =>
                    actualizarEditor(
                      "title",
                      e.target.value
                    )
                  }
                  placeholder={t("Nombre del producto en oferta")}
                />
              </label>

              <div className="fp-promo-form-grid">
                <label>
                  {t("Precio normal ({currency}) *", { currency: moneda })}
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    disabled={ocupado}
                    value={editor.normalPrice}
                    onChange={(e) =>
                      actualizarEditor(
                        "normalPrice",
                        e.target.value
                      )
                    }
                  />
                </label>

                <label>
                  {t("Precio en oferta ({currency}) *", { currency: moneda })}
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    disabled={ocupado}
                    value={editor.offerPrice}
                    onChange={(e) =>
                      actualizarEditor(
                        "offerPrice",
                        e.target.value
                      )
                    }
                  />
                </label>
              </div>

              <div className="fp-promo-descuento-editor">
                {t("Descuento automático:")}{" "}
                <strong>{descuentoEditor}%</strong>
              </div>

              <div className="fp-promo-form-grid">
                <label>
                  {t("Fecha de inicio *")}
                  <input
                    type="date"
                    required
                    disabled={ocupado}
                    value={editor.startDate}
                    onChange={(e) =>
                      actualizarEditor(
                        "startDate",
                        e.target.value
                      )
                    }
                  />
                </label>

                <label>
                  {t("Fecha de vencimiento *")}
                  <input
                    type="date"
                    required
                    min={editor.startDate}
                    disabled={ocupado}
                    value={editor.endDate}
                    onChange={(e) =>
                      actualizarEditor(
                        "endDate",
                        e.target.value
                      )
                    }
                  />
                </label>
              </div>

              <small>
                {t("La promoción dejará de estar disponible automáticamente al finalizar su vigencia.")}
              </small>

              <label>
                {t("Condiciones de la promoción")}
                <textarea
                  rows={3}
                  disabled={ocupado}
                  value={editor.conditions}
                  onChange={(e) =>
                    actualizarEditor(
                      "conditions",
                      e.target.value
                    )
                  }
                  placeholder={t("Condiciones, disponibilidad y restricciones.")}
                />
              </label>

              <div className="fp-promo-upload">
                <strong>{t("Imagen del producto")}</strong>

                {vistaArchivo && (
                  <div className="fp-promo-vista-archivo">
                    <img
                      src={vistaArchivo}
                      alt={t("Vista previa del encuadre de la promoción")}
                    />
                  </div>
                )}

                {editor.imagenExistente ? (
                  <small>
                    {t("La promoción ya tiene una imagen asignada. Para cambiarla, elimina primero la anterior desde la biblioteca.")}
                  </small>
                ) : (
                  <>
                    <label className="fp-promo-file">
                      <Upload size={22} />

                      {archivo
                        ? archivo.name
                        : t("Seleccionar imagen")}

                      <small className="fp-promo-dimension">
                        {t("1200 × 900 px · Formato horizontal recomendado (4:3)")}
                      </small>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={
                          ocupado ||
                          (disponibles === 0 && !archivo)
                        }
                        onChange={(e) =>
                          setArchivo(
                            e.target.files?.[0] ?? null
                          )
                        }
                      />
                    </label>

                    <small>
                      {t("JPG, PNG o WebP. Hasta 10 MB originales. Optimización automática hasta 300 KB. Las imágenes de otras proporciones se ajustan al cuadro sin deformarse y pueden recortarse en los bordes.")}
                    </small>

                    {disponibles === 0 && !archivo && (
                      <small className="fp-promo-texto-rojo">
                        {t("No hay cupos disponibles.")}
                      </small>
                    )}
                  </>
                )}
              </div>

              {error && (
                <div className="fp-promo-mensaje error">
                  <AlertCircle size={16} />
                  {errorVisible(idioma, error)}
                </div>
              )}

              <div className="fp-promo-actions">
                <button
                  type="button"
                  className="fp-promo-btn"
                  disabled={ocupado}
                  onClick={cerrarEditor}
                >
                  {t("Cancelar")}
                </button>

                <button
                  type="submit"
                  className="fp-promo-btn principal"
                  disabled={ocupado}
                >
                  {ocupado
                    ? t("Guardando y procesando...")
                    : t("Guardar promoción")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {confirmacion && (
        <div className="fp-promo-overlay">
          <section
            className="fp-promo-modal pequeno"
            role="dialog"
            aria-modal="true"
            aria-label={t(confirmacion.titulo)}
          >
            <h2>{t(confirmacion.titulo)}</h2>

            <p>{texto(confirmacion.item.title)}</p>

            <p>{t(confirmacion.mensaje)}</p>

            {error && (
              <div className="fp-promo-mensaje error">
                {errorVisible(idioma, error)}
              </div>
            )}

            <div className="fp-promo-actions">
              <button
                className="fp-promo-btn"
                disabled={ocupado}
                onClick={() => setConfirmacion(null)}
              >
                {t("Cancelar")}
              </button>

              <button
                className={`fp-promo-btn ${
                  confirmacion.tipo === "imagen"
                    ? "peligro"
                    : "principal"
                }`}
                disabled={ocupado}
                onClick={() => void ejecutarConfirmacion()}
              >
                {ocupado ? t("Procesando...") : t("Confirmar")}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

const CSS = `
.fp-promo {
  max-width: 1450px;
  margin: 0 auto;
  padding: 20px 0 40px;
  color: var(--fp-text, #f3f4f6);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.fp-promo * {
  box-sizing: border-box;
}

.fp-promo h1,
.fp-promo h2,
.fp-promo h3,
.fp-promo p {
  margin: 0;
}

.fp-promo h1 {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 28px;
  font-weight: 750;
}

.fp-promo h1 svg {
  color: #14b8a6;
}

.fp-promo h2 {
  font-size: 20px;
  font-weight: 700;
}

.fp-promo h3 {
  font-size: 18px;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.fp-promo p,
.fp-promo small {
  color: var(--fp-muted, #a3adbd);
}

.fp-promo-header,
.fp-promo-actions,
.fp-promo-modal-header,
.fp-promo-paginacion {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.fp-promo-header p {
  margin-top: 7px;
  font-size: 14px;
}

.fp-promo-actions {
  justify-content: flex-end;
}

.fp-promo-btn,
.fp-promo-tabs button {
  border: 1px solid var(--fp-border, #374151);
  background: var(--fp-surface, #111827);
  color: var(--fp-text, #f3f4f6);
  padding: 11px 15px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 42px;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}

.fp-promo-btn:hover:not(:disabled),
.fp-promo-tabs button:hover {
  border-color: #60a5fa;
}

.fp-promo-btn:disabled,
.fp-promo input:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.fp-promo-btn.principal,
.fp-promo-tabs .seleccion {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}

.fp-promo-btn.principal:hover:not(:disabled) {
  background: #1d4ed8;
  color: #fff;
}

.fp-promo-btn.whatsapp {
  background: #047857;
  color: #fff;
  border-color: #047857;
  width: 100%;
}

.fp-promo-btn.whatsapp:hover {
  background: #065f46;
  color: #fff;
}

.fp-promo-btn.advertencia {
  border-color: #d97706;
}

.fp-promo-btn.peligro {
  background: #b91c1c;
  color: #fff;
  border-color: #b91c1c;
}

.fp-promo-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.fp-promo-kpi {
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: left;
  color: inherit;
  border: 1px solid var(--fp-border, #374151);
  background: var(--fp-surface, #111827);
  padding: 18px;
  border-radius: 12px;
  cursor: pointer;
}

.fp-promo-kpi strong {
  font-size: 28px;
}

.fp-promo-kpi-icon {
  color: #14b8a6;
  background: rgba(20,184,166,.12);
  padding: 10px;
  border-radius: 9px;
  width: fit-content;
}

.fp-promo-cupo {
  display: flex;
  align-items: center;
  gap: 17px;
  border: 1px solid rgba(20,184,166,.35);
  background: rgba(20,184,166,.07);
  padding: 18px;
  border-radius: 12px;
}

.fp-promo-cupo > svg {
  color: #14b8a6;
  flex-shrink: 0;
}

.fp-promo-cupo-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fp-promo-progreso {
  height: 7px;
  overflow: hidden;
  border-radius: 10px;
  background: var(--fp-border, #374151);
}

.fp-promo-progreso div {
  height: 100%;
  background: #14b8a6;
  border-radius: 10px;
}

.fp-promo-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--fp-border, #374151);
}

.fp-promo-filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}

.fp-promo input:not([type=file]),
.fp-promo select,
.fp-promo textarea {
  width: 100%;
  min-width: 0;
  color: var(--fp-text, #f3f4f6);
  background: var(--fp-field, #111827);
  border: 1px solid var(--fp-border, #374151);
  border-radius: 8px;
  padding: 11px;
  font: inherit;
  outline-offset: 3px;
}

.fp-promo-filtros input {
  flex: 1;
  min-width: 220px !important;
}

.fp-promo-filtros select {
  width: auto;
}

.fp-promo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.fp-promo-card {
  display: flex;
  flex-direction: column;
  border-radius: 13px;
  background: var(--fp-surface, #111827);
  border: 1px solid var(--fp-border, #374151);
  overflow: hidden;
  min-width: 0;
}

.fp-promo-foto {
  aspect-ratio: 4 / 3;
  position: relative;
  background: var(--fp-surface-alt, #1f2937);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.fp-promo-foto img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.fp-promo-sin-foto {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--fp-muted, #9ca3af);
  font-size: 12px;
}

.fp-promo-descuento {
  position: absolute;
  top: 12px;
  left: 12px;
  color: #fff;
  background: #b91c1c;
  font-size: 20px;
  font-weight: 800;
  padding: 8px 12px;
  border-radius: 8px;
}

.fp-promo-foto-estado {
  position: absolute;
  top: 12px;
  right: 12px;
}

.fp-promo-estado {
  width: fit-content;
  border-radius: 20px;
  font-weight: 650;
  font-size: 11px;
  padding: 6px 10px;
  background: #374151;
  color: white;
}

.fp-promo-estado.active,
.fp-promo-estado.ready {
  background: #047857;
  color: white;
}

.fp-promo-estado.scheduled {
  background: #1d4ed8;
  color: white;
}

.fp-promo-estado.paused,
.fp-promo-estado.reserved,
.fp-promo-estado.deletion_pending {
  background: #92400e;
  color: white;
}

.fp-promo-card-body {
  flex: 1;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.fp-promo-precios {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.fp-promo-normal {
  font-size: 14px;
  text-decoration: line-through;
  color: var(--fp-muted, #9ca3af);
}

.fp-promo-precios strong {
  font-size: 26px;
  overflow-wrap: anywhere;
}

.fp-promo-ahorro {
  color: var(--fp-text, #f3f4f6);
  background: rgba(20,184,166,.11);
  border: 1px solid rgba(20,184,166,.3);
  width: fit-content;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}

.fp-promo-vigencia {
  color: var(--fp-muted, #9ca3af);
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
}

.fp-promo-condiciones {
  font-size: 13px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.5;
}

.fp-promo-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: auto;
  border-top: 1px solid var(--fp-border, #374151);
  padding-top: 12px;
}

.fp-promo-bloque-titulo {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.fp-promo-vacio {
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  border: 1px solid var(--fp-border, #374151);
  border-radius: 12px;
  background: var(--fp-surface, #111827);
  padding: 25px;
  text-align: center;
}

.fp-promo-vacio > svg {
  color: #14b8a6;
}

.fp-promo-paginacion {
  font-size: 13px;
}

.fp-promo-paginacion > div {
  display: flex;
  gap: 10px;
}

.fp-promo-mensaje {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border: 1px solid;
  border-radius: 9px;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.fp-promo-mensaje.exito {
  border-color: #14b8a6;
  background: rgba(20,184,166,.09);
}

.fp-promo-mensaje.error {
  border-color: #dc2626;
  background: rgba(220,38,38,.09);
}

.fp-promo-mensaje button {
  color: inherit;
  margin-left: auto;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.fp-promo-overlay {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(0,0,0,.65);
}

.fp-promo-modal {
  width: 100%;
  max-width: 650px;
  max-height: 90vh;
  overflow-y: auto;
  border: 1px solid var(--fp-border, #374151);
  border-radius: 15px;
  padding: 24px;
  background: var(--fp-surface, #111827);
  color: var(--fp-text, #f3f4f6);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.fp-promo-modal.pequeno {
  max-width: 460px;
}

.fp-promo-editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.fp-promo-editor label {
  display: flex;
  flex-direction: column;
  font-size: 13px;
  font-weight: 600;
  gap: 7px;
  min-width: 0;
}

.fp-promo-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.fp-promo-descuento-editor {
  border: 1px solid rgba(20,184,166,.35);
  background: rgba(20,184,166,.08);
  border-radius: 9px;
  padding: 14px;
}

.fp-promo-descuento-editor strong {
  color: #14b8a6;
  font-size: 21px;
}

.fp-promo-upload {
  border: 1px dashed var(--fp-border, #374151);
  border-radius: 10px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: center;
}

.fp-promo-vista-archivo {
  width: 100%;
  max-width: 320px;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  align-self: center;
  border-radius: 7px;
  background: var(--fp-surface-alt, #1f2937);
}

.fp-promo-vista-archivo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.fp-promo-file {
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 14px;
  border-radius: 8px;
  background: var(--fp-surface-alt, #1f2937);
  overflow-wrap: anywhere;
}

.fp-promo-file input {
  max-width: 100%;
  font-size: 12px;
}

.fp-promo-file .fp-promo-dimension {
  color: var(--fp-muted, #9ca3af);
  font-size: 12px;
  font-weight: 500;
  text-align: center;
  line-height: 1.45;
}

.fp-promo-texto-rojo {
  color: #ef4444 !important;
}

@media(max-width: 1024px) {
  .fp-promo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .fp-promo-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* NEG-19.5.7: márgenes y tamaño exclusivamente en pantallas móviles. */
@media (max-width: 767px) {
  .fp-promo {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding: 18px max(16px, env(safe-area-inset-right, 0px)) 32px
      max(16px, env(safe-area-inset-left, 0px));
    gap: 12px;
  }

  .fp-promo > *,
  .fp-promo-header > div,
  .fp-promo-cupo-info,
  .fp-promo-kpi,
  .fp-promo-tabs button {
    min-width: 0;
  }

  .fp-promo-btn,
  .fp-promo-tabs button,
  .fp-promo-kpi,
  .fp-promo-cupo-info {
    overflow-wrap: anywhere;
  }

  .fp-promo-btn,
  .fp-promo-tabs button {
    min-height: 44px;
    padding: 9px 10px;
    white-space: normal;
  }

  .fp-promo-btn > svg,
  .fp-promo-tabs button > svg,
  .fp-promo-kpi-icon > svg {
    flex-shrink: 0;
  }

  .fp-promo-header {
    align-items: flex-start;
    gap: 10px;
  }

  .fp-promo-header h1 {
    font-size: 23px;
    line-height: 1.2;
  }

  .fp-promo-header p {
    font-size: 13px;
    line-height: 1.45;
  }

  .fp-promo-header .fp-promo-actions {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }

  .fp-promo-header .fp-promo-actions button {
    min-width: 0;
    flex: 1;
  }

  .fp-promo-kpis {
    gap: 10px;
  }

  .fp-promo-kpi {
    padding: 10px;
    gap: 6px;
    font-size: 12px;
    line-height: 1.35;
  }

  .fp-promo-kpi strong {
    font-size: 24px;
    line-height: 1.2;
  }

  .fp-promo-kpi-icon {
    padding: 7px;
  }

  .fp-promo-cupo {
    flex-wrap: wrap;
    gap: 10px;
    padding: 12px;
  }

  .fp-promo-cupo-info {
    gap: 6px;
    font-size: 13px;
  }

  .fp-promo-cupo > button {
    width: 100%;
  }

  .fp-promo-tabs {
    gap: 6px;
    padding-bottom: 10px;
  }

  .fp-promo-tabs button {
    flex-direction: column;
    font-size: 11px;
    line-height: 1.3;
    text-align: center;
    padding: 9px 3px;
  }

  .fp-promo-filtros > * {
    width: 100% !important;
    min-width: 0 !important;
  }

  .fp-promo-overlay {
    z-index: 1100;
    padding: max(12px, env(safe-area-inset-top, 0px))
      max(12px, env(safe-area-inset-right, 0px))
      max(12px, env(safe-area-inset-bottom, 0px))
      max(12px, env(safe-area-inset-left, 0px));
  }

  .fp-promo-modal {
    padding: 14px;
    min-width: 0;
    max-height: 90vh;
    max-height: 90dvh;
    gap: 12px;
  }

  .fp-promo-editor {
    gap: 12px;
    min-width: 0;
  }

  /* iOS: evita el zoom inesperado al enfocar campos con fuentes pequeñas. */
  .fp-promo input:not([type=file]),
  .fp-promo select,
  .fp-promo textarea {
    font-size: 16px;
    max-width: 100%;
  }
}

@media (max-width: 600px) {
  .fp-promo-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .fp-promo-form-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .fp-promo-card-body {
    padding: 13px;
    gap: 10px;
  }

  .fp-promo-card-actions > button {
    min-width: 0;
  }
}
`;
