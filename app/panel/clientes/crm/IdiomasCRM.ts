
"use client";

import { useIdiomaPanel } from "../../EstructuraPanel";

const textos = {
  titulo: [
    "CRM y seguimiento",
    "CRM and follow-up",
    "CRM e acompanhamento",
    "CRM et suivi",
    "CRM e monitoraggio",
  ],
  totalClientes: [
    "Total clientes",
    "Total customers",
    "Total de clientes",
    "Total de clients",
    "Totale clienti",
  ],
  sinContactar: [
    "Sin contactar",
    "Not contacted",
    "Sem contato",
    "Non contactés",
    "Non contattati",
  ],
  contactados: [
    "Contactados",
    "Contacted",
    "Contatados",
    "Contactés",
    "Contattati",
  ],
  seguimientoPendiente: [
    "Seguimiento pendiente",
    "Pending follow-up",
    "Acompanhamento pendente",
    "Suivi en attente",
    "Follow-up in sospeso",
  ],
  comprasVisitas: [
    "Compras y visitas",
    "Purchases and visits",
    "Compras e visitas",
    "Achats et visites",
    "Acquisti e visite",
  ],
  buscar: [
    "Buscar",
    "Search",
    "Pesquisar",
    "Rechercher",
    "Cerca",
  ],
  actualizar: [
    "Actualizar",
    "Refresh",
    "Atualizar",
    "Actualiser",
    "Aggiorna",
  ],
  seguimiento: [
    "Seguimiento",
    "Follow-up",
    "Acompanhamento",
    "Suivi",
    "Follow-up",
  ],
  puntos: [
    "Puntos",
    "Points",
    "Pontos",
    "Points",
    "Punti",
  ],
  clienteRegistrado: [
    "Cliente registrado",
    "Registered customer",
    "Cliente cadastrado",
    "Client enregistré",
    "Cliente registrato",
  ],
  hoy: [
    "Hoy", "Today", "Hoje",
    "Aujourd’hui", "Oggi",
  ],
  vencido: [
    "Vencido", "Overdue", "Atrasado",
    "En retard", "Scaduto",
  ],
  proximo: [
    "Próximo", "Upcoming", "Próximo",
    "À venir", "In programma",
  ],
  completado: [
    "Completado", "Completed", "Concluído",
    "Terminé", "Completato",
  ],
  sinFecha: [
    "Sin fecha", "No date", "Sem data",
    "Sans date", "Senza data",
  ],
  sinSeguimiento: [
    "Sin seguimiento",
    "No follow-up",
    "Sem acompanhamento",
    "Sans suivi",
    "Nessun follow-up",
  ],
  guardar: [
    "Guardar", "Save", "Salvar",
    "Enregistrer", "Salva",
  ],
  cancelar: [
    "Cancelar", "Cancel", "Cancelar",
    "Annuler", "Annulla",
  ],
  cerrar: [
    "Cerrar", "Close", "Fechar",
    "Fermer", "Chiudi",
  ],
  gestionarColumnas: [
    "Gestionar columnas",
    "Manage columns",
    "Gerenciar colunas",
    "Gérer les colonnes",
    "Gestisci colonne",
  ],
  ordenarColumnas: [
    "Ordenar columnas",
    "Reorder columns",
    "Ordenar colunas",
    "Réorganiser les colonnes",
    "Riordina colonne",
  ],
  moverCliente: [
    "Mover cliente",
    "Move customer",
    "Mover cliente",
    "Déplacer le client",
    "Sposta cliente",
  ],
  contactosHistorial: [
    "Contactos e historial",
    "Contacts and history",
    "Contatos e histórico",
    "Contacts et historique",
    "Contatti e cronologia",
  ],
  gestionarSeguimientos: [
    "Gestionar seguimientos",
    "Manage follow-ups",
    "Gerenciar acompanhamentos",
    "Gérer les suivis",
    "Gestisci follow-up",
  ],
  vistaTablero: [
    "Vista tablero",
    "Board view",
    "Visualização em quadro",
    "Vue tableau",
    "Vista bacheca",
  ],
  vistaLista: [
    "Vista lista",
    "List view",
    "Visualização em lista",
    "Vue liste",
    "Vista elenco",
  ],
  cargarMas: [
    "Cargar más clientes",
    "Load more customers",
    "Carregar mais clientes",
    "Charger plus de clients",
    "Carica altri clienti",
  ],
  todos: [
    "Todos", "All", "Todos",
    "Tous", "Tutti",
  ],
  sinClientes: [
    "Sin clientes visibles",
    "No visible customers",
    "Nenhum cliente visível",
    "Aucun client visible",
    "Nessun cliente visibile",
  ],
  nombreTelefonoCorreo: [
    "Nombre, teléfono o correo",
    "Name, phone or email",
    "Nome, telefone ou e-mail",
    "Nom, téléphone ou e-mail",
    "Nome, telefono o e-mail",
  ],
} as const;

export type ClaveCRM = keyof typeof textos;

const idiomas = ["ES", "EN", "PT", "FR", "IT"];

const locales = [
  "es-CO",
  "en-US",
  "pt-BR",
  "fr-FR",
  "it-IT",
];

export function traducirCRM(
  idioma: string,
  clave: ClaveCRM
): string {
  const indice = idiomas.indexOf(
    idioma.toUpperCase()
  );

  return textos[clave][
    indice >= 0 ? indice : 0
  ];
}

export function useIdiomaCRM() {
  const idioma = useIdiomaPanel();

  const indice = idiomas.indexOf(
    String(idioma).toUpperCase()
  );

  return {
    idioma,
    locale: locales[indice >= 0 ? indice : 0],
    t: (clave: ClaveCRM) =>
      traducirCRM(String(idioma), clave),
  };
}
