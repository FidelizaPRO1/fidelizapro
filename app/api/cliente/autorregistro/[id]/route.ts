
 // FidelizaPRO | CLI-02.2.3.3
 // app/api/cliente/autorregistro/[id]/route.ts
 // Autorregistro protegido con preferencia explicita de comunicacion.

import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type Context = {
  params: Promise<{ id: string }>;
};

type Obj = Record<string, unknown>;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const TOKEN = /^[0-9a-f]{64}$/;
const PHONE = /^\+[1-9][0-9]{6,14}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MAX_BODY = 4096;
const AVISO = "fp-client-registration-v1";

const PREFERENCIAS = [
  "ambos",
  "whatsapp",
  "llamadas",
  "ninguno"
] as const;

type Preferencia = typeof PREFERENCIAS[number];

function esPreferencia(
  v: unknown
): v is Preferencia {
  return (
    typeof v === "string" &&
    PREFERENCIAS.some(p => p === v)
  );
}

const obj = (v: unknown): Obj =>
  v && typeof v === "object" && !Array.isArray(v)
    ? v as Obj
    : {};

const fail = (code: string, status: number) =>
  reply({ ok: false, code }, status);

function reply(data: Obj, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Pragma": "no-cache",
      "Vary": "Origin",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...(status === 429
        ? { "Retry-After": "3600" }
        : {})
    }
  });
}

function sameOrigin(req: NextRequest) {
  return (
    req.headers.get("origin") === req.nextUrl.origin &&
    !["cross-site", "same-site"].includes(
      req.headers.get("sec-fetch-site") || ""
    ) &&
    /^application\/json(?:\s*;.*)?$/i.test(
      req.headers.get("content-type") || ""
    )
  );
}

async function readBody(
  req: NextRequest
): Promise<Obj | null> {

  const declared = req.headers.get("content-length");

  if (
    declared !== null &&
    (!/^\d+$/.test(declared) ||
      Number(declared) > MAX_BODY)
  ) {
    return null;
  }

  const reader = req.body?.getReader();

  if (!reader) return null;

  try {
    const chunks: Uint8Array[] = [];
    let length = 0;

    while (true) {
      const part = await reader.read();

      if (part.done) break;

      length += part.value.byteLength;

      if (length > MAX_BODY) {
        await reader.cancel();
        return null;
      }

      chunks.push(part.value);
    }

    const raw = JSON.parse(
      new TextDecoder("utf-8", {
        fatal: true
      }).decode(Buffer.concat(chunks))
    );

    return (
      raw &&
      typeof raw === "object" &&
      !Array.isArray(raw)
    ) ? raw as Obj : null;

  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

// Fecha civil ISO.
// La fecha maxima se comprueba en la funcion
// protegida con la zona horaria del negocio.

function birthDate(
  v: unknown
): string | null | undefined {

  if (
    v === undefined ||
    v === null ||
    v === ""
  ) {
    return null;
  }

  if (
    typeof v !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v)
  ) {
    return undefined;
  }

  const [y, m, d] = v.split("-").map(Number);

  if (
    y < 1900 ||
    m < 1 ||
    m > 12 ||
    d < 1 ||
    d > 31
  ) {
    return undefined;
  }

  const date = new Date(
    Date.UTC(y, m - 1, d)
  );

  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return undefined;
  }

  return v;
}

// Proteccion de solicitudes y limite de intentos.
// No almacena ni devuelve la direccion IP original.

function origenDigest(
  req: NextRequest,
  id: string
): string | null {

  const secret = (
    process.env.FP_CUSTOMER_PIN_SECRET || ""
  ).trim().toLowerCase();

  if (!TOKEN.test(secret)) return null;

  const ip = (
    req.headers.get("x-forwarded-for") ||
    (
      process.env.NODE_ENV === "development"
        ? "127.0.0.1"
        : ""
    )
  ).trim().toLowerCase();

  if (!isIP(ip)) return null;

  const rateKey = createHmac(
    "sha256",
    Buffer.from(secret, "hex")
  )
    .update(
      "fidelizapro/autorregistro/rate-key/v1",
      "utf8"
    )
    .digest();

  return createHmac("sha256", rateKey)
    .update(id + "\0" + ip, "utf8")
    .digest("hex");
}

// Recepcion definitiva del autorregistro.

export async function POST(
  req: NextRequest,
  { params }: Context
) {

  const { id: rawId } = await params;
  const id = rawId.toLowerCase();

  if (!UUID.test(id)) {
    return fail("invalid_request", 400);
  }

  if (!sameOrigin(req)) {
    return fail("origin_denied", 403);
  }

  if (req.nextUrl.search) {
    return fail("invalid_request", 400);
  }

  try {

    const b = await readBody(req);

    const camposPermitidos = [
      "nombre",
      "telefono",
      "correo",
      "acepta",
      "aviso_version",
      "referral",
      "birth_date",
      "preferencia_contacto"
    ];

    if (
      !b ||
      Object.keys(b).some(
        k => !camposPermitidos.includes(k)
      )
    ) {
      return fail("invalid_request", 400);
    }

    if (
      typeof b.nombre !== "string" ||
      typeof b.telefono !== "string" ||
      (
        b.correo !== undefined &&
        b.correo !== null &&
        typeof b.correo !== "string"
      ) ||
      (
        b.referral !== undefined &&
        b.referral !== null &&
        typeof b.referral !== "string"
      )
    ) {
      return fail("invalid_request", 400);
    }

    // Preferencia explicita obligatoria.
    // No se presume autorizacion.
    // La opcion ninguno permite registrarse normalmente.

    const preferencia = b.preferencia_contacto;

    if (!esPreferencia(preferencia)) {
      return fail("invalid_request", 400);
    }

    const fecha = birthDate(b.birth_date);

    if (fecha === undefined) {
      return fail("invalid_request", 400);
    }

    const nombre = b.nombre.trim();
    const telefono = b.telefono.trim();

    const correo =
      typeof b.correo === "string"
        ? b.correo.trim().toLowerCase()
        : "";

    const referral =
      typeof b.referral === "string"
        ? b.referral.trim().toLowerCase()
        : null;

    if (
      !nombre ||
      nombre.length > 150 ||
      /[\u0000-\u001f\u007f]/.test(nombre) ||
      !PHONE.test(telefono) ||
      (
        correo &&
        (correo.length > 254 || !EMAIL.test(correo))
      ) ||
      b.acepta !== true ||
      b.aviso_version !== AVISO ||
      (referral !== null && !UUID.test(referral))
    ) {
      return fail("invalid_request", 400);
    }

    const origen = origenDigest(req, id);

    const url =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const key =
      process.env.SUPABASE_SECRET_KEY;

    if (!origen || !url || !key) {
      return fail("service_unavailable", 503);
    }

    const admin = createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false
      }
    });

    // Unica conexion autorizada.
    // Se elimina la compatibilidad temporal anterior.

    const { data, error } = await admin.rpc(
      "fp_autoregistro_solicitar_con_preferencia",
      {
        p_business_id: id,
        p_nombre: nombre,
        p_telefono: telefono,
        p_correo: correo || null,
        p_acepta: true,
        p_aviso_version: AVISO,
        p_origen_digest: origen,
        p_referral_token: referral,
        p_birth_date: fecha,
        p_preferencia_contacto: preferencia
      }
    );

    if (error) {
      return fail("service_unavailable", 503);
    }

    const r = obj(data);

    // Respuesta publica limitada.
    // No expone fichas, PIN, QR ni datos privados.

    if (
      r.ok === true &&
      r.estado === "recibida"
    ) {
      return reply(
        {
          ok: true,
          estado: "recibida"
        },
        202
      );
    }

    if (
      r.ok === false &&
      r.code === "retry_later"
    ) {
      return fail("retry_later", 429);
    }

    if (
      r.ok === false &&
      r.code === "unavailable"
    ) {
      return fail("unavailable", 409);
    }

    if (
      r.ok === false &&
      r.code === "invalid_request"
    ) {
      return fail("invalid_request", 400);
    }

    return fail("service_unavailable", 503);

  } catch {
    return fail("service_unavailable", 503);
  }
}
