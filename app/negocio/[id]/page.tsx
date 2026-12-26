// FidelizaPRO | NEG-25.2.5.5.3.2
// Conserva el QR permanente y el registro directo.

import { createClient } from "@supabase/supabase-js";
import { notFound, redirect } from "next/navigation";
import VistaPublicaComercial from "./VistaPublicaComercial";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const days = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo"
];

const socials = [
  ["facebook_url", "Facebook"],
  ["instagram_url", "Instagram"],
  ["tiktok_url", "TikTok"],
  ["youtube_url", "YouTube"],
  ["website_url", "Sitio web"],
  ["google_business_url", "Google Business"]
];

const str = (v: unknown) =>
  typeof v === "string" ? v : "";

const color = (v: unknown, fallback: string) =>
  /^#[0-9a-f]{6}$/i.test(str(v))
    ? str(v)
    : fallback;

function safeUrl(v: unknown) {
  try {
    const u = new URL(str(v));

    return u.protocol === "https:" &&
      !u.username &&
      !u.password
      ? u.href
      : "";
  } catch {
    return "";
  }
}

function record(
  v: unknown
): Record<string, unknown> {
  return v &&
    typeof v === "object" &&
    !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

const auth = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false
};

function whatsappComercial(
  value: unknown
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  let numero = value.trim();

  if (!numero || numero.length > 500) {
    return null;
  }

  if (
    /^(?:https:\/\/)?(?:wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(
      numero
    )
  ) {
    try {
      const u = new URL(
        numero.toLowerCase().startsWith("https://")
          ? numero
          : "https://" + numero
      );

      if (
        u.protocol !== "https:" ||
        u.username ||
        u.password ||
        u.port
      ) {
        return null;
      }

      if (u.hostname === "wa.me") {
        if (
          !/^\/[1-9][0-9]{6,14}\/?$/.test(
            u.pathname
          )
        ) {
          return null;
        }

        numero = u.pathname
          .slice(1)
          .replace(/\/$/, "");
      } else if (
        (
          u.hostname === "api.whatsapp.com" ||
          u.hostname === "web.whatsapp.com"
        ) &&
        u.pathname.replace(/\/$/, "") === "/send"
      ) {
        if (
          u.searchParams.getAll("phone").length !== 1
        ) {
          return null;
        }

        numero =
          u.searchParams.get("phone") ?? "";
      } else {
        return null;
      }
    } catch {
      return null;
    }
  }

  if (!/^\+?[0-9\s().-]+$/.test(numero)) {
    return null;
  }

  let n = numero.replace(/[\s().-]/g, "");

  if (n.startsWith("+")) {
    n = n.slice(1);
  } else if (n.startsWith("00")) {
    n = n.slice(2);
  }

  return /^[1-9][0-9]{6,14}$/.test(n)
    ? n
    : null;
}

const publicText = (
  v: unknown,
  max: number
) => {
  const t = str(v).trim();

  return t.length <= max ? t : "";
};

const validHour = (v: unknown): v is string =>
  typeof v === "string" &&
  /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);

export default async function PublicBusinessPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}) {
  const { id: rawId } = await params;

  const id = str(rawId).toLowerCase();

  if (!UUID.test(id)) {
    notFound();
  }

  const query = await searchParams;

  const ref =
    typeof query.ref === "string"
      ? query.ref.toLowerCase()
      : "";

  const base =
    "/negocio/" + encodeURIComponent(id);

  const registro =
    base +
    "/registro" +
    (
      UUID.test(ref)
        ? "?ref=" + encodeURIComponent(ref)
        : ""
    );

  // QR original: conduce al formulario de registro.
  // Solo el enlace comercial abre la vista publica.

  if (query.vista !== "publica") {
    redirect(registro);
  }

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Servicio público no configurado"
    );
  }

  const client = createClient(
    url,
    key,
    { auth }
  );

  const { data, error } = await client.rpc(
    "consultar_perfil_publico_negocio",
    {
      p_business_id: id
    }
  );

  if (error) {
    throw new Error(
      "No se pudo consultar el negocio"
    );
  }

  if (!data) {
    notFound();
  }

  const p = record(data);

  if (
    p.id !== id ||
    !str(p.name).trim()
  ) {
    notFound();
  }

  let logo = "";
  let banner = "";

  const secret =
    process.env.SUPABASE_SECRET_KEY;

  if (secret) {
    const admin = createClient(
      url,
      secret,
      { auth }
    );

    const {
      data: paths,
      error: imageError
    } = await admin.rpc(
      "consultar_imagenes_publicas_negocio",
      {
        p_business_id: id
      }
    );

    if (!imageError && paths) {

      const sign = async (
        v: unknown,
        kind: string
      ) => {
        const path = str(v);
        const parts = path.split("/");

        if (
          parts.length !== 3 ||
          parts[0] !== id ||
          parts[1] !== kind ||
          !parts[2].endsWith(".webp") ||
          !UUID.test(parts[2].slice(0, -5))
        ) {
          return "";
        }

        const { data, error } =
          await admin.storage
            .from("business-brand-images")
            .createSignedUrl(path, 120);

        return error
          ? ""
          : data?.signedUrl ?? "";
      };

      [logo, banner] = await Promise.all([
        sign(paths.logo_path, "logos"),
        sign(paths.banner_path, "banners")
      ]);
    }
  }

  const primary = color(
    p.primary_color,
    "#2563EB"
  );

  const hours = record(p.opening_hours);

  const whatsapp =
    whatsappComercial(p.whatsapp);

  const phoneText =
    publicText(p.phone, 40);

  const phone = phoneText.replace(
    /[\s().-]/g,
    ""
  );

  const validPhone =
    /^\+?[0-9]{5,15}$/.test(phone);

  const email =
    publicText(p.commercial_email, 254);

  const validEmail =
    /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(
      email
    );

  const mailto = validEmail
    ? "mailto:" +
      encodeURIComponent(email).replace("%40", "@")
    : "";

  const address = [
    publicText(p.address, 300),
    publicText(p.city, 120)
  ]
    .filter(Boolean)
    .join(", ");

  const publishedHours = days.flatMap(d => {
    const h = record(hours[d]);

    if (h.open === false) {
      return [
        {
          day: d,
          value: "Cerrado"
        }
      ];
    }

    if (
      h.open === true &&
      validHour(h.from) &&
      validHour(h.to)
    ) {
      return [
        {
          day: d,
          value: h.from + " – " + h.to
        }
      ];
    }

    return [];
  });

  return (
    <VistaPublicaComercial
      id={id}
      nombre={str(p.name)}
      categoria={str(p.category)}
      lema={str(p.slogan)}
      descripcion={str(p.description)}
      logo={logo}
      banner={banner}
      fondo={color(
        p.background_color,
        "#111827"
      )}
      texto={color(
        p.text_color,
        "#FFFFFF"
      )}
      primario={primary}
      whatsapp={
        whatsapp
          ? "https://wa.me/" + whatsapp
          : ""
      }
      telefono={
        validPhone ? phone : ""
      }
      telefonoVisible={
        validPhone ? phoneText : ""
      }
      email={
        validEmail ? email : ""
      }
      correo={mailto}
      direccion={address}
      mapa={safeUrl(p.google_maps_url)}
      redes={socials.flatMap(([k, nombre]) => {
        const href = safeUrl(p[k]);

        return href
          ? [
              {
                id: k,
                nombre,
                href
              }
            ]
          : [];
      })}
      horarios={publishedHours}
      registro={registro}
      acceso={base + "/cliente"}
    />
  );
}
