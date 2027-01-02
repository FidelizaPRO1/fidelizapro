"use client";
// FidelizaPRO | NEG-38.4.3.2.4.1 | EstructuraPanel.tsx

import {
  createContext, useContext, useEffect, useRef,
  useState, useCallback, type ReactNode, type MouseEvent
} from "react";

import CabeceraPanel from "./CabeceraPanel";
import PermisosWebPush from "@/components/PermisosWebPush";
import type { PushLanguage } from "@/lib/web-push/browser";
import { createClient } from "@/lib/supabase/client";
import type { CuentaPanel } from "./AccionesCuentaPanel";
import MenuLateralPanel, { useCuentaPanel, accesoRapidoPanel, permiteRutaRetornoPanel } from "./MenuLateralPanel";
import AvisosPanel from "./AvisosPanel";

import NotificacionesPanel, {
  type AvisoNotificacion
} from "./NotificacionesPanel";

import {
  consultarNotificaciones,
  marcarNotificacionLeida
} from "./AccionesNotificaciones";
import { consultarAvisosOficialesCliente, marcarAvisoOficialLeidoCliente } from "@/lib/notificaciones/avisos-oficiales";
import { useSonidoNotificaciones } from "@/lib/notificaciones/sonido";

import {
  CLAVE_IDIOMA, CLAVE_TEMA, esIdiomaPanel,
  traducir, type IdiomaPanel
} from "./IdiomasPanel";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Home, Users, Plus, Gift, Store, ArrowLeft
} from "lucide-react";

const VOLVER_ANTERIOR: Record<string, string> = {
  ES: "Volver a la página anterior",
  EN: "Back to the previous page",
  PT: "Voltar à página anterior",
  FR: "Retour à la page précédente",
  IT: "Torna alla pagina precedente"
};

const TEXTOS_SESION = {
  ES: [
    "Cerrando sesión de forma segura…",
    "No se pudo confirmar el cierre de sesión. Por seguridad, vuelve a la pantalla de acceso.",
    "Ir al inicio de sesión"
  ],
  EN: [
    "Signing out securely…",
    "Sign-out could not be confirmed. For your security, return to the sign-in screen.",
    "Go to sign in"
  ],
  PT: [
    "Encerrando a sessão com segurança…",
    "Não foi possível confirmar a saída. Por segurança, volte à tela de acesso.",
    "Ir para o login"
  ],
  FR: [
    "Déconnexion sécurisée…",
    "La déconnexion n’a pas pu être confirmée. Par sécurité, retournez à l’écran de connexion.",
    "Se connecter"
  ],
  IT: [
    "Disconnessione sicura…",
    "Non è stato possibile confermare la disconnessione. Per sicurezza, torna alla schermata di accesso.",
    "Vai alla schermata di accesso"
  ]
} as const;

const INICIO_PANEL = "/panel";
const CLAVE_HISTORIAL_PANEL = "fp-historial-panel-v1";
const LIMITE_HISTORIAL_PANEL = 40;

type RetornoPanel = {
  destino: string;
  rutas: string[];
};

function rutaSeguraPanel(valor: unknown): string | null {
  if (typeof valor !== "string" || valor.length > 512) return null;

  if (
    !valor.startsWith("/") ||
    /[\\?#\s]/.test(valor) ||
    valor.includes("//") ||
    /%(?:2f|5c|2e)/i.test(valor)
  ) return null;

  const ruta = valor.replace(/\/+$/, "") || "/";

  if (ruta !== INICIO_PANEL && !ruta.startsWith(INICIO_PANEL + "/")) {
    return null;
  }

  try {
    const url = new URL(ruta, "https://fideliza.invalid");

    if (
      url.origin !== "https://fideliza.invalid" ||
      url.pathname !== ruta
    ) return null;

    return ruta;
  } catch {
    return null;
  }
}

function leerHistorialPanel(
  estado: unknown,
  actual: string
): string[] | null {
  if (!estado || typeof estado !== "object") return null;

  const dato = (estado as Record<string, unknown>)[CLAVE_HISTORIAL_PANEL];

  if (
    !Array.isArray(dato) ||
    !dato.length ||
    dato.length > LIMITE_HISTORIAL_PANEL
  ) return null;

  const rutas: string[] = [];

  for (const valor of dato) {
    const ruta = rutaSeguraPanel(valor);

    if (!ruta || ruta === rutas[rutas.length - 1]) return null;

    rutas.push(ruta);
  }

  return rutas[rutas.length - 1] === actual ? rutas : null;
}

function resolverHistorialPanel(
  actual: string,
  previo: string[],
  guardado: string[] | null,
  retorno: RetornoPanel | null,
  retrocesoNavegador: boolean,
  origen: string | null
): string[] {
  if (
    retorno?.destino === actual &&
    retorno.rutas[retorno.rutas.length - 1] === actual
  ) {
    return retorno.rutas;
  }

  if (guardado) return guardado;

  if (retrocesoNavegador) {
    const indice = previo.lastIndexOf(actual);
    return indice >= 0 ? previo.slice(0, indice + 1) : [actual];
  }

  if (previo[previo.length - 1] === actual) return previo;

  if (previo.length) {
    return [...previo, actual].slice(-LIMITE_HISTORIAL_PANEL);
  }

  return origen && origen !== actual
    ? [origen, actual]
    : [actual];
}

const ContextoIdioma = createContext<IdiomaPanel>("ES");

// Comparte el contexto ya consultado por la cabecera, sin otra llamada a Supabase.
const ContextoCuentaPanel = createContext<CuentaPanel|null>(null);

export function useContextoCuentaPanel() {
  return useContext(ContextoCuentaPanel);
}

export function useIdiomaPanel() {
  return useContext(ContextoIdioma);
}

function normalizarAvisos(datos: unknown): AvisoNotificacion[] {
  if (!Array.isArray(datos)) return [];

  const resultado: AvisoNotificacion[] = [];
  const ids = new Set<string>();

  for (const dato of datos) {
    if (!dato || typeof dato !== "object") continue;

    const aviso = dato as Record<string, unknown>;

    if (
      typeof aviso.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(aviso.id) ||
      typeof aviso.title !== "string" ||
      ids.has(aviso.id)
    ) continue;

    ids.add(aviso.id);

    resultado.push({
      id: aviso.id,
      titulo: aviso.title,
      fecha: typeof aviso.notify_at === "string"
        ? aviso.notify_at
        : null,
      origen: "agenda",
      leido: aviso.leido === true
    });
  }

  return resultado;
}

export default function EstructuraPanel({
  children
}: {
  children: ReactNode
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [idioma, setIdioma] = useState<IdiomaPanel>("ES");
  const [oscuro, setOscuro] = useState(true);

  const [panel, setPanel] =
    useState<"perfil" | "notificaciones" | null>(null);

  const [avisos, setAvisos] = useState<AvisoNotificacion[]>([]);
  const [noLeidos, setNoLeidos] = useState(0);
  const [cargandoAvisos, setCargandoAvisos] = useState(false);
  const [errorAvisos, setErrorAvisos] = useState(false);
  const [totalOficial,setTotalOficial]=useState(0);
  const [offsetOficial,setOffsetOficial]=useState(0);
  const paginaOficial=useRef(0);
  const consultaPendiente=useRef(false);
  const [claveMostrada,setClaveMostrada]=useState("");

  const {
    cuenta,
    cerrarSesion,
    cerrandoSesion,
    errorCerrarSesion,
    bloqueado
  } = useCuentaPanel();

  // El contexto se compara con las respuestas del servidor; nunca otorga permisos.
  const actorAvisos=cuenta?.usuario.id??"";
  const negocioAvisos=cuenta?.negocio?.id??"";
  const claveNotificaciones=actorAvisos&&negocioAvisos&&!bloqueado&&!cerrandoSesion
    ? actorAvisos+":"+negocioAvisos+":"+idioma : "";
  const contextoAvisos=useRef({actor:actorAvisos,negocio:negocioAvisos,idioma,clave:claveNotificaciones});
  contextoAvisos.current={actor:actorAvisos,negocio:negocioAvisos,idioma,clave:claveNotificaciones};
  const datosVigentes=!!claveNotificaciones&&claveMostrada===claveNotificaciones;
  const ambitoSonido=claveNotificaciones?actorAvisos+":"+negocioAvisos:"";
  const {activo:sonidoActivo,listo:sonidoListo,disponible:sonidoDisponible,
    registrar:registrarSonido,alternar:alternarSonido}=useSonidoNotificaciones(ambitoSonido);

  const cerrarPerfil = useCallback(() => {
    setPanel(anterior => anterior === "perfil" ? null : anterior);
  }, []);

  const sesionInterrumpida = useRef(false);
  const montado = useRef(false);
  const consultando = useRef(false);
  const leyendo = useRef(false);
  const versionConsulta = useRef(0);

  const ruta = usePathname() || INICIO_PANEL;
  const rutaActual = rutaSeguraPanel(ruta) ?? INICIO_PANEL;

  const historialPanel = useRef<string[]>([]);
  const retornoPendiente = useRef<RetornoPanel | null>(null);
  const retrocesoNavegador = useRef<string | null>(null);

  const [navegacionAnterior, setNavegacionAnterior] = useState({
    actual: "",
    destino: INICIO_PANEL
  });

  useEffect(() => {
    function detectarRetroceso() {
      const destino = rutaSeguraPanel(window.location.pathname);

      retrocesoNavegador.current =
        destino !== historialPanel.current[historialPanel.current.length - 1]
          ? destino
          : null;

      retornoPendiente.current = null;
    }

    window.addEventListener("popstate", detectarRetroceso);

    return () => {
      window.removeEventListener("popstate", detectarRetroceso);
    };
  }, []);

  useEffect(() => {
    const actual = rutaSeguraPanel(ruta);

    if (!actual || bloqueado) return;

    let origen: string | null = null;

    try {
      if (document.referrer) {
        const referencia = new URL(document.referrer);

        if (referencia.origin === window.location.origin) {
          origen = rutaSeguraPanel(referencia.pathname);
        }
      }
    } catch {
      // Sin una página interna de procedencia válida.
    }

    const rutas = resolverHistorialPanel(
      actual,
      historialPanel.current,
      leerHistorialPanel(window.history.state, actual),
      retornoPendiente.current,
      retrocesoNavegador.current === actual,
      origen
    );

    historialPanel.current = rutas;
    retornoPendiente.current = null;
    retrocesoNavegador.current = null;

    try {
      window.history.replaceState({
        ...window.history.state,
        [CLAVE_HISTORIAL_PANEL]: rutas
      }, "");
    } catch {
      // El historial continúa disponible en memoria.
    }

    setNavegacionAnterior({
      actual,
      destino: rutas[rutas.length - 2] ?? INICIO_PANEL
    });
  }, [ruta, bloqueado]);

  const anterior =
    navegacionAnterior.actual === rutaActual
      ? navegacionAnterior.destino
      : INICIO_PANEL;
  const destinoAnterior = permiteRutaRetornoPanel(cuenta, anterior)
    ? anterior : INICIO_PANEL;

  const accesoClientes=accesoRapidoPanel(cuenta,"clientes");
  const accesoFidelizacion=accesoRapidoPanel(cuenta,"fidelizacion");
  const accesoNegocio=accesoRapidoPanel(cuenta,"miNegocio");
  const columnasBarra=2+Number(!!accesoClientes)+Number(!!accesoFidelizacion)+Number(!!accesoNegocio);

  const t = (clave: string) => traducir(idioma, clave);

  const activo = (base: string) =>
    ruta === base ||
    (base !== "/panel" && ruta.startsWith(base + "/"));

  const cargarNotificaciones = useCallback(
    async (mostrarCarga = false): Promise<void> => {
      const contexto={...contextoAvisos.current};
      if(!montado.current||sesionInterrumpida.current||!contexto.clave)return;
      if(consultando.current||leyendo.current){consultaPendiente.current=true;return;}

      consultando.current=true;
      const version=++versionConsulta.current;
      const offset=paginaOficial.current;
      const vigente=()=>montado.current&&!sesionInterrumpida.current&&
        version===versionConsulta.current&&contextoAvisos.current.clave===contexto.clave;
      if(mostrarCarga)setCargandoAvisos(true);

      try{
        // Agenda y avisos oficiales son independientes: el error o la
        // desactivacion de uno no bloquea al otro.
        const [agenda,oficial,primeraOficial]=await Promise.allSettled([
          consultarNotificaciones(),consultarAvisosOficialesCliente(contexto.idioma,offset),
          offset>0?consultarAvisosOficialesCliente(contexto.idioma,0):Promise.resolve(null)
        ]);
        if(!vigente())return;
        const lista:AvisoNotificacion[]=[];
        let cantidad=0;
        let error=false;
        let total=0;
        const idsNuevos:string[]=[];
        if(agenda.status==="fulfilled"){
          const r=agenda.value;
          if(r.success&&"avisos" in r&&r.actorId===contexto.actor&&r.negocioId===contexto.negocio){
            if(r.habilitado){
              const elementos=normalizarAvisos(r.avisos);
              lista.push(...elementos);
              idsNuevos.push(...elementos.filter(n=>!n.leido).map(n=>"agenda:"+n.id));
              const n=Number(r.no_leidos);
              if(Number.isSafeInteger(n)&&n>=0)cantidad+=n;
              else error=true;
            }
          }else error=true;
        }else error=true;
        if(oficial.status==="fulfilled"){
          const r=oficial.value;
          if(r.success&&r.actorId===contexto.actor&&(r.negocioId===contexto.negocio||r.negocioId===null)){
            lista.push(...r.avisos);
            cantidad+=r.no_leidos;
            total=r.total;
            if(offset===0)idsNuevos.push(...r.avisos.filter(n=>!n.leido).map(n=>n.id));
            if(offset>0&&offset>=total){
              paginaOficial.current=Math.max(0,Math.floor((total-1)/50)*50);
              consultaPendiente.current=true;
            }
          }else error=true;
        }else error=true;

        if(offset>0&&primeraOficial.status==="fulfilled"){
          const r=primeraOficial.value;
          if(r?.success&&r.actorId===contexto.actor&&r.negocioId===contexto.negocio){
            idsNuevos.push(...r.avisos.filter(n=>!n.leido).map(n=>n.id));
          }
        }
        // No suena por paginacion, recarga, cambio de idioma o datos simulados.
        registrarSonido(contexto.actor+":"+contexto.negocio,idsNuevos);
        // Orden estable: pendientes primero, conservando prioridades de cada fuente.
        lista.sort((a,b)=>Number(a.leido)-Number(b.leido)||
          Number(b.origen==="oficial")-Number(a.origen==="oficial"));
        setAvisos(lista);
        setNoLeidos(Number.isSafeInteger(cantidad)?cantidad:0);
        setTotalOficial(total);
        setOffsetOficial(offset);
        setClaveMostrada(contexto.clave);
        setErrorAvisos(error);
      }catch{
        if(vigente()){
          setAvisos([]);setNoLeidos(0);setTotalOficial(0);setOffsetOficial(0);
          setErrorAvisos(true);setClaveMostrada(contexto.clave);
        }
      }finally{
        consultando.current=false;
        if(montado.current)setCargandoAvisos(false);
        if(consultaPendiente.current&&montado.current){
          consultaPendiente.current=false;
          void cargarNotificaciones();
        }
      }
    },[registrarSonido]
  );

  function cambiarPaginaOficial(offset:number){
    if(!Number.isSafeInteger(offset)||offset<0||offset>100000||offset%50!==0)return;
    paginaOficial.current=offset;
    void cargarNotificaciones(true);
  }

  useEffect(() => {
    sesionInterrumpida.current = bloqueado || cerrandoSesion;

    if (bloqueado) {
      versionConsulta.current++;
      setAvisos([]);
      setNoLeidos(0);
      setTotalOficial(0);setOffsetOficial(0);setClaveMostrada("");
      setErrorAvisos(false);
      setCargandoAvisos(false);

      historialPanel.current = [];
      retornoPendiente.current = null;
      retrocesoNavegador.current = null;
    }
  }, [bloqueado, cerrandoSesion]);

  useEffect(() => {
    montado.current = true;

    void cargarNotificaciones();

    const intervalo = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void cargarNotificaciones();
      }
    }, 30000);

    function recuperarVisibilidad() {
      if (document.visibilityState === "visible") {
        void cargarNotificaciones();
      }
    }

    document.addEventListener("visibilitychange", recuperarVisibilidad);
    window.addEventListener("focus", recuperarVisibilidad);

    return () => {
      montado.current = false;
      versionConsulta.current++;

      window.clearInterval(intervalo);

      document.removeEventListener(
        "visibilitychange",
        recuperarVisibilidad
      );

      window.removeEventListener("focus", recuperarVisibilidad);
    };
  }, [cargarNotificaciones]);

  useEffect(()=>{
    versionConsulta.current++;
    paginaOficial.current=0;
    setAvisos([]);setNoLeidos(0);setTotalOficial(0);setOffsetOficial(0);
    setClaveMostrada("");setErrorAvisos(false);
    if(claveNotificaciones)void cargarNotificaciones();
  },[claveNotificaciones,cargarNotificaciones]);

  async function marcarLeido(id: string): Promise<boolean> {
    if (
      sesionInterrumpida.current ||
      leyendo.current ||
      consultando.current
    ) return false;

    const contexto={...contextoAvisos.current};
    if(!datosVigentes||!contexto.clave)return false;
    const aviso = avisos.find(a => a.id === id);

    if (!aviso) return false;
    if (aviso.leido) return true;

    leyendo.current = true;
    const version = ++versionConsulta.current;

    try {
      const resultado = aviso.origen==="oficial"
        ? await marcarAvisoOficialLeidoCliente(id,contexto.negocio,contexto.actor)
        : await marcarNotificacionLeida(id,contexto.negocio,contexto.actor);

      if (
        !resultado.success ||
        sesionInterrumpida.current ||
        version !== versionConsulta.current ||
        contextoAvisos.current.clave!==contexto.clave
      ) return false;

      if (montado.current) {
        setAvisos(anterior =>
          anterior.map(a =>
            a.id === id ? { ...a, leido: true } : a
          )
        );

        setNoLeidos(anterior => Math.max(0, anterior - 1));
      }

      return true;
    } catch {
      return false;
    } finally {
      leyendo.current = false;

      if (montado.current) {
        void cargarNotificaciones();
      }
    }
  }

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(CLAVE_IDIOMA);

      if (esIdiomaPanel(guardado)) {
        setIdioma(guardado);
      }

      const tema = localStorage.getItem(CLAVE_TEMA);

      if (tema === "claro" || tema === "oscuro") {
        setOscuro(tema === "oscuro");
      }
    } catch {
      // Preferencias locales no disponibles.
    }
  }, []);

  function cambiarIdioma(nuevo: IdiomaPanel) {
    setIdioma(nuevo);

    try {
      localStorage.setItem(CLAVE_IDIOMA, nuevo);
    } catch {
      // Preferencia de sesión.
    }
  }

  function alternarTema() {
    const nuevo = !oscuro;
    setOscuro(nuevo);

    try {
      localStorage.setItem(
        CLAVE_TEMA,
        nuevo ? "oscuro" : "claro"
      );
    } catch {
      // Preferencia de sesión.
    }
  }

  const [destinoMenu, setDestinoMenu] = useState<string | null>(null);

  const temporizadorMenu = useRef<number | null>(null);

  function cancelarCierreMenu() {
    if (temporizadorMenu.current !== null) {
      window.clearTimeout(temporizadorMenu.current);
      temporizadorMenu.current = null;
    }

    setDestinoMenu(null);
  }

  function cerrarMenu() {
    cancelarCierreMenu();
    setMenuAbierto(false);
  }

  function navegarMenu(destino: string) {
    cancelarCierreMenu();
    setPanel(null);

    if (
      menuAbierto &&
      window.matchMedia("(max-width: 767px)").matches
    ) {
      setDestinoMenu(destino);
    }
  }

  function prepararRetorno(evento: MouseEvent<HTMLAnchorElement>) {
    if (
      evento.defaultPrevented ||
      evento.button !== 0 ||
      evento.metaKey ||
      evento.ctrlKey ||
      evento.shiftKey ||
      evento.altKey
    ) return;

    const destino = rutaSeguraPanel(destinoAnterior) ?? INICIO_PANEL;
    const rutas = historialPanel.current;

    retornoPendiente.current = {
      destino,
      rutas:
        rutas[rutas.length - 1] === rutaActual &&
        rutas[rutas.length - 2] === destino
          ? rutas.slice(0, -1)
          : [destino]
    };

    navegarMenu(destino);
  }

  useEffect(() => {
    if (
      !menuAbierto ||
      destinoMenu === null ||
      ruta.replace(/\/+$/, "") !== destinoMenu
    ) return;

    temporizadorMenu.current = window.setTimeout(() => {
      temporizadorMenu.current = null;
      setDestinoMenu(null);

      if (window.matchMedia("(max-width: 767px)").matches) {
        setMenuAbierto(false);
      }
    }, 200);

    return () => {
      if (temporizadorMenu.current !== null) {
        window.clearTimeout(temporizadorMenu.current);
      }

      temporizadorMenu.current = null;
    };
  }, [menuAbierto, destinoMenu, ruta]);

  function alternarMenu() {
    cancelarCierreMenu();
    setMenuAbierto(v => !v);
    setPanel(null);
  }

  function abrirNotificaciones() {
    cerrarMenu();

    if (panel === "notificaciones") {
      setPanel(null);
      return;
    }

    setPanel("notificaciones");
    void cargarNotificaciones(true);
  }

  if (bloqueado || cerrandoSesion) {
    const textos = TEXTOS_SESION[idioma] ?? TEXTOS_SESION.ES;

    return (
      <ContextoIdioma.Provider value={idioma}>
        <main
          lang={idioma.toLowerCase()}
          style={{
            minHeight: "100dvh",
            display: "grid",
            placeItems: "center",
            padding: 24,
            boxSizing: "border-box",
            background: oscuro ? "#111827" : "#F3F4F6",
            color: oscuro ? "#F9FAFB" : "#111827"
          }}
        >
          <div style={{ maxWidth: 420, textAlign: "center" }}>
            <strong>FidelizaPRO</strong>

            {errorCerrarSesion ? (
              <>
                <p role="alert">{textos[1]}</p>

                <a
                  href="/login"
                  style={{
                    display: "inline-block",
                    marginTop: 12,
                    padding: "12px 18px",
                    background: "#2563EB",
                    color: "#FFFFFF",
                    borderRadius: 10,
                    textDecoration: "none"
                  }}
                >
                  {textos[2]}
                </a>
              </>
            ) : (
              <p role="status">{textos[0]}</p>
            )}
          </div>
        </main>
      </ContextoIdioma.Provider>
    );
  }

  return (
    <ContextoIdioma.Provider value={idioma}>
      <div
        className="fidelizapro-panel"
        data-tema={oscuro ? "oscuro" : "claro"}
        lang={idioma.toLowerCase()}
        style={{
          minHeight: "100dvh",
          background: oscuro ? "#111827" : "#F3F4F6",
          color: oscuro ? "#F9FAFB" : "#111827"
        }}
      >
        <CabeceraPanel
          menuAbierto={menuAbierto}
          alternarMenu={alternarMenu}
          idioma={idioma}
          cambiarIdioma={cambiarIdioma}
          oscuro={oscuro}
          alternarTema={alternarTema}
          abrirNotificaciones={abrirNotificaciones}
          notificacionesPendientes={datosVigentes?noLeidos:0}
          notificacionesAbiertas={panel === "notificaciones"}
          cuenta={cuenta}
          perfilAbierto={panel === "perfil"}
          cerrarPerfil={cerrarPerfil}
          navegarCuenta={navegarMenu}
          cerrarSesion={cerrarSesion}
          cerrandoSesion={cerrandoSesion}
          errorCerrarSesion={errorCerrarSesion}
          abrirPerfil={() => {
            cerrarMenu();
            setPanel(v => v === "perfil" ? null : "perfil");
          }}
        />

        <div id="fp-avisos">
          <AvisosPanel />
        </div>

        {panel === "notificaciones" && (
          <NotificacionesPanel
            idioma={idioma}
            permisosPush={claveNotificaciones?<PermisosWebPush dark={oscuro} context={{
              profile:"business",businessId:negocioAvisos,customerId:null,
              mode:"auth",userId:actorAvisos,language:idioma.toLowerCase() as PushLanguage,
              isCurrent:()=>contextoAvisos.current.clave===claveNotificaciones,
              getSession:async()=>{
                const {data,error}=await createClient().auth.getSession();
                return !error&&data.session?{accessToken:data.session.access_token,userId:data.session.user.id}:null;
              },
            }}/>:null}
            avisos={datosVigentes?avisos:[]}
            noLeidos={datosVigentes?noLeidos:0}
            cargando={cargandoAvisos|| (!!claveNotificaciones&&!datosVigentes)}
            error={datosVigentes&&errorAvisos}
            totalOficial={datosVigentes?totalOficial:0}
            offsetOficial={datosVigentes?offsetOficial:0}
            cambiarPaginaOficial={cambiarPaginaOficial}
            sonidoActivo={sonidoActivo}
            sonidoListo={sonidoListo}
            sonidoDisponible={sonidoDisponible}
            alternarSonido={alternarSonido}
            cerrar={() => setPanel(null)}
            actualizar={() => {
              void cargarNotificaciones(true);
            }}
            marcarLeido={marcarLeido}
          />
        )}

        <div className="fp-contenido-panel">
          {menuAbierto && (
            <>
              <button
                className="fp-fondo-menu"
                type="button"
                aria-label={t("cerrarMenu")}
                onClick={cerrarMenu}
              />

              <div className="fp-contenedor-menu">
                <MenuLateralPanel
                  cuenta={cuenta}
                  idioma={idioma}
                  oscuro={oscuro}
                  cerrar={cerrarMenu}
                  navegar={navegarMenu}
                  nombreNegocio={cuenta?.negocio?.nombre || undefined}
                  logoUrl={cuenta?.negocio?.logo}
                  cerrarSesion={cerrarSesion}
                  cerrandoSesion={cerrandoSesion}
                  errorCerrarSesion={errorCerrarSesion}
                />
              </div>
            </>
          )}

          <div className="fp-pagina-panel">
            {ruta !== "/panel" && ruta !== "/panel/" && (
              <div style={{ padding: "12px 16px 0" }}>
                <Link
                  href={destinoAnterior}
                  replace
                  onClick={prepararRetorno}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 44,
                    padding: "8px 14px",
                    boxSizing: "border-box",
                    border: "1px solid var(--fp-border)",
                    borderRadius: 10,
                    background: "var(--fp-surface)",
                    color: oscuro ? "#60A5FA" : "#2563EB",
                    fontSize: 14,
                    fontWeight: 600,
                    textDecoration: "none"
                  }}
                >
                  <ArrowLeft size={18} aria-hidden="true" />

                  {VOLVER_ANTERIOR[idioma] ?? VOLVER_ANTERIOR.ES}
                </Link>
              </div>
            )}

            <ContextoCuentaPanel.Provider value={cuenta}>
              {children}
            </ContextoCuentaPanel.Provider>
          </div>
        </div>

        <nav
          className="fp-barra-movil"
          aria-label={t("navegacionInferior")}
          data-tema={oscuro ? "oscuro" : "claro"}
          style={{gridTemplateColumns:`repeat(${columnasBarra},minmax(0,1fr))`}}
        >
          <Link
            href="/panel"
            className={activo("/panel") ? "fp-activo" : ""}
            aria-current={activo("/panel") ? "page" : undefined}
            onClick={() => navegarMenu("/panel")}
          >
            <Home size={21} />
            <span>{t("inicio")}</span>
          </Link>

          {accesoClientes && (
            <Link
              href={accesoClientes.href}
              className={activo("/panel/clientes") ? "fp-activo" : ""}
              aria-current={activo(accesoClientes.href) ? "page" : undefined}
              onClick={() => navegarMenu(accesoClientes.href)}
            >
              <Users size={21} />
              <span>{t(accesoClientes.clave==="misClientes"?"clientes":accesoClientes.clave)}</span>
            </Link>
          )}

          <button
            type="button"
            className="fp-mas"
            aria-label={t(menuAbierto ? "cerrarMenu" : "abrirMenu")}
            aria-expanded={menuAbierto}
            onClick={alternarMenu}
          >
            <Plus size={28} />
          </button>

          {accesoFidelizacion && (
            <Link
              href={accesoFidelizacion.href}
              className={activo("/panel/fidelizacion") ? "fp-activo" : ""}
              aria-current={activo(accesoFidelizacion.href) ? "page" : undefined}
              onClick={() => navegarMenu(accesoFidelizacion.href)}
            >
              <Gift size={21} />
              <span>{t(accesoFidelizacion.clave==="gestionFidelizacion"?"fidelizacion":accesoFidelizacion.clave)}</span>
            </Link>
          )}

          {accesoNegocio && (
            <Link
              href={accesoNegocio.href}
              className={activo("/panel/mi-negocio") ? "fp-activo" : ""}
              aria-current={activo(accesoNegocio.href) ? "page" : undefined}
              onClick={() => navegarMenu(accesoNegocio.href)}
            >
              <Store size={21} />
              <span>{t(accesoNegocio.clave==="configuracionComercial"?"miNegocio":accesoNegocio.clave)}</span>
            </Link>
          )}
        </nav>

        <style jsx>{`
          .fidelizapro-panel {
            --fp-surface: #0F172A;
            --fp-surface-alt: #1E293B;
            --fp-field: #111827;
            --fp-border: #334155;
            --fp-text: #F8FAFC;
            --fp-muted: #94A3B8;
            --fp-background: #111827;
            color-scheme: dark;
          }

          .fidelizapro-panel[data-tema=claro] {
            --fp-surface: #FFFFFF;
            --fp-surface-alt: #F1F5F9;
            --fp-field: #FFFFFF;
            --fp-border: #CBD5E1;
            --fp-text: #111827;
            --fp-muted: #475569;
            --fp-background: #F3F4F6;
            color-scheme: light;
          }

          .fp-contenido-panel {
            display: flex;
            position: relative;
            align-items: stretch;
            min-height: calc(100dvh - 64px);
          }

          .fp-contenedor-menu {
            flex-shrink: 0;
          }

          .fp-contenedor-menu :global(.fp-lateral) {
            height: 100%;
          }

          .fp-pagina-panel {
            flex: 1;
            min-width: 0;
          }

          .fp-fondo-menu,
          .fp-barra-movil {
            display: none;
          }

          @media (max-width: 767px) {
            .fp-pagina-panel {
              padding-bottom: calc(
                76px + env(safe-area-inset-bottom, 0px)
              );
            }

            .fp-barra-movil {
              display: grid;
              grid-template-columns: repeat(5,minmax(0,1fr));
              align-items: center;
              position: fixed;
              bottom: 0;
              left: 0;
              right: 0;
              z-index: 1003;
              padding: 8px 4px calc(
                8px + env(safe-area-inset-bottom, 0px)
              );
              background: #1F2937;
              color: #F9FAFB;
              border-top: 1px solid #374151;
            }

            .fp-barra-movil[data-tema=claro] {
              background: #fff;
              color: #111827;
              border-color: #E5E7EB;
            }

            .fp-barra-movil button,
            .fp-barra-movil :global(a) {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              gap: 4px;
              min-width: 0;
              min-height: 44px;
              font: inherit;
              font-size: 10px;
              color: inherit;
              background: none;
              border: 0;
              text-decoration: none;
              padding: 2px;
              border-radius: 8px;
              overflow-wrap: anywhere;
              text-align: center;
            }

            .fp-barra-movil button:disabled {
              opacity: .55;
            }

            .fp-barra-movil .fp-activo,
            .fp-barra-movil :global(.fp-activo) {
              background: #2563EB;
              color: white;
              opacity: 1;
            }

            .fp-barra-movil .fp-mas {
              justify-self: center;
              width: 46px;
              height: 46px;
              border-radius: 50%;
              background: #14B8A6;
              color: #fff;
              cursor: pointer;
            }

            .fp-barra-movil button:focus-visible,
            .fp-barra-movil :global(a:focus-visible) {
              outline: 2px solid #14B8A6;
              outline-offset: 2px;
            }

            .fp-contenedor-menu {
              position: fixed;
              top: 0;
              bottom: calc(
                76px + env(safe-area-inset-bottom, 0px)
              );
              left: 0;
              z-index: 1002;
              overflow: hidden;
              box-sizing: border-box;
            }

            .fp-fondo-menu {
              display: block;
              position: fixed;
              inset: 0;
              z-index: 1001;
              background: rgba(0,0,0,.55);
              border: 0;
            }
          }
        `}</style>
      </div>
    </ContextoIdioma.Provider>
  );
}
