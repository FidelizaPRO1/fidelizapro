
"use client";

// FidelizaPRO | CLI-29.3.2

import { useEffect, useRef, useState } from "react";

import {
  CalendarDays,
  Camera,
  Check,
  LockKeyhole,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  UserRound
} from "lucide-react";

import type { IdiomaCliente } from "./InterfazCliente";
import PreferenciasComunicacion from "./PreferenciasComunicacion";

type Avatar = "initials" | "business" | "personal";

type Props = {
  business: string;
  customer: string | null;
  source: "device" | "email" | null;
  activo: boolean;
};

type Perfil = {
  business_id: string;
  customer_id: string;
  nombre: string;
  telefono: string | null;
  correo: string | null;
  cumpleanos: string | null;
  avatar_mode: Avatar;
  avatar_revision: string | null;
};

type Estado = {
  key: string;
  perfil: Perfil | null;
  loading: boolean;
  saving: boolean;
  error: boolean;
};

const textos = {

  ES: [
    "Mi perfil",
    "Mis datos personales",
    "Nombre completo",
    "Celular",
    "Correo electrónico",
    "Cumpleaños",
    "Sin registrar",
    "Mi avatar",
    "Mis iniciales",
    "Logo del negocio",
    "Los datos personales se protegen. Para corregirlos, solicita ayuda al negocio.",
    "Solicitar ayuda",
    "Consultar nuevamente",
    "Guardando…",
    "Cargando perfil…",
    "No pudimos completar la consulta. Intenta nuevamente.",
    "Avatar guardado",
    "Solicito ayuda para actualizar mis datos personales."
  ],

  EN: [
    "My profile",
    "Personal details",
    "Full name",
    "Mobile phone",
    "Email",
    "Birthday",
    "Not provided",
    "My avatar",
    "My initials",
    "Business logo",
    "Personal details are protected. Contact the business to update them.",
    "Get help",
    "Try again",
    "Saving…",
    "Loading profile…",
    "We could not complete the request. Try again.",
    "Avatar saved",
    "I need help updating my personal details."
  ],

  PT: [
    "Meu perfil",
    "Dados pessoais",
    "Nome completo",
    "Celular",
    "E-mail",
    "Aniversário",
    "Não informado",
    "Meu avatar",
    "Minhas iniciais",
    "Logo da empresa",
    "Os dados pessoais são protegidos. Entre em contato com a empresa para alterá-los.",
    "Pedir ajuda",
    "Tentar novamente",
    "Salvando…",
    "Carregando perfil…",
    "Não foi possível concluir. Tente novamente.",
    "Avatar salvo",
    "Preciso de ajuda para atualizar meus dados pessoais."
  ],

  FR: [
    "Mon profil",
    "Données personnelles",
    "Nom complet",
    "Téléphone",
    "E-mail",
    "Anniversaire",
    "Non renseigné",
    "Mon avatar",
    "Mes initiales",
    "Logo du commerce",
    "Vos données sont protégées. Contactez le commerce pour les modifier.",
    "Demander de l’aide",
    "Réessayer",
    "Enregistrement…",
    "Chargement du profil…",
    "Impossible de terminer. Réessayez.",
    "Avatar enregistré",
    "Je souhaite modifier mes données personnelles."
  ],

  IT: [
    "Il mio profilo",
    "Dati personali",
    "Nome completo",
    "Cellulare",
    "Email",
    "Compleanno",
    "Non indicato",
    "Il mio avatar",
    "Le mie iniziali",
    "Logo dell’attività",
    "I dati personali sono protetti. Contatta l’attività per modificarli.",
    "Chiedi aiuto",
    "Riprova",
    "Salvataggio…",
    "Caricamento profilo…",
    "Impossibile completare la richiesta. Riprova.",
    "Avatar salvato",
    "Vorrei aggiornare i miei dati personali."
  ]

};

const fotos = {

  ES: [
    "Mi fotografía",
    "Subir fotografía",
    "Cambiar fotografía",
    "Eliminar fotografía",
    "¿Eliminar tu fotografía personal?",
    "No se pudo preparar la foto. Selecciona otra imagen."
  ],

  EN: [
    "My photo",
    "Upload photo",
    "Change photo",
    "Delete photo",
    "Delete your personal photo?",
    "Could not prepare the photo. Select another image."
  ],

  PT: [
    "Minha foto",
    "Enviar foto",
    "Alterar foto",
    "Excluir foto",
    "Excluir sua foto pessoal?",
    "Não foi possível preparar a foto. Selecione outra imagem."
  ],

  FR: [
    "Ma photo",
    "Ajouter une photo",
    "Changer la photo",
    "Supprimer la photo",
    "Supprimer votre photo personnelle ?",
    "Impossible de préparer la photo. Choisissez une autre image."
  ],

  IT: [
    "La mia foto",
    "Carica foto",
    "Cambia foto",
    "Elimina foto",
    "Eliminare la foto personale?",
    "Impossibile preparare la foto. Scegli un'altra immagine."
  ]

};

const locales = {
  ES: "es-CO",
  EN: "en-US",
  PT: "pt-BR",
  FR: "fr-FR",
  IT: "it-IT"
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const obj = (v: unknown): Record<string, unknown> =>
  v &&
  typeof v === "object" &&
  !Array.isArray(v)
    ? v as Record<string, unknown>
    : {};

const nullable = (v: unknown): v is string | null =>
  v === null || typeof v === "string";

function validar(
  raw: unknown,
  business: string,
  customer: string
): Perfil {

  const d = obj(raw);

  if (
    d.business_id !== business ||
    d.customer_id !== customer ||
    typeof d.nombre !== "string" ||
    !nullable(d.telefono) ||
    !nullable(d.correo) ||
    !nullable(d.cumpleanos) ||
    (
      d.cumpleanos !== null &&
      !/^\d{4}-\d{2}-\d{2}$/.test(d.cumpleanos)
    ) ||
    (
      d.avatar_mode !== "initials" &&
      d.avatar_mode !== "business" &&
      d.avatar_mode !== "personal"
    ) ||
    (
      d.avatar_revision !== null &&
      (
        typeof d.avatar_revision !== "string" ||
        !UUID.test(d.avatar_revision)
      )
    ) ||
    (
      d.avatar_mode === "personal" &&
      d.avatar_revision === null
    )
  ) {
    throw new Error("Perfil");
  }

  return {
    business_id: business,
    customer_id: customer,
    nombre: d.nombre,
    telefono: d.telefono,
    correo: d.correo,
    cumpleanos: d.cumpleanos,
    avatar_mode: d.avatar_mode,
    avatar_revision: d.avatar_revision
  };

}

function ruta(
  business: string,
  source: string
) {

  return (
    "/api/cliente/dispositivo/" +
    encodeURIComponent(business) +
    "/perfil?modo=" +
    encodeURIComponent(source)
  );

}

function rutaFoto(
  business: string,
  source: string,
  revision?: string
) {

  const base =
    "/api/cliente/dispositivo/" +
    encodeURIComponent(business) +
    "/foto?modo=" +
    encodeURIComponent(source);

  return revision
    ? base + "&rev=" + encodeURIComponent(revision)
    : base;

}

async function comprimir(
  file: File
): Promise<Blob> {

  const mime = file.type.toLowerCase();

  if (
    file.size === 0 ||
    file.size > 15 * 1024 * 1024 ||
    (
      mime &&
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/heic",
        "image/heif"
      ].includes(mime)
    )
  ) {
    throw new Error("Imagen");
  }

  const url = URL.createObjectURL(file);

  try {

    const img = new Image();

    await new Promise<void>((resolve, reject) => {

      img.onload = () => resolve();

      img.onerror = () =>
        reject(new Error("Imagen"));

      img.src = url;

    });

    const lado = Math.min(
      img.naturalWidth,
      img.naturalHeight
    );

    if (
      lado < 1 ||
      img.naturalWidth * img.naturalHeight > 50000000
    ) {
      throw new Error("Imagen");
    }

    const canvas =
      document.createElement("canvas");

    canvas.width =
      canvas.height =
        Math.min(512, lado);

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Imagen");
    }

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    ctx.drawImage(
      img,
      (img.naturalWidth - lado) / 2,
      (img.naturalHeight - lado) / 2,
      lado,
      lado,
      0,
      0,
      canvas.width,
      canvas.height
    );

    for (const quality of [
      .86,
      .72,
      .56,
      .40,
      .25
    ]) {

      const blob = await new Promise<Blob | null>(
        resolve =>
          canvas.toBlob(
            resolve,
            "image/jpeg",
            quality
          )
      );

      if (
        blob &&
        blob.type === "image/jpeg" &&
        blob.size > 0 &&
        blob.size <= 153600
      ) {
        return blob;
      }

    }

    throw new Error("Imagen");

  } finally {

    URL.revokeObjectURL(url);

  }

}

export function usePerfilPersonal({
  business,
  customer,
  source,
  activo
}: Props) {

  const key =
    activo &&
    UUID.test(business) &&
    customer &&
    UUID.test(customer) &&
    source
      ? [source, business, customer].join(":")
      : "";

  const [estado, setEstado] =
    useState<Estado | null>(null);

  const [tick, setTick] = useState(0);

  const [guardado, setGuardado] =
    useState<string | null>(null);

  const [fotoError, setFotoError] =
    useState<string | null>(null);

  const sesion = useRef<{
    key: string;
    controller: AbortController;
    busy: boolean;
  } | null>(null);

  useEffect(() => {

    if (!key || !customer || !source) {

      setEstado(null);
      setGuardado(null);

      return;

    }

    const run = {
      key,
      controller: new AbortController(),
      busy: true
    };

    sesion.current = run;

    setEstado({
      key,
      perfil: null,
      loading: true,
      saving: false,
      error: false
    });

    setGuardado(null);
    setFotoError(null);

    void (async () => {

      try {

        const res = await fetch(
          ruta(business, source),
          {
            cache: "no-store",
            credentials: "same-origin",
            signal: run.controller.signal
          }
        );

        const data = obj(await res.json());

        if (!res.ok || data.ok !== true) {
          throw new Error("Perfil");
        }

        const perfil = validar(
          data.perfil,
          business,
          customer
        );

        if (
          sesion.current === run &&
          !run.controller.signal.aborted
        ) {

          setEstado({
            key,
            perfil,
            loading: false,
            saving: false,
            error: false
          });

        }

      } catch {

        if (
          sesion.current === run &&
          !run.controller.signal.aborted
        ) {

          setEstado({
            key,
            perfil: null,
            loading: false,
            saving: false,
            error: true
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

  }, [key, business, customer, source, tick]);

  const visible =
    estado?.key === key && key
      ? estado
      : null;

  async function cambiarAvatar(avatar: Avatar) {

    const run = sesion.current;

    if (
      !run ||
      run.key !== key ||
      run.busy ||
      !customer ||
      !source ||
      !visible?.perfil ||
      visible.perfil.avatar_mode === avatar
    ) {
      return;
    }

    run.busy = true;

    const previo = visible.perfil;

    setGuardado(null);
    setFotoError(null);

    setEstado({
      key,
      perfil: previo,
      loading: false,
      saving: true,
      error: false
    });

    try {

      const res = await fetch(
        ruta(business, source),
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            avatar_mode: avatar
          }),
          signal: run.controller.signal
        }
      );

      const data = obj(await res.json());

      if (!res.ok || data.ok !== true) {
        throw new Error("Perfil");
      }

      const perfil = validar(
        data.perfil,
        business,
        customer
      );

      if (perfil.avatar_mode !== avatar) {
        throw new Error("Avatar");
      }

      if (
        sesion.current === run &&
        !run.controller.signal.aborted
      ) {

        setEstado({
          key,
          perfil,
          loading: false,
          saving: false,
          error: false
        });

        setGuardado(key);

      }

    } catch {

      if (
        sesion.current === run &&
        !run.controller.signal.aborted
      ) {

        setEstado({
          key,
          perfil: null,
          loading: false,
          saving: false,
          error: true
        });

      }

    } finally {

      run.busy = false;

    }

  }

  async function editarFoto(file: File | null) {

    const run = sesion.current;

    if (
      !run ||
      run.key !== key ||
      run.busy ||
      !customer ||
      !source ||
      !visible?.perfil
    ) {
      return;
    }

    const previo = visible.perfil;

    if (!file && !previo.avatar_revision) {
      return;
    }

    run.busy = true;

    const vigente = () =>
      sesion.current === run &&
      !run.controller.signal.aborted;

    setGuardado(null);
    setFotoError(null);

    setEstado({
      key,
      perfil: previo,
      loading: false,
      saving: true,
      error: false
    });

    let blob: Blob | null = null;

    try {

      if (file) {
        blob = await comprimir(file);
      }

    } catch {

      if (vigente()) {

        setFotoError(key);

        setEstado({
          key,
          perfil: previo,
          loading: false,
          saving: false,
          error: false
        });

      }

      run.busy = false;

      return;

    }

    try {

      if (!vigente()) return;

      const res = await fetch(
        rutaFoto(business, source),
        {
          method: file ? "POST" : "DELETE",
          credentials: "same-origin",
          cache: "no-store",
          ...(blob
            ? {
                headers: {
                  "Content-Type": "image/jpeg"
                },
                body: blob
              }
            : {}
          ),
          signal: run.controller.signal
        }
      );

      const data = obj(await res.json());

      if (!res.ok || data.ok !== true) {
        throw new Error("Foto");
      }

      if (
        file &&
        (
          data.avatar_mode !== "personal" ||
          typeof data.avatar_revision !== "string" ||
          !UUID.test(data.avatar_revision)
        )
      ) {
        throw new Error("Foto");
      }

      if (
        !file &&
        (
          data.avatar_revision !== null ||
          !["initials", "business"].includes(
            String(data.avatar_mode)
          )
        )
      ) {
        throw new Error("Foto");
      }

      const lectura = await fetch(
        ruta(business, source),
        {
          cache: "no-store",
          credentials: "same-origin",
          signal: run.controller.signal
        }
      );

      const raw = obj(await lectura.json());

      if (!lectura.ok || raw.ok !== true) {
        throw new Error("Perfil");
      }

      const perfil = validar(
        raw.perfil,
        business,
        customer
      );

      if (
        perfil.avatar_revision !== data.avatar_revision
      ) {
        throw new Error("Foto");
      }

      if (vigente()) {

        setEstado({
          key,
          perfil,
          loading: false,
          saving: false,
          error: false
        });

        setGuardado(key);

      }

    } catch {

      if (vigente()) {

        setEstado({
          key,
          perfil: null,
          loading: false,
          saving: false,
          error: true
        });

      }

    } finally {

      run.busy = false;

    }

  }

  const rev =
    visible?.perfil?.avatar_revision;

  const fotoUrl =
    key && source && rev
      ? rutaFoto(business, source, rev)
      : null;

  return {

    comunicacion:
      key &&
      source &&
      customer &&
      visible?.perfil
        ? {
            business,
            customer,
            source
          }
        : null,

    fotoUrl,
    editarFoto,

    fotoError:
      !!key && fotoError === key,

    perfil:
      visible?.perfil ?? null,

    loading:
      !!key && (!visible || visible.loading),

    saving:
      visible?.saving ?? false,

    error:
      visible?.error ?? false,

    guardado:
      !!key && guardado === key,

    recargar: () => {

      if (!sesion.current?.busy) {
        setTick(n => n + 1);
      }

    },

    cambiarAvatar

  };

}

export type LecturaPerfil =
  ReturnType<typeof usePerfilPersonal>;

function logoSeguro(v?: string | null) {

  if (!v) return null;

  if (/^\/(?!\/)[^\\\s]+$/.test(v)) {
    return v;
  }

  try {

    const u = new URL(v);

    return u.protocol === "https:" &&
      !u.username &&
      !u.password
        ? u.href
        : null;

  } catch {

    return null;

  }

}

function iniciales(nombre: string) {

  return nombre.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(v => Array.from(v)[0] ?? "")
    .join("")
    .toLocaleUpperCase();

}

function fecha(
  v: string | null,
  idioma: IdiomaCliente
) {

  if (!v) return null;

  const d = new Date(v + "T00:00:00Z");

  if (!Number.isFinite(d.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(
    locales[idioma],
    {
      dateStyle: "long",
      timeZone: "UTC"
    }
  ).format(d);

}

export default function PerfilPersonal({

  lectura,
  idioma,
  logo,
  nombre,
  phone

}: {

  lectura: LecturaPerfil;
  idioma: IdiomaCliente;
  logo?: string | null;
  nombre: string;
  phone?: string | null;

}) {

  const t = textos[idioma] ?? textos.ES;
  const f = fotos[idioma] ?? fotos.ES;

  const fileRef =
    useRef<HTMLInputElement>(null);

  const p = lectura.perfil;

  const src = logoSeguro(logo);

  const [fallo, setFallo] =
    useState<string | null>(null);

  const img =
    src && fallo !== src
      ? src
      : null;

  const initials =
    iniciales(p?.nombre || nombre);

  const foto =
    lectura.fotoUrl &&
    fallo !== lectura.fotoUrl
      ? lectura.fotoUrl
      : null;

  const opciones: Avatar[] = [
    "initials",
    ...(img ? ["business" as const] : []),
    ...(foto ? ["personal" as const] : [])
  ];

  const avatar =
    p?.avatar_mode === "personal"
      ? foto
      : p?.avatar_mode === "business"
        ? img
        : null;

  return (

    <section
      className="fpc-box"
      aria-label={t[0]}
    >

      <div className="fpc-row">

        <UserRound size={23}/>

        <h2 style={{flex: 1}}>
          {t[0]}
        </h2>

        <button
          type="button"
          className="fpc-button fpc-refresh"
          aria-label={t[12]}
          onClick={lectura.recargar}
          disabled={lectura.loading || lectura.saving}
        >
          <RefreshCw size={17}/>
        </button>

      </div>

      {lectura.loading ? (

        <p role="status">
          {t[14]}
        </p>

      ) : lectura.error ? (

        <p role="alert">
          {t[15]}
        </p>

      ) : p && (

        <>

          <div className="fp-profile-summary">

            <span className="fp-profile-avatar">

              {avatar ? (

                <img
                  src={avatar}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setFallo(avatar)}
                />

              ) : (
                initials || <UserRound size={30}/>
              )}

            </span>

            <strong>
              {p.nombre || nombre}
            </strong>

          </div>

          <h3>{t[1]}</h3>

          <dl className="fp-profile-data">

            {[
              [UserRound, t[2], p.nombre],
              [Phone, t[3], p.telefono],
              [Mail, t[4], p.correo],
              [
                CalendarDays,
                t[5],
                fecha(p.cumpleanos, idioma)
              ]
            ].map(([Icon, label, value], i) => {

              const I = Icon as typeof UserRound;

              return (

                <div key={i}>

                  <dt>

                    <I size={18}/>

                    {label as string}

                  </dt>

                  <dd>

                    {(value as string | null) || t[6]}

                  </dd>

                </div>

              );

            })}

          </dl>

          {/* Preferencias comerciales del consumidor */}

          {lectura.comunicacion && (

            <PreferenciasComunicacion

              key={
                lectura.comunicacion.source +
                ":" +
                lectura.comunicacion.business +
                ":" +
                lectura.comunicacion.customer
              }

              {...lectura.comunicacion}

              idioma={idioma}

            />

          )}

          <div className="fpc-row">

            <Camera size={20}/>

            <h3>{t[7]}</h3>

          </div>

          <div className="fp-profile-options">

            {opciones.map(m => (

              <button
                key={m}
                type="button"
                className="fpc-button fp-profile-option"
                aria-pressed={p.avatar_mode === m}
                disabled={lectura.saving}
                onClick={() =>
                  void lectura.cambiarAvatar(m)
                }
              >

                <span className="fp-profile-mini">

                  {m === "personal" && foto ? (

                    <img
                      src={foto}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setFallo(foto)}
                    />

                  ) : m === "business" && img ? (

                    <img
                      src={img}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setFallo(img)}
                    />

                  ) : (

                    initials ||
                    <UserRound size={22}/>

                  )}

                </span>

                <span>

                  {m === "initials"
                    ? t[8]
                    : m === "business"
                      ? t[9]
                      : f[0]
                  }

                </span>

                {p.avatar_mode === m && (
                  <Check size={18}/>
                )}

              </button>

            ))}

          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            hidden
            disabled={lectura.saving}
            onChange={e => {

              const file =
                e.currentTarget.files?.[0];

              e.currentTarget.value = "";

              if (file) {
                void lectura.editarFoto(file);
              }

            }}
          />

          <button
            type="button"
            className="fpc-button"
            disabled={lectura.saving}
            onClick={() => fileRef.current?.click()}
          >

            <Camera size={18}/>

            {p.avatar_revision ? f[2] : f[1]}

          </button>

          {p.avatar_revision && (

            <button
              type="button"
              className="fpc-button"
              disabled={lectura.saving}
              onClick={() => {

                if (window.confirm(f[4])) {

                  void lectura.editarFoto(null);

                }

              }}
            >

              {f[3]}

            </button>

          )}

          {lectura.fotoError && (

            <p role="alert">

              {f[5]}

            </p>

          )}

          {lectura.saving && (

            <small role="status">

              {t[13]}

            </small>

          )}

          {lectura.guardado && (

            <small role="status">

              {t[16]}

            </small>

          )}

          <div className="fp-profile-protect">

            <LockKeyhole size={19}/>

            <small>{t[10]}</small>

          </div>

          {phone && /^\d{7,15}$/.test(phone) && (

            <a
              className="fpc-button"
              href={
                "https://wa.me/" +
                phone +
                "?text=" +
                encodeURIComponent(t[17])
              }
              target="_blank"
              rel="noopener noreferrer"
            >

              <MessageCircle size={18}/>

              {t[11]}

            </a>

          )}

        </>

      )}

      <style>{CSS}</style>

    </section>

  );

}

const CSS = `

.fp-profile-summary{
  display:flex;
  align-items:center;
  gap:14px;
  padding:8px 0;
  overflow-wrap:anywhere;
}

.fp-profile-avatar,
.fp-profile-mini{
  display:grid;
  place-items:center;
  flex-shrink:0;
  border-radius:50%;
  overflow:hidden;
  background:var(--fc-fondo);
  border:2px solid var(--fc-acento);
  font-weight:700;
  color:var(--fc-texto);
}

.fp-profile-avatar{
  width:76px;
  height:76px;
  font-size:26px;
}

.fp-profile-mini{
  width:40px;
  height:40px;
  font-size:14px;
}

.fp-profile-avatar img,
.fp-profile-mini img{
  width:100%;
  height:100%;
  object-fit:cover;
}

.fp-profile-data{
  margin:0;
  display:grid;
  gap:0;
}

.fp-profile-data>div{
  border-bottom:1px solid var(--fc-line);
  padding:12px 0;
  min-width:0;
}

.fp-profile-data dt{
  display:flex;
  align-items:center;
  gap:8px;
  opacity:.8;
  font-size:13px;
}

.fp-profile-data dd{
  margin:5px 0 0 26px;
  font-weight:600;
  overflow-wrap:anywhere;
}

.fp-profile-options{
  display:grid;
  gap:8px;
}

.fp-profile-option{
  justify-content:flex-start!important;
  text-align:left;
  min-height:58px;
}

.fp-profile-option span:nth-child(2){
  flex:1;
}

.fp-profile-option[aria-pressed=true]{
  border-color:var(--fc-acento)!important;
}

.fp-profile-protect{
  display:flex;
  align-items:flex-start;
  gap:9px;
  padding:10px 0;
}

.fp-profile-protect svg{
  flex-shrink:0;
}

`;
