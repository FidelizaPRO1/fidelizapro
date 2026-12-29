// FidelizaPRO
// FP-24.2.3.2.3.4
// Renovacion exclusiva de la sesion del Panel Maestro.

import { createServerClient } from "@supabase/ssr";

import {
  NextResponse,
  type NextRequest,
} from "next/server";

const SESION_MAESTRA =
  "fp-maestro-auth-v1";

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

function protegerRespuesta(
  respuesta: NextResponse
) {

  // Evitar el almacenamiento compartido
  // de respuestas administrativas privadas.

  respuesta.headers.set(
    "Cache-Control",
    "private, no-store, max-age=0"
  );

  respuesta.headers.set(
    "Pragma",
    "no-cache"
  );

  respuesta.headers.set(
    "Expires",
    "0"
  );

  respuesta.headers.set(
    "X-Robots-Tag",
    "noindex, nofollow"
  );

  return respuesta;

}

export async function middleware(
  request: NextRequest
) {

  const ruta =
    request.nextUrl.pathname;

  // No intervenir en el panel del negocio,
  // consumidor final ni otras interfaces.

  if (
    ruta !== "/maestro" &&
    !ruta.startsWith("/maestro/")
  ) {

    return NextResponse.next();

  }

  let respuesta =
    NextResponse.next({

      request,

    });

  const tieneSesion =
    request.cookies.getAll().some(
      (cookie) =>

        (
          cookie.name === SESION_MAESTRA

          || cookie.name.startsWith(
            SESION_MAESTRA + "."
          )
        )

        && cookie.value.length > 0

    );

  // Sin sesion no hay tokens que renovar.
  // El acceso existente administra el inicio
  // de sesion y la recuperacion.

  if (!tieneSesion) {

    return protegerRespuesta(
      respuesta
    );

  }

  try {

    const supabase = createServerClient(

      process.env.NEXT_PUBLIC_SUPABASE_URL!,

      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,

      {

        cookieOptions: {

          name: SESION_MAESTRA,

          path: "/maestro",

          sameSite: "lax",

          secure:
            process.env.NODE_ENV ===
            "production",

        },

        auth: {

          storageKey: SESION_MAESTRA,

          persistSession: true,

        },

        cookies: {

          getAll() {

            return request.cookies
              .getAll()
              .filter(
                (cookie) =>

                  perteneceASesionMaestra(
                    cookie.name
                  )

              );

          },

          setAll(cookiesToSet) {

            // Procesar exclusivamente las cookies
            // de autenticacion maestra.

            const autorizadas =
              cookiesToSet.filter(
                (cookie) =>

                  perteneceASesionMaestra(
                    cookie.name
                  )

              );

            if (
              autorizadas.length === 0
            ) {

              return;

            }

            const anteriores =
              respuesta.cookies.getAll();

            // Actualizar la solicitud que recibiran
            // los componentes del servidor.

            for (
              const cookie of autorizadas
            ) {

              request.cookies.set(
                cookie.name,
                cookie.value
              );

            }

            respuesta =
              NextResponse.next({

                request,

              });

            // Conservar escrituras previas realizadas
            // durante esta misma solicitud.

            for (
              const cookie of anteriores
            ) {

              respuesta.cookies.set(
                cookie
              );

            }

            // Entregar las cookies renovadas
            // al navegador.

            for (
              const cookie of autorizadas
            ) {

              respuesta.cookies.set(

                cookie.name,

                cookie.value,

                {

                  ...cookie.options,

                  path: "/maestro",

                  sameSite: "lax",

                  secure:
                    process.env.NODE_ENV ===
                    "production",

                }

              );

            }

          },

        },

      }

    );

    // Comprobar identidad y permitir al SDK renovar
    // la sesion cuando corresponda.

    await supabase.auth.getUser();

  } catch {

    // No conceder acceso por un fallo de renovacion.
    // La comprobacion obligatoria del Panel Maestro
    // permanece activa en el servidor y Supabase.

  }

  return protegerRespuesta(
    respuesta
  );

}

// Ejecutar exclusivamente en el Panel Maestro.

export const config = {

  matcher: [
    "/maestro/:path*",
  ],

};
