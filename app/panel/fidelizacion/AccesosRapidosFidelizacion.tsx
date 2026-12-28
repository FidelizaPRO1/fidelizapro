
"use client";

import Link from "next/link";
import {
  ArrowUpRight, Cake, Gift, ScanLine,
  ShoppingBag, UserPlus, Users, Zap,
} from "lucide-react";
import { TextoPanel } from "../TextoPanel";
import { useIdiomaPanel } from "../EstructuraPanel";

const idiomas = ["ES", "EN", "PT", "FR", "IT"];

const accesos = [
  {
    clave: "registrarCompra", Icono: ShoppingBag,
    href: "/panel/clientes",
    descripcion: ["Mis clientes", "My customers", "Meus clientes", "Mes clients", "I miei clienti"],
  },
  {
    clave: "escanearQR", Icono: ScanLine,
    href: "/panel/clientes/escanear-qr",
    descripcion: ["Identificar cliente", "Identify customer", "Identificar cliente", "Identifier le client", "Identifica cliente"],
  },
  {
    clave: "consultarRecompensa", Icono: Gift,
    href: "/panel/clientes/tarjetas",
    descripcion: ["Tarjetas digitales", "Digital cards", "Cartões digitais", "Cartes numériques", "Carte digitali"],
  },
  {
    clave: "referidos", Icono: UserPlus,
    href: "/panel/clientes/referidos",
    descripcion: ["Recomendaciones", "Referrals", "Indicações", "Recommandations", "Segnalazioni"],
  },
  {
    clave: "cumpleanos", Icono: Cake,
    href: "/panel/clientes/cumpleanos",
    descripcion: ["Fechas y felicitaciones", "Dates and greetings", "Datas e felicitações", "Dates et souhaits", "Date e auguri"],
  },
  {
    clave: "inactivos", Icono: Users,
    href: "/panel/clientes/inactivos",
    descripcion: ["Recuperación y seguimiento", "Reactivation and follow-up", "Reativação e acompanhamento", "Réactivation et suivi", "Riattivazione e monitoraggio"],
  },
];

const notas = [
  "Selecciona un único negocio autorizado para usar estos accesos.",
  "A single authorized business is required to use these shortcuts.",
  "É necessário um único negócio autorizado para usar estes atalhos.",
  "Une seule entreprise autorisée est nécessaire pour utiliser ces raccourcis.",
  "È necessaria una sola attività autorizzata per usare queste scorciatoie.",
];

export default function AccesosRapidosFidelizacion({
  habilitado,
  clavesAutorizadas,
}: {
  habilitado: boolean;
  clavesAutorizadas?: readonly string[];
}) {
  const indice = Math.max(0, idiomas.indexOf(String(useIdiomaPanel())));
  const visibles = clavesAutorizadas === undefined
    ? accesos : accesos.filter(a => clavesAutorizadas.includes(a.clave));
  if (visibles.length === 0) return null;

  return (
    <section className="fp-fid-accesos" aria-labelledby="fp-fid-accesos-titulo">
      <h2 id="fp-fid-accesos-titulo">
        <Zap size={19} aria-hidden="true" />
        <TextoPanel clave="accionesRapidas" />
      </h2>

      <div className="fp-fid-accesos-grid">
        {visibles.map(({ clave, Icono, href, descripcion }) => {
          const contenido = (
            <>
              <span className="fp-fid-acceso-icono">
                <Icono size={19} aria-hidden="true" />
              </span>
              <span className="fp-fid-acceso-texto">
                <strong><TextoPanel clave={clave} /></strong>
                <small>{descripcion[indice]}</small>
              </span>
              <ArrowUpRight
                size={16}
                className="fp-fid-acceso-flecha"
                aria-hidden="true"
              />
            </>
          );

          return habilitado ? (
            <Link key={clave} href={href} prefetch={false} className="fp-fid-acceso">
              {contenido}
            </Link>
          ) : (
            <button key={clave} type="button" className="fp-fid-acceso" disabled>
              {contenido}
            </button>
          );
        })}
      </div>

      {!habilitado && <p className="fp-fid-acceso-nota">{notas[indice]}</p>}

      <style>{`
        .fp-fid-accesos {
          --fp-qa-accent: #2DD4BF;
          --fp-qa-soft: #14B8A61A;
          background: var(--fp-surface-alt, #1F2937);
          border: 1px solid var(--fp-border, #374151);
          border-radius: 12px;
          padding: 14px;
          margin-bottom: 24px;
        }
        .fidelizapro-panel[data-tema="claro"] .fp-fid-accesos {
          --fp-qa-accent: #0F766E;
          --fp-qa-soft: #CCFBF1;
        }
        .fp-fid-accesos h2 {
          display: flex; align-items: center; gap: 8px;
          font-size: 17px; font-weight: 700; margin: 0 0 12px;
        }
        .fp-fid-accesos h2 svg { color: var(--fp-qa-accent); }
        .fp-fid-accesos-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 9px;
        }
        .fp-fid-acceso {
          display: flex; align-items: center; gap: 9px;
          box-sizing: border-box; min-height: 62px; min-width: 0;
          padding: 10px; border-radius: 8px;
          border: 1px solid var(--fp-border, #374151);
          background: var(--fp-surface, #111827);
          color: var(--fp-text, #F9FAFB);
          text-decoration: none; text-align: left; font: inherit;
          transition: background .15s, border-color .15s;
        }
        .fp-fid-acceso:not(:disabled):hover {
          border-color: var(--fp-qa-accent);
          background: var(--fp-qa-soft);
          color: var(--fp-text, #F9FAFB);
        }
        .fp-fid-acceso:focus-visible {
          outline: 2px solid var(--fp-qa-accent); outline-offset: 2px;
        }
        .fp-fid-acceso:disabled { opacity: .6; cursor: not-allowed; }
        .fp-fid-acceso-icono {
          display: grid; place-items: center;
          flex: 0 0 34px; height: 34px; border-radius: 8px;
          background: var(--fp-qa-soft); color: var(--fp-qa-accent);
        }
        .fp-fid-acceso-texto { flex: 1; min-width: 0; display: grid; gap: 3px; }
        .fp-fid-acceso-texto strong {
          font-size: 13px; line-height: 1.35; overflow-wrap: anywhere;
        }
        .fp-fid-acceso-texto small, .fp-fid-acceso-nota {
          font-size: 11px; line-height: 1.3;
          color: var(--fp-muted, #9CA3AF); overflow-wrap: anywhere;
        }
        .fp-fid-acceso-flecha {
          flex-shrink: 0; color: var(--fp-muted, #9CA3AF);
        }
        .fp-fid-acceso-nota { margin: 12px 0 0; }
        @media (max-width: 700px) {
          .fp-fid-accesos-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .fp-fid-acceso { padding: 9px; gap: 6px; }
          .fp-fid-acceso-icono { flex-basis: 29px; height: 29px; }
          .fp-fid-acceso-flecha { display: none; }
        }
        @media (max-width: 350px) {
          .fp-fid-accesos-grid { grid-template-columns: 1fr; }
        }
        @media (prefers-reduced-motion: reduce) {
          .fp-fid-acceso { transition: none; }
        }
      `}</style>
    </section>
  );
}
