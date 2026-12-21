"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Users, Gift, ChartNoAxesColumn, Store,
  CreditCard, CircleHelp, Settings, ShoppingBag,
  ChevronDown, X
} from "lucide-react";
import { traducir, type IdiomaPanel } from "./IdiomasPanel";

type Hijo = { clave: string; href?: string };
type Menu = {
  clave: string;
  Icono: typeof Home;
  href?: string;
  prefijo?: string;
  hijos?: Hijo[];
};

const menus: Menu[] = [
  { clave: "inicio", Icono: Home, href: "/panel" },
  {
    clave: "clientes",
    Icono: Users,
    prefijo: "/panel/clientes",
    hijos: [
      { clave: "misClientes", href: "/panel/clientes" },
      { clave: "registrarCliente", href: "/panel/clientes/registrar" },
      { clave: "crm", href: "/panel/clientes/crm" },
      { clave: "agenda", href: "/panel/clientes/agenda" },
      { clave: "escanearQR", href: "/panel/clientes/escanear-qr" },
      { clave: "tarjetas", href: "/panel/clientes/tarjetas" },
      { clave: "referidos", href: "/panel/clientes/referidos" },
      { clave: "cumpleanos", href: "/panel/clientes/cumpleanos" },
      { clave: "inactivos", href: "/panel/clientes/inactivos" },
    ],
  },
  {
    clave: "fidelizacion",
    Icono: Gift,
    prefijo: "/panel/fidelizacion",
    hijos: [
      { clave: "registrarCompra" },
      { clave: "gestionFidelizacion", href: "/panel/fidelizacion" },
      { clave: "promociones" },
      { clave: "historial" },
    ],
  },
  { clave: "estadisticas", Icono: ChartNoAxesColumn },
  {
    clave: "miNegocio",
    Icono: Store,
    prefijo: "/panel/mi-negocio",
    hijos: [
      { clave: "configuracionComercial", href: "/panel/mi-negocio" },
      { clave: "enlaceQR" },
      { clave: "vistaPublica" },
    ],
  },
  { clave: "membresia", Icono: CreditCard },
  {
    clave: "ayuda",
    Icono: CircleHelp,
    hijos: ["academia", "preguntas", "soporte", "valorar"].map(
      clave => ({ clave })
    ),
  },
  {
    clave: "configuracion",
    Icono: Settings,
    hijos: ["personal", "roles", "preferencias"].map(
      clave => ({ clave })
    ),
  },
  { clave: "catalogo", Icono: ShoppingBag },
];

const coincide = (ruta: string, base?: string) =>
  !!base && (ruta === base || ruta.startsWith(base + "/"));

const submenuActivo = (ruta: string, h: Hijo) =>
  ruta === h.href ||
  (
    h.clave === "misClientes" &&
    /^\/panel\/clientes\/[^/]+\/puntos$/.test(ruta)
  );

const estiloPrincipal = {
  background: "#2563EB",
  color: "#FFFFFF"
};

const estiloSubmenu = {
  background: "#60A5FA",
  color: "#102449"
};

export default function MenuLateralPanel({
  oscuro,
  cerrar,
  navegar,
  nombreNegocio,
  plan,
  logoUrl,
  idioma = "ES",
}: {
  oscuro: boolean;
  cerrar: () => void;
  navegar?: (destino: string) => void;
  nombreNegocio?: string;
  plan?: string;
  logoUrl?: string;
  idioma?: IdiomaPanel;
}) {
  const ruta =
    (usePathname() || "/panel").replace(/\/+$/, "") || "/";

  const t = (clave: string) => traducir(idioma, clave);

  const activo = menus.find(
    m => m.href === ruta || coincide(ruta, m.prefijo)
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

      <div className="fp-identidad">
        {logoUrl ? (
          <img src={logoUrl} alt={t("logoNegocio")} />
        ) : (
          <span className="fp-logo">
            <Store size={22} />
          </span>
        )}

        <div>
          <strong>{nombreNegocio || t("miNegocio")}</strong>
          {plan && <small>{plan}</small>}
        </div>
      </div>

      <nav>
        {menus.map(({ clave, Icono, href, hijos }) => {
          const seleccionado = activo?.clave === clave;

          return (
            <div key={clave}>
              {href ? (
                <Link
                  className="fp-lateral-item"
                  style={seleccionado ? estiloPrincipal : undefined}
                  href={href}
                  aria-current={ruta === href ? "page" : undefined}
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
                  className="fp-lateral-item"
                  style={seleccionado ? estiloPrincipal : undefined}
                  type="button"
                  aria-expanded={abierto === clave}
                  onClick={() =>
                    setSeleccion({
                      ruta,
                      clave: abierto === clave ? null : clave,
                    })
                  }
                >
                  <Icono size={19} />
                  <span>{t(clave)}</span>
                  <ChevronDown
                    size={15}
                    className={abierto === clave ? "fp-giro" : ""}
                  />
                </button>
              ) : (
                <button
                  className="fp-lateral-item"
                  type="button"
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
                        href={h.href}
                        style={
                          submenuActivo(ruta, h)
                            ? estiloSubmenu
                            : undefined
                        }
                        aria-current={
                          ruta === h.href ? "page" : undefined
                        }
                        onClick={e => {
                          if (
                            !e.metaKey &&
                            !e.ctrlKey &&
                            !e.shiftKey &&
                            !e.altKey &&
                            e.button === 0
                          ) {
                            navegar ? navegar(h.href!) : cerrar();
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

      <style jsx>{`
        .fp-lateral {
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
          background: #fff;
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
        nav :global(a:focus-visible) {
          outline: 2px solid #14B8A6;
          outline-offset: 2px;
        }

        .fp-identidad {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 4px 20px;
          overflow-wrap: anywhere;
        }

        .fp-identidad img,
        .fp-logo {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          object-fit: cover;
          flex-shrink: 0;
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
