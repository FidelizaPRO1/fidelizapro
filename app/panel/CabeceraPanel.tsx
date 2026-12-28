"use client";
// FidelizaPRO | NEG-38.4.3.2.1 | CabeceraPanel.tsx

import {
  Bell, ChevronDown, CircleUserRound, Globe, Menu, Moon,
  Sun, Home, LockKeyhole, LogOut, UserRound
} from "lucide-react";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IDIOMAS, traducir, type IdiomaPanel } from "./IdiomasPanel";
import type { CuentaPanel } from "./AccionesCuentaPanel";

export type { IdiomaPanel } from "./IdiomasPanel";

export type CabeceraPanelProps = {
  menuAbierto: boolean;
  alternarMenu: () => void;
  idioma: IdiomaPanel;
  cambiarIdioma: (idioma: IdiomaPanel) => void;
  oscuro: boolean;
  alternarTema: () => void;
  abrirNotificaciones: () => void;
  abrirPerfil: () => void;
  notificacionesPendientes?: number;
  notificacionesAbiertas?: boolean;
  cuenta?: CuentaPanel | null;
  perfilAbierto?: boolean;
  cerrarPerfil?: () => void;
  navegarCuenta?: (ruta: string) => void;
  irPerfil?: () => void;
  irContrasena?: () => void;
  cerrarSesion?: () => void;
  cerrandoSesion?: boolean;
  errorCerrarSesion?: boolean;
};

const TEXTOS_PENDIENTES: Record<IdiomaPanel, string> = {
  ES: "sin leer",
  EN: "unread",
  PT: "não lidas",
  FR: "non lues",
  IT: "non lette"
};

const CUENTA = {
  ES: {
    cuenta: "Mi cuenta",
    perfil: "Mi perfil",
    contrasena: "Cambiar contraseña",
    inicio: "Página de inicio",
    cerrar: "Cerrar sesión",
    saliendo: "Cerrando sesión…",
    error: "No se pudo confirmar el cierre. Inténtalo nuevamente.",
    negocio: "Configurar identidad comercial",
    pendiente: "Próximamente",
    owner: "Propietario",
    admin: "Administrador",
    employee: "Colaborador",
    varios: "Mis negocios"
  },
  EN: {
    cuenta: "My account",
    perfil: "My profile",
    contrasena: "Change password",
    inicio: "Home",
    cerrar: "Sign out",
    saliendo: "Signing out…",
    error: "Sign-out could not be confirmed. Please try again.",
    negocio: "Configure business identity",
    pendiente: "Coming soon",
    owner: "Owner",
    admin: "Administrator",
    employee: "Collaborator",
    varios: "My businesses"
  },
  PT: {
    cuenta: "Minha conta",
    perfil: "Meu perfil",
    contrasena: "Alterar senha",
    inicio: "Página inicial",
    cerrar: "Sair",
    saliendo: "Saindo…",
    error: "Não foi possível confirmar a saída. Tente novamente.",
    negocio: "Configurar identidade comercial",
    pendiente: "Em breve",
    owner: "Proprietário",
    admin: "Administrador",
    employee: "Colaborador",
    varios: "Meus negócios"
  },
  FR: {
    cuenta: "Mon compte",
    perfil: "Mon profil",
    contrasena: "Changer le mot de passe",
    inicio: "Accueil",
    cerrar: "Se déconnecter",
    saliendo: "Déconnexion…",
    error: "La déconnexion n’a pas pu être confirmée. Réessayez.",
    negocio: "Configurer l’identité commerciale",
    pendiente: "Bientôt",
    owner: "Propriétaire",
    admin: "Administrateur",
    employee: "Collaborateur",
    varios: "Mes entreprises"
  },
  IT: {
    cuenta: "Il mio account",
    perfil: "Il mio profilo",
    contrasena: "Cambia password",
    inicio: "Pagina iniziale",
    cerrar: "Esci",
    saliendo: "Disconnessione…",
    error: "Disconnessione non confermata. Riprova.",
    negocio: "Configura identità commerciale",
    pendiente: "Prossimamente",
    owner: "Titolare",
    admin: "Amministratore",
    employee: "Collaboratore",
    varios: "Le mie attività"
  }
} as const;

// Compatible con el contexto anterior y con los permisos individuales.
// La identidad comercial solo es un acceso directo de navegacion;
// sus datos y acciones conservan las comprobaciones del servidor.
function puedeConfigurarMarca(cuenta: CuentaPanel | null | undefined): boolean {
  if(!cuenta)return false;
  let negocios:unknown[]=[];
  if("negocios" in cuenta && Array.isArray(cuenta.negocios)){
    negocios=cuenta.negocios;
  }else if(cuenta.negocio){
    negocios=[cuenta.negocio];
  }else{
    // Compatibilidad durante el despliegue: el contexto anterior
    // solo incluia propietarios y administradores.
    return cuenta.estado==="varios";
  }
  return negocios.some(value=>{
    if(!value||typeof value!=="object"||Array.isArray(value))return false;
    const n=value as Record<string,unknown>;
    if(n.rol==="owner")return true;
    if(n.rol==="admin"&&(n.modo==="legado"||!("modo" in n)))return true;
    if(n.modo!=="individual"||!n.permisos||typeof n.permisos!=="object")return false;
    return (n.permisos as Record<string,unknown>).negocio===true;
  });
}

export default function CabeceraPanel(p: CabeceraPanelProps) {
  const [idiomasAbiertos, setIdiomasAbiertos] = useState(false);

  const [logoFallido, setLogoFallido] =
    useState<string | null>(null);

  const refCuenta = useRef<HTMLDivElement>(null);
  const refBotonCuenta = useRef<HTMLButtonElement>(null);

  const t = (clave: string) => traducir(p.idioma, clave);
  const c = CUENTA[p.idioma] ?? CUENTA.ES;

  const editarMarca = puedeConfigurarMarca(p.cuenta);
  const destinoMarca = editarMarca ? "/panel/mi-negocio" : "/panel";
  const etiquetaMarca = editarMarca ? c.negocio : c.inicio;

  const cuentaIntegrada = !!p.cerrarPerfil && !!p.cerrarSesion;
  const abierto = cuentaIntegrada && p.perfilAbierto === true;

  const logo = p.cuenta?.negocio?.logo ?? null;

  const logoVisible =
    logo && logo !== logoFallido ? logo : null;

  const cantidad = p.notificacionesPendientes ?? 0;

  const pendientes = Number.isFinite(cantidad)
    ? Math.max(0, Math.floor(cantidad))
    : 0;

  const etiquetaNotificaciones = pendientes > 0
    ? `${t("notificaciones")}: ${pendientes} ${TEXTOS_PENDIENTES[p.idioma]}`
    : t("notificaciones");

  useEffect(() => {
    if (!abierto) return;

    function fuera(e: PointerEvent) {
      if (!refCuenta.current?.contains(e.target as Node)) {
        p.cerrarPerfil?.();
      }
    }

    function teclado(e: KeyboardEvent) {
      if (e.key === "Escape") {
        p.cerrarPerfil?.();
        refBotonCuenta.current?.focus();
      }
    }

    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", teclado);

    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", teclado);
    };
  }, [abierto, p.cerrarPerfil]);

  function imagenCuenta(grande = false) {
    return (
      <span
        className={
          grande ? "fp-avatar fp-avatar-grande" : "fp-avatar"
        }
      >
        {logoVisible ? (
          <img
            src={logoVisible}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setLogoFallido(logoVisible)}
          />
        ) : (
          <CircleUserRound
            size={grande ? 30 : 21}
            aria-hidden="true"
          />
        )}
      </span>
    );
  }

  function ir(ruta: string) {
    p.cerrarPerfil?.();
    p.navegarCuenta?.(ruta);
  }

  function ejecutar(opcion?: () => void) {
    if (!opcion) return;

    p.cerrarPerfil?.();
    opcion();
  }

  return (
    <header
      className="fp-cabecera"
      data-tema={p.oscuro ? "oscuro" : "claro"}
    >
      <div className="fp-grupo">
        <button
          type="button"
          aria-label={t(
            p.menuAbierto ? "cerrarMenu" : "abrirMenu"
          )}
          aria-expanded={p.menuAbierto}
          onClick={p.alternarMenu}
        >
          <Menu size={20} />
        </button>

        <span className="fp-marca">FidelizaPRO</span>
      </div>

      <div className="fp-grupo fp-controles">
        <div
          className="fp-idiomas"
          onBlur={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIdiomasAbiertos(false);
            }
          }}
          onKeyDown={e => {
            if (e.key === "Escape") {
              setIdiomasAbiertos(false);
            }
          }}
        >
          <button
            type="button"
            aria-label={t("seleccionarIdioma")}
            aria-expanded={idiomasAbiertos}
            title={t("seleccionarIdioma")}
            onClick={() => setIdiomasAbiertos(v => !v)}
          >
            <Globe size={17} />

            <span>{p.idioma}</span>

            <ChevronDown size={12} />
          </button>

          {idiomasAbiertos && (
            <div className="fp-opciones">
              {IDIOMAS.map(i => (
                <button
                  type="button"
                  key={i.codigo}
                  aria-pressed={p.idioma === i.codigo}
                  onClick={() => {
                    p.cambiarIdioma(i.codigo);
                    setIdiomasAbiertos(false);
                  }}
                >
                  {i.codigo} · {i.nombre}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label={t(
            p.oscuro ? "modoClaro" : "modoOscuro"
          )}
          title={t(p.oscuro ? "modoClaro" : "modoOscuro")}
          onClick={p.alternarTema}
        >
          {p.oscuro ? (
            <Sun size={19} />
          ) : (
            <Moon size={19} />
          )}
        </button>

        <button
          type="button"
          className="fp-boton-notificaciones"
          aria-label={etiquetaNotificaciones}
          aria-expanded={p.notificacionesAbiertas ?? false}
          title={etiquetaNotificaciones}
          onClick={p.abrirNotificaciones}
        >
          <Bell size={19} aria-hidden="true" />

          {pendientes > 0 && (
            <span
              className="fp-contador-notificaciones"
              aria-hidden="true"
            >
              {pendientes > 99 ? "99+" : pendientes}
            </span>
          )}
        </button>

        {cuentaIntegrada ? (
          <div className="fp-cuenta" ref={refCuenta}>
            <Link
              href={destinoMarca}
              className="fp-enlace-avatar"
              aria-label={etiquetaMarca}
              title={etiquetaMarca}
              onClick={() => ir(destinoMarca)}
            >
              {imagenCuenta()}
            </Link>

            <button
              ref={refBotonCuenta}
              type="button"
              className="fp-flecha-cuenta"
              aria-label={c.cuenta}
              title={c.cuenta}
              aria-expanded={abierto}
              aria-controls={
                abierto ? "fp-menu-cuenta" : undefined
              }
              onClick={p.abrirPerfil}
            >
              <ChevronDown size={16} aria-hidden="true" />
            </button>

            {abierto && (
              <section
                id="fp-menu-cuenta"
                className="fp-menu-cuenta"
                aria-label={c.cuenta}
              >
                <div className="fp-identidad-cuenta">
                  <Link
                    href={destinoMarca}
                    className="fp-enlace-avatar"
                    aria-label={etiquetaMarca}
                    title={etiquetaMarca}
                    onClick={() => ir(destinoMarca)}
                  >
                    {imagenCuenta(true)}
                  </Link>

                  <div className="fp-datos-cuenta">
                    <strong>
                      {p.cuenta?.usuario.nombre || c.cuenta}
                    </strong>

                    {p.cuenta?.usuario.correo && (
                      <small>
                        {p.cuenta.usuario.correo}
                      </small>
                    )}

                    {p.cuenta?.negocio && (
                      <>
                        <span className="fp-nombre-negocio">
                          {p.cuenta.negocio.nombre}
                        </span>

                        <small>
                          {c[p.cuenta.negocio.rol]}
                        </small>
                      </>
                    )}

                    {p.cuenta?.estado === "varios" && (
                      <small>{c.varios}</small>
                    )}
                  </div>
                </div>

                <div className="fp-separador" />

                <button
                  type="button"
                  className="fp-opcion-cuenta"
                  disabled={!p.irPerfil}
                  onClick={() => ejecutar(p.irPerfil)}
                >
                  <UserRound size={18} />

                  <span>{c.perfil}</span>

                  {!p.irPerfil && (
                    <small>{c.pendiente}</small>
                  )}
                </button>

                <button
                  type="button"
                  className="fp-opcion-cuenta"
                  disabled={!p.irContrasena}
                  onClick={() => ejecutar(p.irContrasena)}
                >
                  <LockKeyhole size={18} />

                  <span>{c.contrasena}</span>

                  {!p.irContrasena && (
                    <small>{c.pendiente}</small>
                  )}
                </button>

                <Link
                  href="/panel"
                  className="fp-opcion-cuenta"
                  onClick={() => ir("/panel")}
                >
                  <Home size={18} />

                  <span>{c.inicio}</span>
                </Link>

                <div className="fp-separador" />

                <button
                  type="button"
                  className="fp-opcion-cuenta fp-salir"
                  disabled={p.cerrandoSesion}
                  onClick={p.cerrarSesion}
                >
                  <LogOut size={18} />

                  <span>
                    {p.cerrandoSesion
                      ? c.saliendo
                      : c.cerrar}
                  </span>
                </button>

                {p.errorCerrarSesion && (
                  <p className="fp-error" role="alert">
                    {c.error}
                  </p>
                )}
              </section>
            )}
          </div>
        ) : (
          <button
            type="button"
            aria-label={t("perfil")}
            title={t("perfil")}
            onClick={p.abrirPerfil}
          >
            <CircleUserRound size={20} />
          </button>
        )}
      </div>

      <style jsx>{`
        .fp-cabecera {
          position: sticky;
          top: 0;
          z-index: 40;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          min-height: 56px;
          padding: 6px 16px;
          box-sizing: border-box;
          background: #1F2937;
          color: #F9FAFB;
          border-bottom: 1px solid #374151;
          font-family: Arial, sans-serif;
        }

        .fp-cabecera[data-tema=claro] {
          background: #FFFFFF;
          color: #111827;
          border-color: #E5E7EB;
        }

        .fp-grupo {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }

        .fp-marca {
          font-weight: 700;
          color: #14B8A6;
          font-size: 18px;
          white-space: nowrap;
        }

        button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          min-height: 40px;
          min-width: 36px;
          padding: 4px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: inherit;
          cursor: pointer;
          font: inherit;
          transition: background .18s ease;
        }

        button:hover:not(:disabled) {
          background: rgba(128,128,128,.18);
        }

        button[aria-pressed=true] {
          background: #2563EB;
          color: #FFFFFF;
        }

        button:focus-visible,
        .fp-cuenta :global(a:focus-visible) {
          outline: 2px solid #14B8A6;
          outline-offset: 2px;
        }

        .fp-boton-notificaciones {
          position: relative;
        }

        .fp-boton-notificaciones[aria-expanded=true] {
          background: rgba(37,99,235,.16);
          color: #60A5FA;
        }

        [data-tema=claro] .fp-boton-notificaciones[aria-expanded=true] {
          color: #2563EB;
        }

        .fp-contador-notificaciones {
          position: absolute;
          top: 1px;
          right: 0;
          min-width: 17px;
          height: 17px;
          padding: 0 3px;
          box-sizing: border-box;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          border: 1px solid #1F2937;
          background: #DC2626;
          color: #FFFFFF;
          font-size: 10px;
          font-weight: 700;
          line-height: 1;
          pointer-events: none;
          white-space: nowrap;
        }

        [data-tema=claro] .fp-contador-notificaciones {
          border-color: #FFFFFF;
        }

        .fp-idiomas,
        .fp-cuenta {
          position: relative;
        }

        .fp-opciones {
          position: absolute;
          right: 0;
          top: 100%;
          min-width: 165px;
          padding: 6px;
          border: 1px solid #64748B;
          border-radius: 10px;
          background: #1F2937;
          box-shadow: 0 8px 24px #0003;
        }

        [data-tema=claro] .fp-opciones {
          background: #FFFFFF;
        }

        .fp-opciones button {
          width: 100%;
          justify-content: flex-start;
          padding: 8px;
          font-size: 14px;
        }

        .fp-cuenta {
          display: flex;
          align-items: center;
          gap: 0;
        }

        .fp-cuenta :global(.fp-enlace-avatar) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: inherit;
          text-decoration: none;
          border-radius: 8px;
          min-height: 40px;
          min-width: 40px;
          padding: 2px;
        }

        .fp-cuenta :global(.fp-avatar) {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 31px;
          height: 31px;
          border-radius: 50%;
          border: 1px solid #64748B;
          overflow: hidden;
          flex-shrink: 0;
          background: var(--fp-surface,#111827);
          color: #94A3B8;
        }

        /* Logotipo circular, centrado y sin deformación. */
        .fp-cuenta :global(.fp-avatar img) {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          border-radius: 50%;
          background: transparent;
        }

        .fp-cuenta :global(.fp-avatar-grande) {
          width: 54px;
          height: 54px;
        }

        .fp-flecha-cuenta {
          min-width: 30px;
        }

        .fp-flecha-cuenta[aria-expanded=true] {
          color: #60A5FA;
          background: #2563EB22;
        }

        .fp-menu-cuenta {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          width: min(310px,calc(100vw - 16px));
          box-sizing: border-box;
          border: 1px solid #475569;
          border-radius: 12px;
          padding: 12px;
          background: #1F2937;
          color: #F9FAFB;
          box-shadow: 0 12px 35px #0005;
          max-height: calc(100dvh - 76px);
          overflow-y: auto;
        }

        [data-tema=claro] .fp-menu-cuenta {
          background: #FFFFFF;
          color: #111827;
          border-color: #CBD5E1;
        }

        .fp-identidad-cuenta {
          display: flex;
          gap: 10px;
          align-items: center;
          padding: 4px 2px 8px;
        }

        .fp-datos-cuenta {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
          overflow-wrap: anywhere;
        }

        .fp-datos-cuenta strong {
          font-size: 15px;
        }

        .fp-datos-cuenta small {
          font-size: 12px;
          opacity: .8;
        }

        .fp-nombre-negocio {
          color: #14B8A6;
          font-size: 13px;
          font-weight: 700;
        }

        [data-tema=claro] .fp-nombre-negocio {
          color: #0F766E;
        }

        .fp-separador {
          border-top: 1px solid #64748B55;
          margin: 8px 0;
        }

        .fp-menu-cuenta :global(.fp-opcion-cuenta) {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 9px;
          min-height: 44px;
          width: 100%;
          padding: 9px;
          box-sizing: border-box;
          text-align: left;
          color: inherit;
          text-decoration: none;
          border-radius: 8px;
          font-size: 14px;
        }

        .fp-menu-cuenta :global(.fp-opcion-cuenta:hover:not(:disabled)) {
          background: #64748B22;
        }

        .fp-opcion-cuenta span,
        .fp-menu-cuenta :global(.fp-opcion-cuenta span) {
          flex: 1;
          overflow-wrap: anywhere;
        }

        .fp-menu-cuenta :global(.fp-opcion-cuenta svg) {
          flex-shrink: 0;
        }

        .fp-opcion-cuenta small {
          font-size: 10px;
          opacity: .85;
        }

        button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .fp-menu-cuenta .fp-salir {
          color: #FCA5A5;
          background: #451A1A;
          border: 1px solid #7F1D1D;
          font-weight: 700;
        }

        .fp-menu-cuenta .fp-salir:hover:not(:disabled) {
          background: #7F1D1D;
          color: #FFFFFF;
        }

        [data-tema=claro] .fp-menu-cuenta .fp-salir {
          color: #B91C1C;
          background: #FEE2E2;
          border-color: #FECACA;
        }

        [data-tema=claro] .fp-menu-cuenta .fp-salir:hover:not(:disabled) {
          background: #FECACA;
          color: #991B1B;
        }

        .fp-error {
          color: #FCA5A5;
          font-size: 12px;
          margin: 8px 0 0;
        }

        [data-tema=claro] .fp-error {
          color: #B91C1C;
        }

        @media(max-width:480px) {
          .fp-cabecera {
            padding: 4px 6px;
            gap: 2px;
          }

          .fp-grupo {
            gap: 2px;
          }

          .fp-marca {
            font-size: 14px;
          }

          button {
            min-width: 32px;
          }

          .fp-controles {
            gap: 0;
          }

          .fp-cuenta :global(.fp-enlace-avatar) {
            min-width: 34px;
          }

          .fp-cuenta .fp-flecha-cuenta {
            min-width: 24px;
            padding: 2px;
          }
        }

        @media(prefers-reduced-motion:reduce) {
          button {
            transition: none;
          }
        }
      `}</style>
    </header>
  );
}
