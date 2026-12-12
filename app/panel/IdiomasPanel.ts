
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
  fidTitulo: ["Configuración de fidelización", "Loyalty settings", "Configuração de fidelização", "Configuration de la fidélisation", "Configurazione della fidelizzazione"],
  fidDescripcion: ["Administra las reglas, modalidades, programas y recompensas de tu negocio.", "Manage your business rules, modes, programs and rewards.", "Gerencie as regras, modalidades, programas e recompensas do seu negócio.", "Gérez les règles, modalités, programmes et récompenses de votre entreprise.", "Gestisci regole, modalità, programmi e premi della tua attività."],
  fidErrorAcceso: ["No se pudo verificar el acceso a los negocios. Actualiza la página.", "Could not verify business access. Refresh the page.", "Não foi possível verificar o acesso aos negócios. Atualize a página.", "Impossible de vérifier l’accès aux entreprises. Actualisez la page.", "Impossibile verificare l’accesso alle attività. Aggiorna la pagina."],
  fidSinNegocios: ["No tienes negocios activos con permisos de administración.", "You have no active businesses with administrative permissions.", "Você não tem negócios ativos com permissões de administração.", "Vous n’avez aucune entreprise active avec des droits d’administration.", "Non hai attività attive con autorizzazioni di amministrazione."],
  fidErrorReglas: ["No se pudieron consultar las reglas de fidelización. Actualiza la página antes de continuar.", "Could not retrieve loyalty rules. Refresh the page before continuing.", "Não foi possível consultar as regras de fidelização. Atualize a página antes de continuar.", "Impossible de consulter les règles de fidélisation. Actualisez la page avant de continuer.", "Impossibile consultare le regole di fidelizzazione. Aggiorna la pagina prima di continuare."],
  fidNegocioActivo: ["Negocio activo", "Active business", "Negócio ativo", "Entreprise active", "Attività attiva"],
  fidPermisos: ["Configuración reservada a propietarios y administradores.", "Settings restricted to owners and administrators.", "Configuração reservada a proprietários e administradores.", "Configuration réservée aux propriétaires et administrateurs.", "Configurazione riservata a proprietari e amministratori."],
  fidPais: ["País", "Country", "País", "Pays", "Paese"],
  fidMoneda: ["Moneda", "Currency", "Moeda", "Devise", "Valuta"],
  fidZona: ["Zona horaria", "Time zone", "Fuso horário", "Fuseau horaire", "Fuso orario"],
  fidSinConfigurar: ["Sin configurar", "Not configured", "Não configurado", "Non configuré", "Non configurato"],
  fidMotor: ["Motor integral", "Integrated engine", "Motor integrado", "Moteur intégré", "Motore integrato"],
  fidDeshabilitado: ["Deshabilitado", "Disabled", "Desativado", "Désactivé", "Disattivato"],
  fidSecciones: ["Secciones de fidelización", "Loyalty sections", "Seções de fidelização", "Sections de fidélisation", "Sezioni di fidelizzazione"],
  fidRegional: ["Configuración regional y modalidad", "Regional settings and mode", "Configuração regional e modalidade", "Configuration régionale et modalité", "Configurazione regionale e modalità"],
  fidMisReglas: ["Mis reglas", "My rules", "Minhas regras", "Mes règles", "Le mie regole"],
  fidMisProgramas: ["Mis programas, historial e imágenes", "My programs, history and images", "Meus programas, histórico e imagens", "Mes programmes, historique et images", "I miei programmi, cronologia e immagini"],
  fidCapacidad: ["Consumo y límites de mi plan", "My plan usage and limits", "Consumo e limites do meu plano", "Utilisation et limites de mon forfait", "Utilizzo e limiti del mio piano"],
  fidRecompensas: ["Recompensas obtenidas", "Earned rewards", "Recompensas obtidas", "Récompenses obtenues", "Premi ottenuti"],
  fidErrorRegional: ["No se pudo cargar la configuración regional. Actualiza la página antes de modificar estos datos.", "Could not load regional settings. Refresh the page before changing these details.", "Não foi possível carregar a configuração regional. Atualize a página antes de alterar esses dados.", "Impossible de charger la configuration régionale. Actualisez la page avant de modifier ces données.", "Impossibile caricare la configurazione regionale. Aggiorna la pagina prima di modificare questi dati."],
  fidConfigInvalida: ["La configuración del negocio está incompleta o no es válida. No se habilitarán los formularios hasta corregirla.", "Business settings are incomplete or invalid. Forms will remain disabled until corrected.", "A configuração do negócio está incompleta ou inválida. Os formulários permanecerão desativados até a correção.", "La configuration de l’entreprise est incomplète ou invalide. Les formulaires resteront désactivés jusqu’à sa correction.", "La configurazione dell’attività è incompleta o non valida. I moduli resteranno disattivati fino alla correzione."],
  identidadPersonalizacion: ["Identidad comercial y personalización", "Business identity and customization", "Identidade comercial e personalização", "Identité commerciale et personnalisation", "Identità commerciale e personalizzazione"],
  configurarIdentidad: ["Configuración de tu identidad comercial", "Configure your business identity", "Configuração da sua identidade comercial", "Configuration de votre identité commerciale", "Configurazione della tua identità commerciale"],
  datosComerciales: ["Datos comerciales", "Business details", "Dados comerciais", "Coordonnées commerciales", "Dati commerciali"],
  horarios: ["Horarios", "Opening hours", "Horários", "Horaires", "Orari"],
  redesSociales: ["Redes sociales", "Social media", "Redes sociais", "Réseaux sociaux", "Social media"],
  vistaPrevia: ["Vista previa", "Preview", "Prévia", "Aperçu", "Anteprima"],
  nombreNegocio: ["Nombre del negocio", "Business name", "Nome do negócio", "Nom de l’entreprise", "Nome dell’attività"],
  lema: ["Lema", "Tagline", "Slogan", "Slogan", "Slogan"],
  categoria: ["Categoría", "Category", "Categoria", "Catégorie", "Categoria"],
  sinCategoria: ["Sin categoría", "No category", "Sem categoria", "Sans catégorie", "Senza categoria"],
  colorPrincipal: ["Color principal", "Primary color", "Cor principal", "Couleur principale", "Colore principale"],
  colorFondo: ["Fondo", "Background", "Fundo", "Arrière-plan", "Sfondo"],
  colorTexto: ["Texto", "Text", "Texto", "Texte", "Testo"],
  marcoTarjeta: ["Marco de tarjeta", "Card frame", "Moldura do cartão", "Cadre de carte", "Cornice della carta"],
  elegante: ["Elegante", "Elegant", "Elegante", "Élégant", "Elegante"],
  moderno: ["Moderno", "Modern", "Moderno", "Moderne", "Moderno"],
  sinMarco: ["Sin marco", "No frame", "Sem moldura", "Sans cadre", "Senza cornice"],
  descripcion: ["Descripción", "Description", "Descrição", "Description", "Descrizione"],
  direccion: ["Dirección", "Address", "Endereço", "Adresse", "Indirizzo"],
  telefono: ["Teléfono", "Phone", "Telefone", "Téléphone", "Telefono"],
  sitioWeb: ["Sitio web", "Website", "Site", "Site web", "Sito web"],
  guardarCambios: ["Guardar cambios", "Save changes", "Salvar alterações", "Enregistrer les modifications", "Salva modifiche"],
  guardando: ["Guardando…", "Saving…", "Salvando…", "Enregistrement…", "Salvataggio…"],

  premiosEntregados: [
    "Premios entregados",
    "Rewards delivered",
    "Prêmios entregues",
    "Récompenses remises",
    "Premi consegnati"
  ],
  clienteRegistrado: [
    "Cliente registrado",
    "Customer registered",
    "Cliente cadastrado",
    "Client inscrit",
    "Cliente registrato"
  ],
  compraRegistrada: [
    "Compra o visita registrada",
    "Purchase or visit recorded",
    "Compra ou visita registrada",
    "Achat ou visite enregistré",
    "Acquisto o visita registrata"
  ],
  recompensaEntregada: [
    "Recompensa entregada",
    "Reward delivered",
    "Recompensa entregue",
    "Récompense remise",
    "Premio consegnato"
  ],
  programaPublicado: [
    "Programa publicado",
    "Program published",
    "Programa publicado",
    "Programme publié",
    "Programma pubblicato"
  ],
  consultarRecompensa: [
    "Consultar recompensa",
    "Check reward",
    "Consultar recompensa",
    "Consulter la récompense",
    "Consulta premio"
  ],
  resumenMiNegocio: [
    "Resumen de mi negocio",
    "My business overview",
    "Resumo do meu negócio",
    "Aperçu de mon entreprise",
    "Riepilogo della mia attività"
  ],
  identidadComercial: [
    "Identidad comercial",
    "Business identity",
    "Identidade comercial",
    "Identité commerciale",
    "Identità commerciale"
  ],
  bannerNegocio: [
    "Banner del negocio",
    "Business banner",
    "Banner do negócio",
    "Bannière de l’entreprise",
    "Banner dell’attività"
  ],
  sinNegocioAutorizado: [
    "No tienes un negocio activo autorizado.",
    "You have no authorized active business.",
    "Você não possui um negócio ativo autorizado.",
    "Vous n’avez aucune entreprise active autorisée.",
    "Non hai attività attive autorizzate."
  ],
  indicadoresNoDisponibles: [
    "Algunos indicadores no están disponibles. Intenta actualizar la página.",
    "Some indicators are unavailable. Try refreshing the page.",
    "Alguns indicadores estão indisponíveis. Tente atualizar a página.",
    "Certains indicateurs sont indisponibles. Essayez d’actualiser la page.",
    "Alcuni indicatori non sono disponibili. Prova ad aggiornare la pagina."
  ],
  conciliacionHistorica: [
    "Los movimientos históricos están incluidos. Los canjes anteriores están pendientes de conciliación.",
    "Historical transactions are included. Previous redemptions are pending reconciliation.",
    "Os movimentos históricos estão incluídos. Os resgates anteriores aguardam conciliação.",
    "Les transactions historiques sont incluses. Les échanges précédents sont en attente de rapprochement.",
    "I movimenti storici sono inclusi. I riscatti precedenti sono in attesa di riconciliazione."
  ],
  accesosPendientes: [
    "Accesos pendientes de conectar con los módulos correspondientes.",
    "Shortcuts awaiting connection to their corresponding modules.",
    "Atalhos aguardando conexão com os módulos correspondentes.",
    "Raccourcis en attente de connexion aux modules correspondants.",
    "Collegamenti in attesa di connessione ai moduli corrispondenti."
  ],
  errorActividad: [
    "No se pudo consultar la actividad reciente. Intenta actualizar la página.",
    "Recent activity could not be retrieved. Try refreshing the page.",
    "Não foi possível consultar a atividade recente. Tente atualizar a página.",
    "Impossible de consulter l’activité récente. Essayez d’actualiser la page.",
    "Impossibile consultare l’attività recente. Prova ad aggiornare la pagina."
  ],
  sinActividadRegistrada: [
    "No hay actividad reciente registrada.",
    "No recent activity recorded.",
    "Nenhuma atividade recente registrada.",
    "Aucune activité récente enregistrée.",
    "Nessuna attività recente registrata."
  ],
  notaActividadReciente: [
    "Hasta cinco movimientos recientes. Historial anterior de puntos y canjes pendiente de conciliación. Hora de Colombia.",
    "Up to five recent transactions. Previous points and redemption history pending reconciliation. Colombia time.",
    "Até cinco movimentos recentes. Histórico anterior de pontos e resgates aguardando conciliação. Horário da Colômbia.",
    "Jusqu’à cinq transactions récentes. Historique des points et échanges en attente de rapprochement. Heure de Colombie.",
    "Fino a cinque movimenti recenti. Storico di punti e riscatti in attesa di riconciliazione. Ora della Colombia."
  ],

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
