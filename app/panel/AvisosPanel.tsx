"use client";

// FidelizaPRO | FP-24.2.3.10.1.4.2
// Recepcion de avisos oficiales exclusivamente por las RPC protegidas.
// No consulta tablas privadas ni modifica membresias, pagos o la campanita.
import { useCallback, useEffect, useRef, useState } from "react";
import { Info, Megaphone, Wrench, AlertTriangle, X, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useIdiomaPanel } from "./EstructuraPanel";
import { traducir } from "./IdiomasPanel";

export type AvisoPanel = {
  id: string;
  mensaje: string;
  tipo: "informacion" | "novedad" | "mantenimiento" | "problema";
  duracion: 5 | 10 | null;
};

const IDIOMAS = ["es", "en", "pt", "fr", "it"] as const;
type Idioma = typeof IDIOMAS[number];
type Tipo = "information" | "news" | "important" | "maintenance";
type Oficial = {
  id: string;
  revision: number;
  kind: Tipo;
  title: string;
  message: string;
  language_used: Idioma;
  fallback_to_es: boolean;
  starts_at: string;
  ends_at: string;
  banner_seconds: 5 | 10 | null;
  link_url: string | null;
};
type Lectura = {
  actor: string;
  negocio: string | null;
  asOf: number;
  avisos: Oficial[];
};
type Vista = {
  actor: string;
  negocio: string;
  avisos: Oficial[];
  venceConsulta: number;
  horaServidor: number;
  instante: number;
  idioma: Idioma;
};
type Pendientes = { actor: string; negocio: string; ids: Set<string> };
type Cerrar = (actor: string, negocio: string, id: string) => void;
const INTERVALO = 30_000;
const MAX_VIGENCIA_CONSULTA = 45_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tipos = ["information", "news", "important", "maintenance"] as const;

const estilos = {
  information: { fondo: "#1D4ED8", Icono: Info },
  news: { fondo: "#0F766E", Icono: Megaphone },
  important: { fondo: "#92400E", Icono: AlertTriangle },
  maintenance: { fondo: "#B91C1C", Icono: Wrench },
};

const textos = {
  es: { enlace: "Ver más", alternativa: "Disponible en español" },
  en: { enlace: "Learn more", alternativa: "Available in Spanish" },
  pt: { enlace: "Saiba mais", alternativa: "Disponível em espanhol" },
  fr: { enlace: "En savoir plus", alternativa: "Disponible en espagnol" },
  it: { enlace: "Scopri di più", alternativa: "Disponibile in spagnolo" },
};

const obj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const uuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
const fecha = (v: unknown): v is string =>
  typeof v === "string" && Number.isFinite(Date.parse(v));

function enlaceSeguro(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 2048 ||
      !/^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(:[0-9]{1,5})?([/?#][^\s<>"]*)?$/.test(v) ||
      v.includes("\\")) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : null;
  } catch { return null; }
}

function interpretar(raw: unknown, actor: string, lang: Idioma): Lectura | null {
  if (!obj(raw) || raw.ok !== true ||
      raw.scope !== "official_notices_business_only" ||
      raw.actor_id !== actor || raw.requested_language !== lang ||
      !fecha(raw.as_of) || !Array.isArray(raw.notices) ||
      raw.notices.length > 50) return null;

  const asOf = Date.parse(raw.as_of);
  if (raw.eligible === false && raw.business_id === null && raw.notices.length === 0) {
    return { actor, negocio: null, asOf, avisos: [] };
  }
  if (raw.eligible !== true || !uuid(raw.business_id)) return null;
  const avisos: Oficial[] = [];
  const ids = new Set<string>();

  for (const n of raw.notices) {
    if (!obj(n) || !uuid(n.id) || ids.has(n.id) ||
        typeof n.revision !== "number" || !Number.isInteger(n.revision) || n.revision < 1 ||
        !tipos.includes(n.kind as Tipo) ||
        typeof n.title !== "string" || !n.title.trim() || n.title.length > 160 ||
        typeof n.message !== "string" || !n.message.trim() || n.message.length > 1000 ||
        !fecha(n.starts_at) || !fecha(n.ends_at) ||
        Date.parse(n.starts_at) > asOf || Date.parse(n.ends_at) <= asOf ||
        (n.language_used !== lang && n.language_used !== "es") ||
        n.fallback_to_es !== (n.language_used !== lang) ||
        (n.banner_seconds !== null && n.banner_seconds !== 5 && n.banner_seconds !== 10) ||
        ((n.kind === "important" || n.kind === "maintenance") && n.banner_seconds !== null)) {
      return null;
    }
    ids.add(n.id);
    avisos.push({
      id: n.id, revision: n.revision, kind: n.kind as Tipo,
      title: n.title, message: n.message, starts_at: n.starts_at, ends_at: n.ends_at,
      language_used: n.language_used as Idioma, fallback_to_es: n.fallback_to_es,
      banner_seconds: n.banner_seconds, link_url: enlaceSeguro(n.link_url),
    });
  }
  return { actor, negocio: raw.business_id, asOf, avisos };
}

function Banner({ aviso, cerrar, idioma }: {
  aviso: Oficial; cerrar: () => void; idioma: Idioma;
}) {
  const idiomaPanel = useIdiomaPanel();
  const [pausa, setPausa] = useState(false);
  const [enfocado, setEnfocado] = useState(false);
  const { fondo, Icono } = estilos[aviso.kind];

  // El temporizador se mantiene para el mismo aviso en cada actualizacion.
  // Se pausa al interactuar con el contenido, para facilitar su lectura.
  useEffect(() => {
    if (aviso.banner_seconds === null || pausa || enfocado) return;
    const timer = window.setTimeout(cerrar, aviso.banner_seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [aviso.banner_seconds, pausa, enfocado, cerrar]);

  return (
    <section
      aria-label={traducir(idiomaPanel, "avisos")}
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
      onFocusCapture={() => setEnfocado(true)}
      onBlurCapture={e => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEnfocado(false);
      }}
      style={{
        background: fondo, color: "#FFFFFF", display: "flex",
        alignItems: "center", gap: 10, padding: "6px 12px",
        fontSize: 13, lineHeight: 1.5, minWidth: 0,
      }}
    >
      <Icono size={19} aria-hidden="true" style={{ flexShrink: 0 }}/>
      <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <div role="status" aria-live="polite" aria-atomic="true">
          <strong style={{ display: "block", fontSize: 13 }}>{aviso.title}</strong>
          <span style={{ whiteSpace: "pre-wrap" }}>{aviso.message}</span>
          {aviso.fallback_to_es && (
            <small style={{ display: "block", marginTop: 2, color: "#FFFFFF" }}>
              {textos[idioma].alternativa}
            </small>
          )}
        </div>
        {aviso.link_url && (
          <a href={aviso.link_url} target="_blank" rel="noopener noreferrer"
            style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#FFFFFF",
              fontWeight: 600, textDecoration: "underline", padding: "4px 0" }}>
            {textos[idioma].enlace} <ExternalLink size={13} aria-hidden="true"/>
          </a>
        )}
      </div>
      <button type="button" aria-label={traducir(idiomaPanel, "ocultarAviso")}
        title={traducir(idiomaPanel, "ocultarAviso")} onClick={cerrar}
        style={{ background: "transparent", border: 0, color: "inherit", cursor: "pointer",
          minWidth: 44, minHeight: 44, display: "grid", placeItems: "center", flexShrink: 0 }}>
        <X size={18} aria-hidden="true"/>
      </button>
    </section>
  );
}

export default function AvisosPanel() {
  const idiomaPanel = useIdiomaPanel();
  const lang = idiomaPanel.toLowerCase() as Idioma;
  const idioma: Idioma = IDIOMAS.includes(lang) ? lang : "es";
  const [supabase] = useState(() => createClient());
  const [vista, setVista] = useState<Vista | null>(null);
  const vistaRef = useRef<Vista | null>(null);
  const pendientesRef = useRef<Pendientes | null>(null);
  const disparar = useRef<() => void>(() => {});
  const [version, setVersion] = useState(0);

  const aplicar = useCallback((v: Vista | null) => {
    vistaRef.current = v;
    setVista(v);
  }, []);

  useEffect(() => {
    let vivo = true;
    let generacion = 0;
    let ocupado = false;
    let repetir = false;
    let actorActual: string | null = null;
    let identidadObservada = false;
    let avisoTimeout: number | undefined;
    aplicar(null);

    const invalidar = (borrarPendientes: boolean) => {
      generacion++;
      aplicar(null);
      if (borrarPendientes) pendientesRef.current = null;
    };

    async function consultar() {
      if (!vivo || document.visibilityState !== "visible") return;
      if (ocupado) { repetir = true; return; }
      ocupado = true;
      const g = generacion;
      const valido = () => vivo && g === generacion &&
        document.visibilityState === "visible";
      try {
        const cuenta = await supabase.auth.getUser();
        if (!valido()) return;
        if (cuenta.error || !uuid(cuenta.data.user?.id)) {
          aplicar(null);
          return;
        }
        const actor = cuenta.data.user.id;
        if (identidadObservada && actorActual !== actor) { aplicar(null); return; }
        actorActual = actor;
        identidadObservada = true;
        const inicioLectura = performance.now();
        const resultado = await supabase.rpc("fp_business_official_notices_v1", {
          p_language: idioma,
        });
        if (!valido()) return;
        if (resultado.error) throw new Error("consulta");
        const lectura = interpretar(resultado.data, actor, idioma);
        if (!lectura) throw new Error("respuesta");
        if (!lectura.negocio) {
          pendientesRef.current = null;
          aplicar(null);
          return;
        }

        const negocio = lectura.negocio;
        if (pendientesRef.current &&
          (pendientesRef.current.actor !== actor || pendientesRef.current.negocio !== negocio)) {
          pendientesRef.current = null;
        }

        // Un cierre solo se envia despues de verificar la lectura protegida
        // del mismo usuario y negocio; no se aceptan ids de contexto externos.
        const pendientes = pendientesRef.current;
        const procesados = new Set<string>();
        if (pendientes) {
          for (const id of Array.from(pendientes.ids)) {
            if (!valido()) return;
            if (!lectura.avisos.some(n => n.id === id)) {
              pendientes.ids.delete(id);
              continue;
            }
            try {
              const cierre = await supabase.rpc("fp_business_official_notice_dismiss_v1", {
                p_notice_id: id,
              });
              if (!valido()) return;
              const d: unknown = cierre.data;
              if (!cierre.error && obj(d) && d.ok === true &&
                  d.scope === "own_banner_dismissal_only" && d.notice_id === id &&
                  d.actor_id === actor && d.business_id === negocio) {
                pendientes.ids.delete(id);
                procesados.add(id);
              } else if (!cierre.error && obj(d) && d.ok === false && d.code === "not_available") {
                pendientes.ids.delete(id);
                procesados.add(id);
              }
              // Una falla de red conserva el cierre pendiente para reintentar.
            } catch { /* se reintenta en la próxima consulta */ }
          }
        }
        if (!valido()) return;
        const recibida = inicioLectura;
        const noMostrar = pendientesRef.current?.ids;
        aplicar({
          actor, negocio, idioma,
          avisos: lectura.avisos.filter(n => !procesados.has(n.id) && !noMostrar?.has(n.id)),
          horaServidor: lectura.asOf,
          instante: recibida,
          venceConsulta: recibida + MAX_VIGENCIA_CONSULTA,
        });
      } catch {
        if (valido()) aplicar(null);
      } finally {
        ocupado = false;
        if (repetir && vivo) {
          repetir = false;
          void consultar();
        }
      }
    }

    const solicitar = () => { void consultar(); };
    disparar.current = solicitar;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const nuevo = session?.user?.id ?? null;
      if (event === "SIGNED_OUT" || (identidadObservada && actorActual !== nuevo)) {
        invalidar(true);
      }
      actorActual = nuevo;
      identidadObservada = true;
      // No ejecutar consultas async dentro del callback de autentificacion.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        window.clearTimeout(avisoTimeout);
        avisoTimeout = window.setTimeout(solicitar, 0);
      }
    });

    const visibilidad = () => {
      if (document.visibilityState !== "visible") invalidar(false);
      else solicitar();
    };
    document.addEventListener("visibilitychange", visibilidad);
    window.addEventListener("focus", solicitar);
    window.addEventListener("online", solicitar);
    const intervalo = window.setInterval(solicitar, INTERVALO);
    solicitar();

    return () => {
      vivo = false;
      generacion++;
      window.clearTimeout(avisoTimeout);
      window.clearInterval(intervalo);
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange", visibilidad);
      window.removeEventListener("focus", solicitar);
      window.removeEventListener("online", solicitar);
      disparar.current = () => {};
    };
  }, [supabase, idioma, aplicar]);

  const cerrar: Cerrar = useCallback((actor, negocio, id) => {
    const actual = vistaRef.current;
    if (!actual || actual.actor !== actor || actual.negocio !== negocio ||
        !actual.avisos.some(n => n.id === id)) return;
    if (!pendientesRef.current || pendientesRef.current.actor !== actor ||
        pendientesRef.current.negocio !== negocio) {
      pendientesRef.current = { actor, negocio, ids: new Set() };
    }
    pendientesRef.current.ids.add(id);
    aplicar({ ...actual, avisos: actual.avisos.filter(n => n.id !== id) });
    disparar.current();
  }, [aplicar]);

  // Expira localmente por el reloj del servidor y el tiempo monotono.
  // No se conserva un aviso si no se logra confirmar su vigencia.
  const ahora = vista ? vista.horaServidor + Math.max(0, performance.now() - vista.instante) : 0;
  const actual = vista && vista.idioma === idioma && performance.now() < vista.venceConsulta
    ? vista.avisos.find(n => Date.parse(n.ends_at) > ahora) : undefined;

  useEffect(() => {
    if (!vista) return;
    const elapsed = performance.now() - vista.instante;
    const expiraciones = vista.avisos.map(n => Date.parse(n.ends_at) - vista.horaServidor - elapsed)
      .filter(t => t > 0);
    const restante = vista.venceConsulta - performance.now();
    if (restante <= 0) return;
    const timer = window.setTimeout(() => setVersion(v => v + 1),
      Math.max(1, Math.min(restante, ...expiraciones) + 5));
    return () => window.clearTimeout(timer);
  }, [vista, version]);

  const actor = vista?.actor, negocio = vista?.negocio, id = actual?.id;
  const cerrarActual = useCallback(() => {
    if (actor && negocio && id) cerrar(actor, negocio, id);
  }, [actor, negocio, id, cerrar]);

  if (!actual || !vista) return null;
  return <Banner key={vista.actor + ":" + vista.negocio + ":" + actual.id}
    aviso={actual} idioma={idioma} cerrar={cerrarActual}/>;
}
