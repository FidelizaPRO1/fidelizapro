"use server";

import { createClient } from "@/lib/supabase/server";

async function contextoNotificaciones() {
  const supabase = await createClient();

  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("SESION_NO_AUTORIZADA");
  }

  const { data: miembros, error: acceso } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .in("role", ["owner", "admin"]);

  if (acceso || !miembros) {
    throw new Error("ACCESO_NO_AUTORIZADO");
  }

  const negocios = Array.from(
    new Set(miembros.map(m => m.business_id))
  );

  if (negocios.length !== 1) {
    throw new Error("NEGOCIO_NO_DETERMINADO");
  }

  const businessId = negocios[0];

  const { data: negocio, error: en } = await supabase
    .from("businesses")
    .select("id")
    .eq("id", businessId)
    .eq("active", true)
    .maybeSingle();

  if (en || !negocio) {
    throw new Error("NEGOCIO_NO_DISPONIBLE");
  }

  return { supabase, businessId };
}

export async function consultarNotificaciones() {
  try {
    const { supabase, businessId } =
      await contextoNotificaciones();

    const { data, error } = await supabase.rpc(
      "agenda_consultar_avisos",
      {
        p_business_id: businessId,
        p_limit: 50
      }
    );

    if (error || data?.success !== true) {
      return { success: false };
    }

    return {
      success: true,
      habilitado: data.habilitado === true,
      no_leidos: Number(data.no_leidos ?? 0),
      avisos: Array.isArray(data.avisos)
        ? data.avisos
        : []
    };

  } catch {
    return { success: false };
  }
}

export async function marcarNotificacionLeida(
  reminderId: string
) {
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    typeof reminderId !== "string" ||
    !uuid.test(reminderId)
  ) {
    return { success: false };
  }

  try {
    const { supabase, businessId } =
      await contextoNotificaciones();

    const { data, error } = await supabase.rpc(
      "agenda_marcar_aviso_leido",
      {
        p_business_id: businessId,
        p_reminder_id: reminderId
      }
    );

    return {
      success: !error && data?.success === true
    };

  } catch {
    return { success: false };
  }
}
