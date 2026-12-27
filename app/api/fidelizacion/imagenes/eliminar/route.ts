
import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const ENABLE_DELETION: boolean = true;
const PILOT_BUSINESS_ID = "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/;

const BUCKET = "reward-images";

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
      return fail("Sesion no valida", 401);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return fail("JSON invalido", 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return fail("Solicitud no valida", 400);
    }

    const { businessId, imagePath } =
      body as Record<string, unknown>;

    if (
      typeof businessId !== "string" ||
      !UUID.test(businessId) ||
      typeof imagePath !== "string"
    ) {
      return fail("Identificadores no validos", 400);
    }

    const parts = imagePath.split("/");

    if (
      parts.length !== 2 ||
      parts[0] !== businessId ||
      !FILE.test(parts[1])
    ) {
      return fail("Ruta no valida", 400);
    }

    if (!ENABLE_DELETION) {
      return fail("Eliminacion temporalmente deshabilitada", 503);
    }

    if (businessId !== PILOT_BUSINESS_ID) {
      return fail("Negocio no autorizado", 403);
    }

    // Validar la sesion real antes de crear un cliente administrativo.

    const checkAccess = async () => {

      const [individual, role] = await Promise.all([

        supabase.rpc("fp_team_direct_allowed", {
          p_business: businessId,
          p_permissions: ["programas"],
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

    const { data: requestId, error: reserveError } =
      await admin.rpc(
        "reservar_eliminacion_imagen_servidor",
        {
          p_business_id: businessId,
          p_image_path: imagePath,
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

    if (
      reserveError ||
      typeof requestId !== "string" ||
      !UUID.test(requestId)
    ) {
      return fail("No se pudo reservar la eliminacion", 409);
    }

    const { data: reservation, error: readError } =
      await admin
        .from("loyalty_image_deletion_requests")
        .select("request_id,business_id,image_path,status")
        .eq("request_id", requestId)
        .single();

    if (
      readError ||
      !reservation ||
      reservation.business_id !== businessId ||
      reservation.image_path !== imagePath
    ) {
      return fail("No se pudo verificar la reserva", 409);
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
          error: "Confirmacion pendiente; reintente",
          requestId,
        },
        { status: 503 }
      );

    if (reservation.status === "completed") {
      return completed();
    }

    if (reservation.status !== "pending") {
      return fail("Reserva no disponible", 409);
    }

    const { data: authorized, error: verifyError } =
      await admin.rpc(
        "verificar_eliminacion_imagen_fidelizacion",
        {
          p_request_id: requestId,
          p_actor_user_id: user.id,
        }
      );

    if (verifyError?.code === "42501") {
      return fail(
        "Eliminacion no autorizada",
        403,
        "ACCESS_DENIED"
      );
    }

    if (verifyError) return pending();

    if (authorized !== true) {
      return fail(
        "Eliminacion no autorizada",
        403,
        "ACCESS_DENIED"
      );
    }

    // Recuperar eliminaciones fisicas ya realizadas.

    const {
      data: alreadyConfirmed,
      error: preConfirmError,
    } = await admin.rpc(
      "confirmar_eliminacion_imagen_fidelizacion",
      { p_request_id: requestId }
    );

    if (preConfirmError) return pending();

    if (alreadyConfirmed === true) return completed();

    if (alreadyConfirmed !== false) return pending();

    // Revalidar permisos antes del borrado fisico.

    const finalAccessError = await checkAccess();

    if (finalAccessError) return finalAccessError;

    const { error: removeError } =
      await admin.storage
        .from(BUCKET)
        .remove([reservation.image_path]);

    const {
      data: confirmed,
      error: confirmError,
    } = await admin.rpc(
      "confirmar_eliminacion_imagen_fidelizacion",
      { p_request_id: requestId }
    );

    if (!confirmError && confirmed === true) {
      return completed();
    }

    if (removeError) {
      return NextResponse.json(
        {
          error: "Eliminacion pendiente de recuperacion",
          requestId,
        },
        { status: 503 }
      );
    }

    return pending();

  } catch {

    return fail(
      "No se pudo procesar la solicitud; reintente",
      500
    );

  }
}
