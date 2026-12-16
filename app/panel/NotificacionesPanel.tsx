
"use client";

import {
  Bell,
  CalendarClock,
  CheckCheck,
  RefreshCw,
  X
} from "lucide-react";

import Link from "next/link";
import { useState } from "react";
import type { IdiomaPanel } from "./IdiomasPanel";

export type AvisoNotificacion = {
  id: string;
  titulo: string;
  fecha: string | null;
  leido: boolean;
};

type Props = {
  idioma: IdiomaPanel;
  avisos: AvisoNotificacion[];
  noLeidos: number;
  cargando: boolean;
  error: boolean;
  cerrar: () => void;
  actualizar: () => void;
  marcarLeido: (id: string) => Promise<boolean>;
};

const TEXTOS = {
  ES: {
    titulo: "Notificaciones",
    agenda: "Agenda comercial",
    pendientes: "Sin leer",
    vacio: "No tienes notificaciones.",
    cargar: "Cargando notificaciones...",
    error: "No fue posible cargar los avisos.",
    actualizar: "Actualizar",
    cerrar: "Cerrar",
    leer: "Marcar como leído",
    leido: "Leído",
    ver: "Ver agenda",
    recordatorio: "Recordatorio de actividad programada.",
    errorLectura: "No fue posible marcar el aviso."
  },
  EN: {
    titulo: "Notifications",
    agenda: "Business calendar",
    pendientes: "Unread",
    vacio: "You have no notifications.",
    cargar: "Loading notifications...",
    error: "Unable to load notifications.",
    actualizar: "Refresh",
    cerrar: "Close",
    leer: "Mark as read",
    leido: "Read",
    ver: "View calendar",
    recordatorio: "Scheduled activity reminder.",
    errorLectura: "Unable to mark notification as read."
  },
  PT: {
    titulo: "Notificações",
    agenda: "Agenda comercial",
    pendientes: "Não lidas",
    vacio: "Você não tem notificações.",
    cargar: "Carregando notificações...",
    error: "Não foi possível carregar os avisos.",
    actualizar: "Atualizar",
    cerrar: "Fechar",
    leer: "Marcar como lida",
    leido: "Lida",
    ver: "Ver agenda",
    recordatorio: "Lembrete de atividade agendada.",
    errorLectura: "Não foi possível marcar o aviso."
  },
  FR: {
    titulo: "Notifications",
    agenda: "Agenda commercial",
    pendientes: "Non lues",
    vacio: "Vous n'avez aucune notification.",
    cargar: "Chargement des notifications...",
    error: "Impossible de charger les notifications.",
    actualizar: "Actualiser",
    cerrar: "Fermer",
    leer: "Marquer comme lue",
    leido: "Lue",
    ver: "Voir l’agenda",
    recordatorio: "Rappel d’activité programmée.",
    errorLectura: "Impossible de marquer la notification."
  },
  IT: {
    titulo: "Notifiche",
    agenda: "Agenda commerciale",
    pendientes: "Non lette",
    vacio: "Non hai notifiche.",
    cargar: "Caricamento notifiche...",
    error: "Impossibile caricare le notifiche.",
    actualizar: "Aggiorna",
    cerrar: "Chiudi",
    leer: "Segna come letta",
    leido: "Letta",
    ver: "Vedi agenda",
    recordatorio: "Promemoria di attività programmata.",
    errorLectura: "Impossibile segnare la notifica."
  }
};

const LOCALES = {
  ES: "es-CO",
  EN: "en-US",
  PT: "pt-BR",
  FR: "fr-FR",
  IT: "it-IT"
};

export default function NotificacionesPanel(p: Props) {
  const t = TEXTOS[p.idioma] ?? TEXTOS.ES;

  const [procesando, setProcesando] =
    useState<string | null>(null);

  const [errorLectura, setErrorLectura] =
    useState(false);

  function fechaLocal(valor: string | null) {
    if (!valor) return "";

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) return "";

    return new Intl.DateTimeFormat(
      LOCALES[p.idioma] ?? LOCALES.ES,
      {
        dateStyle: "medium",
        timeStyle: "short"
      }
    ).format(fecha);
  }

  async function leer(id: string) {
    if (procesando !== null) return;

    setProcesando(id);
    setErrorLectura(false);

    try {
      const correcto = await p.marcarLeido(id);
      if (!correcto) setErrorLectura(true);
    } catch {
      setErrorLectura(true);
    } finally {
      setProcesando(null);
    }
  }

  return (
    <section
      className="fp-notificaciones"
      aria-label={t.titulo}
      aria-busy={p.cargando}
    >
      <div className="fp-not-cabecera">
        <Bell size={22} color="#14B8A6" />
        <strong>{t.titulo}</strong>

        <div className="fp-not-controles">
          <button
            type="button"
            aria-label={t.actualizar}
            title={t.actualizar}
            disabled={p.cargando}
            onClick={p.actualizar}
          >
            <RefreshCw size={18} />
          </button>

          <button
            type="button"
            aria-label={t.cerrar}
            title={t.cerrar}
            onClick={p.cerrar}
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="fp-not-resumen">
        <span>{t.agenda}</span>
        <span aria-live="polite">
          {t.pendientes}: {p.noLeidos}
        </span>
      </div>

      {p.cargando && (
        <p role="status">{t.cargar}</p>
      )}

      {p.error && (
        <p role="alert">{t.error}</p>
      )}

      {errorLectura && (
        <p role="alert">{t.errorLectura}</p>
      )}

      {!p.cargando &&
        !p.error &&
        p.avisos.length === 0 && (
          <div className="fp-not-vacio">
            <Bell size={30} />
            <p>{t.vacio}</p>
          </div>
      )}

      {!p.error && (
        <div className="fp-not-lista">
          {p.avisos.map(aviso => (
            <article
              key={aviso.id}
              className="fp-not-tarjeta"
              data-leido={aviso.leido}
            >
              <div className="fp-not-detalle">
                <div className="fp-not-icono">
                  <CalendarClock size={22} />
                </div>

                <div className="fp-not-texto">
                  <strong>{aviso.titulo}</strong>
                  <p>{t.recordatorio}</p>
                  <small>{fechaLocal(aviso.fecha)}</small>
                </div>

                {!aviso.leido && (
                  <span
                    className="fp-not-punto"
                    aria-label={t.pendientes}
                  />
                )}
              </div>

              <div className="fp-not-acciones">
                <Link
                  href="/panel/clientes/agenda"
                  onClick={p.cerrar}
                >
                  {t.ver}
                </Link>

                {aviso.leido ? (
                  <span className="fp-not-leido">
                    <CheckCheck size={16} />
                    {t.leido}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={procesando !== null}
                    onClick={() => leer(aviso.id)}
                  >
                    <CheckCheck size={16} />
                    {t.leer}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <style jsx>{`
        .fp-notificaciones {
          width: calc(100% - 24px);
          max-width: 520px;
          margin: 12px 12px 12px auto;
          padding: 16px;
          box-sizing: border-box;
          border: 1px solid var(--fp-border);
          border-radius: 14px;
          background: var(--fp-surface);
          color: var(--fp-text);
          box-shadow: 0 8px 24px #0002;
          font-family: Arial, sans-serif;
        }

        .fp-not-cabecera,
        .fp-not-resumen,
        .fp-not-detalle,
        .fp-not-acciones,
        .fp-not-controles {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .fp-not-cabecera {
          padding-bottom: 12px;
          border-bottom: 1px solid var(--fp-border);
        }

        .fp-not-controles {
          margin-left: auto;
          gap: 4px;
        }

        button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-height: 40px;
          min-width: 36px;
          padding: 6px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: inherit;
          font: inherit;
          cursor: pointer;
        }

        button:hover {
          background: var(--fp-surface-alt);
        }

        button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        button:focus-visible,
        .fp-not-acciones :global(a:focus-visible) {
          outline: 2px solid #14B8A6;
          outline-offset: 2px;
        }

        .fp-not-resumen {
          justify-content: space-between;
          padding: 12px 0;
          font-size: 12px;
          color: var(--fp-muted);
        }

        .fp-not-lista {
          display: grid;
          gap: 10px;
          max-height: 420px;
          overflow-y: auto;
        }

        .fp-not-tarjeta {
          padding: 12px;
          border: 1px solid var(--fp-border);
          border-radius: 12px;
          background: var(--fp-surface-alt);
        }

        .fp-not-tarjeta[data-leido=false] {
          border-left: 3px solid #2563EB;
        }

        .fp-not-detalle {
          align-items: flex-start;
        }

        .fp-not-icono {
          flex-shrink: 0;
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          border-radius: 9px;
          background: #2563EB;
          color: white;
        }

        .fp-not-texto {
          flex: 1;
          min-width: 0;
          overflow-wrap: anywhere;
          font-size: 14px;
        }

        .fp-not-texto p {
          margin: 6px 0;
          font-size: 13px;
        }

        small {
          color: var(--fp-muted);
        }

        .fp-not-punto {
          flex-shrink: 0;
          width: 8px;
          height: 8px;
          margin-top: 6px;
          border-radius: 50%;
          background: #2563EB;
        }

        .fp-not-acciones {
          justify-content: space-between;
          flex-wrap: wrap;
          margin-top: 12px;
          padding-top: 6px;
          border-top: 1px solid var(--fp-border);
          font-size: 12px;
        }

        .fp-not-acciones :global(a) {
          color: inherit;
          text-decoration: underline;
          padding: 10px 0;
        }

        .fp-not-leido {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--fp-muted);
        }

        .fp-not-vacio {
          text-align: center;
          padding: 30px 12px;
          color: var(--fp-muted);
        }

        [role=alert] {
          font-size: 13px;
          color: var(--fp-text);
          border-left: 3px solid #DC2626;
          padding-left: 10px;
        }

        @media(max-width:480px) {
          .fp-notificaciones {
            padding: 12px;
          }

          .fp-not-lista {
            max-height: 50dvh;
          }
        }
      `}</style>
    </section>
  );
}
