"use client";

import {
  Bell,
  CalendarClock,
  Megaphone,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  CheckCheck,
  RefreshCw,
  X
} from "lucide-react";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { IdiomaPanel } from "./IdiomasPanel";

export type AvisoNotificacion = {
  id: string;
  titulo: string;
  fecha: string | null;
  leido: boolean;
  origen?: "agenda" | "oficial";
  mensaje?: string;
  tipo?: "information" | "news" | "important" | "maintenance";
  enlace?: string | null;
  fechaFin?: string;
  idiomaAlternativo?: boolean;
};

type Props = {
  idioma: IdiomaPanel;
  permisosPush?: ReactNode;
  avisos: AvisoNotificacion[];
  noLeidos: number;
  cargando: boolean;
  error: boolean;
  totalOficial?: number;
  offsetOficial?: number;
  cambiarPaginaOficial?: (offset: number) => void;
  sonidoActivo?: boolean;
  sonidoListo?: boolean;
  sonidoDisponible?: boolean;
  alternarSonido?: () => void;
  cerrar: () => void;
  actualizar: () => void;
  marcarLeido: (id: string) => Promise<boolean>;
};

const TEXTOS = {
  ES: {
    sonidoActivar: "Activar sonido",
    sonidoSilenciar: "Silenciar sonido",
    sonidoHabilitado: "Sonido activado",
    sonidoSilenciado: "Sonido silenciado",
    sonidoBloqueado: "Toca el altavoz para habilitar el sonido en esta sesión.",
    sonidoNoDisponible: "Sonido no disponible en este navegador.",
    oficial: "Aviso oficial · FidelizaPRO",
    resumen: "Agenda y avisos oficiales",
    enlace: "Ver más",
    alternativa: "Disponible en español",
    parcial: "Solo se muestran las notificaciones confirmadas. Actualiza para recuperar las demás.",
    paginacion: "Avisos oficiales",
    anterior: "Anterior",
    siguiente: "Siguiente",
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
    sonidoActivar: "Enable sound",
    sonidoSilenciar: "Mute sound",
    sonidoHabilitado: "Sound enabled",
    sonidoSilenciado: "Sound muted",
    sonidoBloqueado: "Tap the speaker to enable sound in this session.",
    sonidoNoDisponible: "Sound is unavailable in this browser.",
    oficial: "Official notice · FidelizaPRO",
    resumen: "Calendar and official notices",
    enlace: "Learn more",
    alternativa: "Available in Spanish",
    parcial: "Only confirmed notifications are shown. Refresh to recover the others.",
    paginacion: "Official notices",
    anterior: "Previous",
    siguiente: "Next",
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
    sonidoActivar: "Ativar som",
    sonidoSilenciar: "Silenciar som",
    sonidoHabilitado: "Som ativado",
    sonidoSilenciado: "Som silenciado",
    sonidoBloqueado: "Toque no alto-falante para ativar o som nesta sessão.",
    sonidoNoDisponible: "Som indisponível neste navegador.",
    oficial: "Aviso oficial · FidelizaPRO",
    resumen: "Agenda e avisos oficiais",
    enlace: "Saiba mais",
    alternativa: "Disponível em espanhol",
    parcial: "Apenas notificações confirmadas são exibidas. Atualize para recuperar as demais.",
    paginacion: "Avisos oficiais",
    anterior: "Anterior",
    siguiente: "Próximo",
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
    sonidoActivar: "Activer le son",
    sonidoSilenciar: "Couper le son",
    sonidoHabilitado: "Son activé",
    sonidoSilenciado: "Son coupé",
    sonidoBloqueado: "Touchez le haut-parleur pour activer le son dans cette session.",
    sonidoNoDisponible: "Son indisponible dans ce navigateur.",
    oficial: "Avis officiel · FidelizaPRO",
    resumen: "Agenda et avis officiels",
    enlace: "En savoir plus",
    alternativa: "Disponible en espagnol",
    parcial: "Seules les notifications confirmées sont affichées. Actualisez pour récupérer les autres.",
    paginacion: "Avis officiels",
    anterior: "Précédent",
    siguiente: "Suivant",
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
    sonidoActivar: "Attiva suono",
    sonidoSilenciar: "Silenzia suono",
    sonidoHabilitado: "Suono attivo",
    sonidoSilenciado: "Suono disattivato",
    sonidoBloqueado: "Tocca l’altoparlante per attivare il suono in questa sessione.",
    sonidoNoDisponible: "Suono non disponibile in questo browser.",
    oficial: "Avviso ufficiale · FidelizaPRO",
    resumen: "Agenda e avvisi ufficiali",
    enlace: "Scopri di più",
    alternativa: "Disponibile in spagnolo",
    parcial: "Sono mostrate solo le notifiche confermate. Aggiorna per recuperare le altre.",
    paginacion: "Avvisi ufficiali",
    anterior: "Precedente",
    siguiente: "Successivo",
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
  const pushFallback = ({
    ES: ["Notificaciones Web Push", "La sesión del negocio todavía no está confirmada. Actualiza el panel para consultar los permisos."],
    EN: ["Web Push notifications", "The business session is not yet confirmed. Refresh the panel to check permissions."],
    PT: ["Notificações Web Push", "A sessão do negócio ainda não foi confirmada. Atualize o painel para consultar as permissões."],
    FR: ["Notifications Web Push", "La session de l’établissement n’est pas encore confirmée. Actualisez le tableau de bord pour consulter les autorisations."],
    IT: ["Notifiche Web Push", "La sessione dell’attività non è ancora confermata. Aggiorna il pannello per verificare i permessi."],
  } satisfies Record<IdiomaPanel, [string,string]>)[p.idioma] ?? ["Notificaciones Web Push", "Actualiza el panel para consultar los permisos."];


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
          {p.alternarSonido&&<button type="button" data-fp-control-sonido="true"
            className="fp-not-sonido"
            data-activo={p.sonidoActivo&&p.sonidoListo?"true":"false"}
            disabled={p.sonidoDisponible===false}
            aria-label={p.sonidoActivo&&p.sonidoListo?t.sonidoSilenciar:t.sonidoActivar}
            title={p.sonidoActivo&&p.sonidoListo?t.sonidoSilenciar:t.sonidoActivar}
            onClick={p.alternarSonido}>
            {p.sonidoActivo&&p.sonidoListo?<Volume2 size={18} color="#14B8A6"/>:<VolumeX size={18}/>}
          </button>}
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
        <span>{t.resumen}</span>
        <span aria-live="polite">
          {t.pendientes}: {p.noLeidos}
        </span>
      </div>

      {p.alternarSonido&&(
        <p className="fp-sonido-estado" aria-live="polite"
          data-activo={p.sonidoActivo&&p.sonidoListo?"true":"false"}>
          {p.sonidoDisponible===false?t.sonidoNoDisponible:
            !p.sonidoActivo?t.sonidoSilenciado:
            p.sonidoListo?t.sonidoHabilitado:t.sonidoBloqueado}
        </p>
      )}
      {p.permisosPush ?? (
        <section className="fp-not-push-pending" aria-label={pushFallback[0]} role="status">
          <strong><Bell size={17} aria-hidden="true"/> {pushFallback[0]}</strong>
          <p>{pushFallback[1]}</p>
        </section>
      )}

      {p.cargando && (
        <p role="status">{t.cargar}</p>
      )}

      {p.error && (
        <p role="alert">{p.avisos.length ? t.parcial : t.error}</p>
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

      {p.avisos.length > 0 && (
        <div className="fp-not-lista">
          {p.avisos.map(aviso => (
            <article
              key={aviso.id}
              className="fp-not-tarjeta"
              data-leido={aviso.leido}
            >
              <div className="fp-not-detalle">
                <div className="fp-not-icono" data-tipo={aviso.origen==="oficial"?aviso.tipo:"agenda"}>
                  {aviso.origen==="oficial"?<Megaphone size={22}/>:<CalendarClock size={22}/>}
                </div>

                <div className="fp-not-texto">
                  <small className="fp-not-origen">{aviso.origen==="oficial"?t.oficial:t.agenda}</small>
                  <strong>{aviso.titulo}</strong>
                  <p>{aviso.origen==="oficial"?aviso.mensaje:t.recordatorio}</p>
                  {aviso.idiomaAlternativo&&<small className="fp-not-origen">{t.alternativa}</small>}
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
                {aviso.origen==="oficial"?
                  (aviso.enlace?<a href={aviso.enlace} target="_blank" rel="noopener noreferrer">{t.enlace} <ExternalLink size={13}/></a>:<span/>):
                  <Link href="/panel/clientes/agenda" onClick={p.cerrar}>{t.ver}</Link>}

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

      {(p.totalOficial??0)>50&&p.cambiarPaginaOficial&&(
        <div className="fp-not-paginacion">
          <span>{t.paginacion}: {(p.offsetOficial??0)+1}–{Math.min((p.offsetOficial??0)+50,p.totalOficial??0)} / {p.totalOficial}</span>
          <div>
            <button type="button" title={t.anterior} aria-label={t.anterior}
              disabled={p.cargando||procesando!==null||(p.offsetOficial??0)===0}
              onClick={()=>p.cambiarPaginaOficial?.(Math.max(0,(p.offsetOficial??0)-50))}><ChevronLeft size={18}/></button>
            <button type="button" title={t.siguiente} aria-label={t.siguiente}
              disabled={p.cargando||procesando!==null||(p.offsetOficial??0)+50>=(p.totalOficial??0)}
              onClick={()=>p.cambiarPaginaOficial?.((p.offsetOficial??0)+50)}><ChevronRight size={18}/></button>
          </div>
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
        .fp-not-acciones {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .fp-not-cabecera {
          flex-wrap: wrap;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--fp-border);
          color: var(--fp-text);
        }

        .fp-not-cabecera strong {
          flex: 1;
          min-width: 0;
          overflow-wrap: anywhere;
          font-size: 16px;
          line-height: 1.35;
        }

        .fp-not-controles {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          margin-left: auto;
          gap: 4px;
        }

        .fp-not-push-pending {
          display:grid; gap:7px; padding:12px; border:1px solid var(--linea, #344155);
          border-radius:12px; color:var(--texto, inherit); overflow-wrap:anywhere;
        }
        .fp-not-push-pending strong {display:flex;align-items:center;gap:7px;font-size:14px;}
        .fp-not-push-pending strong svg {color:#14b8a6;flex-shrink:0;}
        .fp-not-push-pending p {margin:0;font-size:12px;line-height:1.5;}
        .fp-sonido-estado {
          font-size: 12px;
          color: var(--fp-muted);
          margin: 0 0 10px;
          line-height: 1.4;
        }

        button.fp-not-sonido {
          border: 1px solid var(--fp-border);
        }

        button.fp-not-sonido[data-activo=true] {
          color: #14B8A6;
          border-color: #14B8A6;
          background: #14B8A615;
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
          flex-wrap: wrap;
          gap: 6px 12px;
          padding: 12px 0;
          font-size: 12px;
          color: var(--fp-muted);
        }

        .fp-not-resumen span:last-child {
          margin-left: auto;
          white-space: nowrap;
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

        .fp-not-icono[data-tipo=news]{background:#0F766E}
        .fp-not-icono[data-tipo=important]{background:#92400E}
        .fp-not-icono[data-tipo=maintenance]{background:#B91C1C}
        .fp-not-origen{display:block;font-size:11px;font-weight:700;margin-bottom:4px}
        .fp-not-paginacion{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;font-size:12px;color:var(--fp-muted);padding-top:10px}
        .fp-not-paginacion>div{display:flex;gap:4px}
        .fp-not-texto p {
          white-space:pre-wrap;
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
