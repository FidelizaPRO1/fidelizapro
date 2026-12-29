
"use client";

// FidelizaPRO | CLI-29.3.1
// Preferencias personales de comunicacion comercial.

import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  SlidersHorizontal,
  MessageCircle,
  Phone,
  ShieldCheck,
  CheckCircle2,
  RefreshCw
} from "lucide-react";

import type {
  IdiomaCliente
} from "./InterfazCliente";

type Props = {
  business: string;
  customer: string;
  source: "device" | "email";
  idioma: IdiomaCliente;
};

type Preferencia =
  | "ambos"
  | "whatsapp"
  | "llamadas"
  | "ninguno";

type Datos = {
  preferencia_contacto: Preferencia;
  whatsapp: boolean;
  llamadas: boolean;
  registrada: boolean;
};

type Estado = {
  key: string;
  datos: Datos | null;
  fase: "loading" | "ready" | "saving" | "error";
  mensaje: "saved" | "load_error" | "save_error" | null;
};

const textos = {

  ES: [
    "Preferencias de comunicación",
    "Tú decides cómo recibir promociones, novedades y beneficios del negocio.",
    "WhatsApp",
    "Promociones y novedades",
    "Llamadas telefónicas",
    "Información comercial",
    "Puedes cambiar estas preferencias cuando quieras, sin perder tus puntos ni recompensas.",
    "Consultando preferencias…",
    "Guardando…",
    "Preferencias guardadas",
    "No pudimos consultar tus preferencias.",
    "No pudimos confirmar el cambio. Consulta nuevamente antes de intentarlo.",
    "Consultar nuevamente",
    "Los canales sin autorización registrada permanecen desactivados.",
    "Confirmar mis preferencias",
    "Activado",
    "Desactivado"
  ],

  EN: [
    "Communication preferences",
    "You decide how to receive offers, news and business benefits.",
    "WhatsApp",
    "Offers and news",
    "Phone calls",
    "Marketing information",
    "Change your preferences at any time without losing points or rewards.",
    "Loading preferences…",
    "Saving…",
    "Preferences saved",
    "We could not load your preferences.",
    "We could not confirm the change. Check your preferences before trying again.",
    "Check again",
    "Channels without recorded consent remain disabled.",
    "Confirm my preferences",
    "On",
    "Off"
  ],

  PT: [
    "Preferências de comunicação",
    "Você decide como receber promoções, novidades e benefícios do estabelecimento.",
    "WhatsApp",
    "Promoções e novidades",
    "Chamadas telefônicas",
    "Informações comerciais",
    "Altere suas preferências quando quiser sem perder pontos ou recompensas.",
    "Consultando preferências…",
    "Salvando…",
    "Preferências salvas",
    "Não foi possível consultar suas preferências.",
    "Não foi possível confirmar a alteração. Consulte novamente antes de tentar.",
    "Consultar novamente",
    "Os canais sem autorização registrada permanecem desativados.",
    "Confirmar minhas preferências",
    "Ativado",
    "Desativado"
  ],

  FR: [
    "Préférences de communication",
    "Vous choisissez comment recevoir les offres, actualités et avantages du commerce.",
    "WhatsApp",
    "Offres et actualités",
    "Appels téléphoniques",
    "Informations commerciales",
    "Modifiez vos préférences à tout moment sans perdre vos points ni vos récompenses.",
    "Chargement des préférences…",
    "Enregistrement…",
    "Préférences enregistrées",
    "Impossible de consulter vos préférences.",
    "Impossible de confirmer le changement. Consultez vos préférences avant de réessayer.",
    "Consulter à nouveau",
    "Les canaux sans consentement enregistré restent désactivés.",
    "Confirmer mes préférences",
    "Activé",
    "Désactivé"
  ],

  IT: [
    "Preferenze di comunicazione",
    "Decidi come ricevere promozioni, novità e vantaggi dell’attività.",
    "WhatsApp",
    "Promozioni e novità",
    "Chiamate telefoniche",
    "Informazioni commerciali",
    "Modifica le preferenze quando vuoi senza perdere punti o premi.",
    "Caricamento preferenze…",
    "Salvataggio…",
    "Preferenze salvate",
    "Impossibile consultare le preferenze.",
    "Impossibile confermare la modifica. Consulta le preferenze prima di riprovare.",
    "Consulta di nuovo",
    "I canali senza consenso registrato restano disattivati.",
    "Conferma le mie preferenze",
    "Attivato",
    "Disattivato"
  ]

} as const;

function valor(
  whatsapp: boolean,
  llamadas: boolean
): Preferencia {

  return whatsapp && llamadas
    ? "ambos"
    : whatsapp
      ? "whatsapp"
      : llamadas
        ? "llamadas"
        : "ninguno";

}

function objeto(
  v: unknown
): Record<string, unknown> {

  return v &&
    typeof v === "object" &&
    !Array.isArray(v)
      ? v as Record<string, unknown>
      : {};

}

function validar(v: unknown): Datos {

  const d = objeto(v);

  if (
    typeof d.whatsapp !== "boolean" ||
    typeof d.llamadas !== "boolean" ||
    typeof d.registrada !== "boolean" ||
    d.preferencia_contacto !==
      valor(d.whatsapp, d.llamadas)
  ) {
    throw new Error("Preferencias");
  }

  return {
    whatsapp: d.whatsapp,
    llamadas: d.llamadas,
    registrada: d.registrada,
    preferencia_contacto:
      valor(d.whatsapp, d.llamadas)
  };

}

export default function PreferenciasComunicacion({
  business,
  customer,
  source,
  idioma
}: Props) {

  const key = [
    business,
    customer,
    source
  ].join(":");

  const ruta =
    "/api/cliente/dispositivo/" +
    encodeURIComponent(business) +
    "/preferencias?modo=" +
    encodeURIComponent(source);

  const t =
    textos[idioma] ?? textos.ES;

  const [estado, setEstado] =
    useState<Estado | null>(null);

  const [revision, setRevision] =
    useState(0);

  const sesion = useRef<{
    key: string;
    controller: AbortController;
    busy: boolean;
  } | null>(null);

  useEffect(() => {

    const run = {
      key,
      controller: new AbortController(),
      busy: true
    };

    sesion.current = run;

    const vigente = () =>
      sesion.current === run &&
      !run.controller.signal.aborted;

    setEstado({
      key,
      datos: null,
      fase: "loading",
      mensaje: null
    });

    void (async () => {

      try {

        const res = await fetch(ruta, {
          credentials: "same-origin",
          cache: "no-store",
          signal: run.controller.signal
        });

        const raw = objeto(await res.json());

        if (!res.ok || raw.ok !== true) {
          throw new Error("Consulta");
        }

        const datos = validar(raw.preferencias);

        if (vigente()) {

          setEstado({
            key,
            datos,
            fase: "ready",
            mensaje: null
          });

        }

      } catch {

        if (vigente()) {

          setEstado({
            key,
            datos: null,
            fase: "error",
            mensaje: "load_error"
          });

        }

      } finally {

        run.busy = false;

      }

    })();

    return () => {

      run.controller.abort();

      if (sesion.current === run) {
        sesion.current = null;
      }

    };

  }, [key, ruta, revision]);

  const visible =
    estado?.key === key
      ? estado
      : null;

  const datos = visible?.datos ?? null;

  const saving =
    visible?.fase === "saving";

  const usable =
    visible?.fase === "ready" &&
    datos !== null;

  async function guardar(
    whatsapp: boolean,
    llamadas: boolean
  ) {

    const run = sesion.current;

    if (
      !run ||
      run.key !== key ||
      run.busy ||
      !usable ||
      !datos
    ) {
      return;
    }

    const preferencia =
      valor(whatsapp, llamadas);

    const vigente = () =>
      sesion.current === run &&
      !run.controller.signal.aborted;

    run.busy = true;

    setEstado({
      key,
      datos: {
        ...datos,
        whatsapp,
        llamadas,
        preferencia_contacto: preferencia
      },
      fase: "saving",
      mensaje: null
    });

    try {

      const res = await fetch(ruta, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          preferencia_contacto: preferencia
        }),
        signal: run.controller.signal
      });

      const raw = objeto(await res.json());

      if (!res.ok || raw.ok !== true) {
        throw new Error("Guardado");
      }

      const confirmados =
        validar(raw.preferencias);

      if (
        !confirmados.registrada ||
        confirmados.preferencia_contacto !== preferencia
      ) {
        throw new Error("Confirmacion");
      }

      if (vigente()) {

        setEstado({
          key,
          datos: confirmados,
          fase: "ready",
          mensaje: "saved"
        });

      }

    } catch {

      if (vigente()) {

        setEstado({
          key,
          datos: null,
          fase: "error",
          mensaje: "save_error"
        });

      }

    } finally {

      run.busy = false;

    }

  }

  return (

    <section
      className="fp-contacto"
      aria-label={t[0]}
    >

      <h3>
        <SlidersHorizontal
          size={21}
          aria-hidden="true"
        />
        {t[0]}
      </h3>

      <p>{t[1]}</p>

      {!visible || visible.fase === "loading" ? (

        <small role="status">
          {t[7]}
        </small>

      ) : visible.fase === "error" ? (

        <>

          <p role="alert">
            {visible.mensaje === "save_error"
              ? t[11]
              : t[10]
            }
          </p>

          <button
            type="button"
            className="fpc-button"
            onClick={() => {
              if (!sesion.current?.busy) {
                setRevision(n => n + 1);
              }
            }}
          >
            <RefreshCw
              size={17}
              aria-hidden="true"
            />

            {t[12]}

          </button>

        </>

      ) : datos && (

        <>

          <button
            type="button"
            role="switch"
            aria-label={t[2]}
            aria-checked={datos.whatsapp}
            disabled={!usable}
            className="fp-contacto-option"
            onClick={() =>
              void guardar(
                !datos.whatsapp,
                datos.llamadas
              )
            }
          >

            <span className="fp-contacto-icon fp-contacto-wa">
              <MessageCircle
                size={22}
                aria-hidden="true"
              />
            </span>

            <span className="fp-contacto-label">

              <strong>{t[2]}</strong>

              <small>{t[3]}</small>

            </span>

            <span className="fp-contacto-state">

              <span
                className="fp-contacto-switch"
                data-on={datos.whatsapp}
                aria-hidden="true"
              >
                <i/>
              </span>

              <small>
                {datos.whatsapp ? t[15] : t[16]}
              </small>

            </span>

          </button>

          <button
            type="button"
            role="switch"
            aria-label={t[4]}
            aria-checked={datos.llamadas}
            disabled={!usable}
            className="fp-contacto-option"
            onClick={() =>
              void guardar(
                datos.whatsapp,
                !datos.llamadas
              )
            }
          >

            <span className="fp-contacto-icon fp-contacto-call">

              <Phone
                size={22}
                aria-hidden="true"
              />

            </span>

            <span className="fp-contacto-label">

              <strong>{t[4]}</strong>

              <small>{t[5]}</small>

            </span>

            <span className="fp-contacto-state">

              <span
                className="fp-contacto-switch"
                data-on={datos.llamadas}
                aria-hidden="true"
              >
                <i/>
              </span>

              <small>
                {datos.llamadas ? t[15] : t[16]}
              </small>

            </span>

          </button>

          {!datos.registrada && !saving && (

            <>

              <small>{t[13]}</small>

              <button
                type="button"
                className="fpc-button"
                disabled={!usable}
                onClick={() =>
                  void guardar(
                    datos.whatsapp,
                    datos.llamadas
                  )
                }
              >
                {t[14]}
              </button>

            </>

          )}

          {saving ? (

            <small role="status">
              {t[8]}
            </small>

          ) : visible.mensaje === "saved" && (

            <span
              className="fp-contacto-saved"
              role="status"
            >
              <CheckCircle2
                size={17}
                aria-hidden="true"
              />

              {t[9]}

            </span>

          )}

        </>

      )}

      <div className="fp-contacto-info">

        <ShieldCheck
          size={20}
          aria-hidden="true"
        />

        <small>{t[6]}</small>

      </div>

      <style>{CSS}</style>

    </section>

  );

}

const CSS = `

.fc .fp-contacto{
  display:grid;
  gap:12px;
  border:1px solid var(--fc-line);
  border-radius:14px;
  padding:14px;
  min-width:0;
  background:var(--fc-card);
  color:var(--fc-texto);
}

.fc .fp-contacto h3{
  display:flex;
  align-items:center;
  gap:8px;
  font-size:17px;
  line-height:1.35;
  margin:0;
}

.fc .fp-contacto h3 svg{
  flex-shrink:0;
  color:#14b8a6;
}

.fc .fp-contacto p{
  margin:0;
  line-height:1.5;
  font-size:14px;
  overflow-wrap:anywhere;
}

.fc .fp-contacto small{
  font-size:12px;
  line-height:1.45;
  overflow-wrap:anywhere;
}

.fc .fp-contacto .fp-contacto-option{
  display:flex;
  align-items:center;
  gap:10px;
  min-height:62px;
  text-align:left;
  width:100%;
  border:1px solid var(--fc-line);
  border-radius:12px;
  padding:10px;
  background:var(--fc-fondo);
  color:var(--fc-texto);
}

.fc .fp-contacto-icon{
  display:grid;
  place-items:center;
  width:38px;
  height:38px;
  border-radius:10px;
  flex-shrink:0;
}

.fc .fp-contacto-wa{
  background:#14532d;
  color:#bbf7d0;
}

.fc .fp-contacto-call{
  background:#1e3a8a;
  color:#bfdbfe;
}

.fc .fp-contacto-label{
  flex:1;
  min-width:0;
  display:grid;
  gap:4px;
}

.fc .fp-contacto-label strong{
  font-size:14px;
  overflow-wrap:anywhere;
}

.fc .fp-contacto-state{
  display:grid;
  justify-items:center;
  gap:3px;
  flex-shrink:0;
}

.fc .fp-contacto-switch{
  display:flex;
  align-items:center;
  background:#64748b;
  border-radius:99px;
  width:44px;
  height:26px;
  padding:3px;
}

.fc .fp-contacto-switch[data-on=true]{
  background:#0f766e;
  justify-content:flex-end;
}

.fc .fp-contacto-switch i{
  display:block;
  background:#fff;
  border-radius:50%;
  width:20px;
  height:20px;
  flex-shrink:0;
}

.fc .fp-contacto-info{
  display:flex;
  align-items:flex-start;
  gap:8px;
  background:var(--fc-fondo);
  border-radius:10px;
  padding:10px;
}

.fc .fp-contacto-info svg,
.fc .fp-contacto-saved svg{
  flex-shrink:0;
  color:#14b8a6;
}

.fc .fp-contacto-saved{
  display:flex;
  align-items:center;
  gap:6px;
  font-weight:600;
  font-size:13px;
}

@media(max-width:360px){

  .fc .fp-contacto{
    padding:10px;
  }

  .fc .fp-contacto .fp-contacto-option{
    gap:8px;
    padding:8px;
  }

  .fc .fp-contacto-icon{
    width:32px;
    height:32px;
  }

}

`;
