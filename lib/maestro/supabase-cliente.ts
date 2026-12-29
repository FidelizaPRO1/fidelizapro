"use client";

// FidelizaPRO
// FP-24.2.3.2.3.1
// Cliente de autenticacion exclusivo del Panel Maestro.

import { createBrowserClient } from "@supabase/ssr";

const SESION_MAESTRA = "fp-maestro-auth-v1";

function nuevoClienteMaestro() {
  return createBrowserClient(

    process.env.NEXT_PUBLIC_SUPABASE_URL!,

    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,

    {
      // No reutilizar el cliente del panel comercial.

      isSingleton: false,

      // Almacenamiento independiente de la cuenta maestra.

      cookieOptions: {
        name: SESION_MAESTRA,
        path: "/maestro",
        sameSite: "lax",
        secure:
          process.env.NODE_ENV === "production",
      },

      auth: {
        storageKey: SESION_MAESTRA,
        persistSession: true,
      },
    }
  );
}

let clienteMaestro:
  | ReturnType<typeof nuevoClienteMaestro>
  | undefined;

export function createMasterBrowserClient() {

  // Evitar compartir instancias entre solicitudes
  // durante la renderizacion del servidor.

  if (typeof window === "undefined") {
    return nuevoClienteMaestro();
  }

  // Reutilizar exclusivamente la instancia maestra.

  if (!clienteMaestro) {
    clienteMaestro = nuevoClienteMaestro();
  }

  return clienteMaestro;
}
