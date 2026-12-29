"use client";

import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  BarChart3,
  Megaphone,
  LifeBuoy,
  BookOpen,
  Star,
  Globe,
  ShieldCheck,
  Settings,
  Menu,
  Bell,
  Sun,
  Moon,
  Plus,
  X,
  ChevronDown,
  ChevronRight,
  Wallet,
  CalendarClock,
  LockKeyhole,
  LogOut,
  ArrowLeft,
} from "lucide-react";

type Idioma = 0 | 1 | 2 | 3 | 4;

type Traduccion = readonly [
  string, string, string, string, string
];

const MODULOS = [
  {
    id: "inicio",
    icono: LayoutDashboard,
    titulo: ["Inicio", "Home", "Início", "Accueil", "Home"],
    sub: [],
  },
  {
    id: "negocios",
    icono: Building2,
    titulo: ["Negocios", "Businesses", "Empresas", "Entreprises", "Aziende"],
    sub: [
      ["Todos los negocios", "All businesses", "Todas as empresas", "Toutes les entreprises", "Tutte le aziende"],
      ["Negocios activos", "Active businesses", "Empresas ativas", "Entreprises actives", "Aziende attive"],
      ["Suspendidos e inactivos", "Suspended and inactive", "Suspensas e inativas", "Suspendues et inactives", "Sospese e inattive"],
      ["Categorías comerciales", "Business categories", "Categorias comerciais", "Catégories", "Categorie"],
    ],
  },
  {
    id: "usuarios",
    icono: Users,
    titulo: ["Usuarios y acceso", "Users and access", "Usuários e acesso", "Utilisateurs et accès", "Utenti e accessi"],
    sub: [
      ["Administradores", "Administrators", "Administradores", "Administrateurs", "Amministratori"],
      ["Roles y permisos", "Roles and permissions", "Funções e permissões", "Rôles et permissions", "Ruoli e permessi"],
      ["Accesos autorizados", "Authorized access", "Acessos autorizados", "Accès autorisés", "Accessi autorizzati"],
    ],
  },
  {
    id: "pagos",
    icono: CreditCard,
    titulo: ["Membresías y pagos", "Memberships and payments", "Assinaturas e pagamentos", "Abonnements et paiements", "Abbonamenti e pagamenti"],
    sub: [
      ["Planes y precios", "Plans and prices", "Planos e preços", "Offres et prix", "Piani e prezzi"],
      ["Plan mensual", "Monthly plan", "Plano mensal", "Offre mensuelle", "Piano mensile"],
      ["Plan anual", "Annual plan", "Plano anual", "Offre annuelle", "Piano annuale"],
      ["Licencias vitalicias", "Lifetime licenses", "Licenças vitalícias", "Licences à vie", "Licenze a vita"],
      ["Pagos y transacciones", "Payments and transactions", "Pagamentos e transações", "Paiements et transactions", "Pagamenti e transazioni"],
      ["Renovaciones", "Renewals", "Renovações", "Renouvellements", "Rinnovi"],
      ["Integración Hotmart", "Hotmart integration", "Integração Hotmart", "Intégration Hotmart", "Integrazione Hotmart"],
    ],
  },
  {
    id: "estadisticas",
    icono: BarChart3,
    titulo: ["Estadísticas", "Statistics", "Estatísticas", "Statistiques", "Statistiche"],
    sub: [
      ["Resumen general", "Overview", "Resumo geral", "Vue générale", "Riepilogo"],
      ["Crecimiento de negocios", "Business growth", "Crescimento", "Croissance", "Crescita"],
      ["Ingresos y suscripciones", "Revenue and subscriptions", "Receitas e assinaturas", "Revenus et abonnements", "Ricavi e abbonamenti"],
    ],
  },
  {
    id: "comunicaciones",
    icono: Megaphone,
    titulo: ["Comunicaciones", "Communications", "Comunicações", "Communications", "Comunicazioni"],
    sub: [
      ["Avisos oficiales", "Official announcements", "Avisos oficiais", "Annonces officielles", "Avvisi ufficiali"],
      ["Notificaciones", "Notifications", "Notificações", "Notifications", "Notifiche"],
      ["Mensajes automatizados", "Automated messages", "Mensagens automáticas", "Messages automatisés", "Messaggi automatici"],
    ],
  },
  {
    id: "soporte",
    icono: LifeBuoy,
    titulo: ["Soporte", "Support", "Suporte", "Assistance", "Assistenza"],
    sub: [
      ["Solicitudes de soporte", "Support requests", "Solicitações", "Demandes", "Richieste"],
      ["Historial", "History", "Histórico", "Historique", "Cronologia"],
      ["Canales de atención", "Support channels", "Canais de atendimento", "Canaux d’assistance", "Canali di assistenza"],
    ],
  },
  {
    id: "academia",
    icono: BookOpen,
    titulo: ["Academia y FAQ", "Academy and FAQ", "Academia e FAQ", "Académie et FAQ", "Accademia e FAQ"],
    sub: [
      ["Tutoriales", "Tutorials", "Tutoriais", "Tutoriels", "Tutorial"],
      ["Categorías", "Categories", "Categorias", "Catégories", "Categorie"],
      ["Preguntas frecuentes", "Frequently asked questions", "Perguntas frequentes", "Questions fréquentes", "Domande frequenti"],
    ],
  },
  {
    id: "valoraciones",
    icono: Star,
    titulo: ["Valoraciones", "Reviews", "Avaliações", "Évaluations", "Recensioni"],
    sub: [
      ["Valoraciones recibidas", "Received reviews", "Avaliações recebidas", "Évaluations reçues", "Recensioni ricevute"],
      ["Indicadores de satisfacción", "Satisfaction indicators", "Indicadores de satisfação", "Indicateurs de satisfaction", "Indicatori di soddisfazione"],
    ],
  },
  {
    id: "comercial",
    icono: Globe,
    titulo: ["Página comercial", "Sales website", "Página comercial", "Site commercial", "Sito commerciale"],
    sub: [
      ["Contenido comercial", "Commercial content", "Conteúdo comercial", "Contenu commercial", "Contenuti commerciali"],
      ["Planes publicados", "Published plans", "Planos publicados", "Offres publiées", "Piani pubblicati"],
      ["Contacto y asesoría", "Contact and advice", "Contato e consultoria", "Contact et conseil", "Contatti e consulenza"],
    ],
  },
  {
    id: "seguridad",
    icono: ShieldCheck,
    titulo: ["Seguridad y auditoría", "Security and audit", "Segurança e auditoria", "Sécurité et audit", "Sicurezza e audit"],
    sub: [
      ["Actividad administrativa", "Administrative activity", "Atividade administrativa", "Activité administrative", "Attività amministrativa"],
      ["Historial de accesos", "Access history", "Histórico de acessos", "Historique des accès", "Cronologia accessi"],
      ["Alertas de seguridad", "Security alerts", "Alertas de segurança", "Alertes de sécurité", "Avvisi di sicurezza"],
      ["Respaldos y recuperación", "Backups and recovery", "Backups e recuperação", "Sauvegardes et récupération", "Backup e recupero"],
    ],
  },
  {
    id: "configuracion",
    icono: Settings,
    titulo: ["Configuración", "Settings", "Configuração", "Paramètres", "Impostazioni"],
    sub: [
      ["Identidad de FidelizaPRO", "Brand identity", "Identidade da marca", "Identité de marque", "Identità del marchio"],
      ["Integraciones", "Integrations", "Integrações", "Intégrations", "Integrazioni"],
      ["Preferencias", "Preferences", "Preferências", "Préférences", "Preferenze"],
      ["Políticas y condiciones", "Policies and terms", "Políticas e termos", "Politiques et conditions", "Politiche e condizioni"],
    ],
  },
] as const;

type ModuloId = (typeof MODULOS)[number]["id"];

const INDICADORES: {
  titulo: Traduccion;
  icono: typeof Building2;
  color: string;
  modulo: ModuloId;
  sub: number;
}[] = [
  {
    titulo: ["Negocios activos", "Active businesses", "Empresas ativas", "Entreprises actives", "Aziende attive"],
    icono: Building2,
    color: "#14B8A6",
    modulo: "negocios",
    sub: 1,
  },
  {
    titulo: ["Clientes fidelizados", "Loyal customers", "Clientes fidelizados", "Clients fidélisés", "Clienti fidelizzati"],
    icono: Users,
    color: "#60A5FA",
    modulo: "estadisticas",
    sub: 0,
  },
  {
    titulo: ["Plan mensual", "Monthly plan", "Plano mensal", "Offre mensuelle", "Piano mensile"],
    icono: CreditCard,
    color: "#60A5FA",
    modulo: "pagos",
    sub: 1,
  },
  {
    titulo: ["Plan anual", "Annual plan", "Plano anual", "Offre annuelle", "Piano annuale"],
    icono: CreditCard,
    color: "#F5B942",
    modulo: "pagos",
    sub: 2,
  },
  {
    titulo: ["Ingresos del periodo", "Period revenue", "Receitas do período", "Revenus de la période", "Ricavi del periodo"],
    icono: Wallet,
    color: "#34D399",
    modulo: "estadisticas",
    sub: 2,
  },
  {
    titulo: ["Renovaciones en 7 días", "Renewals in 7 days", "Renovações em 7 dias", "Renouvellements en 7 jours", "Rinnovi entro 7 giorni"],
    icono: CalendarClock,
    color: "#FB923C",
    modulo: "pagos",
    sub: 5,
  },
];

export default function PanelMaestroVisual({
  cerrarSesionAction,
  errorSalida = false,
}: {
  cerrarSesionAction: () => Promise<void>;
  errorSalida?: boolean;
}) {
  const [idioma, setIdioma] = useState<Idioma>(0);
  const [claro, setClaro] = useState(false);
  const [activo, setActivo] = useState<ModuloId>("inicio");
  const [subActivo, setSubActivo] = useState(-1);

  const dialogo = useRef<HTMLDialogElement>(null);

  function t(
    es: string,
    en: string,
    pt: string,
    fr: string,
    it: string
  ) {
    return [es, en, pt, fr, it][idioma];
  }

  useEffect(() => {
    try {
      const tema = localStorage.getItem("fp-maestro-tema");
      const lang = localStorage.getItem("fp-maestro-idioma");

      setClaro(tema === "claro");

      if (
        lang !== null &&
        ["0", "1", "2", "3", "4"].includes(lang)
      ) {
        setIdioma(Number(lang) as Idioma);
      }
    } catch {
      // Las preferencias no impiden el acceso.
    }
  }, []);

  function cambiarTema() {
    const siguiente = !claro;
    setClaro(siguiente);

    try {
      localStorage.setItem(
        "fp-maestro-tema",
        siguiente ? "claro" : "oscuro"
      );
    } catch {}
  }

  function cambiarIdioma(valor: Idioma) {
    setIdioma(valor);

    try {
      localStorage.setItem(
        "fp-maestro-idioma",
        String(valor)
      );
    } catch {}
  }

  function abrirMenu() {
    if (dialogo.current && !dialogo.current.open) {
      dialogo.current.showModal();
    }
  }

  function cerrarMenu() {
    dialogo.current?.close();
  }

  function navegar(modulo: ModuloId, sub = -1) {
    setActivo(modulo);
    setSubActivo(sub);
    cerrarMenu();

    window.scrollTo({
      top: 0,
      behavior: "auto",
    });
  }

  const moduloActual =
    MODULOS.find((m) => m.id === activo) ?? MODULOS[0];

  const tituloActual =
    moduloActual.sub[subActivo]?.[idioma] ??
    moduloActual.titulo[idioma];

  function menuCompleto() {
    return (
      <>
        <nav
          className="fpm-menu"
          aria-label={t(
            "Menú principal",
            "Main menu",
            "Menu principal",
            "Menu principal",
            "Menu principale"
          )}
        >
          {MODULOS.map((modulo) => {
            const Icono = modulo.icono;

            return (
              <div key={modulo.id}>
                <button
                  type="button"
                  className={
                    "fpm-menu-item " +
                    (activo === modulo.id ? "activo" : "")
                  }
                  aria-current={
                    activo === modulo.id ? "page" : undefined
                  }
                  onClick={() => navegar(modulo.id)}
                >
                  <Icono size={20} />

                  <span>{modulo.titulo[idioma]}</span>

                  {modulo.sub.length > 0 && (
                    activo === modulo.id
                      ? <ChevronDown size={16} />
                      : <ChevronRight size={16} />
                  )}
                </button>

                {activo === modulo.id &&
                  modulo.sub.length > 0 && (
                    <div className="fpm-submenu">
                      {modulo.sub.map((sub, i) => (
                        <button
                          type="button"
                          key={i}
                          className={
                            subActivo === i ? "seleccionado" : ""
                          }
                          onClick={() => navegar(modulo.id, i)}
                        >
                          {sub[idioma]}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            );
          })}
        </nav>

        <form
          action={cerrarSesionAction}
          className="fpm-form-salida"
        >
          <button type="submit" className="fpm-salir">
            <LogOut size={19} />
            {t(
              "Cerrar sesión",
              "Sign out",
              "Sair",
              "Se déconnecter",
              "Esci"
            )}
          </button>
        </form>
      </>
    );
  }

  return (
    <div className={`fpm ${claro ? "claro" : ""}`}>
      <header className="fpm-cabecera">
        <button
          type="button"
          className="fpm-icono fpm-menu-movil"
          aria-label="Menú"
          onClick={abrirMenu}
        >
          <Menu size={24} />
        </button>

        <button
          type="button"
          className="fpm-marca"
          onClick={() => navegar("inicio")}
        >
          <ShieldCheck size={26} />
          FidelizaPRO
        </button>

        <div className="fpm-cabecera-derecha">
          <label className="fpm-idioma">
            <Globe size={18} />

            <select
              aria-label="Idioma / Language"
              value={idioma}
              onChange={(e) =>
                cambiarIdioma(Number(e.target.value) as Idioma)
              }
            >
              <option value={0}>ES</option>
              <option value={1}>EN</option>
              <option value={2}>PT</option>
              <option value={3}>FR</option>
              <option value={4}>IT</option>
            </select>
          </label>

          <button
            className="fpm-icono"
            type="button"
            aria-label="Tema / Theme"
            onClick={cambiarTema}
          >
            {claro ? <Moon size={21} /> : <Sun size={21} />}
          </button>

          <button
            className="fpm-icono"
            type="button"
            aria-label="Notificaciones / Notifications"
            onClick={() => navegar("comunicaciones", 1)}
          >
            <Bell size={22} />
          </button>

          <button
            className="fpm-avatar"
            type="button"
            aria-label="Cuenta administrativa"
            onClick={abrirMenu}
          >
            <ShieldCheck size={22} />
          </button>
        </div>
      </header>

      <div className="fpm-estructura">
        <aside className="fpm-lateral">
          <div className="fpm-lateral-titulo">
            {t(
              "Administración",
              "Administration",
              "Administração",
              "Administration",
              "Amministrazione"
            )}
          </div>

          {menuCompleto()}
        </aside>

        <main className="fpm-contenido">
          {errorSalida && (
            <div className="fpm-aviso" role="alert">
              {t(
                "No fue posible cerrar la sesión.",
                "Unable to sign out.",
                "Não foi possível sair.",
                "Déconnexion impossible.",
                "Impossibile disconnettersi."
              )}
            </div>
          )}

          {activo === "inicio" ? (
            <>
              <section className="fpm-bienvenida">
                <div>
                  <h1>{t(
                    "Panel Maestro",
                    "Master Dashboard",
                    "Painel Mestre",
                    "Panneau principal",
                    "Pannello principale"
                  )}</h1>

                  <p>{t(
                    "Administración de FidelizaPRO",
                    "FidelizaPRO administration",
                    "Administração FidelizaPRO",
                    "Administration FidelizaPRO",
                    "Amministrazione FidelizaPRO"
                  )}</p>
                </div>

                <span className="fpm-protegido">
                  <ShieldCheck size={17} />
                  {t(
                    "Acceso protegido",
                    "Secure access",
                    "Acesso seguro",
                    "Accès sécurisé",
                    "Accesso protetto"
                  )}
                </span>
              </section>

              <section className="fpm-indicadores">
                {INDICADORES.map((indicador) => {
                  const Icono = indicador.icono;

                  return (
                    <button
                      type="button"
                      key={indicador.titulo[0]}
                      className="fpm-indicador"
                      onClick={() =>
                        navegar(indicador.modulo, indicador.sub)
                      }
                    >
                      <div className="fpm-indicador-cabecera">
                        <span
                          className="fpm-indicador-icono"
                          style={{ color: indicador.color }}
                        >
                          <Icono size={25} />
                        </span>

                        <ChevronRight size={17} />
                      </div>

                      <strong>—</strong>
                      <span>{indicador.titulo[idioma]}</span>

                      <small>
                        {t(
                          "Pendiente de conexión",
                          "Awaiting connection",
                          "Aguardando conexão",
                          "Connexion en attente",
                          "Connessione in attesa"
                        )}
                      </small>
                    </button>
                  );
                })}
              </section>

              <section className="fpm-seccion">
                <h2>{t(
                  "Accesos directos",
                  "Quick access",
                  "Acessos rápidos",
                  "Accès rapides",
                  "Accessi rapidi"
                )}</h2>

                <div className="fpm-accesos">
                  {MODULOS.filter((m) =>
                    [
                      "negocios",
                      "pagos",
                      "estadisticas",
                      "soporte",
                      "comunicaciones",
                      "seguridad",
                    ].includes(m.id)
                  ).map((m) => {
                    const Icono = m.icono;

                    return (
                      <button
                        type="button"
                        className="fpm-acceso"
                        key={m.id}
                        onClick={() => navegar(m.id)}
                      >
                        <Icono size={23} />
                        <span>{m.titulo[idioma]}</span>
                        <ChevronRight size={17} />
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <>
              <button
                className="fpm-volver"
                type="button"
                onClick={() =>
                  subActivo >= 0
                    ? navegar(activo)
                    : navegar("inicio")
                }
              >
                <ArrowLeft size={18} />
                {t("Volver", "Back", "Voltar", "Retour", "Indietro")}
              </button>

              <section className="fpm-seccion">
                <h1>{tituloActual}</h1>

                {subActivo === -1 ? (
                  <div className="fpm-sub-accesos">
                    {moduloActual.sub.map((sub, i) => (
                      <button
                        type="button"
                        key={i}
                        className="fpm-acceso"
                        onClick={() => navegar(activo, i)}
                      >
                        <ChevronRight size={20} />
                        <span>{sub[idioma]}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="fpm-pendiente">
                    <LockKeyhole size={33} />

                    <h2>{t(
                      "Módulo pendiente de integración",
                      "Module awaiting integration",
                      "Módulo aguardando integração",
                      "Module en attente d’intégration",
                      "Modulo in attesa di integrazione"
                    )}</h2>

                    <p>{t(
                      "Este apartado se conectará con la información autorizada.",
                      "This section will connect to authorized information.",
                      "Esta seção será conectada às informações autorizadas.",
                      "Cette section sera connectée aux données autorisées.",
                      "Questa sezione sarà collegata alle informazioni autorizzate."
                    )}</p>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      <nav
        className="fpm-barra"
        aria-label="Navegación móvil"
      >
        <button
          type="button"
          className={activo === "inicio" ? "activo" : ""}
          onClick={() => navegar("inicio")}
        >
          <LayoutDashboard size={23} />

          <span>{t("Inicio", "Home", "Início", "Accueil", "Home")}</span>
        </button>

        <button
          type="button"
          className={activo === "negocios" ? "activo" : ""}
          onClick={() => navegar("negocios")}
        >
          <Building2 size={23} />

          <span>{t("Negocios", "Business", "Empresas", "Entreprises", "Aziende")}</span>
        </button>

        <button
          type="button"
          className="fpm-mas"
          aria-label="Abrir menú"
          onClick={abrirMenu}
        >
          <Plus size={33} />
        </button>

        <button
          type="button"
          className={activo === "pagos" ? "activo" : ""}
          onClick={() => navegar("pagos")}
        >
          <CreditCard size={23} />

          <span>{t("Pagos", "Payments", "Pagamentos", "Paiements", "Pagamenti")}</span>
        </button>

        <button
          type="button"
          className={activo === "soporte" ? "activo" : ""}
          onClick={() => navegar("soporte")}
        >
          <LifeBuoy size={23} />

          <span>{t("Soporte", "Support", "Suporte", "Assistance", "Assistenza")}</span>
        </button>
      </nav>

      <dialog
        ref={dialogo}
        className="fpm-dialogo"
        aria-label="Menú administrativo"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            cerrarMenu();
          }
        }}
      >
        <div className="fpm-dialogo-interior">
          <div className="fpm-dialogo-cabecera">
            <strong>FidelizaPRO</strong>

            <button
              type="button"
              className="fpm-icono"
              aria-label="Cerrar menú"
              onClick={cerrarMenu}
            >
              <X size={24} />
            </button>
          </div>

          {menuCompleto()}
        </div>
      </dialog>

      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.fpm{
  --fondo:#111827;
  --superficie:#1E293B;
  --texto:#F8FAFC;
  --muted:#94A3B8;
  --linea:#334155;
  --marca:#14B8A6;
  --seleccion:#2563EB25;
  min-height:100vh;
  min-height:100dvh;
  background:var(--fondo);
  color:var(--texto);
  font-family:Arial,sans-serif;
  color-scheme:dark;
}

.fpm.claro{
  --fondo:#F1F5F9;
  --superficie:#FFFFFF;
  --texto:#172033;
  --muted:#526175;
  --linea:#D4DDE8;
  --marca:#0F766E;
  --seleccion:#DBEAFE;
  color-scheme:light;
}

.fpm *{
  box-sizing:border-box;
}

.fpm button{
  font-family:inherit;
  cursor:pointer;
}

.fpm button:focus-visible,
.fpm select:focus-visible{
  outline:3px solid #2563EB;
  outline-offset:2px;
}

.fpm-cabecera{
  position:sticky;
  top:0;
  z-index:20;
  background:var(--superficie);
  border-bottom:1px solid var(--linea);
  min-height:68px;
  display:flex;
  align-items:center;
  gap:12px;
  padding:12px 20px;
}

.fpm-marca{
  display:flex;
  align-items:center;
  gap:7px;
  font-size:22px;
  font-weight:800;
  color:var(--marca);
  background:none;
  border:0;
  padding:0;
}

.fpm-cabecera-derecha{
  margin-left:auto;
  display:flex;
  align-items:center;
  gap:13px;
}

.fpm-icono{
  display:grid;
  place-items:center;
  color:var(--texto);
  background:none;
  border:0;
  padding:6px;
}

.fpm-menu-movil{
  display:none;
}

.fpm-avatar{
  background:#F5B94216;
  color:#F5B942;
  border:1px solid #F5B94266;
  border-radius:50%;
  height:38px;
  width:38px;
  display:grid;
  place-items:center;
}

.fpm-idioma{
  display:flex;
  gap:4px;
  align-items:center;
}

.fpm-idioma select{
  background:transparent;
  color:var(--texto);
  border:0;
  font-size:14px;
}

.fpm-idioma option{
  background:var(--superficie);
  color:var(--texto);
}

.fpm-estructura{
  display:grid;
  grid-template-columns:255px minmax(0,1fr);
}

.fpm-lateral{
  background:var(--superficie);
  border-right:1px solid var(--linea);
  position:sticky;
  top:68px;
  height:calc(100dvh - 68px);
  overflow-y:auto;
  padding:14px 10px;
}

.fpm-lateral-titulo{
  padding:10px 12px 16px;
  font-size:12px;
  font-weight:700;
  color:var(--muted);
}

.fpm-menu{
  display:grid;
  gap:4px;
}

.fpm-menu-item{
  display:flex;
  align-items:center;
  width:100%;
  text-align:left;
  gap:10px;
  padding:12px 10px;
  color:var(--texto);
  background:transparent;
  border:0;
  border-left:3px solid transparent;
  border-radius:7px;
  font-size:14px;
}

.fpm-menu-item span{
  flex:1;
  overflow-wrap:anywhere;
}

.fpm-menu-item svg{
  flex-shrink:0;
}

.fpm-menu-item.activo{
  background:var(--seleccion);
  border-left-color:#2563EB;
  color:var(--marca);
  font-weight:700;
}

.fpm-submenu{
  display:grid;
  padding:4px 0 5px 27px;
  gap:3px;
}

.fpm-submenu button{
  background:transparent;
  border:0;
  text-align:left;
  color:var(--muted);
  font-size:13px;
  padding:9px;
  border-radius:6px;
}

.fpm-submenu button.seleccionado{
  color:var(--marca);
  background:var(--seleccion);
  font-weight:700;
}

.fpm-form-salida{
  margin:18px 8px;
  border-top:1px solid var(--linea);
  padding-top:16px;
}

.fpm-salir{
  display:flex;
  color:#F87171;
  background:none;
  border:0;
  align-items:center;
  gap:10px;
  padding:9px;
  font-size:14px;
  font-weight:700;
}

.fpm-contenido{
  max-width:1500px;
  width:100%;
  min-width:0;
  padding:26px;
  display:grid;
  align-content:start;
  gap:22px;
}

.fpm-bienvenida{
  display:flex;
  justify-content:space-between;
  align-items:flex-start;
  gap:12px;
  flex-wrap:wrap;
}

.fpm h1,.fpm h2,.fpm p{
  margin:0;
}

.fpm h1{
  font-size:clamp(24px,3vw,32px);
  line-height:1.3;
  overflow-wrap:anywhere;
}

.fpm h2{
  font-size:19px;
  line-height:1.4;
}

.fpm-bienvenida p{
  color:var(--muted);
  font-size:14px;
  margin-top:6px;
}

.fpm-protegido{
  display:flex;
  align-items:center;
  gap:6px;
  border:1px solid #14B8A644;
  background:#14B8A613;
  color:var(--marca);
  border-radius:30px;
  padding:8px 12px;
  font-size:12px;
}

.fpm-indicadores{
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:14px;
}

.fpm-indicador{
  display:grid;
  align-content:start;
  gap:10px;
  min-width:0;
  text-align:left;
  color:var(--texto);
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:15px;
  padding:18px;
}

.fpm-indicador-cabecera{
  display:flex;
  align-items:center;
  justify-content:space-between;
  color:var(--muted);
}

.fpm-indicador-icono{
  display:grid;
  place-items:center;
  background:#64748B15;
  width:44px;
  height:44px;
  border-radius:12px;
}

.fpm-indicador strong{
  font-size:32px;
  line-height:1.1;
}

.fpm-indicador>span{
  font-size:14px;
  font-weight:600;
  overflow-wrap:anywhere;
}

.fpm-indicador small{
  color:var(--muted);
  font-size:11px;
  line-height:1.4;
}

.fpm-seccion{
  display:grid;
  gap:16px;
}

.fpm-accesos{
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:12px;
}

.fpm-sub-accesos{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:12px;
}

.fpm-acceso{
  display:flex;
  align-items:center;
  gap:10px;
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:12px;
  padding:16px;
  min-height:65px;
  color:var(--marca);
  text-align:left;
}

.fpm-acceso span{
  flex:1;
  font-size:14px;
  font-weight:600;
  color:var(--texto);
  overflow-wrap:anywhere;
}

.fpm-acceso svg{
  flex-shrink:0;
}

.fpm-indicador:hover,
.fpm-acceso:hover{
  border-color:var(--marca);
}

.fpm-volver{
  background:transparent;
  color:var(--marca);
  border:0;
  display:flex;
  align-items:center;
  justify-self:start;
  gap:8px;
  padding:0;
  font-weight:700;
}

.fpm-pendiente{
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:15px;
  display:grid;
  justify-items:center;
  gap:14px;
  text-align:center;
  color:#F5B942;
  padding:35px 20px;
}

.fpm-pendiente h2{
  color:var(--texto);
}

.fpm-pendiente p{
  color:var(--muted);
  font-size:14px;
  line-height:1.6;
}

.fpm-aviso{
  background:#713F12;
  color:#FDE68A;
  padding:13px;
  border-radius:10px;
}

.fpm-barra{
  display:none;
}

.fpm-dialogo{
  background:var(--superficie);
  color:var(--texto);
  padding:0;
  margin:0;
  border:0;
  width:min(88vw,320px);
  height:100dvh;
  max-height:100dvh;
  max-width:100vw;
  overflow:auto;
  box-shadow:5px 0 40px #0000004D;
}

.fpm-dialogo::backdrop{
  background:#00000099;
}

.fpm-dialogo-interior{
  min-height:100%;
  padding:14px 10px 25px;
}

.fpm-dialogo-cabecera{
  display:flex;
  align-items:center;
  justify-content:space-between;
  color:var(--marca);
  font-size:23px;
  padding:12px 8px 20px;
}

@media(max-width:900px){
  .fpm-estructura{
    display:block;
  }

  .fpm-lateral{
    display:none;
  }

  .fpm-menu-movil{
    display:grid;
  }

  .fpm-cabecera{
    min-height:65px;
    padding:12px 13px;
    gap:6px;
  }

  .fpm-cabecera-derecha{
    gap:7px;
  }

  .fpm-marca{
    font-size:19px;
  }

  .fpm-marca>svg{
    display:none;
  }

  .fpm-contenido{
    padding:19px 14px 110px;
    gap:20px;
  }

  .fpm-indicadores{
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:10px;
  }

  .fpm-indicador{
    padding:14px;
  }

  .fpm-accesos{
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:10px;
  }

  .fpm-acceso{
    padding:12px;
    gap:7px;
  }

  .fpm-sub-accesos{
    grid-template-columns:1fr;
  }

  .fpm-barra{
    position:fixed;
    bottom:0;
    left:0;
    right:0;
    z-index:25;
    display:grid;
    grid-template-columns:repeat(5,minmax(0,1fr));
    align-items:center;
    gap:3px;
    background:var(--superficie);
    border-top:1px solid var(--linea);
    padding:8px 5px max(8px,env(safe-area-inset-bottom));
  }

  .fpm-barra button{
    border:0;
    background:transparent;
    color:var(--texto);
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    gap:5px;
    padding:5px 0;
    min-width:0;
  }

  .fpm-barra button span{
    font-size:10px;
    overflow-wrap:anywhere;
  }

  .fpm-barra button.activo{
    color:var(--marca);
  }

  .fpm-barra button.fpm-mas{
    background:#14B8A6;
    color:#FFFFFF;
    width:55px;
    height:55px;
    border-radius:50%;
    justify-self:center;
    box-shadow:0 6px 15px #14B8A640;
  }
}

@media(max-width:370px){
  .fpm-cabecera{
    padding:9px;
    gap:3px;
  }

  .fpm-cabecera-derecha{
    gap:3px;
  }

  .fpm-marca{
    font-size:17px;
  }

  .fpm-idioma>svg{
    display:none;
  }

  .fpm-avatar{
    width:32px;
    height:32px;
  }

  .fpm-indicador{
    padding:12px;
  }
}
`;
