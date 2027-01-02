"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";
import {prepareAuthPushLogout} from "@/lib/web-push/session-close";

import {
  createMasterBrowserClient,
} from "@/lib/maestro/supabase-cliente";

import { QRCodeSVG } from "qrcode.react";

import {
  ShieldCheck,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  Sun,
  Moon,
  ArrowRight,
  ArrowLeft,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Smartphone,
} from "lucide-react";

type Vista =
  | "cargando"
  | "acceso"
  | "recuperar"
  | "configurar"
  | "verificar"
  | "nueva"
  | "autorizado"
  | "denegado"
  | "error";

export default function AccesoMaestro() {

  const [supabase] = useState(
    () => createMasterBrowserClient()
  );

  const [vista, setVista] =
    useState<Vista>("cargando");

  const [correo, setCorreo] =
    useState("");

  const [clave, setClave] =
    useState("");

  const [confirmacion, setConfirmacion] =
    useState("");

  const [visible, setVisible] =
    useState(false);

  const [claro, setClaro] =
    useState(false);

  const [ocupado, setOcupado] =
    useState(false);

  const [mensaje, setMensaje] =
    useState("");

  const [correcto, setCorrecto] =
    useState(false);

  const [factor, setFactor] =
    useState("");

  const [factoresDisponibles, setFactoresDisponibles] =
    useState<Array<{ id: string; nombre: string }>>([]);

  const [codigo, setCodigo] =
    useState("");

  const [uri, setUri] =
    useState("");

  const [secreto, setSecreto] =
    useState("");

  const bloqueo = useRef(false);

  const recuperacion = useRef(false);

  const usuarioMaestro = useRef("");

  function informar(
    texto: string,
    exito = false
  ) {

    setMensaje(texto);
    setCorrecto(exito);

  }

  function limpiarFactor() {

    setFactor("");
    setFactoresDisponibles([]);
    setCodigo("");
    setUri("");
    setSecreto("");

  }

  function limpiarRecuperacion() {

    recuperacion.current = false;

    window.history.replaceState(
      null,
      "",
      "/maestro/acceso"
    );

  }

  async function ejecutar(
    accion: () => Promise<void>
  ) {

    if (bloqueo.current) return;

    bloqueo.current = true;

    setOcupado(true);

    setMensaje("");

    try {

      await accion();

    } catch {

      informar(
        "No pudimos completar el proceso. Inténtalo nuevamente."
      );

    } finally {

      bloqueo.current = false;

      setOcupado(false);

    }

  }

  async function consultarPermiso() {

    const { data, error } =
      await supabase.rpc(
        "fp_master_access_v1"
      );

    if (error) {
      throw error;
    }

    return data;

  }

  async function revisarAcceso() {

    limpiarFactor();

    const { data, error } =
      await supabase.auth.getUser();

    if (!data.user) {

      usuarioMaestro.current = "";

      setVista("acceso");

      if (recuperacion.current) {

        limpiarRecuperacion();

        informar(
          "El enlace no pudo verificarse. Solicita uno nuevo."
        );

      }

      return;

    }

    if (error) {
      throw error;
    }

    const permiso =
      await consultarPermiso();

    if (permiso === "authorized") {

      usuarioMaestro.current =
        data.user.id;

      setVista(
        recuperacion.current
          ? "nueva"
          : "autorizado"
      );

      return;

    }

    if (permiso !== "mfa_required") {

      usuarioMaestro.current = "";

      setVista("denegado");

      return;

    }

    usuarioMaestro.current =
      data.user.id;

    const factores =
      await supabase.auth.mfa.listFactors();

    if (factores.error) {
      throw factores.error;
    }

    const verificados = factores.data.totp
      .filter(item => item.status === "verified")
      .map((item, i) => ({
        id: item.id,
        nombre: item.friendly_name || "Autenticador " + (i + 1)
      }));

    setFactoresDisponibles(verificados);

    if (verificados.length > 0) {

      setFactor(verificados[0].id);

      setVista("verificar");

    } else {

      setVista("configurar");

    }

  }

  useEffect(() => {

    const parametros =
      new URLSearchParams(
        window.location.search
      );

    recuperacion.current =
      parametros.get("recuperar") === "1";

    try {

      setClaro(
        localStorage.getItem(
          "fp-maestro-tema"
        ) === "claro"
      );

    } catch {}

    revisarAcceso().catch(() => {

      setVista("error");

      informar(
        "No fue posible comprobar el acceso administrativo."
      );

    });

  }, []);

  function cambiarTema() {

    const siguiente = !claro;

    setClaro(siguiente);

    try {

      localStorage.setItem(
        "fp-maestro-tema",
        siguiente ? "claro" : "oscuro"
      );

    } catch {}

  }

  async function iniciarSesion(
    e: FormEvent
  ) {

    e.preventDefault();

    await ejecutar(async () => {

      const { error } =
        await supabase.auth.signInWithPassword({

          email: correo.trim(),

          password: clave,

        });

      setClave("");

      if (error) {

        informar(
          "Correo o contraseña incorrectos, o acceso temporalmente no disponible."
        );

        return;

      }

      await revisarAcceso();

    });

  }

  async function solicitarRecuperacion(
    e: FormEvent
  ) {

    e.preventDefault();

    await ejecutar(async () => {

      const { error } =
        await supabase.auth.resetPasswordForEmail(

          correo.trim(),

          {
            redirectTo:
              window.location.origin +
              "/maestro/acceso?recuperar=1",
          }

        );

      if (error) {

        informar(
          "No pudimos procesar la solicitud. Inténtalo más tarde."
        );

        return;

      }

      informar(
        "Si el correo está registrado, recibirás un enlace de recuperación. Ábrelo en el mismo navegador.",
        true
      );

    });

  }

  async function comprobarIdentidad() {

    const { data, error } =
      await supabase.auth.getUser();

    if (
      error ||
      !data.user ||
      data.user.id !== usuarioMaestro.current
    ) {

      throw new Error(
        "Identidad no valida"
      );

    }

    return consultarPermiso();

  }

  async function configurarMFA() {

    await ejecutar(async () => {

      const permiso =
        await comprobarIdentidad();

      if (permiso !== "mfa_required") {

        await revisarAcceso();

        return;

      }

      const factores =
        await supabase.auth.mfa.listFactors();

      if (factores.error) {
        throw factores.error;
      }

      const existentes = factores.data.totp
        .filter(item => item.status === "verified")
        .map((item, i) => ({
          id: item.id,
          nombre: item.friendly_name || "Autenticador " + (i + 1)
        }));

      if (existentes.length > 0) {

        setFactoresDisponibles(existentes);
        setFactor(existentes[0].id);

        setVista("verificar");

        return;

      }

      const { data, error } =
        await supabase.auth.mfa.enroll({

          factorType: "totp",

        });

      if (error) {
        throw error;
      }

      setFactor(data.id);

      setUri(data.totp.uri);

      setSecreto(data.totp.secret);

      setVista("verificar");

    });

  }

  async function verificarCodigo(
    e: FormEvent
  ) {

    e.preventDefault();

    await ejecutar(async () => {

      if (
        !/^\d{6}$/.test(codigo) ||
        !factor
      ) {

        informar(
          "Introduce un código de seis dígitos."
        );

        return;

      }

      const permiso =
        await comprobarIdentidad();

      if (permiso !== "mfa_required") {

        await revisarAcceso();

        return;

      }

      const { error } =
        await supabase.auth.mfa.challengeAndVerify({

          factorId: factor,

          code: codigo,

        });

      setCodigo("");

      if (error) {

        informar(
          "Código incorrecto o vencido. Introduce el código actual."
        );

        return;

      }

      await revisarAcceso();

    });

  }

  async function actualizarClave(
    e: FormEvent
  ) {

    e.preventDefault();

    await ejecutar(async () => {

      if (clave.length < 12) {

        informar(
          "La nueva contraseña debe tener al menos 12 caracteres."
        );

        return;

      }

      if (clave !== confirmacion) {

        informar(
          "Las contraseñas no coinciden."
        );

        return;

      }

      const permiso =
        await comprobarIdentidad();

      if (permiso !== "authorized") {

        await revisarAcceso();

        return;

      }

      const { error } =
        await supabase.auth.updateUser({

          password: clave,

        });

      if (error) {

        informar(
          "No pudimos actualizar la contraseña."
        );

        return;

      }

      setClave("");

      setConfirmacion("");

      limpiarRecuperacion();

      limpiarFactor();

      // Cerrar sesiones de esta identidad maestra,
      // sin cambiar la identidad del negocio.

      const push=await prepareAuthPushLogout(async()=>{
        const {data,error}=await supabase.auth.getSession();
        return !error&&data.session?{accessToken:data.session.access_token,userId:data.session.user.id}:null;
      },{profile:"master",businessId:null,customerId:null},usuarioMaestro.current||null);

      const salida =
        await supabase.auth.signOut({

          scope: "global",

        });

      await push.finish(!salida.error);

      if (salida.error) {

        setVista("error");

        informar(
          "Contraseña actualizada. Cierra la sesión antes de ingresar nuevamente."
        );

        return;

      }

      usuarioMaestro.current = "";

      setVista("acceso");

      informar(
        "Contraseña actualizada correctamente. Inicia sesión nuevamente.",
        true
      );

    });

  }

  async function cerrarSesion() {

    await ejecutar(async () => {

      const push=await prepareAuthPushLogout(async()=>{
        const {data,error}=await supabase.auth.getSession();
        return !error&&data.session?{accessToken:data.session.access_token,userId:data.session.user.id}:null;
      },{profile:"master",businessId:null,customerId:null},usuarioMaestro.current||null);

      const { error } =
        await supabase.auth.signOut({

          scope: "local",

        });

      await push.finish(!error);

      if (error) {
        throw error;
      }

      limpiarRecuperacion();

      limpiarFactor();

      usuarioMaestro.current = "";

      setClave("");

      setConfirmacion("");

      setVista("acceso");

    });

  }

  return (

    <main
      className={
        `fp-master ${claro ? "claro" : ""}`
      }
    >

      <section className="fp-card">

        <header className="fp-header">

          <div className="fp-logo">
            <ShieldCheck size={29}/>
            FidelizaPRO
          </div>

          <button
            type="button"
            className="fp-icono"
            aria-label="Cambiar apariencia"
            onClick={cambiarTema}
          >
            {claro
              ? <Moon size={21}/>
              : <Sun size={21}/>}
          </button>

        </header>

        <div className="fp-identidad">

          <div className="fp-escudo">
            <ShieldCheck size={38}/>
          </div>

          <span className="fp-etiqueta">
            ACCESO ADMINISTRATIVO PRIVADO
          </span>

          <h1>Panel Maestro</h1>

          <p>
            Administración de la plataforma FidelizaPRO
          </p>

        </div>

        {vista === "cargando" && (

          <p
            className="fp-centro"
            role="status"
          >
            Verificando acceso seguro...
          </p>

        )}

        {vista === "acceso" && (

          <form onSubmit={iniciarSesion}>

            <label htmlFor="correo">
              Correo electrónico
            </label>

            <div className="fp-campo">

              <Mail size={20}/>

              <input
                id="correo"
                type="email"
                autoComplete="username"
                placeholder="Correo del administrador"
                value={correo}
                onChange={(e) =>
                  setCorreo(e.target.value)
                }
                required
              />

            </div>

            <label htmlFor="clave">
              Contraseña
            </label>

            <div className="fp-campo">

              <LockKeyhole size={20}/>

              <input
                id="clave"
                type={
                  visible
                    ? "text"
                    : "password"
                }
                autoComplete="current-password"
                placeholder="Ingresa tu contraseña"
                value={clave}
                onChange={(e) =>
                  setClave(e.target.value)
                }
                required
              />

              <button
                type="button"
                className="fp-ojo"
                aria-label="Mostrar u ocultar contraseña"
                onClick={() =>
                  setVisible(!visible)
                }
              >
                {visible
                  ? <EyeOff size={20}/>
                  : <Eye size={20}/>}
              </button>

            </div>

            <button
              className="fp-principal"
              disabled={ocupado}
              type="submit"
            >
              {ocupado
                ? "Verificando..."
                : "Iniciar sesión"}

              <ArrowRight size={19}/>
            </button>

            <button
              type="button"
              className="fp-enlace"
              disabled={ocupado}
              onClick={() => {

                setMensaje("");

                setClave("");

                setVista("recuperar");

              }}
            >
              ¿Olvidaste tu contraseña?
            </button>

          </form>

        )}

        {vista === "recuperar" && (

          <form onSubmit={solicitarRecuperacion}>

            <h2>Recuperar contraseña</h2>

            <p>
              Solicita un enlace privado en el correo
              asociado a tu cuenta de administrador.
            </p>

            <label htmlFor="correoRecuperar">
              Correo electrónico
            </label>

            <div className="fp-campo">

              <Mail size={20}/>

              <input
                id="correoRecuperar"
                type="email"
                autoComplete="email"
                value={correo}
                onChange={(e) =>
                  setCorreo(e.target.value)
                }
                required
              />

            </div>

            <button
              type="submit"
              className="fp-principal"
              disabled={ocupado}
            >
              {ocupado
                ? "Procesando..."
                : "Enviar enlace"}
            </button>

            <button
              type="button"
              className="fp-secundario"
              disabled={ocupado}
              onClick={() => {

                setMensaje("");

                setVista("acceso");

              }}
            >
              <ArrowLeft size={18}/>
              Volver a iniciar sesión
            </button>

          </form>

        )}

        {vista === "configurar" && (

          <div className="fp-bloque">

            <Smartphone
              size={35}
              color="#14B8A6"
            />

            <h2>Protege tu cuenta</h2>

            <p>
              Configura una aplicación de autenticación
              para proteger el acceso al Panel Maestro.
            </p>

            <button
              type="button"
              className="fp-principal"
              disabled={ocupado}
              onClick={configurarMFA}
            >
              Configurar doble autenticación
            </button>

          </div>

        )}

        {vista === "verificar" && (

          <form onSubmit={verificarCodigo}>

            <h2>Doble autenticación</h2>

            {uri && (

              <>

                <p>
                  Escanea este código con tu aplicación
                  de autenticación.
                </p>

                <div className="fp-qr">

                  <QRCodeSVG
                    value={uri}
                    size={190}
                    marginSize={4}
                  />

                </div>

                <details className="fp-detalles">

                  <summary>
                    Configuración manual
                  </summary>

                  <code>{secreto}</code>

                  <small>
                    No compartas esta clave con nadie.
                  </small>

                </details>

              </>

            )}

            {!uri && factoresDisponibles.length > 1 && (
              <>
                <label htmlFor="factorMaestro">Selecciona tu autenticador</label>
                <select
                  id="factorMaestro"
                  className="fp-selector-factor"
                  value={factor}
                  disabled={ocupado}
                  onChange={e => {
                    setFactor(e.target.value);
                    setCodigo("");
                    setMensaje("");
                  }}
                >
                  {factoresDisponibles.map(f => (
                    <option key={f.id} value={f.id}>{f.nombre}</option>
                  ))}
                </select>
                <p>Si no tienes tu autenticador habitual, utiliza el de respaldo que configuraste.</p>
              </>
            )}

            <label htmlFor="codigo">
              Código de seguridad
            </label>

            <input
              className="fp-codigo"
              id="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength={6}
              value={codigo}
              onChange={(e) =>
                setCodigo(
                  e.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6)
                )
              }
              required
            />

            <button
              type="submit"
              className="fp-principal"
              disabled={
                ocupado ||
                codigo.length !== 6
              }
            >
              {ocupado
                ? "Verificando..."
                : "Verificar identidad"}
            </button>

          </form>

        )}

        {vista === "nueva" && (

          <form onSubmit={actualizarClave}>

            <h2>Crear nueva contraseña</h2>

            <p>
              Utiliza una contraseña de al menos
              12 caracteres.
            </p>

            <label htmlFor="nuevaClave">
              Nueva contraseña
            </label>

            <div className="fp-campo">

              <LockKeyhole size={20}/>

              <input
                id="nuevaClave"
                type={
                  visible
                    ? "text"
                    : "password"
                }
                autoComplete="new-password"
                minLength={12}
                value={clave}
                onChange={(e) =>
                  setClave(e.target.value)
                }
                required
              />

              <button
                type="button"
                className="fp-ojo"
                aria-label="Mostrar u ocultar contraseña"
                onClick={() =>
                  setVisible(!visible)
                }
              >
                {visible
                  ? <EyeOff size={20}/>
                  : <Eye size={20}/>}
              </button>

            </div>

            <label htmlFor="confirmacion">
              Confirmar nueva contraseña
            </label>

            <div className="fp-campo">

              <LockKeyhole size={20}/>

              <input
                id="confirmacion"
                type={
                  visible
                    ? "text"
                    : "password"
                }
                autoComplete="new-password"
                value={confirmacion}
                onChange={(e) =>
                  setConfirmacion(e.target.value)
                }
                required
              />

            </div>

            <button
              type="submit"
              className="fp-principal"
              disabled={ocupado}
            >
              Guardar nueva contraseña
            </button>

          </form>

        )}

        {vista === "autorizado" && (

          <div className="fp-bloque">

            <CheckCircle2
              size={44}
              color="#14B8A6"
            />

            <h2>Identidad verificada</h2>

            <p>
              Tu cuenta dispone de autorización
              administrativa.
            </p>

            <a
              className="fp-principal"
              href="/maestro"
            >
              Entrar al Panel Maestro
              <ArrowRight size={18}/>
            </a>

          </div>

        )}

        {vista === "denegado" && (

          <div className="fp-bloque">

            <AlertCircle
              size={38}
              color="#F5B942"
            />

            <h2>Acceso restringido</h2>

            <p>
              Esta cuenta no dispone de autorización
              para administrar FidelizaPRO.
            </p>

            <a
              className="fp-secundario"
              href="/panel"
            >
              Volver al panel del negocio
            </a>

          </div>

        )}

        {vista === "error" && (

          <div className="fp-bloque">

            <AlertCircle
              size={35}
              color="#F5B942"
            />

            <h2>Acceso no disponible</h2>

            <button
              type="button"
              className="fp-secundario"
              disabled={ocupado}
              onClick={() =>
                ejecutar(revisarAcceso)
              }
            >
              Intentar nuevamente
            </button>

          </div>

        )}

        {mensaje && (

          <div
            role="status"
            className={
              correcto
                ? "fp-mensaje exito"
                : "fp-mensaje aviso"
            }
          >

            {correcto
              ? <CheckCircle2 size={20}/>
              : <AlertCircle size={20}/>}

            <span>{mensaje}</span>

          </div>

        )}

        {[
          "configurar",
          "verificar",
          "nueva",
          "autorizado",
          "denegado",
          "error",
        ].includes(vista) && (

          <button
            type="button"
            className="fp-secundario"
            disabled={ocupado}
            onClick={cerrarSesion}
          >

            <LogOut size={18}/>

            {vista === "denegado"
              ? "Cambiar cuenta maestra"
              : "Cerrar sesión maestra"}

          </button>

        )}

        <div className="fp-seguridad">

          <ShieldCheck size={27}/>

          <div>

            <strong>Acceso protegido</strong>

            <small>
              Exclusivo para administradores autorizados.
              Doble autenticación obligatoria.
            </small>

          </div>

        </div>

        <footer>
          FidelizaPRO · Administración de plataforma
        </footer>

      </section>

      <style>{CSS}</style>

    </main>

  );

}

const CSS = `
.fp-master{
  --fondo:#111827;
  --tarjeta:#1E293B;
  --texto:#F8FAFC;
  --suave:#A5B4C8;
  --borde:#3B495D;
  --campo:#111827;
  --marca:#14B8A6;
  min-height:100vh;
  min-height:100dvh;
  display:flex;
  justify-content:center;
  align-items:center;
  padding:24px 14px;
  background:var(--fondo);
  color:var(--texto);
  font-family:Arial,sans-serif;
  color-scheme:dark;
}

.fp-master.claro{
  --fondo:#F1F5F9;
  --tarjeta:#FFFFFF;
  --texto:#172033;
  --suave:#475569;
  --borde:#CBD5E1;
  --campo:#F8FAFC;
  --marca:#0F766E;
  color-scheme:light;
}

.fp-master *{
  box-sizing:border-box;
}

.fp-card{
  width:100%;
  max-width:460px;
  display:grid;
  gap:20px;
  background:var(--tarjeta);
  border:1px solid var(--borde);
  border-radius:22px;
  padding:24px;
  box-shadow:0 18px 65px rgba(0,0,0,.15);
  min-width:0;
}

.fp-header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  padding-bottom:16px;
  border-bottom:1px solid var(--borde);
}

.fp-logo{
  color:var(--marca);
  display:flex;
  gap:8px;
  align-items:center;
  font-weight:800;
  font-size:22px;
}

.fp-icono,.fp-ojo{
  display:grid;
  place-items:center;
  cursor:pointer;
  background:transparent;
  color:var(--texto);
  border:none;
  padding:9px;
}

.fp-icono{
  border:1px solid var(--borde);
  border-radius:10px;
}

.fp-identidad{
  text-align:center;
  display:grid;
  justify-items:center;
  gap:12px;
}

.fp-escudo{
  background:rgba(37,99,235,.12);
  color:#F5B942;
  border:1px solid rgba(245,185,66,.3);
  border-radius:22px;
  width:76px;
  height:76px;
  display:grid;
  place-items:center;
}

.fp-etiqueta{
  color:#F5B942;
  background:#40351F;
  font-size:10px;
  font-weight:700;
  letter-spacing:.7px;
  border-radius:20px;
  padding:7px 12px;
}

.fp-card h1{
  font-size:29px;
  margin:0;
}

.fp-card h2{
  font-size:21px;
  margin:0;
  line-height:1.35;
}

.fp-card p,.fp-card small{
  color:var(--suave);
  margin:0;
  font-size:14px;
  line-height:1.6;
}

.fp-card form,.fp-bloque{
  display:grid;
  gap:12px;
}

.fp-card label{
  font-size:14px;
  font-weight:600;
}

.fp-campo{
  display:flex;
  align-items:center;
  gap:10px;
  min-width:0;
  border:1px solid var(--borde);
  border-radius:12px;
  background:var(--campo);
  padding:0 12px;
  color:var(--suave);
}

.fp-campo svg{
  flex-shrink:0;
}

.fp-campo:focus-within{
  border-color:var(--marca);
}

.fp-card input{
  min-width:0;
  width:100%;
  padding:15px 0;
  background:none;
  color:var(--texto);
  border:0;
  font-size:16px;
  outline:none;
}

.fp-principal,.fp-secundario,.fp-enlace{
  width:100%;
  min-height:46px;
  margin:0;
  display:flex;
  align-items:center;
  justify-content:center;
  gap:9px;
  padding:13px;
  border-radius:11px;
  font-size:15px;
  font-weight:700;
  text-align:center;
  cursor:pointer;
  text-decoration:none;
  line-height:1.4;
}

.fp-principal{
  background:#0F766E;
  color:#FFFFFF;
  border:1px solid #0F766E;
}

.fp-principal:hover{
  background:#115E59;
}

.fp-secundario{
  background:transparent;
  color:var(--texto);
  border:1px solid var(--borde);
}

.fp-enlace{
  background:none;
  border:0;
  color:var(--marca);
}

.fp-card button:disabled{
  opacity:.5;
  cursor:not-allowed;
}

.fp-card button:focus-visible,
.fp-card a:focus-visible{
  outline:3px solid #2563EB;
  outline-offset:3px;
}

.fp-selector-factor{
  width:100%;min-height:46px;padding:10px 12px;
  border:1px solid var(--borde);border-radius:10px;
  background:var(--campo);color:var(--texto);font-size:15px;
}
.fp-selector-factor:focus-visible{outline:3px solid #2563EB}
.fp-card .fp-codigo{
  padding:16px;
  letter-spacing:10px;
  text-align:center;
  font-size:28px;
  border:1px solid var(--borde);
  background:var(--campo);
  border-radius:12px;
}

.fp-qr{
  width:fit-content;
  margin:auto;
  padding:10px;
  background:white;
  border-radius:12px;
}

.fp-detalles{
  padding:12px;
  border:1px solid var(--borde);
  border-radius:10px;
  font-size:13px;
}

.fp-detalles code{
  display:block;
  padding:12px 0;
  overflow-wrap:anywhere;
}

.fp-bloque{
  text-align:center;
  justify-items:center;
}

.fp-centro{
  text-align:center;
}

.fp-mensaje{
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:13px;
  border-radius:11px;
  font-size:14px;
  line-height:1.5;
}

.fp-mensaje svg{
  flex-shrink:0;
}

.fp-mensaje.exito{
  color:#BBF7D0;
  background:#14532D;
}

.fp-mensaje.aviso{
  color:#FDE68A;
  background:#713F12;
}

.fp-seguridad{
  border-top:1px solid var(--borde);
  padding-top:17px;
  display:flex;
  gap:12px;
  align-items:center;
}

.fp-seguridad svg{
  flex-shrink:0;
  color:var(--marca);
}

.fp-seguridad strong{
  display:block;
  font-size:14px;
  margin-bottom:4px;
}

.fp-seguridad small{
  display:block;
  font-size:12px;
}

.fp-card footer{
  color:var(--suave);
  font-size:11px;
  text-align:center;
  line-height:1.5;
}

@media(max-width:420px){

  .fp-card{
    padding:19px;
    gap:18px;
    border-radius:18px;
  }

  .fp-logo{
    font-size:20px;
  }

}
`;
