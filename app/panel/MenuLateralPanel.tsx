"use client";

// FidelizaPRO | NEG-39.5 | app/panel/MenuLateralPanel.tsx

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Home, Users, Gift, ChartNoAxesColumn, Store,
  CreditCard, CircleHelp, Settings, ShoppingBag,
  ChevronDown, X, LogOut
} from "lucide-react";

import { traducir, type IdiomaPanel } from "./IdiomasPanel";
import { consultarCuentaPanel, type CuentaPanel } from "./AccionesCuentaPanel";
import { createClient } from "@/lib/supabase/client";

const EVENTO_IDENTIDAD = "fp-identidad-comercial-actualizada";
const MARCA_SALIDA = "fp-sesion-cerrada-v1";
const CLAVE_HISTORIAL = "fp-historial-panel-v1";

const TEXTOS_RESPALDO_CONTACTOS: Record<IdiomaPanel, string> = {
  ES: "Respaldo de contactos",
  EN: "Contact backup",
  PT: "Backup de contatos",
  FR: "Sauvegarde des contacts",
  IT: "Backup dei contatti"
};

const TEXTOS_SALIDA = {
  ES: [
    "Cerrar sesión",
    "Cerrando sesión…",
    "No se pudo confirmar el cierre. Inténtalo nuevamente.",
    "Configurar identidad comercial"
  ],
  EN: [
    "Sign out",
    "Signing out…",
    "Sign-out could not be confirmed. Please try again.",
    "Configure business identity"
  ],
  PT: [
    "Sair",
    "Saindo…",
    "Não foi possível confirmar a saída. Tente novamente.",
    "Configurar identidade comercial"
  ],
  FR: [
    "Se déconnecter",
    "Déconnexion…",
    "La déconnexion n’a pas pu être confirmée. Réessayez.",
    "Configurer l’identité commerciale"
  ],
  IT: [
    "Esci",
    "Disconnessione…",
    "Disconnessione non confermata. Riprova.",
    "Configura identità commerciale"
  ]
} as const;

type ResultadoSalida =
  | "confirmado"
  | "sesion-local-activa"
  | "no-confirmado";

async function cerrarSesionActual(
  supabase: ReturnType<typeof createClient>
): Promise<ResultadoSalida> {
  try {
    const { error } = await supabase.auth.signOut({
      scope: "local"
    });

    if (!error) return "confirmado";
  } catch {
    // Se comprueba únicamente si queda sesión local.
  }

  try {
    const { data, error } = await supabase.auth.getSession();

    if (!error && data.session) {
      return "sesion-local-activa";
    }
  } catch {
    // Un estado desconocido no confirma el cierre.
  }

  return "no-confirmado";
}

// Controlador compartido por la cabecera y el menú lateral.
export function useCuentaPanel() {
  const [supabase] = useState(() => createClient());

  const [cuenta, setCuenta] = useState<CuentaPanel | null>(null);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const [errorCerrarSesion, setErrorCerrarSesion] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);

  const vivo = useRef(false);
  const version = useRef(0);
  const usuario = useRef<string | null>(null);
  const cerrando = useRef(false);
  const bloqueo = useRef(false);
  const ultimaConsulta = useRef(0);

  const ruta = usePathname();

  const ocultar = useCallback(() => {
    bloqueo.current = true;
    version.current++;

    setCuenta(null);
    setBloqueado(true);
  }, []);

  const irLogin = useCallback((avisar: boolean) => {
    ocultar();

    try {
      const estado = { ...window.history.state };

      delete estado[CLAVE_HISTORIAL];

      window.history.replaceState(estado, "");
    } catch {
      // No se altera el resto del historial.
    }

    if (avisar) {
      try {
        localStorage.setItem(
          MARCA_SALIDA,
          String(Date.now())
        );
      } catch {
        // Sigue disponible el evento de autenticación.
      }
    }

    window.location.replace("/login");
  }, [ocultar]);

  const refrescar = useCallback(async (forzar = false) => {
    if (
      !vivo.current ||
      bloqueo.current ||
      cerrando.current
    ) return;

    const ahora = Date.now();

    if (
      !forzar &&
      ahora - ultimaConsulta.current < 1500
    ) return;

    ultimaConsulta.current = ahora;

    const solicitud = ++version.current;

    try {
      const datos = await consultarCuentaPanel();

      if (
        !vivo.current ||
        bloqueo.current ||
        cerrando.current ||
        solicitud !== version.current
      ) return;

      if (
        datos &&
        usuario.current &&
        datos.usuario.id !== usuario.current
      ) {
        ocultar();

        window.location.replace("/panel");
        return;
      }

      if (datos) {
        usuario.current = datos.usuario.id;
      }

      setCuenta(datos);
    } catch {
      if (
        vivo.current &&
        solicitud === version.current &&
        !bloqueo.current
      ) {
        setCuenta(null);
      }
    }
  }, [ocultar]);

  useEffect(() => {
    vivo.current = true;

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (
        evento === "SIGNED_OUT" ||
        (evento === "INITIAL_SESSION" && !sesion)
      ) {
        ocultar();

        if (!cerrando.current) {
          irLogin(false);
        }

        return;
      }

      if (
        sesion &&
        usuario.current &&
        sesion.user.id !== usuario.current
      ) {
        ocultar();

        window.location.replace("/panel");
        return;
      }

      if (sesion && !usuario.current) {
        usuario.current = sesion.user.id;
      }
    });

    const visible = () => {
      if (document.visibilityState === "visible") {
        void refrescar();
      }
    };

    const identidad = () => {
      void refrescar(true);
    };

    const salidaOtraPestana = (e: StorageEvent) => {
      if (
        e.key === MARCA_SALIDA &&
        e.newValue &&
        !cerrando.current
      ) {
        irLogin(false);
      }
    };

    const restaurarPagina = (e: PageTransitionEvent) => {
      if (e.persisted) {
        ocultar();

        window.location.reload();
      }
    };

    const intervalo = window.setInterval(
      visible,
      240000
    );

    window.addEventListener("focus", visible);

    document.addEventListener(
      "visibilitychange",
      visible
    );

    window.addEventListener(
      EVENTO_IDENTIDAD,
      identidad
    );

    window.addEventListener(
      "storage",
      salidaOtraPestana
    );

    window.addEventListener(
      "pageshow",
      restaurarPagina
    );

    return () => {
      vivo.current = false;
      version.current++;

      window.clearInterval(intervalo);
      subscription.unsubscribe();

      window.removeEventListener("focus", visible);

      document.removeEventListener(
        "visibilitychange",
        visible
      );

      window.removeEventListener(
        EVENTO_IDENTIDAD,
        identidad
      );

      window.removeEventListener(
        "storage",
        salidaOtraPestana
      );

      window.removeEventListener(
        "pageshow",
        restaurarPagina
      );
    };
  }, [supabase, refrescar, ocultar, irLogin]);

  useEffect(() => {
    void refrescar(true);
  }, [ruta, refrescar]);

  const cerrarSesion = useCallback(async () => {
    if (cerrando.current || bloqueo.current) return;

    cerrando.current = true;
    version.current++;

    setCerrandoSesion(true);
    setErrorCerrarSesion(false);

    const resultado = await cerrarSesionActual(supabase);

    if (resultado === "confirmado") {
      irLogin(true);
    } else {
      setErrorCerrarSesion(true);

      if (
        resultado !== "sesion-local-activa" ||
        bloqueo.current
      ) {
        ocultar();
      }
    }

    cerrando.current = false;
    setCerrandoSesion(false);
  }, [supabase, ocultar, irLogin]);

  return {
    cuenta,
    cerrarSesion,
    cerrandoSesion,
    errorCerrarSesion,
    bloqueado
  };
}

type Hijo = {
  clave: string;
  href?: string;
  nuevaPestana?: boolean;
};

type Menu = {
  clave: string;
  Icono: typeof Home;
  href?: string;
  prefijo?: string;
  hijos?: Hijo[];
};

const menus: Menu[] = [
  {
    clave: "inicio",
    Icono: Home,
    href: "/panel"
  },
  {
    clave: "clientes",
    Icono: Users,
    prefijo: "/panel/clientes",
    hijos: [
      {
        clave: "misClientes",
        href: "/panel/clientes"
      },
      {
        clave: "registrarCliente",
        href: "/panel/clientes/registrar"
      },
      {
        clave: "crm",
        href: "/panel/clientes/crm"
      },
      {
        clave: "agenda",
        href: "/panel/clientes/agenda"
      },
      {
        clave: "escanearQR",
        href: "/panel/clientes/escanear-qr"
      },
      {
        clave: "tarjetas",
        href: "/panel/clientes/tarjetas"
      },
      {
        clave: "referidos",
        href: "/panel/clientes/referidos"
      },
      {
        clave: "cumpleanos",
        href: "/panel/clientes/cumpleanos"
      },
      {
        clave: "inactivos",
        href: "/panel/clientes/inactivos"
      },
      {
        clave: "respaldoContactos",
        href: "/panel/clientes/respaldo-contactos"
      }
    ]
  },
  {
    clave: "fidelizacion",
    Icono: Gift,
    prefijo: "/panel/fidelizacion",
    hijos: [
      {
        clave: "gestionFidelizacion",
        href: "/panel/fidelizacion"
      },
      {
        clave: "promociones",
        href: "/panel/fidelizacion/promociones"
      },
      {
        clave: "historial",
        href: "/panel/fidelizacion/historial"
      }
    ]
  },
  {
    clave: "estadisticas",
    Icono: ChartNoAxesColumn,
    href: "/panel/estadisticas"
  },
  {
    clave: "miNegocio",
    Icono: Store,
    prefijo: "/panel/mi-negocio",
    hijos: [
      {
        clave: "configuracionComercial",
        href: "/panel/mi-negocio"
      },
      { clave: "enlaceQR", href: "/panel/mi-negocio/enlace-qr" },
      { clave: "vistaPublica", href: "/panel/mi-negocio/vista-publica", nuevaPestana: true }
    ]
  },
  {
    clave: "membresia",
    Icono: CreditCard,
    href: "/panel/membresia"
  },
  {
    clave: "ayuda",
    Icono: CircleHelp,
    prefijo: "/panel/soporte",
    hijos: [
      { clave: "academia", href: "/panel/academia" },
      { clave: "preguntas", href: "/panel/soporte#preguntas-frecuentes" },
      { clave: "soporte", href: "/panel/soporte#solicitar-soporte" },
      { clave: "valorar" }
    ]
  },
  {
    clave: "configuracion",
    Icono: Settings,
    hijos: [
      "personal",
      "roles",
      "preferencias"
    ].map(clave => ({ clave }))
  },
  {
    clave: "catalogo",
    Icono: ShoppingBag
  }
];

const coincide = (ruta: string, base?: string) =>
  !!base && (
    ruta === base ||
    ruta.startsWith(base + "/")
  );

const enlaceAyuda = (h: Hijo) =>
  h.clave === "academia" || h.clave === "preguntas" || h.clave === "soporte";

const hrefSubmenu = (h: Hijo, negocio: string) => {
  if (!h.href || !enlaceAyuda(h) || !negocio) return h.href;
  const [base, hash] = h.href.split("#");
  return base + "?negocio=" + encodeURIComponent(negocio) + (hash ? "#" + hash : "");
};

const submenuActivo = (ruta: string, h: Hijo, hash: string) => {
  // Las dos opciones comparten la página existente, no dos módulos distintos.
  if (h.clave === "preguntas") {
    return ruta === "/panel/soporte" && hash === "#preguntas-frecuentes";
  }
  if (h.clave === "soporte") {
    return ruta === "/panel/soporte" && hash !== "#preguntas-frecuentes";
  }
  return ruta === h.href ||
  (
    h.clave === "misClientes" &&
    /^\/panel\/clientes\/[^/]+\/puntos$/.test(ruta)
  );
};

const estiloPrincipal = {
  background: "#2563EB",
  color: "#FFFFFF"
};

const estiloSubmenu = {
  background: "#60A5FA",
  color: "#102449"
};

type MenuLateralProps = {
  oscuro: boolean;
  cerrar: () => void;
  navegar?: (destino: string) => void;
  nombreNegocio?: string;
  plan?: string;
  logoUrl?: string | null;
  idioma?: IdiomaPanel;
  cerrarSesion?: () => void;
  cerrandoSesion?: boolean;
  errorCerrarSesion?: boolean;
};

export default function MenuLateralPanel({
  oscuro,
  cerrar,
  navegar,
  nombreNegocio,
  plan,
  logoUrl,
  idioma = "ES",
  cerrarSesion,
  cerrandoSesion,
  errorCerrarSesion
}: MenuLateralProps) {
  const ruta =
    (usePathname() || "/panel").replace(/\/+$/, "") || "/";

  const t = (clave: string) =>
    clave === "respaldoContactos"
      ? (TEXTOS_RESPALDO_CONTACTOS[idioma] ?? TEXTOS_RESPALDO_CONTACTOS.ES)
      : traducir(idioma, clave);

  const textos =
    TEXTOS_SALIDA[idioma] ?? TEXTOS_SALIDA.ES;

  const [logoFallido, setLogoFallido] =
    useState<string | null>(null);

  const logoVisible =
    logoUrl && logoUrl !== logoFallido
      ? logoUrl
      : null;

  const [destinoAyuda, setDestinoAyuda] = useState({ hash: "", negocio: "" });
  useEffect(() => {
    const leer = () => {
      const solicitado = new URLSearchParams(window.location.search).get("negocio") ?? "";
      const negocio = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(solicitado)
        ? solicitado : "";
      setDestinoAyuda({ hash: window.location.hash, negocio });
    };
    leer();
    window.addEventListener("hashchange", leer);
    window.addEventListener("popstate", leer);
    return () => {
      window.removeEventListener("hashchange", leer);
      window.removeEventListener("popstate", leer);
    };
  }, [ruta]);

  const activo = menus.find(
    m => m.href === ruta || coincide(ruta, m.prefijo) ||
      (m.clave === "ayuda" && coincide(ruta, "/panel/academia"))
  );

  const [seleccion, setSeleccion] = useState<{
    ruta: string;
    clave: string | null;
  } | null>(null);

  const abierto =
    seleccion?.ruta === ruta
      ? seleccion.clave
      : activo?.hijos
        ? activo.clave
        : null;

  return (
    <aside
      className="fp-lateral"
      data-tema={oscuro ? "oscuro" : "claro"}
      aria-label={t("menuPrincipal")}
      onKeyDown={e => {
        if (e.key === "Escape") cerrar();
      }}
    >
      <div className="fp-cierre">
        <button
          type="button"
          aria-label={t("cerrarMenu")}
          onClick={cerrar}
        >
          <X size={20} />
        </button>
      </div>

      <Link
        className="fp-identidad"
        href="/panel/mi-negocio"
        aria-label={textos[3]}
        title={textos[3]}
        onClick={e => {
          if (
            !e.metaKey &&
            !e.ctrlKey &&
            !e.shiftKey &&
            !e.altKey &&
            e.button === 0
          ) {
            navegar
              ? navegar("/panel/mi-negocio")
              : cerrar();
          }
        }}
      >
        {logoVisible ? (
          <img
            src={logoVisible}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setLogoFallido(logoVisible)}
          />
        ) : (
          <span className="fp-logo">
            <Store size={22} aria-hidden="true" />
          </span>
        )}

        <div>
          <strong>
            {nombreNegocio || t("miNegocio")}
          </strong>

          {plan && <small>{plan}</small>}
        </div>
      </Link>

      <nav>
        {menus.map(({ clave, Icono, href, hijos }) => {
          const seleccionado = activo?.clave === clave;

          return (
            <div key={clave}>
              {href ? (
                <Link
                  className="fp-lateral-item"
                  style={
                    seleccionado ? estiloPrincipal : undefined
                  }
                  href={href}
                  aria-current={
                    ruta === href ? "page" : undefined
                  }
                  onClick={e => {
                    if (
                      !e.metaKey &&
                      !e.ctrlKey &&
                      !e.shiftKey &&
                      !e.altKey &&
                      e.button === 0
                    ) {
                      navegar ? navegar(href) : cerrar();
                    }
                  }}
                >
                  <Icono size={19} />

                  <span>{t(clave)}</span>
                </Link>
              ) : hijos ? (
                <button
                  type="button"
                  className="fp-lateral-item"
                  style={
                    seleccionado ? estiloPrincipal : undefined
                  }
                  aria-expanded={abierto === clave}
                  onClick={() =>
                    setSeleccion({
                      ruta,
                      clave: abierto === clave ? null : clave
                    })
                  }
                >
                  <Icono size={19} />

                  <span>{t(clave)}</span>

                  <ChevronDown
                    size={15}
                    className={
                      abierto === clave ? "fp-giro" : ""
                    }
                  />
                </button>
              ) : (
                <button
                  type="button"
                  className="fp-lateral-item"
                  disabled
                >
                  <Icono size={19} />

                  <span>{t(clave)}</span>

                  {clave === "catalogo" && (
                    <small>{t("proximamente")}</small>
                  )}
                </button>
              )}

              {hijos && abierto === clave && (
                <div className="fp-sub">
                  {hijos.map(h =>
                    h.href ? (
                      <Link
                        key={h.clave}
                        href={hrefSubmenu(h, destinoAyuda.negocio) ?? h.href}
                        target={h.nuevaPestana ? "_blank" : undefined}
                        rel={h.nuevaPestana ? "noopener noreferrer" : undefined}
                        style={
                          submenuActivo(ruta, h, destinoAyuda.hash)
                            ? estiloSubmenu
                            : undefined
                        }
                        aria-current={
                          (enlaceAyuda(h) ? submenuActivo(ruta, h, destinoAyuda.hash) : ruta === h.href)
                            ? "page" : undefined
                        }
                        onClick={e => {
                          if (h.nuevaPestana) return;
                          if (
                            !e.metaKey &&
                            !e.ctrlKey &&
                            !e.shiftKey &&
                            !e.altKey &&
                            e.button === 0
                          ) {
                            if (enlaceAyuda(h)) {
                              // Navegación nativa para que el ancla llegue también
                              // si el Centro de ayuda aún está cargando sus datos.
                              e.preventDefault();
                              const destino = new URL(
                                hrefSubmenu(h, destinoAyuda.negocio) ?? h.href!,
                                window.location.origin
                              );
                              cerrar();
                              if (destino.href === window.location.href) {
                                if (destino.hash) window.dispatchEvent(new Event("hashchange"));
                              } else {
                                window.location.assign(destino.href);
                              }
                              return;
                            }
                            navegar
                              ? navegar(h.href!)
                              : cerrar();
                          }
                        }}
                      >
                        {t(h.clave)}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        key={h.clave}
                        title={t("pendiente")}
                      >
                        {t(h.clave)}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {cerrarSesion && (
        <div className="fp-salida-lateral">
          <button
            className="fp-lateral-item fp-salir"
            type="button"
            disabled={cerrandoSesion}
            onClick={cerrarSesion}
          >
            <LogOut size={19} />

            <span>
              {cerrandoSesion ? textos[1] : textos[0]}
            </span>
          </button>

          {errorCerrarSesion && (
            <p className="fp-error-salida" role="alert">
              {textos[2]}
            </p>
          )}
        </div>
      )}

      <style jsx>{`
        .fp-lateral {
          display: flex;
          flex-direction: column;
          width: 290px;
          max-width: 100vw;
          box-sizing: border-box;
          background: #1F2937;
          color: #F9FAFB;
          border-right: 1px solid #374151;
          padding: 12px;
          overflow-y: auto;
          font-family: Arial, sans-serif;
        }

        .fp-lateral[data-tema=claro] {
          background: #FFFFFF;
          color: #111827;
          border-color: #E5E7EB;
        }

        .fp-cierre {
          display: flex;
          justify-content: flex-end;
        }

        .fp-cierre button {
          min-width: 44px;
          min-height: 44px;
        }

        button {
          font: inherit;
          color: inherit;
          background: transparent;
          border: 0;
          cursor: pointer;
        }

        button:focus-visible,
        nav :global(a:focus-visible),
        .fp-lateral :global(a.fp-identidad:focus-visible) {
          outline: 2px solid #14B8A6;
          outline-offset: 2px;
        }

        .fp-lateral :global(a.fp-identidad) {
          display: flex;
          color: inherit;
          text-decoration: none;
          border-radius: 8px;
          align-items: center;
          gap: 10px;
          padding: 8px 4px 20px;
          overflow-wrap: anywhere;
        }

        .fp-lateral :global(a.fp-identidad img),
        .fp-logo {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        /* Logo circular, sin franjas añadidas ni deformaciones. */
        .fp-lateral :global(a.fp-identidad img) {
          display: block;
          object-fit: cover;
          object-position: center;
          background: transparent;
        }

        .fp-lateral :global(a.fp-identidad > div) {
          min-width: 0;
        }

        .fp-logo {
          display: grid;
          place-items: center;
          background: #374151;
          color: white;
        }

        small {
          display: block;
          font-size: 11px;
          opacity: .8;
        }

        .fp-lateral-item,
        nav :global(.fp-lateral-item) {
          display: flex;
          width: 100%;
          box-sizing: border-box;
          align-items: center;
          gap: 8px;
          padding: 12px 9px;
          min-height: 44px;
          border-radius: 8px;
          text-decoration: none;
          color: inherit;
          text-align: left;
          font-size: 14px;
          transition: background .18s ease;
        }

        .fp-lateral-item span,
        nav :global(.fp-lateral-item span) {
          min-width: 0;
          overflow-wrap: anywhere;
        }

        nav :global(svg) {
          flex-shrink: 0;
          transition: transform .18s ease;
        }

        nav :global(.fp-giro) {
          transform: rotate(180deg);
        }

        button:disabled {
          cursor: default;
          opacity: .65;
        }

        @media(hover:hover) {
          .fp-lateral-item:not(:disabled):hover,
          nav :global(a.fp-lateral-item:hover) {
            background: #64748B33;
          }
        }

        .fp-sub {
          padding: 2px 0 8px 24px;
        }

        .fp-sub button,
        .fp-sub :global(a) {
          display: block;
          box-sizing: border-box;
          text-align: left;
          padding: 9px 6px;
          min-height: 44px;
          font-size: 13px;
          width: 100%;
          border-radius: 6px;
          overflow-wrap: anywhere;
          color: inherit;
          text-decoration: none;
        }

        nav {
          flex: 1 0 auto;
        }

        .fp-salida-lateral {
          margin-top: auto;
          padding-top: 12px;
          border-top: 1px solid #64748B55;
        }

        .fp-salir {
          background: #451A1A;
          color: #FCA5A5;
          border: 1px solid #7F1D1D;
          font-weight: 700;
        }

        .fp-salir:not(:disabled):hover {
          background: #7F1D1D;
          color: #FFFFFF;
        }

        [data-tema=claro] .fp-salir {
          color: #B91C1C;
          background: #FEE2E2;
          border-color: #FECACA;
        }

        [data-tema=claro] .fp-salir:not(:disabled):hover {
          color: #991B1B;
          background: #FECACA;
        }

        .fp-error-salida {
          font-size: 12px;
          color: #FCA5A5;
          overflow-wrap: anywhere;
        }

        [data-tema=claro] .fp-error-salida {
          color: #B91C1C;
        }

        @media(min-width:768px) {
          .fp-lateral {
            position: sticky;
            top: 56px;
            max-height: calc(100dvh - 56px);
          }
        }

        @media(max-width:767px) {
          .fp-lateral {
            width: 60vw;
            padding: 8px;
          }

          .fp-lateral-item,
          nav :global(.fp-lateral-item) {
            gap: 6px;
            padding: 10px 5px;
            font-size: 13px;
            flex-wrap: wrap;
          }

          .fp-sub {
            padding-left: 16px;
          }
        }

        @media(prefers-reduced-motion:reduce) {
          .fp-lateral-item,
          nav :global(.fp-lateral-item),
          nav :global(svg) {
            transition: none;
          }
        }
      `}</style>
    </aside>
  );
}
