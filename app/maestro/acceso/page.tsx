"use client";

// FidelizaPRO
// FP-24.2.1.3.2
// Acceso independiente del propietario maestro

import {
    useState,
    useEffect,
    useMemo,
    useCallback,
    useRef,
    type FormEvent,
} from "react";

import Link from "next/link";

import {
    ShieldCheck,
    LockKeyhole,
    Mail,
    Sun,
    Moon,
    Eye,
    EyeOff,
    Smartphone,
    ArrowRight,
} from "lucide-react";

import { QRCodeSVG } from "qrcode.react";
import { createClient } from "@/lib/supabase/client";

type Vista =
    | "cargando"
    | "login"
    | "otra_cuenta"
    | "configurar"
    | "verificar"
    | "autorizado"
    | "error";

type Factor = {
    id: string;
    nombre: string;
};

type RegistroMFA = {
    id: string;
    uri: string;
    secret: string;
};

export default function AccesoMaestroPage() {

    const supabase = useMemo(
        () => createClient(),
        []
    );

    const bloqueo = useRef(false);

    const [vista, setVista] =
        useState<Vista>("cargando");

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [mostrar, setMostrar] = useState(false);

    const [oscuro, setOscuro] = useState(true);
    const [ocupado, setOcupado] = useState(false);
    const [mensaje, setMensaje] = useState("");

    const [maestroId, setMaestroId] = useState("");
    const [factores, setFactores] =
        useState<Factor[]>([]);

    const [factorId, setFactorId] = useState("");
    const [registro, setRegistro] =
        useState<RegistroMFA | null>(null);

    const [codigo, setCodigo] = useState("");

    const consultar = useCallback(async () => {

        try {

            setRegistro(null);
            setCodigo("");
            setFactores([]);
            setFactorId("");
            setMaestroId("");

            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (!user) {
                setVista("login");
                return;
            }

            if (authError) {
                throw new Error("auth_error");
            }

            const { data, error } =
                await supabase.rpc(
                    "fp_master_access_v1"
                );

            if (error) {
                throw new Error("access_error");
            }

            if (data === "denied") {
                setVista("otra_cuenta");
                return;
            }

            if (data === "authorized") {
                setVista("autorizado");
                return;
            }

            if (data !== "mfa_required") {
                throw new Error("unknown_access");
            }

            setMaestroId(user.id);

            const lista =
                await supabase.auth.mfa.listFactors();

            if (lista.error) {
                throw new Error("factor_error");
            }

            const disponibles = lista.data.totp
                .filter(f => f.status === "verified")
                .map(f => ({
                    id: f.id,
                    nombre:
                        f.friendly_name ||
                        "Aplicación autenticadora",
                }));

            setFactores(disponibles);

            if (disponibles.length > 0) {

                setFactorId(disponibles[0].id);
                setVista("verificar");

            } else {

                const otroFactor =
                    lista.data.all.some(
                        f => f.status === "verified"
                    );

                if (otroFactor) {
                    throw new Error("other_factor");
                }

                setVista("configurar");

            }

        } catch {

            setMensaje(
                "No pudimos verificar el acceso. " +
                "Inténtalo nuevamente."
            );

            setVista("error");

        }

    }, [supabase]);

    useEffect(() => {
        void consultar();
    }, [consultar]);

    useEffect(() => {

        try {

            const tema = localStorage.getItem(
                "fp-master-theme"
            );

            if (tema === "light") {
                setOscuro(false);
            }

        } catch {}

    }, []);

    function cambiarTema() {

        const siguiente = !oscuro;

        setOscuro(siguiente);

        try {

            localStorage.setItem(
                "fp-master-theme",
                siguiente ? "dark" : "light"
            );

        } catch {}

    }

    async function ejecutar(
        tarea: () => Promise<void>
    ) {

        if (bloqueo.current) return;

        bloqueo.current = true;
        setOcupado(true);
        setMensaje("");

        try {

            await tarea();

        } catch {

            setMensaje(
                "No fue posible completar el proceso. " +
                "Revisa los datos e inténtalo nuevamente."
            );

        } finally {

            bloqueo.current = false;
            setOcupado(false);

        }

    }

    async function ingresar(e: FormEvent) {

        e.preventDefault();

        await ejecutar(async () => {

            // No sustituir una sesión comercial existente.

            const actual =
                await supabase.auth.getUser();

            if (actual.data.user) {

                await consultar();
                return;

            }

            const resultado =
                await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password,
                });

            setPassword("");

            if (resultado.error) {

                setMensaje(
                    "No pudimos iniciar sesión. " +
                    "Verifica tu correo y contraseña."
                );

                return;

            }

            await consultar();

        });

    }

    // Verificar nuevamente identidad y permiso
    // antes de cualquier acción de MFA.

    async function validarCuentaMFA() {

        const {
            data: { user },
            error,
        } = await supabase.auth.getUser();

        if (
            error ||
            !user ||
            !maestroId ||
            user.id !== maestroId
        ) {

            throw new Error("session_changed");

        }

        const acceso = await supabase.rpc(
            "fp_master_access_v1"
        );

        if (
            acceso.error ||
            acceso.data !== "mfa_required"
        ) {

            throw new Error("access_changed");

        }

    }

    async function configurarMFA() {

        await ejecutar(async () => {

            await validarCuentaMFA();

            const lista =
                await supabase.auth.mfa.listFactors();

            if (lista.error) {
                throw new Error("factor_error");
            }

            if (
                lista.data.all.some(
                    f => f.status === "verified"
                )
            ) {

                await consultar();
                return;

            }

            const resultado =
                await supabase.auth.mfa.enroll({
                    factorType: "totp",
                });

            if (resultado.error) {
                throw new Error("enroll_error");
            }

            setRegistro({
                id: resultado.data.id,
                uri: resultado.data.totp.uri,
                secret: resultado.data.totp.secret,
            });

            setFactorId(resultado.data.id);
            setVista("verificar");

        });

    }

    async function verificarMFA(e: FormEvent) {

        e.preventDefault();

        await ejecutar(async () => {

            if (!/^\d{6}$/.test(codigo)) {

                setMensaje(
                    "Introduce el código de seis dígitos."
                );

                return;

            }

            await validarCuentaMFA();

            if (!factorId) {
                throw new Error("missing_factor");
            }

            const resultado =
                await supabase.auth.mfa
                    .challengeAndVerify({
                        factorId,
                        code: codigo,
                    });

            setCodigo("");

            if (resultado.error) {

                setMensaje(
                    "Código incorrecto o vencido. " +
                    "Utiliza uno nuevo de tu autenticador."
                );

                return;

            }

            setRegistro(null);

            // No confiar solamente en la respuesta visual:
            // volver a comprobar el permiso en la base.

            await consultar();

        });

    }

    async function cerrarSesion() {

        await ejecutar(async () => {

            const { error } =
                await supabase.auth.signOut({
                    scope: "local",
                });

            if (error) {
                throw new Error("signout_error");
            }

            setRegistro(null);
            setCodigo("");
            setPassword("");
            setMaestroId("");
            setFactorId("");
            setFactores([]);
            setVista("login");

        });

    }

    return (

        <main
            className={
                "fpma " +
                (oscuro ? "dark" : "light")
            }
        >

            <section className="fpma-card">

                <header className="fpma-header">

                    <strong>FidelizaPRO</strong>

                    <button
                        type="button"
                        className="fpma-icon"
                        aria-label="Cambiar apariencia"
                        onClick={cambiarTema}
                    >

                        {oscuro
                            ? <Sun size={20}/>
                            : <Moon size={20}/>}

                    </button>

                </header>

                <div className="fpma-shield">

                    <ShieldCheck size={38}/>

                </div>

                <h1>Panel Maestro</h1>

                <p className="fpma-subtitle">

                    Administración privada de FidelizaPRO

                </p>

                {vista === "cargando" && (

                    <p className="fpma-note">
                        Verificando seguridad del acceso...
                    </p>

                )}

                {vista === "login" && (

                    <form onSubmit={ingresar}>

                        <label htmlFor="master-email">
                            Correo electrónico
                        </label>

                        <div className="fpma-field">

                            <Mail size={19}/>

                            <input
                                id="master-email"
                                type="email"
                                autoComplete="username"
                                value={email}
                                onChange={e =>
                                    setEmail(e.target.value)
                                }
                                placeholder="Tu correo"
                                required
                            />

                        </div>

                        <label htmlFor="master-password">
                            Contraseña
                        </label>

                        <div className="fpma-field">

                            <LockKeyhole size={19}/>

                            <input
                                id="master-password"
                                type={
                                    mostrar
                                        ? "text"
                                        : "password"
                                }
                                autoComplete={
                                    "current-password"
                                }
                                value={password}
                                onChange={e =>
                                    setPassword(e.target.value)
                                }
                                placeholder="Tu contraseña"
                                required
                            />

                            <button
                                type="button"
                                className="fpma-icon"
                                aria-label={
                                    mostrar
                                        ? "Ocultar contraseña"
                                        : "Mostrar contraseña"
                                }
                                onClick={() =>
                                    setMostrar(!mostrar)
                                }
                            >
                                {mostrar
                                    ? <EyeOff size={19}/>
                                    : <Eye size={19}/>}
                            </button>

                        </div>

                        <button
                            className="fpma-primary"
                            disabled={ocupado}
                        >
                            {ocupado
                                ? "Verificando..."
                                : "Iniciar sesión"}

                            <ArrowRight size={19}/>

                        </button>

                    </form>

                )}

                {vista === "otra_cuenta" && (

                    <>

                        <p className="fpma-note">
                            La cuenta activa no tiene
                            autorización maestra.
                            Puedes utilizar otro perfil
                            del navegador para mantener
                            independientes ambas sesiones.
                        </p>

                        <button
                            className="fpma-secondary"
                            onClick={cerrarSesion}
                            disabled={ocupado}
                        >

                            Cerrar sesión de este navegador

                        </button>

                    </>

                )}

                {vista === "configurar" && (

                    <>

                        <div className="fpma-note">

                            <Smartphone size={22}/>

                            Configura una aplicación
                            autenticadora para proteger
                            tu cuenta administrativa.

                        </div>

                        <button
                            className="fpma-primary"
                            onClick={configurarMFA}
                            disabled={ocupado}
                        >

                            {ocupado
                                ? "Preparando..."
                                : "Configurar doble autenticación"}

                        </button>

                    </>

                )}

                {vista === "verificar" && (

                    <form onSubmit={verificarMFA}>

                        {registro && (

                            <>

                                <p className="fpma-note">
                                    Escanea el código QR
                                    con tu aplicación autenticadora.
                                    No compartas este código.
                                </p>

                                <div className="fpma-qr">

                                    <QRCodeSVG
                                        value={registro.uri}
                                        size={200}
                                        level="M"
                                        marginSize={4}
                                    />

                                </div>

                                <details>

                                    <summary>
                                        Ingresar clave manualmente
                                    </summary>

                                    <p className="fpma-secret">
                                        {registro.secret}
                                    </p>

                                </details>

                            </>

                        )}

                        {!registro && factores.length > 1 && (

                            <label>

                                Autenticador

                                <select
                                    value={factorId}
                                    onChange={e =>
                                        setFactorId(e.target.value)
                                    }
                                >

                                    {factores.map(f => (

                                        <option
                                            key={f.id}
                                            value={f.id}
                                        >
                                            {f.nombre}
                                        </option>

                                    ))}

                                </select>

                            </label>

                        )}

                        <label htmlFor="master-code">
                            Código de verificación
                        </label>

                        <input
                            id="master-code"
                            className="fpma-code"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            value={codigo}
                            maxLength={6}
                            onChange={e =>
                                setCodigo(
                                    e.target.value.replace(
                                        /\D/g,
                                        ""
                                    )
                                )
                            }
                            placeholder="000000"
                            required
                        />

                        <button
                            className="fpma-primary"
                            disabled={
                                ocupado ||
                                codigo.length !== 6
                            }
                        >

                            {ocupado
                                ? "Verificando..."
                                : "Verificar acceso"}

                        </button>

                    </form>

                )}

                {vista === "autorizado" && (

                    <>

                        <div className="fpma-success">

                            <ShieldCheck size={24}/>

                            Identidad y doble autenticación
                            verificadas.

                        </div>

                        <Link
                            className="fpma-primary"
                            href="/maestro"
                        >

                            Ingresar al Panel Maestro

                            <ArrowRight size={19}/>

                        </Link>

                    </>

                )}

                {vista === "error" && (

                    <button
                        className="fpma-secondary"
                        disabled={ocupado}
                        onClick={() => {

                            setMensaje("");
                            void ejecutar(consultar);

                        }}
                    >

                        Volver a verificar

                    </button>

                )}

                {mensaje && (

                    <div
                        className="fpma-error"
                        role="alert"
                    >

                        {mensaje}

                    </div>

                )}

                {(
                    vista === "configurar" ||
                    vista === "verificar" ||
                    vista === "autorizado"
                ) && (

                    <button
                        className="fpma-secondary"
                        onClick={cerrarSesion}
                        disabled={ocupado}
                    >

                        Cerrar sesión

                    </button>

                )}

                <footer className="fpma-footer">

                    <ShieldCheck size={16}/>

                    Acceso administrativo restringido

                </footer>

            </section>

            <style>{CSS}</style>

        </main>

    );

}

const CSS = `
.fpma{
    --bg:#111827;
    --surface:#1E293B;
    --text:#F8FAFC;
    --muted:#CBD5E1;
    --border:#475569;
    min-height:100dvh;
    display:flex;
    justify-content:center;
    align-items:center;
    padding:20px 14px;
    background:var(--bg);
    color:var(--text);
}

.fpma.light{
    --bg:#F1F5F9;
    --surface:#FFFFFF;
    --text:#111827;
    --muted:#475569;
    --border:#CBD5E1;
}

.fpma *{box-sizing:border-box}

.fpma-card{
    width:100%;
    max-width:460px;
    min-width:0;
    display:grid;
    gap:17px;
    background:var(--surface);
    border:1px solid var(--border);
    border-radius:22px;
    padding:clamp(18px,5vw,32px);
    box-shadow:0 16px 44px #00000018;
}

.fpma-header{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
}

.fpma-header strong{
    color:#14B8A6;
    font-size:26px;
    letter-spacing:-1px;
}

.fpma-shield{
    display:grid;
    place-items:center;
    width:76px;
    height:76px;
    margin:2px auto 0;
    border-radius:50%;
    color:#F5B942;
    border:1px solid #F5B942;
    background:#F5B94212;
}

.fpma h1{
    margin:0;
    text-align:center;
    font-size:28px;
}

.fpma-subtitle{
    color:var(--muted);
    text-align:center;
    margin:-8px 0 2px;
    line-height:1.5;
    font
