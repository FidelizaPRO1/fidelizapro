"use client";

import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";

import {
  LayoutDashboard, Building2, Users, CreditCard,
  BarChart3, Megaphone, LifeBuoy, BookOpen, Star,
  Globe, ShieldCheck, Settings, Menu, Bell,
  Sun, Moon, Plus, X, ChevronDown, ChevronRight,
  LockKeyhole, LogOut, ArrowLeft, Flame,
} from "lucide-react";

import {
  IndicadoresMaestro,
  DirectorioMaestro,
} from "./DatosMaestroVisual";

type Idioma = 0 | 1 | 2 | 3 | 4;

type ModuloId =
  | "inicio"
  | "negocios"
  | "usuarios"
  | "pagos"
  | "estadisticas"
  | "comunicaciones"
  | "soporte"
  | "academia"
  | "valoraciones"
  | "comercial"
  | "seguridad"
  | "configuracion";

type Proveedor = "hotmart" | "99tribu";

type Ubicacion = {
  modulo: ModuloId;
  sub: number;
  proveedor: Proveedor | null;
};

function modulo(
  id: ModuloId,
  icono: LucideIcon,
  titulo: string,
  sub: string[] = []
) {
  return { id, icono, titulo, sub };
}

const MODULOS = [
  modulo("inicio", LayoutDashboard,
    "Inicio|Home|Início|Accueil|Home"
  ),

  modulo("negocios", Building2,
    "Negocios|Businesses|Empresas|Entreprises|Aziende",
    [
      "Todos los negocios|All businesses|Todas as empresas|Toutes les entreprises|Tutte le aziende",
      "Negocios activos|Active businesses|Empresas ativas|Entreprises actives|Aziende attive",
      "Suspendidos e inactivos|Suspended and inactive|Suspensas e inativas|Suspendues et inactives|Sospese e inattive",
      "Categorías comerciales|Business categories|Categorias comerciais|Catégories|Categorie",
    ]
  ),

  modulo("usuarios", Users,
    "Usuarios y acceso|Users and access|Usuários e acesso|Utilisateurs et accès|Utenti e accessi",
    [
      "Administradores|Administrators|Administradores|Administrateurs|Amministratori",
      "Roles y permisos|Roles and permissions|Funções e permissões|Rôles et permissions|Ruoli e permessi",
      "Accesos autorizados|Authorized access|Acessos autorizados|Accès autorisés|Accessi autorizzati",
    ]
  ),

  modulo("pagos", CreditCard,
    "Membresías y pagos|Memberships and payments|Assinaturas e pagamentos|Abonnements et paiements|Abbonamenti e pagamenti",
    [
      "Planes y precios|Plans and prices|Planos e preços|Offres et prix|Piani e prezzi",
      "Plan mensual|Monthly plan|Plano mensal|Offre mensuelle|Piano mensile",
      "Plan anual|Annual plan|Plano anual|Offre annuelle|Piano annuale",
      "Licencias vitalicias|Lifetime licenses|Licenças vitalícias|Licences à vie|Licenze a vita",
      "Pagos y transacciones|Payments and transactions|Pagamentos e transações|Paiements et transactions|Pagamenti e transazioni",
      "Renovaciones|Renewals|Renovações|Renouvellements|Rinnovi",
      "Integraciones de ventas|Sales integrations|Integrações de vendas|Intégrations commerciales|Integrazioni di vendita",
    ]
  ),

  modulo("estadisticas", BarChart3,
    "Estadísticas|Statistics|Estatísticas|Statistiques|Statistiche",
    [
      "Resumen general|Overview|Resumo geral|Vue générale|Riepilogo",
      "Crecimiento de negocios|Business growth|Crescimento|Croissance|Crescita",
      "Ingresos y suscripciones|Revenue and subscriptions|Receitas e assinaturas|Revenus et abonnements|Ricavi e abbonamenti",
    ]
  ),

  modulo("comunicaciones", Megaphone,
    "Comunicaciones|Communications|Comunicações|Communications|Comunicazioni",
    [
      "Avisos oficiales|Official announcements|Avisos oficiais|Annonces officielles|Avvisi ufficiali",
      "Notificaciones|Notifications|Notificações|Notifications|Notifiche",
      "Mensajes automatizados|Automated messages|Mensagens automáticas|Messages automatisés|Messaggi automatici",
    ]
  ),

  modulo("soporte", LifeBuoy,
    "Soporte|Support|Suporte|Assistance|Assistenza",
    [
      "Solicitudes de soporte|Support requests|Solicitações|Demandes|Richieste",
      "Historial|History|Histórico|Historique|Cronologia",
      "Canales de atención|Support channels|Canais de atendimento|Canaux d’assistance|Canali di assistenza",
    ]
  ),

  modulo("academia", BookOpen,
    "Academia y FAQ|Academy and FAQ|Academia e FAQ|Académie et FAQ|Accademia e FAQ",
    [
      "Tutoriales|Tutorials|Tutoriais|Tutoriels|Tutorial",
      "Categorías|Categories|Categorias|Catégories|Categorie",
      "Preguntas frecuentes|Frequently asked questions|Perguntas frequentes|Questions fréquentes|Domande frequenti",
    ]
  ),

  modulo("valoraciones", Star,
    "Valoraciones|Reviews|Avaliações|Évaluations|Recensioni",
    [
      "Valoraciones recibidas|Received reviews|Avaliações recebidas|Évaluations reçues|Recensioni ricevute",
      "Indicadores de satisfacción|Satisfaction indicators|Indicadores de satisfação|Indicateurs de satisfaction|Indicatori di soddisfazione",
    ]
  ),

  modulo("comercial", Globe,
    "Página comercial|Sales website|Página comercial|Site commercial|Sito commerciale",
    [
      "Contenido comercial|Commercial content|Conteúdo comercial|Contenu commercial|Contenuti commerciali",
      "Planes publicados|Published plans|Planos publicados|Offres publiées|Piani pubblicati",
      "Contacto y asesoría|Contact and advice|Contato e consultoria|Contact et conseil|Contatti e consulenza",
    ]
  ),

  modulo("seguridad", ShieldCheck,
    "Seguridad y auditoría|Security and audit|Segurança e auditoria|Sécurité et audit|Sicurezza e audit",
    [
      "Actividad administrativa|Administrative activity|Atividade administrativa|Activité administrative|Attività amministrativa",
      "Historial de accesos|Access history|Histórico de acessos|Historique des accès|Cronologia accessi",
      "Alertas de seguridad|Security alerts|Alertas de segurança|Alertes de sécurité|Avvisi di sicurezza",
      "Respaldos y recuperación|Backups and recovery|Backups e recuperação|Sauvegardes et récupération|Backup e recupero",
    ]
  ),

  modulo("configuracion", Settings,
    "Configuración|Settings|Configuração|Paramètres|Impostazioni",
    [
      "Identidad de FidelizaPRO|Brand identity|Identidade da marca|Identité de marque|Identità del marchio",
      "Integraciones|Integrations|Integrações|Intégrations|Integrazioni",
      "Preferencias|Preferences|Preferências|Préférences|Preferenze",
      "Políticas y condiciones|Policies and terms|Políticas e termos|Politiques et conditions|Politiche e condizioni",
    ]
  ),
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

  const [ubicacion, setUbicacion] = useState<Ubicacion>({
    modulo: "inicio",
    sub: -1,
    proveedor: null,
  });

  const [grupoAbierto, setGrupoAbierto] =
    useState<ModuloId | null>(null);

  const [menuMovilAbierto, setMenuMovilAbierto] =
    useState(false);

  const lateral = useRef<HTMLElement>(null);

  const historial = useRef<
    Array<{ ubicacion: Ubicacion; scroll: number }>
  >([]);

  const scrollPendiente = useRef<number | null>(null);

  const activo = ubicacion.modulo;
  const subActivo = ubicacion.sub;
  const proveedor = ubicacion.proveedor;

  function t(s: string) {
    return s.split("|")[idioma] ?? s;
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
    } catch {}
  }, []);

  useEffect(() => {
    if (scrollPendiente.current === null) return;

    const posicion = scrollPendiente.current;
    scrollPendiente.current = null;

    const frame = requestAnimationFrame(() => {
      window.scrollTo({
        top: posicion,
        behavior: "auto",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [ubicacion]);

  useEffect(() => {
    const media = window.matchMedia("(max-width:900px)");

    function ajustarPantalla() {
      if (!media.matches) {
        setMenuMovilAbierto(false);
      }
    }

    media.addEventListener("change", ajustarPantalla);

    return () => {
      media.removeEventListener("change", ajustarPantalla);
    };
  }, []);

  useEffect(() => {
    if (!menuMovilAbierto) return;

    function teclado(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuMovilAbierto(false);
      }
    }

    window.addEventListener("keydown", teclado);

    return () => {
      window.removeEventListener("keydown", teclado);
    };
  }, [menuMovilAbierto]);

  function esMovil() {
    return window.matchMedia("(max-width:900px)").matches;
  }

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
    if (esMovil()) {
      setMenuMovilAbierto((anterior) => !anterior);
    } else {
      lateral.current?.focus({ preventScroll: true });
    }
  }

  function cerrarMenu() {
    setMenuMovilAbierto(false);
  }

  function alternarGrupo(id: ModuloId) {
    setGrupoAbierto((anterior) =>
      anterior === id ? null : id
    );
  }

  function abrirGrupoMovil(id: ModuloId) {
    if (menuMovilAbierto && grupoAbierto === id) {
      cerrarMenu();
      return;
    }

    setGrupoAbierto(id);
    setMenuMovilAbierto(true);
  }

  function accesoRapido(id: ModuloId) {
    if (esMovil() && id !== "inicio") {
      abrirGrupoMovil(id);
    } else {
      navegar(id);
    }
  }

  function navegar(
    moduloId: ModuloId,
    sub = -1,
    siguienteProveedor: Proveedor | null = null
  ) {
    if (
      activo === moduloId &&
      subActivo === sub &&
      proveedor === siguienteProveedor
    ) {
      cerrarMenu();
      return;
    }

    historial.current = [
      ...historial.current,
      {
        ubicacion: { ...ubicacion },
        scroll: window.scrollY,
      },
    ].slice(-100);

    scrollPendiente.current = 0;

    setUbicacion({
      modulo: moduloId,
      sub,
      proveedor: siguienteProveedor,
    });

    setGrupoAbierto(
      moduloId === "inicio" ? null : moduloId
    );

    cerrarMenu();
  }

  function volver() {
    const anterior = historial.current.pop();

    if (!anterior) return;

    scrollPendiente.current = anterior.scroll;

    setUbicacion(anterior.ubicacion);

    setGrupoAbierto(
      anterior.ubicacion.modulo === "inicio"
        ? null
        : anterior.ubicacion.modulo
    );

    cerrarMenu();
  }

  const actual =
    MODULOS.find((m) => m.id === activo) ?? MODULOS[0];

  const tituloActual = proveedor
    ? proveedor === "hotmart"
      ? "Hotmart"
      : "99 Tribu"
    : t(actual.sub[subActivo] ?? actual.titulo);

  function abrirIndicador(
    destino:
      | "active"
      | "customers"
      | "monthly"
      | "annual"
      | "revenue"
      | "renewals"
  ) {
    switch (destino) {
      case "active":
        navegar("negocios", 1);
        break;
      case "monthly":
        navegar("pagos", 1);
        break;
      case "annual":
        navegar("pagos", 2);
        break;
      case "renewals":
        navegar("pagos", 5);
        break;
      case "customers":
        navegar("estadisticas", 0);
        break;
      case "revenue":
        navegar("estadisticas", 2);
        break;
    }
  }

  function menuCompleto() {
    return (
      <>
        <nav className="fpm-menu">
          {MODULOS.map((m) => {
            const Icono = m.icono;
            const tieneSubmenu = m.sub.length > 0;
            const abierto = grupoAbierto === m.id;

            return (
              <div key={m.id}>
                <button
                  type="button"
                  className={
                    "fpm-menu-item " +
                    (activo === m.id ? "activo" : "")
                  }
                  aria-expanded={
                    tieneSubmenu ? abierto : undefined
                  }
                  aria-controls={
                    tieneSubmenu
                      ? `fpm-grupo-${m.id}`
                      : undefined
                  }
                  aria-current={
                    !tieneSubmenu && activo === m.id
                      ? "page"
                      : undefined
                  }
                  onClick={() => {
                    if (tieneSubmenu) {
                      alternarGrupo(m.id);
                    } else {
                      navegar(m.id);
                    }
                  }}
                >
                  <Icono size={20} />
                  <span>{t(m.titulo)}</span>

                  {tieneSubmenu &&
                    (abierto ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    ))}
                </button>

                {tieneSubmenu && (
                  <div
                    id={`fpm-grupo-${m.id}`}
                    className="fpm-submenu"
                    hidden={!abierto}
                  >
                    {m.sub.map((sub, i) => (
                      <button
                        key={i}
                        type="button"
                        className={
                          activo === m.id && subActivo === i
                            ? "seleccionado"
                            : ""
                        }
                        aria-current={
                          activo === m.id && subActivo === i
                            ? "page"
                            : undefined
                        }
                        onClick={() => navegar(m.id, i)}
                      >
                        {t(sub)}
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
            {t("Cerrar sesión|Sign out|Sair|Se déconnecter|Esci")}
          </button>
        </form>
      </>
    );
  }

  function accesosSubmenu() {
    return (
      <div className="fpm-sub-accesos">
        {actual.sub.map((sub, i) => (
          <button
            key={i}
            type="button"
            className="fpm-acceso"
            onClick={() => navegar(activo, i)}
          >
            <ChevronRight size={20} />
            <span>{t(sub)}</span>
          </button>
        ))}
      </div>
    );
  }

  function pendiente() {
    return (
      <div className="fpm-pendiente">
        <LockKeyhole size={33} />
        <h2>
          {t(
            "Módulo pendiente de integración|Module awaiting integration|Módulo aguardando integração|Module en attente d’intégration|Modulo in attesa di integrazione"
          )}
        </h2>
      </div>
    );
  }

  function integracionesVentas() {
    if (proveedor) {
      return (
        <div className="fpm-integracion-detalle">
          {proveedor === "hotmart" ? (
            <Flame size={38} color="#FF7433" />
          ) : (
            <CreditCard size={38} color="#14B8A6" />
          )}

          <h2>
            {proveedor === "hotmart" ? "Hotmart" : "99 Tribu"}
          </h2>

          <span className="fpm-estado-pendiente">
            {t(
              "Pendiente de integración|Integration pending|Integração pendente|Intégration en attente|Integrazione in attesa"
            )}
          </span>

          <p>
            {t(
              "Configuración independiente de pagos y enlaces comerciales. La conexión se realizará en su fase correspondiente.|Independent payment and sales link configuration. Connection will be completed in its corresponding phase.|Configuração independente de pagamentos e links comerciais.|Configuration indépendante des paiements et des liens commerciaux.|Configurazione indipendente dei pagamenti e dei link commerciali."
            )}
          </p>
        </div>
      );
    }

    return (
      <div className="fpm-integraciones">
        {([
          {
            id: "hotmart",
            nombre: "Hotmart",
            icono: Flame,
            color: "#FF7433",
          },
          {
            id: "99tribu",
            nombre: "99 Tribu",
            icono: CreditCard,
            color: "#14B8A6",
          },
        ] as const).map((canal) => {
          const Icono = canal.icono;

          return (
            <button
              key={canal.id}
              type="button"
              className="fpm-integracion"
              onClick={() => navegar("pagos", 6, canal.id)}
            >
              <div className="fpm-integracion-icono">
                <Icono size={32} color={canal.color} />
                <ChevronRight size={19} />
              </div>

              <h2>{canal.nombre}</h2>

              <p>
                {t(
                  "Configuración independiente|Independent configuration|Configuração independente|Configuration indépendante|Configurazione indipendente"
                )}
              </p>

              <span className="fpm-estado-pendiente">
                {t(
                  "Pendiente de integración|Integration pending|Integração pendente|Intégration en attente|Integrazione in attesa"
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  function contenidoModulo() {
    if (activo === "negocios") {
      if (subActivo === 3) return pendiente();

      const filtro =
        subActivo === 1
          ? "active"
          : subActivo === 2
            ? "inactive"
            : "all";

      return (
        <DirectorioMaestro
          key={`negocios-${filtro}`}
          idioma={idioma}
          filtroInicial={filtro}
        />
      );
    }

    if (activo === "pagos") {
      if (subActivo === 6) return integracionesVentas();

      const filtro =
        subActivo === 1
          ? "monthly"
          : subActivo === 2
            ? "annual"
            : subActivo === 3
              ? "lifetime"
              : subActivo === 5
                ? "renewals"
                : null;

      if (filtro) {
        return (
          <DirectorioMaestro
            key={`pagos-${filtro}`}
            idioma={idioma}
            filtroInicial={filtro}
          />
        );
      }
    }

    if (activo === "estadisticas" && subActivo === 0) {
      return (
        <IndicadoresMaestro
          idioma={idioma}
          abrir={abrirIndicador}
        />
      );
    }

    if (subActivo === -1) return accesosSubmenu();

    return pendiente();
  }

  return (
    <div className={`fpm ${claro ? "claro" : ""}`}>

      <header className="fpm-cabecera">
        <button
          type="button"
          className="fpm-icono fpm-menu-movil"
          onClick={abrirMenu}
          aria-label="Menú"
          aria-expanded={menuMovilAbierto}
          aria-controls="fpm-menu-panel"
        >
          {menuMovilAbierto ? <X size={24} /> : <Menu size={24} />}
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
              value={idioma}
              aria-label="Idioma / Language"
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
            type="button"
            className="fpm-icono"
            aria-label="Tema / Theme"
            onClick={cambiarTema}
          >
            {claro ? <Moon size={21} /> : <Sun size={21} />}
          </button>

          <button
            type="button"
            className="fpm-icono"
            aria-label="Notificaciones"
            onClick={() => navegar("comunicaciones", 1)}
          >
            <Bell size={22} />
          </button>

          <button
            type="button"
            className="fpm-avatar"
            onClick={abrirMenu}
            aria-label="Cuenta administrativa"
          >
            <ShieldCheck size={22} />
          </button>

        </div>
      </header>

      {menuMovilAbierto && (
        <button
          type="button"
          className="fpm-fondo-menu"
          aria-label="Cerrar menú"
          onClick={cerrarMenu}
          tabIndex={-1}
        />
      )}

      <div className="fpm-estructura">

        <aside
          ref={lateral}
          id="fpm-menu-panel"
          tabIndex={-1}
          className={
            "fpm-lateral " +
            (menuMovilAbierto ? "movil-abierto" : "")
          }
        >
          <div className="fpm-lateral-movil-cabecera">
            <strong>FidelizaPRO</strong>

            <button
              type="button"
              className="fpm-icono"
              onClick={cerrarMenu}
              aria-label="Cerrar menú"
            >
              <X size={24} />
            </button>
          </div>

          <div className="fpm-lateral-titulo">
            {t(
              "Administración|Administration|Administração|Administration|Amministrazione"
            )}
          </div>

          {menuCompleto()}
        </aside>

        <main className="fpm-contenido">

          {errorSalida && (
            <div className="fpm-aviso" role="alert">
              {t(
                "No fue posible cerrar la sesión.|Unable to sign out.|Não foi possível sair.|Déconnexion impossible.|Impossibile disconnettersi."
              )}
            </div>
          )}

          {activo === "inicio" ? (
            <>
              <section className="fpm-bienvenida">
                <div>
                  <h1>
                    {t(
                      "Panel Maestro|Master Dashboard|Painel Mestre|Panneau principal|Pannello principale"
                    )}
                  </h1>

                  <p>
                    {t(
                      "Administración de FidelizaPRO|FidelizaPRO administration|Administração FidelizaPRO|Administration de FidelizaPRO|Amministrazione FidelizaPRO"
                    )}
                  </p>
                </div>

                <span className="fpm-protegido">
                  <ShieldCheck size={17} />
                  {t(
                    "Acceso protegido|Secure access|Acesso seguro|Accès sécurisé|Accesso protetto"
                  )}
                </span>
              </section>

              <IndicadoresMaestro
                idioma={idioma}
                abrir={abrirIndicador}
              />

              <section className="fpm-seccion">
                <h2>
                  {t(
                    "Accesos directos|Quick access|Acessos rápidos|Accès rapides|Accessi rapidi"
                  )}
                </h2>

                <div className="fpm-accesos">
                  {MODULOS.filter((m) =>
                    [
                      "negocios", "pagos",
                      "estadisticas", "soporte",
                      "comunicaciones", "seguridad",
                    ].includes(m.id)
                  ).map((m) => {
                    const Icono = m.icono;

                    return (
                      <button
                        key={m.id}
                        type="button"
                        className="fpm-acceso"
                        onClick={() => accesoRapido(m.id)}
                      >
                        <Icono size={23} />
                        <span>{t(m.titulo)}</span>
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
                type="button"
                className="fpm-volver"
                onClick={volver}
                disabled={historial.current.length === 0}
              >
                <ArrowLeft size={18} />
                {t("Volver|Back|Voltar|Retour|Indietro")}
              </button>

              <section className="fpm-seccion">
                <h1>{tituloActual}</h1>
                {contenidoModulo()}
              </section>
            </>
          )}
        </main>
      </div>

      <nav className="fpm-barra">

        <button
          type="button"
          className={activo === "inicio" ? "activo" : ""}
          onClick={() => navegar("inicio")}
        >
          <LayoutDashboard size={23} />
          <span>{t("Inicio|Home|Início|Accueil|Home")}</span>
        </button>

        <button
          type="button"
          className={activo === "negocios" ? "activo" : ""}
          aria-expanded={
            menuMovilAbierto && grupoAbierto === "negocios"
          }
          aria-controls="fpm-menu-panel"
          onClick={() => abrirGrupoMovil("negocios")}
        >
          <Building2 size={23} />
          <span>
            {t("Negocios|Business|Empresas|Entreprises|Aziende")}
          </span>
        </button>

        <button
          type="button"
          className="fpm-mas"
          aria-label={menuMovilAbierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuMovilAbierto}
          aria-controls="fpm-menu-panel"
          onClick={abrirMenu}
        >
          {menuMovilAbierto ? <X size={30} /> : <Plus size={33} />}
        </button>

        <button
          type="button"
          className={activo === "pagos" ? "activo" : ""}
          aria-expanded={
            menuMovilAbierto && grupoAbierto === "pagos"
          }
          aria-controls="fpm-menu-panel"
          onClick={() => abrirGrupoMovil("pagos")}
        >
          <CreditCard size={23} />
          <span>
            {t("Pagos|Payments|Pagamentos|Paiements|Pagamenti")}
          </span>
        </button>

        <button
          type="button"
          className={activo === "soporte" ? "activo" : ""}
          aria-expanded={
            menuMovilAbierto && grupoAbierto === "soporte"
          }
          aria-controls="fpm-menu-panel"
          onClick={() => abrirGrupoMovil("soporte")}
        >
          <LifeBuoy size={23} />
          <span>
            {t("Soporte|Support|Suporte|Assistance|Assistenza")}
          </span>
        </button>

      </nav>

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
.fpm *{box-sizing:border-box}
.fpm button{font-family:inherit;cursor:pointer}
.fpm button:focus-visible,
.fpm select:focus-visible{
  outline:3px solid #2563EB;
  outline-offset:2px;
}
.fpm-cabecera{
  position:sticky;top:0;z-index:20;
  background:var(--superficie);
  border-bottom:1px solid var(--linea);
  min-height:68px;display:flex;
  align-items:center;gap:12px;
  padding:12px 20px;
}
.fpm-marca{
  display:flex;align-items:center;
  gap:7px;font-size:22px;font-weight:800;
  color:var(--marca);background:none;
  border:0;padding:0;
}
.fpm-cabecera-derecha{
  margin-left:auto;display:flex;
  align-items:center;gap:13px;
}
.fpm-icono{
  display:grid;place-items:center;
  color:var(--texto);background:none;
  border:0;padding:6px;
}
.fpm-menu-movil{display:none}
.fpm-avatar{
  background:#F5B94216;color:#F5B942;
  border:1px solid #F5B94266;
  border-radius:50%;height:38px;width:38px;
  display:grid;place-items:center;
}
.fpm-idioma{
  display:flex;gap:4px;align-items:center;
}
.fpm-idioma select{
  background:transparent;color:var(--texto);
  border:0;font-size:14px;
}
.fpm-idioma option{
  background:var(--superficie);color:var(--texto);
}
.fpm-estructura{
  display:grid;
  grid-template-columns:255px minmax(0,1fr);
}
.fpm-lateral{
  background:var(--superficie);
  border-right:1px solid var(--linea);
  position:sticky;top:68px;
  height:calc(100dvh - 68px);
  overflow-y:auto;padding:14px 10px;
}
.fpm-lateral-titulo{
  padding:10px 12px 16px;font-size:12px;
  font-weight:700;color:var(--muted);
}
.fpm-lateral-movil-cabecera{display:none}
.fpm-fondo-menu{display:none}
.fpm-menu{display:grid;gap:4px}
.fpm-menu-item{
  display:flex;align-items:center;
  width:100%;text-align:left;gap:10px;
  padding:12px 10px;color:var(--texto);
  background:transparent;border:0;
  border-left:3px solid transparent;
  border-radius:7px;font-size:14px;
}
.fpm-menu-item span{flex:1;overflow-wrap:anywhere}
.fpm-menu-item svg{flex-shrink:0}
.fpm-menu-item.activo{
  background:var(--seleccion);
  border-left-color:#2563EB;
  color:var(--marca);font-weight:700;
}
.fpm-submenu{
  display:grid;padding:4px 0 5px 27px;gap:3px;
}
.fpm-submenu[hidden]{display:none}
.fpm-submenu button{
  background:transparent;border:0;
  text-align:left;color:var(--muted);
  font-size:13px;padding:9px;
  border-radius:6px;overflow-wrap:anywhere;
}
.fpm-submenu button.seleccionado{
  color:var(--marca);
  background:var(--seleccion);font-weight:700;
}
.fpm-form-salida{
  margin:18px 8px;
  border-top:1px solid var(--linea);
  padding-top:16px;
}
.fpm-salir{
  display:flex;color:#F87171;background:none;
  border:0;align-items:center;gap:10px;
  padding:9px;font-size:14px;font-weight:700;
}
.fpm-contenido{
  max-width:1500px;width:100%;min-width:0;
  padding:26px;display:grid;
  align-content:start;gap:22px;
}
.fpm-bienvenida{
  display:flex;justify-content:space-between;
  align-items:flex-start;gap:12px;flex-wrap:wrap;
}
.fpm h1,.fpm h2,.fpm p{margin:0}
.fpm h1{
  font-size:clamp(24px,3vw,32px);
  line-height:1.3;overflow-wrap:anywhere;
}
.fpm h2{font-size:19px;line-height:1.4}
.fpm-bienvenida p{
  color:var(--muted);font-size:14px;margin-top:6px;
}
.fpm-protegido{
  display:flex;align-items:center;gap:6px;
  border:1px solid #14B8A644;
  background:#14B8A613;color:var(--marca);
  border-radius:30px;padding:8px 12px;font-size:12px;
}
.fpm-indicadores{
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:14px;
}
.fpm-indicador{
  display:grid;align-content:start;
  gap:10px;min-width:0;text-align:left;
  color:var(--texto);background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:15px;padding:18px;
}
.fpm-indicador-cabecera{
  display:flex;align-items:center;
  justify-content:space-between;color:var(--muted);
}
.fpm-indicador-icono{
  display:grid;place-items:center;
  background:#64748B15;width:44px;height:44px;
  border-radius:12px;
}
.fpm-indicador strong{
  font-size:32px;line-height:1.1;
  overflow-wrap:anywhere;
}
.fpm-indicador>span{
  font-size:14px;font-weight:600;
  overflow-wrap:anywhere;
}
.fpm-indicador small{
  color:var(--muted);font-size:11px;line-height:1.4;
}
.fpm-seccion{display:grid;gap:16px}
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
  display:flex;align-items:center;gap:10px;
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:12px;padding:16px;
  min-height:65px;color:var(--marca);text-align:left;
}
.fpm-acceso span{
  flex:1;font-size:14px;font-weight:600;
  color:var(--texto);overflow-wrap:anywhere;
}
.fpm-acceso svg{flex-shrink:0}
.fpm-indicador:hover,.fpm-acceso:hover{
  border-color:var(--marca);
}
.fpm-volver{
  background:transparent;color:var(--marca);
  border:0;display:flex;align-items:center;
  justify-self:start;gap:8px;padding:0;font-weight:700;
}
.fpm-volver:disabled{opacity:.45;cursor:default}
.fpm-pendiente{
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:15px;display:grid;
  justify-items:center;gap:14px;
  text-align:center;color:#F5B942;padding:35px 20px;
}
.fpm-pendiente h2{color:var(--texto)}
.fpm-integraciones{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:14px;
}
.fpm-integracion{
  display:grid;gap:13px;min-width:0;
  background:var(--superficie);color:var(--texto);
  border:1px solid var(--linea);
  border-radius:15px;padding:22px;text-align:left;
}
.fpm-integracion:hover{border-color:var(--marca)}
.fpm-integracion-icono{
  display:flex;align-items:center;
  justify-content:space-between;color:var(--muted);
}
.fpm-integracion p,.fpm-integracion-detalle p{
  color:var(--muted);font-size:14px;line-height:1.5;
}
.fpm-estado-pendiente{
  width:fit-content;max-width:100%;display:inline-block;
  border-radius:20px;padding:7px 11px;
  background:#F5B94218;color:#F5B942;
  font-size:11px;font-weight:700;
}
.fpm.claro .fpm-estado-pendiente{
  color:#92400E;background:#FEF3C7;
}
.fpm-integracion-detalle{
  display:grid;gap:14px;padding:24px;
  border:1px solid var(--linea);
  border-radius:15px;background:var(--superficie);
}
.fpm-aviso{
  background:#713F12;color:#FDE68A;
  padding:13px;border-radius:10px;
}
.fpm-barra{display:none}

@media(max-width:900px){

  .fpm-estructura{display:block}

  .fpm-lateral{
    display:none;
    position:fixed;
    top:0;
    bottom:calc(78px + env(safe-area-inset-bottom,0px));
    left:0;
    width:min(88vw,320px);
    height:auto;
    z-index:24;
    background:var(--superficie);
    padding:14---

## Desarrollo de la corrección

<badge color="success">PASO ACTIVO</badge> **FP-24.2.3.5.3**

**Acción:** reemplazar el archivo existente.

**Ruta:** `app/maestro/PanelMaestroVisual.tsx`

[ABRIR DIRECTAMENTE EL ARCHIVO EN GITHUB](https://github.com/FidelizaPRO1/fidelizapro/edit/main/app/maestro/PanelMaestroVisual.tsx)

Selecciona todo el código existente y reemplázalo por el siguiente código completo.

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";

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
  LockKeyhole,
  LogOut,
  ArrowLeft,
  Flame,
} from "lucide-react";

import {
  IndicadoresMaestro,
  DirectorioMaestro,
} from "./DatosMaestroVisual";

type Idioma = 0 | 1 | 2 | 3 | 4;

type ModuloId =
  | "inicio"
  | "negocios"
  | "usuarios"
  | "pagos"
  | "estadisticas"
  | "comunicaciones"
  | "soporte"
  | "academia"
  | "valoraciones"
  | "comercial"
  | "seguridad"
  | "configuracion";

type Proveedor = "hotmart" | "99tribu";

type Ubicacion = {
  modulo: ModuloId;
  sub: number;
  proveedor: Proveedor | null;
};

function modulo(
  id: ModuloId,
  icono: LucideIcon,
  titulo: string,
  sub: string[] = []
) {
  return { id, icono, titulo, sub };
}

const MODULOS = [
  modulo(
    "inicio",
    LayoutDashboard,
    "Inicio|Home|Início|Accueil|Home"
  ),
  modulo(
    "negocios",
    Building2,
    "Negocios|Businesses|Empresas|Entreprises|Aziende",
    [
      "Todos los negocios|All businesses|Todas as empresas|Toutes les entreprises|Tutte le aziende",
      "Negocios activos|Active businesses|Empresas ativas|Entreprises actives|Aziende attive",
      "Suspendidos e inactivos|Suspended and inactive|Suspensas e inativas|Suspendues et inactives|Sospese e inattive",
      "Categorías comerciales|Business categories|Categorias comerciais|Catégories|Categorie",
    ]
  ),
  modulo(
    "usuarios",
    Users,
    "Usuarios y acceso|Users and access|Usuários e acesso|Utilisateurs et accès|Utenti e accessi",
    [
      "Administradores|Administrators|Administradores|Administrateurs|Amministratori",
      "Roles y permisos|Roles and permissions|Funções e permissões|Rôles et permissions|Ruoli e permessi",
      "Accesos autorizados|Authorized access|Acessos autorizados|Accès autorisés|Accessi autorizzati",
    ]
  ),
  modulo(
    "pagos",
    CreditCard,
    "Membresías y pagos|Memberships and payments|Assinaturas e pagamentos|Abonnements et paiements|Abbonamenti e pagamenti",
    [
      "Planes y precios|Plans and prices|Planos e preços|Offres et prix|Piani e prezzi",
      "Plan mensual|Monthly plan|Plano mensal|Offre mensuelle|Piano mensile",
      "Plan anual|Annual plan|Plano anual|Offre annuelle|Piano annuale",
      "Licencias vitalicias|Lifetime licenses|Licenças vitalícias|Licences à vie|Licenze a vita",
      "Pagos y transacciones|Payments and transactions|Pagamentos e transações|Paiements et transactions|Pagamenti e transazioni",
      "Renovaciones|Renewals|Renovações|Renouvellements|Rinnovi",
      "Integraciones de ventas|Sales integrations|Integrações de vendas|Intégrations commerciales|Integrazioni di vendita",
    ]
  ),
  modulo(
    "estadisticas",
    BarChart3,
    "Estadísticas|Statistics|Estatísticas|Statistiques|Statistiche",
    [
      "Resumen general|Overview|Resumo geral|Vue générale|Riepilogo",
      "Crecimiento de negocios|Business growth|Crescimento|Croissance|Crescita",
      "Ingresos y suscripciones|Revenue and subscriptions|Receitas e assinaturas|Revenus et abonnements|Ricavi e abbonamenti",
    ]
  ),
  modulo(
    "comunicaciones",
    Megaphone,
    "Comunicaciones|Communications|Comunicações|Communications|Comunicazioni",
    [
      "Avisos oficiales|Official announcements|Avisos oficiais|Annonces officielles|Avvisi ufficiali",
      "Notificaciones|Notifications|Notificações|Notifications|Notifiche",
      "Mensajes automatizados|Automated messages|Mensagens automáticas|Messages automatisés|Messaggi automatici",
    ]
  ),
  modulo(
    "soporte",
    LifeBuoy,
    "Soporte|Support|Suporte|Assistance|Assistenza",
    [
      "Solicitudes de soporte|Support requests|Solicitações|Demandes|Richieste",
      "Historial|History|Histórico|Historique|Cronologia",
      "Canales de atención|Support channels|Canais de atendimento|Canaux d’assistance|Canali di assistenza",
    ]
  ),
  modulo(
    "academia",
    BookOpen,
    "Academia y FAQ|Academy and FAQ|Academia e FAQ|Académie et FAQ|Accademia e FAQ",
    [
      "Tutoriales|Tutorials|Tutoriais|Tutoriels|Tutorial",
      "Categorías|Categories|Categorias|Catégories|Categorie",
      "Preguntas frecuentes|Frequently asked questions|Perguntas frequentes|Questions fréquentes|Domande frequenti",
    ]
  ),
  modulo(
    "valoraciones",
    Star,
    "Valoraciones|Reviews|Avaliações|Évaluations|Recensioni",
    [
      "Valoraciones recibidas|Received reviews|Avaliações recebidas|Évaluations reçues|Recensioni ricevute",
      "Indicadores de satisfacción|Satisfaction indicators|Indicadores de satisfação|Indicateurs de satisfaction|Indicatori di soddisfazione",
    ]
  ),
  modulo(
    "comercial",
    Globe,
    "Página comercial|Sales website|Página comercial|Site commercial|Sito commerciale",
    [
      "Contenido comercial|Commercial content|Conteúdo comercial|Contenu commercial|Contenuti commerciali",
      "Planes publicados|Published plans|Planos publicados|Offres publiées|Piani pubblicati",
      "Contacto y asesoría|Contact and advice|Contato e consultoria|Contact et conseil|Contatti e consulenza",
    ]
  ),
  modulo(
    "seguridad",
    ShieldCheck,
    "Seguridad y auditoría|Security and audit|Segurança e auditoria|Sécurité et audit|Sicurezza e audit",
    [
      "Actividad administrativa|Administrative activity|Atividade administrativa|Activité administrative|Attività amministrativa",
      "Historial de accesos|Access history|Histórico de acessos|Historique des accès|Cronologia accessi",
      "Alertas de seguridad|Security alerts|Alertas de segurança|Alertes de sécurité|Avvisi di sicurezza",
      "Respaldos y recuperación|Backups and recovery|Backups e recuperação|Sauvegardes et récupération|Backup e recupero",
    ]
  ),
  modulo(
    "configuracion",
    Settings,
    "Configuración|Settings|Configuração|Paramètres|Impostazioni",
    [
      "Identidad de FidelizaPRO|Brand identity|Identidade da marca|Identité de marque|Identità del marchio",
      "Integraciones|Integrations|Integrações|Intégrations|Integrazioni",
      "Preferencias|Preferences|Preferências|Préférences|Preferenze",
      "Políticas y condiciones|Policies and terms|Políticas e termos|Politiques et conditions|Politiche e condizioni",
    ]
  ),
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
  const [menuMovilAbierto, setMenuMovilAbierto] =
    useState(false);

  const [ubicacion, setUbicacion] =
    useState<Ubicacion>({
      modulo: "inicio",
      sub: -1,
      proveedor: null,
    });

  const [grupoAbierto, setGrupoAbierto] =
    useState<ModuloId | null>(null);

  const historial = useRef<
    Array<{ ubicacion: Ubicacion; scroll: number }>
  >([]);

  const scrollPendiente = useRef<number | null>(null);
  const lateral = useRef<HTMLElement>(null);

  const activo = ubicacion.modulo;
  const subActivo = ubicacion.sub;
  const proveedor = ubicacion.proveedor;

  function t(s: string) {
    return s.split("|")[idioma] ?? s;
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
    } catch {}
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width:900px)");

    const ajustar = () => {
      if (!media.matches) {
        setMenuMovilAbierto(false);
      }
    };

    media.addEventListener("change", ajustar);

    return () =>
      media.removeEventListener("change", ajustar);
  }, []);

  useEffect(() => {
    if (!menuMovilAbierto) return;

    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        setMenuMovilAbierto(false);
      }
    }

    window.addEventListener("keydown", cerrarConEscape);

    return () =>
      window.removeEventListener("keydown", cerrarConEscape);
  }, [menuMovilAbierto]);

  useEffect(() => {
    if (scrollPendiente.current === null) return;

    const posicion = scrollPendiente.current;

    const frame = window.requestAnimationFrame(() => {
      scrollPendiente.current = null;
      window.scrollTo({
        top: posicion,
        behavior: "auto",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [ubicacion]);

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

  function esMovil() {
    return window.matchMedia("(max-width:900px)").matches;
  }

  function abrirMenu() {
    if (esMovil()) {
      setMenuMovilAbierto((anterior) => !anterior);
    } else {
      lateral.current?.focus({ preventScroll: true });
    }
  }

  function cerrarMenu() {
    setMenuMovilAbierto(false);
  }

  function alternarGrupo(id: ModuloId) {
    setGrupoAbierto((anterior) =>
      anterior === id ? null : id
    );
  }

  function abrirGrupoMovil(id: ModuloId) {
    if (
      menuMovilAbierto &&
      grupoAbierto === id
    ) {
      setMenuMovilAbierto(false);
      return;
    }

    setGrupoAbierto(id);
    setMenuMovilAbierto(true);
  }

  function abrirAcceso(id: ModuloId) {
    if (esMovil() && id !== "inicio") {
      abrirGrupoMovil(id);
      return;
    }

    navegar(id);
  }

  function navegar(
    moduloId: ModuloId,
    sub = -1,
    siguienteProveedor: Proveedor | null = null
  ) {
    if (
      activo === moduloId &&
      subActivo === sub &&
      proveedor === siguienteProveedor
    ) {
      cerrarMenu();
      return;
    }

    historial.current = [
      ...historial.current,
      {
        ubicacion: { ...ubicacion },
        scroll: window.scrollY,
      },
    ].slice(-100);

    scrollPendiente.current = 0;

    setUbicacion({
      modulo: moduloId,
      sub,
      proveedor: siguienteProveedor,
    });

    setGrupoAbierto(
      moduloId === "inicio" ? null : moduloId
    );

    cerrarMenu();
  }

  function volver() {
    const anterior = historial.current.pop();

    if (!anterior) return;

    scrollPendiente.current = anterior.scroll;
    setUbicacion(anterior.ubicacion);

    setGrupoAbierto(
      anterior.ubicacion.modulo === "inicio"
        ? null
        : anterior.ubicacion.modulo
    );

    cerrarMenu();
  }

  const actual =
    MODULOS.find((m) => m.id === activo) ??
    MODULOS[0];

  const tituloActual = proveedor
    ? proveedor === "hotmart"
      ? "Hotmart"
      : "99 Tribu"
    : t(actual.sub[subActivo] ?? actual.titulo);

  function abrirIndicador(
    destino:
      | "active"
      | "customers"
      | "monthly"
      | "annual"
      | "revenue"
      | "renewals"
  ) {
    switch (destino) {
      case "active":
        navegar("negocios", 1);
        break;

      case "monthly":
        navegar("pagos", 1);
        break;

      case "annual":
        navegar("pagos", 2);
        break;

      case "renewals":
        navegar("pagos", 5);
        break;

      case "customers":
        navegar("estadisticas", 0);
        break;

      case "revenue":
        navegar("estadisticas", 2);
        break;
    }
  }

  function menuCompleto() {
    return (
      <>
        <nav className="fpm-menu">
          {MODULOS.map((m) => {
            const Icono = m.icono;
            const tieneSubmenu = m.sub.length > 0;
            const abierto = grupoAbierto === m.id;

            return (
              <div key={m.id}>
                <button
                  type="button"
                  className={
                    "fpm-menu-item " +
                    (activo === m.id ? "activo" : "")
                  }
                  aria-expanded={
                    tieneSubmenu ? abierto : undefined
                  }
                  aria-controls={
                    tieneSubmenu
                      ? `fpm-sub-${m.id}`
                      : undefined
                  }
                  aria-current={
                    !tieneSubmenu && activo === m.id
                      ? "page"
                      : undefined
                  }
                  onClick={() => {
                    if (tieneSubmenu) {
                      alternarGrupo(m.id);
                    } else {
                      navegar(m.id);
                    }
                  }}
                >
                  <Icono size={20} />
                  <span>{t(m.titulo)}</span>

                  {tieneSubmenu &&
                    (abierto ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    ))}
                </button>

                {tieneSubmenu && (
                  <div
                    id={`fpm-sub-${m.id}`}
                    className="fpm-submenu"
                    hidden={!abierto}
                  >
                    {m.sub.map((sub, i) => (
                      <button
                        key={i}
                        type="button"
                        className={
                          activo === m.id && subActivo === i
                            ? "seleccionado"
                            : ""
                        }
                        aria-current={
                          activo === m.id && subActivo === i
                            ? "page"
                            : undefined
                        }
                        onClick={() => navegar(m.id, i)}
                      >
                        {t(sub)}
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
              "Cerrar sesión|Sign out|Sair|Se déconnecter|Esci"
            )}
          </button>
        </form>
      </>
    );
  }

  function accesosSubmenu() {
    return (
      <div className="fpm-sub-accesos">
        {actual.sub.map((sub, i) => (
          <button
            key={i}
            type="button"
            className="fpm-acceso"
            onClick={() => navegar(activo, i)}
          >
            <ChevronRight size={20} />
            <span>{t(sub)}</span>
          </button>
        ))}
      </div>
    );
  }

  function pendiente() {
    return (
      <div className="fpm-pendiente">
        <LockKeyhole size={33} />
        <h2>
          {t(
            "Módulo pendiente de integración|Module awaiting integration|Módulo aguardando integração|Module en attente d’intégration|Modulo in attesa di integrazione"
          )}
        </h2>
      </div>
    );
  }

  function integracionesVentas() {
    if (proveedor) {
      return (
        <div className="fpm-integracion-detalle">
          {proveedor === "hotmart" ? (
            <Flame size={38} color="#FF7433" />
          ) : (
            <CreditCard size={38} color="#14B8A6" />
          )}

          <h2>
            {proveedor === "hotmart"
              ? "Hotmart"
              : "99 Tribu"}
          </h2>

          <span className="fpm-estado-pendiente">
            {t(
              "Pendiente de integración|Integration pending|Integração pendente|Intégration en attente|Integrazione in attesa"
            )}
          </span>

          <p>
            {t(
              "Configuración independiente de pagos y enlaces comerciales. La conexión se realizará en su fase correspondiente.|Independent payment and sales link configuration. Connection will be completed in its corresponding phase.|Configuração independente de pagamentos e links comerciais.|Configuration indépendante des paiements et des liens commerciaux.|Configurazione indipendente dei pagamenti e dei link commerciali."
            )}
          </p>
        </div>
      );
    }

    return (
      <div className="fpm-integraciones">
        {(
          [
            {
              id: "hotmart",
              nombre: "Hotmart",
              icono: Flame,
              color: "#FF7433",
            },
            {
              id: "99tribu",
              nombre: "99 Tribu",
              icono: CreditCard,
              color: "#14B8A6",
            },
          ] as const
        ).map((canal) => {
          const Icono = canal.icono;

          return (
            <button
              key={canal.id}
              type="button"
              className="fpm-integracion"
              onClick={() =>
                navegar("pagos", 6, canal.id)
              }
            >
              <div className="fpm-integracion-icono">
                <Icono size={32} color={canal.color} />
                <ChevronRight size={19} />
              </div>

              <h2>{canal.nombre}</h2>

              <p>
                {t(
                  "Configuración independiente|Independent configuration|Configuração independente|Configuration indépendante|Configurazione indipendente"
                )}
              </p>

              <span className="fpm-estado-pendiente">
                {t(
                  "Pendiente de integración|Integration pending|Integração pendente|Intégration en attente|Integrazione in attesa"
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  function contenidoModulo() {
    if (activo === "negocios") {
      if (subActivo === 3) {
        return pendiente();
      }

      const filtro =
        subActivo === 1
          ? "active"
          : subActivo === 2
            ? "inactive"
            : "all";

      return (
        <DirectorioMaestro
          key={`negocios-${filtro}`}
          idioma={idioma}
          filtroInicial={filtro}
        />
      );
    }

    if (activo === "pagos") {
      if (subActivo === 6) {
        return integracionesVentas();
      }

      const filtro =
        subActivo === 1
          ? "monthly"
          : subActivo === 2
            ? "annual"
            : subActivo === 3
              ? "lifetime"
              : subActivo === 5
                ? "renewals"
                : null;

      if (filtro) {
        return (
          <DirectorioMaestro
            key={`pagos-${filtro}`}
            idioma={idioma}
            filtroInicial={filtro}
          />
        );
      }
    }

    if (
      activo === "estadisticas" &&
      subActivo === 0
    ) {
      return (
        <IndicadoresMaestro
          idioma={idioma}
          abrir={abrirIndicador}
        />
      );
    }

    if (subActivo === -1) {
      return accesosSubmenu();
    }

    return pendiente();
  }

  return (
    <div className={`fpm ${claro ? "claro" : ""}`}>
      <header className="fpm-cabecera">
        <button
          type="button"
          className="fpm-icono fpm-menu-movil"
          onClick={abrirMenu}
          aria-label="Menú"
          aria-expanded={menuMovilAbierto}
          aria-controls="fpm-menu-lateral"
        >
          {menuMovilAbierto ? (
            <X size={24} />
          ) : (
            <Menu size={24} />
          )}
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
              value={idioma}
              aria-label="Idioma / Language"
              onChange={(e) =>
                cambiarIdioma(
                  Number(e.target.value) as Idioma
                )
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
            type="button"
            className="fpm-icono"
            aria-label="Tema / Theme"
            onClick={cambiarTema}
          >
            {claro ? (
              <Moon size={21} />
            ) : (
              <Sun size={21} />
            )}
          </button>

          <button
            type="button"
            className="fpm-icono"
            aria-label="Notificaciones"
            onClick={() => navegar("comunicaciones", 1)}
          >
            <Bell size={22} />
          </button>

          <button
            type="button"
            className="fpm-avatar"
            onClick={abrirMenu}
            aria-label="Cuenta administrativa"
          >
            <ShieldCheck size={22} />
          </button>
        </div>
      </header>

      <div className="fpm-estructura">

        {menuMovilAbierto && (
          <button
            type="button"
            className="fpm-fondo-menu"
            onClick={cerrarMenu}
            aria-label="Cerrar menú"
          />
        )}

        <aside
          ref={lateral}
          id="fpm-menu-lateral"
          tabIndex={-1}
          className={
            "fpm-lateral " +
            (menuMovilAbierto ? "movil-abierto" : "")
          }
          aria-label="Menú administrativo"
        >
          <div className="fpm-lateral-movil-cabecera">
            <strong>FidelizaPRO</strong>

            <button
              type="button"
              className="fpm-icono"
              onClick={cerrarMenu}
              aria-label="Cerrar menú"
            >
              <X size={24} />
            </button>
          </div>

          <div className="fpm-lateral-titulo">
            {t(
              "Administración|Administration|Administração|Administration|Amministrazione"
            )}
          </div>

          {menuCompleto()}
        </aside>

        <main className="fpm-contenido">
          {errorSalida && (
            <div className="fpm-aviso" role="alert">
              {t(
                "No fue posible cerrar la sesión.|Unable to sign out.|Não foi possível sair.|Déconnexion impossible.|Impossibile disconnettersi."
              )}
            </div>
          )}

          {activo === "inicio" ? (
            <>
              <section className="fpm-bienvenida">
                <div>
                  <h1>
                    {t(
                      "Panel Maestro|Master Dashboard|Painel Mestre|Panneau principal|Pannello principale"
                    )}
                  </h1>

                  <p>
                    {t(
                      "Administración de FidelizaPRO|FidelizaPRO administration|Administração FidelizaPRO|Administration de FidelizaPRO|Amministrazione FidelizaPRO"
                    )}
                  </p>
                </div>

                <span className="fpm-protegido">
                  <ShieldCheck size={17} />

                  {t(
                    "Acceso protegido|Secure access|Acesso seguro|Accès sécurisé|Accesso protetto"
                  )}
                </span>
              </section>

              <IndicadoresMaestro
                idioma={idioma}
                abrir={abrirIndicador}
              />

              <section className="fpm-seccion">
                <h2>
                  {t(
                    "Accesos directos|Quick access|Acessos rápidos|Accès rapides|Accessi rapidi"
                  )}
                </h2>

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
                        key={m.id}
                        type="button"
                        className="fpm-acceso"
                        onClick={() => abrirAcceso(m.id)}
                      >
                        <Icono size={23} />
                        <span>{t(m.titulo)}</span>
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
                type="button"
                className="fpm-volver"
                onClick={volver}
                disabled={historial.current.length === 0}
              >
                <ArrowLeft size={18} />
                {t("Volver|Back|Voltar|Retour|Indietro")}
              </button>

              <section className="fpm-seccion">
                <h1>{tituloActual}</h1>
                {contenidoModulo()}
              </section>
            </>
          )}
        </main>
      </div>

      <nav className="fpm-barra">
        <button
          type="button"
          className={activo === "inicio" ? "activo" : ""}
          onClick={() => navegar("inicio")}
        >
          <LayoutDashboard size={23} />
          <span>
            {t("Inicio|Home|Início|Accueil|Home")}
          </span>
        </button>

        <button
          type="button"
          className={activo === "negocios" ? "activo" : ""}
          aria-expanded={
            menuMovilAbierto && grupoAbierto === "negocios"
          }
          aria-controls="fpm-menu-lateral"
          onClick={() => abrirGrupoMovil("negocios")}
        >
          <Building2 size={23} />
          <span>
            {t("Negocios|Business|Empresas|Entreprises|Aziende")}
          </span>
        </button>

        <button
          type="button"
          className="fpm-mas"
          aria-label="Abrir o cerrar menú"
          aria-expanded={menuMovilAbierto}
          aria-controls="fpm-menu-lateral"
          onClick={abrirMenu}
        >
          {menuMovilAbierto ? (
            <X size={30} />
          ) : (
            <Plus size={33} />
          )}
        </button>

        <button
          type="button"
          className={activo === "pagos" ? "activo" : ""}
          aria-expanded={
            menuMovilAbierto && grupoAbierto === "pagos"
          }
          aria-controls="fpm-menu-lateral"
          onClick={() => abrirGrupoMovil("pagos")}
        >
          <CreditCard size={23} />
          <span>
            {t("Pagos|Payments|Pagamentos|Paiements|Pagamenti")}
          </span>
        </button>

        <button
          type="button"
          className={activo === "soporte" ? "activo" : ""}
          aria-expanded={
            menuMovilAbierto && grupoAbierto === "soporte"
          }
          aria-controls="fpm-menu-lateral"
          onClick={() => abrirGrupoMovil("soporte")}
        >
          <LifeBuoy size={23} />
          <span>
            {t("Soporte|Support|Suporte|Assistance|Assistenza")}
          </span>
        </button>
      </nav>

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
.fpm *{box-sizing:border-box}
.fpm button{font-family:inherit;cursor:pointer}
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
.fpm-menu-movil{display:none}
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
.fpm-lateral-movil-cabecera{display:none}
.fpm-fondo-menu{display:none}
.fpm-lateral-titulo{
  padding:10px 12px 16px;
  font-size:12px;
  font-weight:700;
  color:var(--muted);
}
.fpm-menu{display:grid;gap:4px}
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
.fpm-menu-item svg{flex-shrink:0}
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
.fpm-submenu[hidden]{display:none!important}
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
.fpm h1,.fpm h2,.fpm p{margin:0}
.fpm h1{
  font-size:clamp(24px,3vw,32px);
  line-height:1.3;
  overflow-wrap:anywhere;
}
.fpm h2{font-size:19px;line-height:1.4}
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
  overflow-wrap:anywhere;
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
.fpm-seccion{display:grid;gap:16px}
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
.fpm-acceso svg{flex-shrink:0}
.fpm-indicador:hover,.fpm-acceso:hover{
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
.fpm-volver:disabled{
  opacity:.45;
  cursor:default;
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
.fpm-pendiente h2{color:var(--texto)}
.fpm-integraciones{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:14px;
}
.fpm-integracion{
  display:grid;
  gap:13px;
  min-width:0;
  background:var(--superficie);
  color:var(--texto);
  border:1px solid var(--linea);
  border-radius:15px;
  padding:22px;
  text-align:left;
}
.fpm-integracion:hover{
  border-color:var(--marca);
}
.fpm-integracion-icono{
  display:flex;
  align-items:center;
  justify-content:space-between;
  color:var(--muted);
}
.fpm-integracion p,
.fpm-integracion-detalle p{
  color:var(--muted);
  font-size:14px;
  line-height:1.5;
}
.fpm-estado-pendiente{
  width:fit-content;
  max-width:100%;
  display:inline-block;
  border-radius:20px;
  padding:7px 11px;
  background:#F5B94218;
  color:#F5B942;
  font-size:11px;
  font-weight:700;
}
.fpm.claro .fpm-estado-pendiente{
  color:#92400E;
  background:#FEF3C7;
}
.fpm-integracion-detalle{
  display:grid;
  gap:14px;
  padding:24px;
  border:1px solid var(--linea);
  border-radius:15px;
  background:var(--superficie);
}
.fpm-aviso{
  background:#713F12;
  color:#FDE68A;
  padding:13px;
  border-radius:10px;
}
.fpm-barra{display:none}

@media(max-width:900px){
  .fpm-estructura{display:block}
  .fpm-menu-movil{display:grid}
  .fpm-cabecera{
    min-height:65px;
    padding:12px 13px;
    gap:6px;
  }
  .fpm-cabecera-derecha{gap:7px}
  .fpm-marca{font-size:19px}
  .fpm-marca>svg{display:none}

  .fpm-lateral{
    display:none;
    position:fixed;
    top:0;
    left:0;
    bottom:calc(76px + env(safe-area-inset-bottom,0px));
    z-index:24;
    width:min(86vw,320px);
    height:auto;
    overflow-y:auto;
    overscroll-behavior:contain;
    background:var(--superficie);
    border-right:1px solid var(--linea);
    padding:14px 10px 24px;
    box-shadow:5px 0 25px #00000035;
  }

  .fpm-lateral.movil-abierto{
    display:block;
  }

  .fpm-lateral-movil-cabecera{
    display:flex;
    align-items:center;
    justify-content:space-between;
    padding:10px 8px 14px;
    color:var(--marca);
    font-size:22px;
    border-bottom:1px solid var(--linea);
    margin-bottom:8px;
  }

  .fpm-fondo-menu{
    display:block;
    position:fixed;
    inset:0;
    z-index:22;
    background:#00000044;
    border:0;
    padding:0;
    cursor:default;
  }

  .fpm-menu-item{
    min-height:46px;
  }

  .fpm-submenu{
    padding:3px 0 4px 27px;
  }

  .fpm-submenu button{
    min-height:40px;
    width:100%;
  }

  .fpm-contenido{
    padding:19px 14px 110px;
    gap:20px;
  }

  .fpm-indicadores{
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:10px;
  }

  .fpm-indicador{padding:14px}

  .fpm-accesos{
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:10px;
  }

  .fpm-acceso{padding:12px;gap:7px}
  .fpm-sub-accesos{grid-template-columns:1fr}
  .fpm-integraciones{grid-template-columns:1fr}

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
  .fpm-cabecera{padding:9px;gap:3px}
  .fpm-cabecera-derecha{gap:3px}
  .fpm-marca{font-size:17px}
  .fpm-idioma>svg{display:none}
  .fpm-avatar{width:32px;height:32px}
  .fpm-indicador{padding:12px}
}
`;
