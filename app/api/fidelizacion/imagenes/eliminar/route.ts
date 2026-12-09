
import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const ENABLE_DELETION: boolean = false;

const PILOT_BUSINESS_ID =
  "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const FILE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/;

const BUCKET = "reward-images";

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  try {
    if (
      request.headers.get("origin") !== request.nextUrl.origin
    ) {
      return fail("Origen no autorizado", 403);
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return fail("Sesion no valida", 401);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return fail("JSON invalido", 400);
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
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
      return fail(
        "Eliminacion temporalmente deshabilitada",
        503
      );
    }

    if (businessId !== PILOT_BUSINESS_ID) {
      return fail("Negocio no autorizado", 403);
    }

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
      data: requestId,
      error: reserveError,
    } = await admin.rpc(
      "reservar_eliminacion_imagen_servidor",
      {
        p_business_id: businessId,
        p_image_path: imagePath,
        p_actor_user_id: user.id,
      }
    );

    if (
      reserveError ||
      typeof requestId !== "string" ||
      !UUID.test(requestId)
    ) {
      return fail(
        "No se pudo reservar la eliminacion",
        409
      );
    }

    const {
      data: reservation,
      error: readError,
    } = await admin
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

    if (reservation.status === "completed") {
      return NextResponse.json({
        success: true,
        requestId,
        status: "completed",
      });
    }

    if (reservation.status !== "pending") {
      return fail("Reserva no disponible", 409);
    }

    const {
      data: authorized,
      error: verifyError,
    } = await admin.rpc(
      "verificar_eliminacion_imagen_fidelizacion",
      {
        p_request_id: requestId,
        p_actor_user_id: user.id,
      }
    );

    if (verifyError || authorized !== true) {
      return fail("Eliminacion no autorizada", 403);
    }

    const { error: removeError } = await admin.storage
      .from(BUCKET)
      .remove([reservation.image_path]);

    if (removeError) {
      return NextResponse.json(
        {
          error: "Eliminacion pendiente de recuperacion",
          requestId,
        },
        { status: 503 }
      );
    }

    const {
      data: confirmed,
      error: confirmError,
    } = await admin.rpc(
      "confirmar_eliminacion_imagen_fidelizacion",
      {
        p_request_id: requestId,
      }
    );

    if (confirmError || confirmed !== true) {
      return NextResponse.json(
        {
          error: "Confirmacion pendiente; reintente",
          requestId,
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      success: true,
      requestId,
      status: "completed",
    });
  } catch {
    return fail(
      "No se pudo procesar la solicitud; reintente",
      500
    );
  }
}
