"use client";

import { useState, type CSSProperties } from "react";
import {
  MessageCircle, MapPin, Phone, Mail, Gift, Clock,
  Facebook, Instagram, Youtube, Music2, Globe, Store,
  Copy, Share2, Sun, Moon, ChevronRight
} from "lucide-react";

type Props = {
  id: string;
  nombre: string;
  categoria: string;
  lema: string;
  descripcion: string;
  logo: string;
  banner: string;
  fondo: string;
  texto: string;
  primario: string;
  whatsapp: string;
  telefono: string;
  telefonoVisible: string;
  email: string;
  correo: string;
  direccion: string;
  mapa: string;
  redes: {
    id: string;
    nombre: string;
    href: string;
  }[];
  horarios: {
    day: string;
    value: string;
  }[];
  registro: string;
  acceso: string;
};

const redesVisuales = {
  facebook_url: {
    Icon: Facebook,
    color: "#1877F2"
  },
  instagram_url: {
    Icon: Instagram,
    color:
      "linear-gradient(135deg,#833AB4,#C13584,#E1306C,#F77737)"
  },
  tiktok_url: {
    Icon: Music2,
    color: "#080808"
  },
  youtube_url: {
    Icon: Youtube,
    color: "#D90000"
  },
  website_url: {
    Icon: Globe,
    color: "#2563EB"
  },
  google_business_url: {
    Icon: Store,
    color: "#176B41"
  }
} as const;

function luminancia(c: string) {
  const rgb = [1, 3, 5]
    .map(i => parseInt(c.slice(i, i + 2), 16) / 255)
    .map(v =>
      v <= 0.04045
        ? v / 12.92
        : ((v + 0.055) / 1.055) ** 2.4
    );

  return (
    rgb[0] * 0.2126 +
    rgb[1] * 0.7152 +
    rgb[2] * 0.0722
  );
}

function contraste(a: string, b: string) {
  const x = luminancia(a);
  const y = luminancia(b);

  return (
    (Math.max(x, y) + 0.05) /
    (Math.min(x, y) + 0.05)
  );
}

function colorLegible(
  fondo: string,
  preferido: string
) {
  if (contraste(fondo, preferido) >= 4.5) {
    return preferido;
  }

  return contraste(fondo, "#FFFFFF") >=
    contraste(fondo, "#111827")
    ? "#FFFFFF"
    : "#111827";
}

export default function VistaPublicaComercial(
  p: Props
) {
  const [alterno, setAlterno] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [mostrarCopia, setMostrarCopia] =
    useState(false);

  const oscuroMarca =
    luminancia(p.fondo) < 0.35;

  const oscuro =
    alterno ? !oscuroMarca : oscuroMarca;

  const fondo = alterno
    ? oscuro
      ? "#111827"
      : "#F1F5F9"
    : p.fondo;

  const superficie =
    oscuro ? "#1E293B" : "#FFFFFF";

  const texto = colorLegible(
    fondo,
    alterno
      ? oscuro
        ? "#F8FAFC"
        : "#111827"
      : p.texto
  );

  const textoTarjeta = colorLegible(
    superficie,
    alterno
      ? oscuro
        ? "#F8FAFC"
        : "#111827"
      : p.texto
  );

  const variables = {
    "--fp-fondo": fondo,
    "--fp-superficie": superficie,
    "--fp-texto": texto,
    "--fp-texto-tarjeta": textoTarjeta,
    "--fp-borde": oscuro ? "#475569" : "#CBD5E1",
    "--fp-acento": p.primario
  } as CSSProperties;

  const enlace =
    "https://fidelizapro.vercel.app/negocio/" +
    encodeURIComponent(p.id) +
    "?vista=publica";

  async function copiar() {
    setMensaje("");

    try {
      await navigator.clipboard.writeText(enlace);

      setMostrarCopia(false);
      setMensaje("Enlace comercial copiado.");
    } catch {
      setMostrarCopia(true);
      setMensaje(
        "Selecciona el enlace para copiarlo manualmente."
      );
    }
  }

  async function compartir() {
    setMensaje("");

    try {
      if (navigator.share) {
        await navigator.share({
          title: p.nombre,
          url: enlace
        });
      } else {
        window.open(
          "https://wa.me/?text=" +
            encodeURIComponent(
              p.nombre + " — " + enlace
            ),
          "_blank",
          "noopener,noreferrer"
        );
      }
    } catch (e) {
      if (
        !(e instanceof Error &&
          e.name === "AbortError")
      ) {
        setMensaje(
          "No se pudo compartir. Puedes copiar el enlace."
        );
      }
    }
  }

  const acciones = [
    {
      href: p.whatsapp,
      nombre: "WhatsApp",
      Icon: MessageCircle,
      color: "#137C43",
      externo: true
    },
    {
      href: p.mapa,
      nombre: "Cómo llegar",
      Icon: MapPin,
      color: "#B91C1C",
      externo: true
    },
    {
      href: p.telefono
        ? "tel:" + p.telefono
        : "",
      nombre: "Llamar",
      Icon: Phone,
      color: "#1D4ED8",
      externo: false
    },
    {
      href: p.correo,
      nombre: "Correo comercial",
      Icon: Mail,
      color: "#475569",
      externo: false
    }
  ].filter(a => a.href);

  return (
    <main
      className="fp-publica"
      style={variables}
    >
      <div className="fp-publica-wrap">

        <header className="fp-publica-header">
          <strong className="fp-publica-brand">
            Fideliza<span>PRO</span>
          </strong>

          <div className="fp-publica-tools">
            <button
              type="button"
              aria-label="Cambiar tema"
              title="Cambiar tema"
              aria-pressed={alterno}
              onClick={() => setAlterno(v => !v)}
            >
              {oscuro
                ? <Sun size={21} />
                : <Moon size={21} />}
            </button>

            <button
              type="button"
              aria-label="Compartir negocio"
              title="Compartir negocio"
              onClick={() => void compartir()}
            >
              <Share2 size={21} />
            </button>
          </div>
        </header>

        <section className="fp-publica-card fp-publica-hero">

          {p.banner && (
            <img
              className="fp-publica-banner"
              src={p.banner}
              alt="Banner del negocio"
              referrerPolicy="no-referrer"
            />
          )}

          <div
            className={
              "fp-publica-identity" +
              (p.banner ? " con-banner" : "")
            }
          >
            <div
              className="fp-publica-logo"
              style={{
                backgroundColor: p.primario,
                color: colorLegible(
                  p.primario,
                  "#FFFFFF"
                )
              }}
            >
              {p.logo ? (
                <img
                  src={p.logo}
                  alt={"Logo de " + p.nombre}
                  referrerPolicy="no-referrer"
                />
              ) : (
                p.nombre
                  .trim()
                  .slice(0, 1)
                  .toUpperCase()
              )}
            </div>

            <h1>{p.nombre}</h1>

            {p.categoria && (
              <p className="fp-publica-categoria">
                {p.categoria}
              </p>
            )}

            {p.lema && <h2>{p.lema}</h2>}

            {p.descripcion && (
              <p className="fp-publica-desc">
                {p.descripcion}
              </p>
            )}
          </div>
        </section>

        {acciones.length > 0 && (
          <nav
            className="fp-publica-contactos"
            aria-label="Contacto comercial"
          >
            {acciones.map(
              ({
                href,
                nombre,
                Icon,
                color,
                externo
              }) => (
                <a
                  key={nombre}
                  href={href}
                  style={{ background: color }}
                  target={
                    externo ? "_blank" : undefined
                  }
                  rel={
                    externo
                      ? "noopener noreferrer"
                      : undefined
                  }
                >
                  <Icon
                    size={26}
                    aria-hidden="true"
                  />

                  <span>{nombre}</span>
                </a>
              )
            )}
          </nav>
        )}

        <section className="fp-publica-card fp-publica-loyalty">
          <h2>
            <Gift
              size={24}
              color="#F5B942"
              aria-hidden="true"
            />
            Tu fidelidad tiene recompensa
          </h2>

          <p>
            Solicita tu tarjeta digital y disfruta
            de los beneficios del negocio.
          </p>

          <a
            className="fp-publica-primary"
            href={p.registro}
          >
            Solicitar mi tarjeta

            <ChevronRight
              size={19}
              aria-hidden="true"
            />
          </a>

          <a
            className="fp-publica-secondary"
            href={p.acceso}
          >
            Ya tengo mi tarjeta
          </a>
        </section>

        {p.redes.length > 0 && (
          <section className="fp-publica-card">
            <h2>Síguenos en redes sociales</h2>

            <div className="fp-publica-social">
              {p.redes.map(red => {
                const v =
                  redesVisuales[
                    red.id as keyof typeof redesVisuales
                  ] ?? {
                    Icon: Globe,
                    color: "#475569"
                  };

                const Icon = v.Icon;

                return (
                  <a
                    key={red.id}
                    href={red.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={red.nombre}
                    title={red.nombre}
                  >
                    <span
                      style={{
                        background: v.color
                      }}
                    >
                      <Icon
                        size={24}
                        aria-hidden="true"
                      />
                    </span>

                    <small>{red.nombre}</small>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {(p.direccion ||
          p.mapa ||
          p.telefono ||
          p.email ||
          p.horarios.length > 0) && (

          <section className="fp-publica-card fp-publica-info">
            <h2>Información del negocio</h2>

            {(p.direccion || p.mapa) && (
              <div className="fp-publica-info-row">
                <MapPin
                  size={23}
                  color="#EF4444"
                  aria-hidden="true"
                />

                <div>
                  <strong>
                    Ubicación y dirección
                  </strong>

                  {p.direccion && (
                    <p>{p.direccion}</p>
                  )}

                  {p.mapa && (
                    <a
                      href={p.mapa}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Cómo llegar
                    </a>
                  )}
                </div>
              </div>
            )}

            {p.telefono && (
              <div className="fp-publica-info-row">
                <Phone
                  size={22}
                  color="#60A5FA"
                  aria-hidden="true"
                />

                <div>
                  <strong>Teléfono</strong>

                  <p>
                    <a href={"tel:" + p.telefono}>
                      {p.telefonoVisible}
                    </a>
                  </p>
                </div>
              </div>
            )}

            {p.email && (
              <div className="fp-publica-info-row">
                <Mail
                  size={22}
                  color="#14B8A6"
                  aria-hidden="true"
                />

                <div>
                  <strong>Correo comercial</strong>

                  <p>
                    <a href={p.correo}>
                      {p.email}
                    </a>
                  </p>
                </div>
              </div>
            )}

            {p.horarios.length > 0 && (
              <div className="fp-publica-info-row">
                <Clock
                  size={23}
                  color="#14B8A6"
                  aria-hidden="true"
                />

                <div>
                  <strong>
                    Horarios de atención
                  </strong>

                  <dl className="fp-publica-hours">
                    {p.horarios.map(h => (
                      <div key={h.day}>
                        <dt>{h.day}</dt>
                        <dd>{h.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            )}
          </section>
        )}

        <div className="fp-publica-share">
          <button
            type="button"
            onClick={() => void copiar()}
          >
            <Copy size={19} />
            Copiar enlace comercial
          </button>

          <button
            type="button"
            onClick={() => void compartir()}
          >
            <Share2 size={19} />
            Compartir negocio
          </button>
        </div>

        {mensaje && (
          <p
            className="fp-publica-feedback"
            role="status"
          >
            {mensaje}
          </p>
        )}

        {mostrarCopia && (
          <input
            className="fp-publica-copy"
            aria-label="Enlace comercial"
            readOnly
            value={enlace}
            onFocus={e =>
              e.currentTarget.select()
            }
          />
        )}

        <footer>
          Powered by <strong>FidelizaPRO</strong>
        </footer>
      </div>

      <style jsx>{`
        .fp-publica {
          min-height: 100vh;
          background: var(--fp-fondo);
          color: var(--fp-texto);
          padding: 16px 14px 28px;
          font-family: system-ui, sans-serif;
          box-sizing: border-box;
          overflow-wrap: anywhere;
        }

        .fp-publica-wrap {
          max-width: 740px;
          margin: 0 auto;
          display: grid;
          gap: 14px;
          min-width: 0;
        }

        .fp-publica-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 2px 0 6px;
        }

        .fp-publica-brand {
          font-size: clamp(23px, 5vw, 30px);
          letter-spacing: -1px;
          font-weight: 850;
        }

        .fp-publica-brand span {
          color: #0D9488;
        }

        .fp-publica-tools {
          display: flex;
          gap: 8px;
        }

        .fp-publica-tools button {
          display: grid;
          place-items: center;
          width: 44px;
          height: 44px;
          background: var(--fp-superficie);
          color: var(--fp-texto-tarjeta);
          border: 1px solid var(--fp-borde);
          border-radius: 11px;
          cursor: pointer;
        }

        .fp-publica-card {
          background: var(--fp-superficie);
          color: var(--fp-texto-tarjeta);
          border: 1px solid var(--fp-borde);
          border-radius: 18px;
          padding: 18px;
          min-width: 0;
        }

        .fp-publica-hero {
          padding: 0;
          overflow: hidden;
          text-align: center;
          border-top: 3px solid var(--fp-acento);
        }

        .fp-publica-banner {
          display: block;
          width: 100%;
          aspect-ratio: 3/1;
          object-fit: contain;
          background: var(--fp-fondo);
        }

        .fp-publica-identity {
          padding: 22px 18px 24px;
          position: relative;
        }

        .fp-publica-identity.con-banner {
          margin-top: -43px;
          padding-top: 0;
        }

        .fp-publica-logo {
          display: inline-grid;
          place-items: center;
          width: 86px;
          height: 86px;
          border: 3px solid var(--fp-acento);
          border-radius: 50%;
          overflow: hidden;
          box-shadow: 0 4px 16px #0003;
          font-size: 32px;
          font-weight: 800;
        }

        .fp-publica-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .fp-publica-card h1 {
          font-size: clamp(25px, 6vw, 36px);
          line-height: 1.15;
          margin: 12px 0 4px;
          font-weight: 800;
        }

        .fp-publica-card h2 {
          font-size: 18px;
          line-height: 1.35;
          margin: 0 0 12px;
          font-weight: 750;
        }

        .fp-publica-identity h2 {
          font-size: 18px;
          margin: 12px 0 4px;
        }

        .fp-publica-categoria {
          margin: 5px 0;
          opacity: .85;
          font-size: 14px;
        }

        .fp-publica-desc {
          white-space: pre-wrap;
          line-height: 1.55;
          margin: 10px 0 0;
        }

        .fp-publica-contactos {
          display: grid;
          grid-template-columns:
            repeat(
              auto-fit,
              minmax(min(100%, 105px), 1fr)
            );
          gap: 9px;
        }

        .fp-publica-contactos a {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 7px;
          color: #fff;
          text-decoration: none;
          font-size: 13px;
          font-weight: 650;
          min-height: 80px;
          padding: 10px 5px;
          text-align: center;
          border-radius: 13px;
        }

        .fp-publica-loyalty {
          border-top: 3px solid #14B8A6;
          display: grid;
          gap: 11px;
        }

        .fp-publica-loyalty h2 {
          display: flex;
          align-items: center;
          gap: 9px;
          margin: 0;
        }

        .fp-publica-loyalty p {
          margin: 0;
          line-height: 1.5;
        }

        .fp-publica-primary,
        .fp-publica-secondary {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          padding: 13px;
          text-decoration: none;
          border-radius: 11px;
          font-weight: 750;
          text-align: center;
          min-height: 44px;
          box-sizing: border-box;
        }

        .fp-publica-primary {
          background: #0F766E;
          color: #fff;
        }

        .fp-publica-secondary {
          color: inherit;
          border: 1px solid var(--fp-borde);
        }

        .fp-publica-social {
          display: flex;
          flex-wrap: wrap;
          gap: 15px;
        }

        .fp-publica-social a {
          display: grid;
          justify-items: center;
          gap: 5px;
          text-decoration: none;
          color: inherit;
          max-width: 88px;
          text-align: center;
        }

        .fp-publica-social a span {
          width: 48px;
          height: 48px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          color: white;
          border: 1px solid #FFFFFF25;
        }

        .fp-publica-social small {
          font-size: 11px;
        }

        .fp-publica-info-row {
          display: flex;
          gap: 11px;
          align-items: flex-start;
          padding: 12px 0;
          border-top: 1px solid var(--fp-borde);
        }

        .fp-publica-info-row :global(svg) {
          flex-shrink: 0;
        }

        .fp-publica-info-row > div {
          flex: 1;
          min-width: 0;
        }

        .fp-publica-info-row p {
          margin: 5px 0;
          line-height: 1.5;
        }

        .fp-publica-info-row a {
          color: inherit;
          text-underline-offset: 3px;
        }

        .fp-publica-hours {
          margin: 8px 0 0;
          display: grid;
          gap: 7px;
          font-size: 13px;
        }

        .fp-publica-hours div {
          display: flex;
          justify-content: space-between;
          gap: 10px;
        }

        .fp-publica-hours dt {
          text-transform: capitalize;
        }

        .fp-publica-hours dd {
          margin: 0;
          text-align: right;
        }

        .fp-publica-share {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 9px;
        }

        .fp-publica-share button {
          display: flex;
          gap: 8px;
          align-items: center;
          justify-content: center;
          background: #1D4ED8;
          color: white;
          border: 0;
          border-radius: 11px;
          padding: 12px 8px;
          min-height: 48px;
          font: inherit;
          font-size: 13px;
          font-weight: 650;
          cursor: pointer;
        }

        .fp-publica-share button + button {
          background: #0F766E;
        }

        .fp-publica-feedback {
          margin: 0;
          font-size: 13px;
          text-align: center;
        }

        .fp-publica-copy {
          width: 100%;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid var(--fp-borde);
          background: var(--fp-superficie);
          color: var(--fp-texto-tarjeta);
          border-radius: 10px;
          font-size: 14px;
        }

        .fp-publica footer {
          text-align: center;
          font-size: 12px;
          padding: 12px;
          opacity: .85;
        }

        .fp-publica :is(a, button, input):focus-visible {
          outline: 3px solid #14B8A6;
          outline-offset: 3px;
        }

        @media (max-width: 360px) {
          .fp-publica {
            padding: 12px 10px;
          }

          .fp-publica-card {
            padding: 14px;
          }

          .fp-publica-hero {
            padding: 0;
          }

          .fp-publica-share {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}
