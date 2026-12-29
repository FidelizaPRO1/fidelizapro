import "server-only";

// FidelizaPRO
// FP-24.2.3.2.3.2
// Autenticacion del servidor exclusiva del Panel Maestro.

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const SESION_MAESTRA = "fp-maestro-auth-v1";

function perteneceASesionMaestra(
  nombre: string
): boolean {

  return (

    nombre === SESION_MAESTRA

    || nombre.startsWith(
      SESION_MAESTRA + "."
    )

    || nombre.startsWith(
      SESION_MAESTRA + "-"
    )

  );
}

export async function createMasterServerClient() {

  const cookieStore = await cookies();

  return createServerClient(

    process.env.NEXT_PUBLIC_SUPABASE_URL!,

    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,

    {

      // Identificador exclusivo del Panel Maestro.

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

      cookies: {

        getAll() {

          // No leer las cookies de las cuentas comerciales.

          return cookieStore.getAll().filter(
            (cookie) =>
              perteneceASesionMaestra(cookie.name)
          );
        },

        setAll(cookiesToSet) {

          try {

            for (const cookie of cookiesToSet) {

              // Impedir modificaciones de cookies
              // ajenas a la autenticacion maestra.

              if (
                !perteneceASesionMaestra(
                  cookie.name
                )
              ) {
                continue;
              }

              cookieStore.set(
                cookie.name,
                cookie.value,
                {
                  ...cookie.options,

                  path: "/maestro",

                  sameSite: "lax",

                  secure:
                    process.env.NODE_ENV === "production",
                }
              );

            }

          } catch {

            // Los componentes de servidor de solo
            // lectura no pueden modificar cookies.
            // Las escrituras se realizan desde los
            // flujos autorizados de autenticacion.

          }

        },

      },

    }

  );
}
