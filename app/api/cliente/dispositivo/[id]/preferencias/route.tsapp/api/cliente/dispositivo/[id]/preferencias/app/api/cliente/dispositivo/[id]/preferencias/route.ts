
// FidelizaPRO | CLI-29.2.2
// app/api/cliente/dispositivo/[id]/preferencias/route.ts
// Consulta y guardado protegido de preferencias personales.

import { createHash } from "node:crypto";

import {
  createClient as createServiceClient
} from "@supabase/supabase-js";

import {
  NextRequest,
  NextResponse
} from "next/server";

import {
  createClient as createSessionClient
} from "../../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type Context = {
  params: Promise<{ id: string }>;
};

type Mode = "device" | "email";
type Obj = Record<string, unknown>;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const TOKEN = /^[0-9a-f]{64}$/;

const MAX_BODY = 256;

const PREFERENCIAS = [
  "ambos",
  "whatsapp",
  "llamadas",
  "ninguno"
] as const;

type Preferencia = typeof PREFERENCIAS[number];

// Validacion de preferencias aceptadas.

function esPreferencia(
  v: unknown
): v is Preferencia {

  return (
    typeof v === "string" &&
    PREFERENCIAS.some(p => p === v)
  );
}

const obj = (v: unknown): Obj | null =>
  v &&
  typeof v === "object" &&
  !Array.isArray(v)
    ? v as Obj
    : null;

// Respuestas privadas sin almacenamiento en cache.

function reply(body: Obj, status = 200) {

  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Pragma": "no-cache",
      "Vary": "Cookie, Origin",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "same-origin"
    }
  });

}

function error(code: string, status: number) {

  return reply(
    {
      ok: false,
      code
    },
    status
  );

}

// Identificar modalidad de acceso.

function mode(q: URLSearchParams): Mode | null {

  let valid = true;

  q.forEach((_v, k) => {

    if (
      k !== "modo" ||
      q.getAll(k).length !== 1
    ) {
      valid = false;
    }

  });

  const value = q.get("modo");

  return valid &&
    (value === "device" || value === "email")
      ? value
      : null;

}

// Conexion protegida de servidor.

function service() {

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const secret =
    process.env.SUPABASE_SECRET_KEY;

  if (!url || !secret) {
    throw new Error("Servicio no configurado");
  }

  return createServiceClient(url, secret, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });

}

// Validar y limitar el contenido de las solicitudes.

async function readPreference(
  req: NextRequest
): Promise<Preferencia | null> {

  const declared =
    req.headers.get("content-length");

  if (
    declared !== null &&
    (
      !/^\d+$/.test(declared) ||
      Number(declared) > MAX_BODY
    )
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

    const raw = new TextDecoder("utf-8", {
      fatal: true
    }).decode(Buffer.concat(chunks));

    const d = obj(JSON.parse(raw));

    if (
      !d ||
      Object.keys(d).length !== 1 ||
      !esPreferencia(d.preferencia_contacto)
    ) {
      return null;
    }

    return d.preferencia_contacto;

  } catch {

    return null;

  } finally {

    reader.releaseLock();

  }

}

// Proyectar solamente los datos autorizados.
// No exponer identificadores internos ni historiales.

function project(raw: unknown) {

  const d = obj(raw);

  if (
    !d ||
    !esPreferencia(d.preferencia_contacto) ||
    typeof d.whatsapp !== "boolean" ||
    typeof d.llamadas !== "boolean" ||
    typeof d.registrada !== "boolean"
  ) {
    return null;
  }

  const expected =
    d.whatsapp && d.llamadas
      ? "ambos"
      : d.whatsapp
        ? "whatsapp"
        : d.llamadas
          ? "llamadas"
          : "ninguno";

  if (d.preferencia_contacto !== expected) {
    return null;
  }

  return {
    preferencia_contacto: d.preferencia_contacto,
    whatsapp: d.whatsapp,
    llamadas: d.llamadas,
    registrada: d.registrada
  };

}

// Gestion principal de consulta y actualizacion.

async function handle(
  req: NextRequest,
  context: Context,
  write: boolean
) {

  const { id } = await context.params;

  const access =
    mode(req.nextUrl.searchParams);

  if (!UUID.test(id) || !access) {
    return error("invalid_request", 400);
  }

  // Proteccion contra solicitudes de otros sitios.

  const origin =
    req.headers.get("origin");

  const fetchSite =
    req.headers.get("sec-fetch-site");

  if (
    (
      origin !== null &&
      origin !== req.nextUrl.origin
    ) ||
    (
      fetchSite !== null &&
      fetchSite !== "same-origin"
    )
  ) {
    return error("forbidden", 403);
  }

  let preferencia: Preferencia | null = null;

  if (write) {

    if (origin !== req.nextUrl.origin) {
      return error("forbidden", 403);
    }

    if (
      (req.headers.get("content-type") ?? "")
        .split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    ) {
      return error("invalid_request", 400);
    }

    preferencia = await readPreference(req);

    if (preferencia === null) {
      return error("invalid_request", 400);
    }

  }

  try {

    let raw: unknown;

    // Acceso mediante dispositivo vinculado.

    if (access === "device") {

      const cookie =
        "__Secure-fp_cliente_" +
        id.replace(/-/g, "");

      const token =
        req.cookies.get(cookie)?.value ?? "";

      if (!TOKEN.test(token)) {
        return error("session_required", 401);
      }

      const digest = createHash("sha256")
        .update(token, "utf8")
        .digest("hex");

      const result = await service().rpc(

        "fp_cliente_preferencias_contacto_dispositivo",

        {
          p_business_id: id,
          p_session_digest: digest,
          p_preferencia: preferencia
        }

      );

      if (result.error) {
        return error("service_unavailable", 503);
      }

      raw = result.data;

    } else {

      // Acceso mediante correo electronico.

      const client =
        await createSessionClient();

      const auth =
        await client.auth.getUser();

      if (auth.error || !auth.data.user) {
        return error("session_required", 401);
      }

      const result = await client.rpc(

        "fp_cliente_preferencias_contacto_email",

        {
          p_business_id: id,
          p_preferencia: preferencia
        }

      );

      if (result.error) {
        return error("service_unavailable", 503);
      }

      raw = result.data;

    }

    if (
      raw === null ||
      raw === undefined
    ) {
      return error("session_required", 401);
    }

    const preferencias = project(raw);

    // Confirmar que la respuesta corresponde
    // a las preferencias solicitadas.

    if (
      !preferencias ||
      (
        write &&
        (
          !preferencias.registrada ||
          preferencias.preferencia_contacto !== preferencia
        )
      )
    ) {
      return error("service_unavailable", 503);
    }

    return reply({
      ok: true,
      preferencias
    });

  } catch {

    return error(
      "service_unavailable",
      503
    );

  }

}

// Consultar preferencias actuales.

export async function GET(
  req: NextRequest,
  context: Context
) {

  return handle(
    req,
    context,
    false
  );

}

// Guardar preferencias seleccionadas.

export async function POST(
  req: NextRequest,
  context: Context
) {

  return handle(
    req,
    context,
    true
  );

}
