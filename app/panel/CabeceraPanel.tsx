
"use client";

import {
  Bell, ChevronDown, CircleUserRound,
  Globe, Menu, Moon, Sun
} from "lucide-react";
import { useState } from "react";
import { IDIOMAS, traducir, type IdiomaPanel } from "./IdiomasPanel";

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
};

export default function CabeceraPanel(p: CabeceraPanelProps) {
  const [idiomasAbiertos, setIdiomasAbiertos] = useState(false);
  const t = (clave: string) => traducir(p.idioma, clave);

  return (
    <header className="fp-cabecera" data-tema={p.oscuro ? "oscuro" : "claro"}>
      <div className="fp-grupo">
        <button
          type="button"
          aria-label={t(p.menuAbierto ? "cerrarMenu" : "abrirMenu")}
          aria-expanded={p.menuAbierto}
          onClick={p.alternarMenu}
        >
          <Menu size={20}/>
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
            <Globe size={17}/>
            <span>{p.idioma}</span>
            <ChevronDown size={12}/>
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
          aria-label={t(p.oscuro ? "modoClaro" : "modoOscuro")}
          title={t(p.oscuro ? "modoClaro" : "modoOscuro")}
          onClick={p.alternarTema}
        >
          {p.oscuro ? <Sun size={19}/> : <Moon size={19}/>}
        </button>

        <button
          type="button"
          aria-label={t("notificaciones")}
          title={t("notificaciones")}
          onClick={p.abrirNotificaciones}
        >
          <Bell size={19}/>
        </button>

        <button
          type="button"
          aria-label={t("perfil")}
          title={t("perfil")}
          onClick={p.abrirPerfil}
        >
          <CircleUserRound size={20}/>
        </button>
      </div>

      <style jsx>{`
        .fp-cabecera {
          position:sticky;
          top:0;
          z-index:40;
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:8px;
          min-height:56px;
          padding:6px 16px;
          box-sizing:border-box;
          background:#1F2937;
          color:#F9FAFB;
          border-bottom:1px solid #374151;
          font-family:Arial,sans-serif;
        }

        .fp-cabecera[data-tema=claro] {
          background:#FFFFFF;
          color:#111827;
          border-color:#E5E7EB;
        }

        .fp-grupo {
          display:flex;
          align-items:center;
          gap:8px;
          min-width:0;
        }

        .fp-marca {
          font-weight:700;
          color:#14B8A6;
          font-size:18px;
          white-space:nowrap;
        }

        button {
          display:flex;
          align-items:center;
          justify-content:center;
          gap:4px;
          min-height:40px;
          min-width:36px;
          padding:4px;
          border:0;
          border-radius:8px;
          background:transparent;
          color:inherit;
          cursor:pointer;
          font:inherit;
          transition:background .18s ease;
        }

        button:hover {
          background:rgba(128,128,128,.18);
        }

        button[aria-pressed=true] {
          background:#2563EB;
          color:#FFFFFF;
        }

        button:focus-visible {
          outline:2px solid #14B8A6;
          outline-offset:2px;
        }

        .fp-idiomas {
          position:relative;
        }

        .fp-opciones {
          position:absolute;
          right:0;
          top:100%;
          min-width:165px;
          padding:6px;
          border:1px solid #64748B;
          border-radius:10px;
          background:#1F2937;
          box-shadow:0 8px 24px #0003;
        }

        [data-tema=claro] .fp-opciones {
          background:#FFFFFF;
        }

        .fp-opciones button {
          width:100%;
          justify-content:flex-start;
          padding:8px;
          font-size:14px;
        }

        @media(max-width:480px) {
          .fp-cabecera {
            padding:4px 6px;
            gap:2px;
          }

          .fp-grupo {
            gap:2px;
          }

          .fp-marca {
            font-size:14px;
          }

          button {
            min-width:32px;
          }

          .fp-controles {
            gap:0;
          }
        }
      `}</style>
    </header>
  );
}
