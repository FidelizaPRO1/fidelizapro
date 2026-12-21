
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function iniciarSesion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (cargando) return;

    setMensaje("");
    setCargando(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error || !data.session || !data.user) {
        setMensaje(
          "No se pudo iniciar sesión. Revisa tu correo y contraseña."
        );

        setCargando(false);
        return;
      }

      // Acceder al panel principal actualizado.
      // La estructura protegida valida nuevamente al usuario.
      window.location.replace("/panel");

    } catch {
      setMensaje(
        "No se pudo completar el inicio de sesión. Inténtalo nuevamente."
      );

      setCargando(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#111827",
      color: "#F9FAFB",
      padding: "24px",
      fontFamily: "Arial, sans-serif"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "420px",
        padding: "32px",
        borderRadius: "18px",
        background: "#1F2937",
        border: "1px solid #374151"
      }}>
        <h1 style={{
          textAlign: "center",
          fontSize: "30px"
        }}>
          <span style={{ color: "#2563EB" }}>Fideliza</span>
          <span style={{ color: "#14B8A6" }}>PRO</span>
        </h1>

        <h2 style={{ textAlign: "center" }}>
          Iniciar sesión
        </h2>

        <p style={{
          textAlign: "center",
          color: "#9CA3AF"
        }}>
          Ingresa a la plataforma de tu negocio.
        </p>

        <form onSubmit={iniciarSesion}>
          <label htmlFor="email">
            Correo electrónico
          </label>

          <input
            id="email"
            required
            type="email"
            autoComplete="email"
            value={email}
            disabled={cargando}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo@ejemplo.com"
            style={estiloInput}
          />

          <label htmlFor="password">
            Contraseña
          </label>

          <input
            id="password"
            required
            type="password"
            autoComplete="current-password"
            value={password}
            disabled={cargando}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Tu contraseña"
            style={estiloInput}
          />

          <button
            type="submit"
            disabled={cargando}
            style={{
              ...estiloBoton,
              opacity: cargando ? 0.65 : 1,
              cursor: cargando ? "wait" : "pointer"
            }}
          >
            {cargando ? "Ingresando..." : "Entrar a mi cuenta"}
          </button>
        </form>

        {mensaje && (
          <p
            role="alert"
            style={{
              color: "#F87171",
              textAlign: "center"
            }}
          >
            {mensaje}
          </p>
        )}

        <p style={{
          textAlign: "center",
          marginTop: "24px",
          color: "#9CA3AF"
        }}>
          ¿Todavía no tienes cuenta?{" "}

          <Link
            href="/registro"
            style={{ color: "#14B8A6" }}
          >
            Regístrate aquí
          </Link>
        </p>
      </div>
    </main>
  );
}

const estiloInput = {
  display: "block",
  width: "100%",
  padding: "13px",
  marginTop: "8px",
  marginBottom: "20px",
  borderRadius: "8px",
  border: "1px solid #4B5563",
  background: "#111827",
  color: "#FFFFFF",
  boxSizing: "border-box" as const
};

const estiloBoton = {
  width: "100%",
  padding: "14px",
  border: "none",
  borderRadius: "8px",
  background: "#2563EB",
  color: "#FFFFFF",
  fontWeight: "bold",
  cursor: "pointer"
};
