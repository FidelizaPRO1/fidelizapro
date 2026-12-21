
"use server";

import { createClient } from "@/lib/supabase/server";

export type CuentaPanel = {
  usuario: {
    id: string;
    nombre: string;
    correo: string;
  };
  negocio: {
    id: string;
    nombre: string;
    rol: "owner" | "admin";
    logo: string | null;
  } | null;
  estado: "unico" | "varios" | "sin-negocio" | "no-disponible";
};

function texto(valor: unknown, maximo: number) {
  return typeof valor === "string"
    ? valor.trim().slice(0, maximo)
    : "";
}

export async function consultarCuentaPanel(): Promise<CuentaPanel | null> {
  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) return null;

  const correo = texto(user.email, 254);

  const usuario = {
    id: user.id,
    nombre:
      texto(user.user_metadata?.full_name, 120) ||
      texto(user.user_metadata?.name, 120) ||
      correo.split("@")[0].slice(0, 120),
    correo
  };

  const base: CuentaPanel = {
    usuario,
    negocio: null,
    estado: "no-disponible"
  };

  try {
    const { data: miembros, error: errorMiembros } =
      await supabase
        .from("business_members")
        .select("business_id,role")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .in("role", ["owner", "admin"]);

    if (errorMiembros) return base;

    const ids = [...new Set(
      (miembros ?? [])
        .map(m => m.business_id)
        .filter(Boolean)
    )];

    if (!ids.length) {
      return { ...base, estado: "sin-negocio" };
    }

    const { data: negocios, error: errorNegocios } =
      await supabase
        .from("businesses")
        .select("id,name,logo_url")
        .in("id", ids)
        .eq("active", true);

    if (errorNegocios) return base;

    if (!negocios?.length) {
      return { ...base, estado: "sin-negocio" };
    }

    // No se muestra la marca de un negocio arbitrario.
    if (negocios.length !== 1) {
      return { ...base, estado: "varios" };
    }

    const negocio = negocios[0];

    if (!ids.includes(negocio.id)) return base;

    const rol = (miembros ?? []).some(
      m =>
        m.business_id === negocio.id &&
        m.role === "owner"
    ) ? "owner" : "admin";

    let logo: string | null = null;

    const ruta = negocio.logo_url;
    const prefijo = `${negocio.id}/logos/`;

    if (
      typeof ruta === "string" &&
      ruta.startsWith(prefijo) &&
      /^[0-9a-f-]{36}\.webp$/.test(
        ruta.slice(prefijo.length)
      )
    ) {
      const { data, error } = await supabase.storage
        .from("business-brand-images")
        .createSignedUrl(ruta, 300);

      if (!error) {
        logo = data?.signedUrl ?? null;
      }
    }

    return {
      usuario,
      estado: "unico",
      negocio: {
        id: negocio.id,
        nombre: texto(negocio.name, 120),
        rol,
        logo
      }
    };

  } catch {
    return base;
  }
}
