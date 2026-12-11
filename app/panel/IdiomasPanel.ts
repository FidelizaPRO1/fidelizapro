
export type IdiomaPanel = "ES" | "EN" | "PT" | "FR" | "IT";

export const IDIOMA_PREDETERMINADO: IdiomaPanel = "ES";
export const CLAVE_IDIOMA = "fp-idioma-panel";
export const CLAVE_TEMA = "fp-tema-panel";

export const IDIOMAS: { codigo: IdiomaPanel; nombre: string }[] = [
  { codigo: "ES", nombre: "Español" },
  { codigo: "EN", nombre: "English" },
  { codigo: "PT", nombre: "Português" },
  { codigo: "FR", nombre: "Français" },
  { codigo: "IT", nombre: "Italiano" },
];

type Traduccion = readonly [string, string, string, string, string];

const textos: Record<string, Traduccion> = {
  inicio: ["Inicio", "Home", "Início", "Accueil", "Home"],
  clientes: ["Clientes", "Customers", "Clientes", "Clients", "Clienti"],
  fidelizacion: ["Fidelización", "Loyalty", "Fidelização", "Fidélisation", "Fidelizzazione"],
  estadisticas: ["Estadísticas", "Statistics", "Estatísticas", "Statistiques", "Statistiche"],
  miNegocio: ["Mi negocio", "My business", "Meu negócio", "Mon entreprise", "La mia attività"],
  membresia: ["Mi membresía", "My membership", "Minha assinatura", "Mon abonnement", "Il mio abbonamento"],
  ayuda: ["Centro de ayuda", "Help center", "Central de ajuda", "Centre d’aide", "Centro assistenza"],
  configuracion: ["Configuración", "Settings", "Configurações", "Paramètres", "Impostazioni"],
  catalogo: ["Catálogo", "Catalog", "Catálogo", "Catalogue", "Catalogo"],
  proximamente: ["Próximamente", "Coming soon", "Em breve", "Bientôt", "Prossimamente"],

  misClientes: ["Mis clientes", "My customers", "Meus clientes", "Mes clients", "I miei clienti"],
  registrarCliente: ["Registrar cliente", "Register customer", "Cadastrar cliente", "Inscrire un client", "Registra cliente"],
  crm: ["CRM y seguimiento", "CRM and follow-up", "CRM e acompanhamento", "CRM et suivi", "CRM e monitoraggio"],
  agenda: ["Agenda comercial", "Business calendar", "Agenda comercial", "Agenda commerciale", "Agenda commerciale"],
  escanearQR: ["Escanear QR", "Scan QR", "Escanear QR", "Scanner le QR", "Scansiona QR"],
  tarjetas: ["Tarjetas digitales", "Digital cards", "Cartões digitais", "Cartes numériques", "Carte digitali"],
  referidos: ["Referidos", "Referrals", "Indicações", "Parrainages", "Referral"],
  cumpleanos: ["Cumpleaños", "Birthdays", "Aniversários", "Anniversaires", "Compleanni"],
  inactivos: ["Clientes inactivos", "Inactive customers", "Clientes inativos", "Clients inactifs", "Clienti inattivi"],

  registrarCompra: ["Registrar compra o visita", "Record purchase or visit", "Registrar compra ou visita", "Enregistrer un achat ou une visite", "Registra acquisto o visita"],
  gestionFidelizacion: ["Gestión de Fidelización", "Loyalty management", "Gestão de fidelização", "Gestion de la fidélisation", "Gestione fidelizzazione"],
  promociones: ["Promociones", "Promotions", "Promoções", "Promotions", "Promozioni"],
  historial: ["Historial de movimientos y canjes", "Transaction and redemption history", "Histórico de movimentos e resgates", "Historique des transactions et échanges", "Cronologia movimenti e riscatti"],

  configuracionComercial: ["Configuración comercial", "Business settings", "Configuração comercial", "Paramètres commerciaux", "Impostazioni commerciali"],
  enlaceQR: ["Enlace y QR del negocio", "Business link and QR", "Link e QR do negócio", "Lien et QR de l’entreprise", "Link e QR dell’attività"],
  vistaPublica: ["Vista pública", "Public view", "Visualização pública", "Vue publique", "Vista pubblica"],

  academia: ["Academia", "Academy", "Academia", "Académie", "Accademia"],
  preguntas: ["Preguntas frecuentes", "Frequently asked questions", "Perguntas frequentes", "Questions fréquentes", "Domande frequenti"],
  soporte: ["Soporte y sugerencias", "Support and suggestions", "Suporte e sugestões", "Assistance et suggestions", "Supporto e suggerimenti"],
  valorar: ["Valorar FidelizaPRO", "Rate FidelizaPRO", "Avaliar FidelizaPRO", "Évaluer FidelizaPRO", "Valuta FidelizaPRO"],
  personal: ["Personal autorizado", "Authorized staff", "Pessoal autorizado", "Personnel autorisé", "Personale autorizzato"],
  roles: ["Roles y permisos", "Roles and permissions", "Funções e permissões", "Rôles et autorisations", "Ruoli e autorizzazioni"],
  preferencias: ["Preferencias", "Preferences", "Preferências", "Préférences", "Preferenze"],

  menuPrincipal: ["Menú principal", "Main menu", "Menu principal", "Menu principal", "Menu principale"],
  abrirMenu: ["Abrir menú principal", "Open main menu", "Abrir menu principal", "Ouvrir le menu principal", "Apri menu principale"],
  cerrarMenu: ["Cerrar menú", "Close menu", "Fechar menu", "Fermer le menu", "Chiudi menu"],
  seleccionarIdioma: ["Seleccionar idioma", "Select language", "Selecionar idioma", "Choisir la langue", "Seleziona lingua"],
  modoClaro: ["Activar modo claro", "Enable light mode", "Ativar modo claro", "Activer le mode clair", "Attiva modalità chiara"],
  modoOscuro: ["Activar modo oscuro", "Enable dark mode", "Ativar modo escuro", "Activer le mode sombre", "Attiva modalità scura"],
  notificaciones: ["Notificaciones", "Notifications", "Notificações", "Notifications", "Notifiche"],
  perfil: ["Perfil", "Profile", "Perfil", "Profil", "Profilo"],
  cerrar: ["Cerrar", "Close", "Fechar", "Fermer", "Chiudi"],
  navegacionInferior: ["Navegación inferior", "Bottom navigation", "Navegação inferior", "Navigation inférieure", "Navigazione inferiore"],
  pendiente: ["Pendiente de conexión", "Connection pending", "Conexão pendente", "Connexion en attente", "Connessione in sospeso"],
  seccionPendiente: ["Sección pendiente de conexión.", "Section awaiting connection.", "Seção aguardando conexão.", "Section en attente de connexion.", "Sezione in attesa di connessione."],
  logoNegocio: ["Logo del negocio", "Business logo", "Logotipo do negócio", "Logo de l’entreprise", "Logo dell’attività"],

  avisos: ["Avisos y novedades", "Notices and updates", "Avisos e novidades", "Annonces et nouveautés", "Avvisi e novità"],
  ocultarAviso: ["Ocultar aviso", "Hide notice", "Ocultar aviso", "Masquer l’annonce", "Nascondi avviso"],

  bienvenida: ["Bienvenido", "Welcome", "Bem-vindo", "Bienvenue", "Benvenuto"],
  resumen: ["Resumen del negocio", "Business overview", "Resumo do negócio", "Aperçu de l’entreprise", "Riepilogo dell’attività"],
  totalClientes: ["Total de clientes", "Total customers", "Total de clientes", "Nombre total de clients", "Totale clienti"],
  comprasVisitas: ["Compras y visitas", "Purchases and visits", "Compras e visitas", "Achats et visites", "Acquisti e visite"],
  recompensas: ["Recompensas", "Rewards", "Recompensas", "Récompenses", "Premi"],
  programasActivos: ["Programas activos", "Active programs", "Programas ativos", "Programmes actifs", "Programmi attivi"],
  accionesRapidas: ["Acciones rápidas", "Quick actions", "Ações rápidas", "Actions rapides", "Azioni rapide"],
  actividadReciente: ["Actividad reciente", "Recent activity", "Atividade recente", "Activité récente", "Attività recente"],
  crearPrograma: ["Crear programa", "Create program", "Criar programa", "Créer un programme", "Crea programma"],
  verClientes: ["Ver clientes", "View customers", "Ver clientes", "Voir les clients", "Visualizza clienti"],
  verTodo: ["Ver todo", "View all", "Ver tudo", "Tout voir", "Vedi tutto"],
  sinActividad: ["Sin actividad reciente", "No recent activity", "Sem atividade recente", "Aucune activité récente", "Nessuna attività recente"],
  sinDatos: ["Sin datos disponibles", "No data available", "Sem dados disponíveis", "Aucune donnée disponible", "Nessun dato disponibile"],
  cargando: ["Cargando...", "Loading...", "Carregando...", "Chargement...", "Caricamento..."],
  activo: ["Activo", "Active", "Ativo", "Actif", "Attivo"],
  plan: ["Plan", "Plan", "Plano", "Abonnement", "Piano"],
  mensual: ["Mensual", "Monthly", "Mensal", "Mensuel", "Mensile"],
  anual: ["Anual", "Annual", "Anual", "Annuel", "Annuale"],
  vitalicio: ["Vitalicio", "Lifetime", "Vitalício", "À vie", "A vita"],
};

const indices: Record<IdiomaPanel, number> = {
  ES: 0,
  EN: 1,
  PT: 2,
  FR: 3,
  IT: 4,
};

export function esIdiomaPanel(valor: unknown): valor is IdiomaPanel {
  return typeof valor === "string" &&
    Object.prototype.hasOwnProperty.call(indices, valor);
}

export function traducir(idioma: IdiomaPanel, clave: string): string {
  const traduccion = textos[clave];
  if (!traduccion) return clave;

  const indice = esIdiomaPanel(idioma) ? indices[idioma] : 0;
  return traduccion[indice] ?? traduccion[0];
}

export function obtenerLocale(idioma: IdiomaPanel): string {
  const locales: Record<IdiomaPanel, string> = {
    ES: "es-CO",
    EN: "en-US",
    PT: "pt-BR",
    FR: "fr-FR",
    IT: "it-IT",
  };

  return locales[idioma] ?? locales.ES;
}
