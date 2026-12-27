
import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const ENABLE_DELETION: boolean = true;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const BUCKET = "business-brand-images";

function fail(error: string, status: number, code?: string) {

  return NextResponse.json(
    code ? { error, code } : { error },
    { status, headers: { "Cache-Control": "no-store" } }
  );

}

export async function POST(request: NextRequest) {

  try {

    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return fail("Origen no autorizado", 403);
    }

    const supabase = await createClient();

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      return fail("Sesión no válida", 401);
    }

    let body: unknown;

    try {

      body = await request.json();

    } catch {

      return fail("JSON inválido", 400);

    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return fail("Solicitud no válida", 400);
    }

    const { businessId, imagePath, requestId } =
      body as Record<string, unknown>;

    if (

      typeof businessId !== "string" ||
      !UUID.test(businessId) ||

      typeof requestId !== "string" ||
      !UUID.test(requestId) ||

      typeof imagePath !== "string"

    ) {
      return fail("Identificadores no válidos", 400);
    }

    const parts = imagePath.split("/");

    if (

      parts.length !== 3 ||
      parts[0] !== businessId ||

      !["logos", "banners"].includes(parts[1]) ||

      !parts[2].endsWith(".webp") ||
      !UUID.test(parts[2].slice(0, -5))

    ) {
      return fail("Ruta no válida", 400);
    }

    if (!ENABLE_DELETION) {
      return fail("Eliminación temporalmente deshabilitada", 503);
    }

    // Validacion del permiso individual y del rol existente.

    const checkAccess = async () => {

      const [individual, role] = await Promise.all([

        supabase.rpc("fp_team_direct_allowed", {
          p_business: businessId,
          p_permissions: ["negocio"],
        }),

        supabase.rpc("tiene_acceso_activo_fidelizacion", {
          p_business_id: businessId,
          p_admin_only: true,
        }),

      ]);

      if (individual.error || role.error) {

        return fail(
          "No se pudo verificar el permiso. Reintente.",
          503,
          "PERMISSION_UNAVAILABLE"
        );

      }

      if (individual.data !== true || role.data !== true) {

        return fail(
          "No tienes permiso para eliminar esta imagen.",
          403,
          "ACCESS_DENIED"
        );

      }

      return null;

    };

    const accessError = await checkAccess();

    if (accessError) return accessError;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const secret = process.env.SUPABASE_SECRET_KEY;

    if (!url || !secret) {
      return fail("Servicio no configurado", 503);
    }

    const admin = createAdminClient(url, secret, {

      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },

    });

    const {
      data: reserved,
      error: reserveError,
    } = await admin.rpc(

      "reservar_eliminacion_identidad_servidor",

      {
        p_business_id: businessId,
        p_image_path: imagePath,
        p_request_id: requestId,
        p_actor_user_id: user.id,
      }

    );

    if (reserveError?.code === "42501") {

      return fail(
        "No tienes permiso para eliminar esta imagen.",
        403,
        "ACCESS_DENIED"
      );

    }

    if (reserveError || reserved !== requestId) {

      return fail(
        "No se pudo reservar la eliminación",
        409
      );

    }

    const completed = () =>
      NextResponse.json({
        success: true,
        requestId,
        status: "completed",
      });

    const pending = () =>
      NextResponse.json(
        {
          error: "Eliminación pendiente; reintente con la misma solicitud",
          requestId,
        },
        { status: 503 }
      );

    const args = {
      p_business_id: businessId,
      p_request_id: requestId,
    };

    const {
      data: authorized,
      error: verifyError,
    } = await admin.rpc(

      "verificar_eliminacion_identidad_servidor",

      {
        ...args,
        p_image_path: imagePath,
        p_actor_user_id: user.id,
      }

    );

    if (verifyError?.code === "42501") {

      return fail(
        "Eliminación no autorizada",
        403,
        "ACCESS_DENIED"
      );

    }

    if (verifyError) return pending();

    const {
      data: alreadyConfirmed,
      error: preConfirmError,
    } = await admin.rpc(

      "confirmar_eliminacion_identidad_comercial",
      args

    );

    if (preConfirmError) return pending();

    if (alreadyConfirmed === true) {

      const currentAccess = await checkAccess();

      if (currentAccess) return currentAccess;

      return completed();

    }

    if (authorized !== true) {

      return fail(
        "Eliminación no autorizada",
        403,
        "ACCESS_DENIED"
      );

    }

    if (alreadyConfirmed !== false) return pending();

    // Revalidar permisos antes del borrado fisico.

    const finalAccessError = await checkAccess();

    if (finalAccessError) return finalAccessError;

    const { error: removeError } =
      await admin.storage
        .from(BUCKET)
        .remove([imagePath]);

    if (removeError) {

      return pending();

    }

    const {
      data: confirmed,
      error: confirmError,
    } = await admin.rpc(

      "confirmar_eliminacion_identidad_comercial",
      args

    );

    if (!confirmError && confirmed === true) {

      return completed();

    }

    return pending();

  } catch {

    return fail(
      "No se pudo procesar la solicitud; reintente con el mismo identificador",
      500
    );

  }

}
