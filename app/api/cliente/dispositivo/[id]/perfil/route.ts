// FidelizaPRO | NEG-25.2.4.2.4.3.7.4.3.1
// app/api/cliente/dispositivo/[id]/perfil/route.ts

import { createHash } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSessionClient } from "../../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
type Avatar = "initials" | "business" | "personal";
type Mode = "device" | "email";
type Obj = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[0-9a-f]{64}$/;

const HEADERS = {
 "Cache-Control": "private, no-store, max-age=0",
 "Pragma": "no-cache",
 "Vary": "Cookie",
 "X-Content-Type-Options": "nosniff",
 "Referrer-Policy": "no-referrer",
 "Cross-Origin-Resource-Policy": "same-origin"
};

const obj = (v: unknown): Obj =>
 v && typeof v === "object" && !Array.isArray(v)
 ? v as Obj : {};

const optionalText = (v: unknown): v is string | null =>
 v === null || typeof v === "string";

const validAvatar = (v: unknown): v is Avatar =>
 v === "initials" ||
 v === "business" ||
 v === "personal";

function reply(body: Obj, status = 200) {
 return NextResponse.json(body, {
  status,
  headers: HEADERS
 });
}

function error(code: string, status: number) {
 return reply({ ok: false, code }, status);
}

function failure(stage: string) {
 console.warn("[FP-PERFIL]", stage);
 return error("service_unavailable", 503);
}

function mode(q: URLSearchParams): Mode | null {

 let valid = true;

 q.forEach((_v, k) => {
  if (k !== "modo" || q.getAll(k).length !== 1)
   valid = false;
 });

 const value = q.get("modo");

 return valid && (value === "device" || value === "email")
  ? value
  : null;
}

function service() {

 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 const secret = process.env.SUPABASE_SECRET_KEY;

 if (!url || !secret)
  throw new Error("Servicio no configurado");

 return createServiceClient(url, secret, {
  auth: {
   persistSession: false,
   autoRefreshToken: false,
   detectSessionInUrl: false
  }
 });
}

function project(raw: unknown, business: string) {

 const d = obj(raw);

 if (
  d.business_id !== business ||
  typeof d.customer_id !== "string" ||
  !UUID.test(d.customer_id) ||
  !optionalText(d.nombre) ||
  !optionalText(d.telefono) ||
  !optionalText(d.correo) ||
  !optionalText(d.cumpleanos) ||
  (
   d.cumpleanos !== null &&
   !/^\d{4}-\d{2}-\d{2}$/.test(d.cumpleanos)
  ) ||
  !validAvatar(d.avatar_mode) ||
  (
   d.avatar_revision !== null &&
   (
    typeof d.avatar_revision !== "string" ||
    !UUID.test(d.avatar_revision)
   )
  ) ||
  (
   d.avatar_mode === "personal" &&
   d.avatar_revision === null
  )
 ) return null;

 return {
  business_id: business,
  customer_id: d.customer_id,
  nombre: d.nombre ?? "",
  telefono: d.telefono,
  correo: d.correo,
  cumpleanos: d.cumpleanos,
  avatar_mode: d.avatar_mode,
  avatar_revision: d.avatar_revision
 };
}

async function handle(
 req: NextRequest,
 context: Context,
 write: boolean
) {

 const { id } = await context.params;
 const access = mode(req.nextUrl.searchParams);

 if (!UUID.test(id) || !access)
  return error("invalid_request", 400);

 let avatar: Avatar | null = null;

 if (write) {

  if (
   req.headers.get("origin") !== req.nextUrl.origin ||
   (req.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin"
  ) return error("forbidden", 403);

  if (
   (req.headers.get("content-type") ?? "")
    .split(";")[0].trim() !== "application/json"
  ) return error("invalid_request", 400);

  try {

   const raw = await req.text();

   if (raw.length > 256)
    return error("invalid_request", 400);

   const d = obj(JSON.parse(raw));

   if (
    Object.keys(d).length !== 1 ||
    !validAvatar(d.avatar_mode)
   ) return error("invalid_request", 400);

   avatar = d.avatar_mode;

  } catch {
   return error("invalid_request", 400);
  }
 }

 try {

  let raw: unknown;

  if (access === "device") {

   const cookie = "__Secure-fp_cliente_" + id.replace(/-/g, "");
   const token = req.cookies.get(cookie)?.value ?? "";

   if (!TOKEN.test(token))
    return error("session_required", 401);

   const digest = createHash("sha256")
    .update(token, "utf8")
    .digest("hex");

   const result = await service().rpc(
    "fp_cliente_perfil_dispositivo",
    {
     p_business_id: id,
     p_session_digest: digest,
     p_avatar: avatar
    }
   );

   if (result.error)
    return failure("device_rpc");

   raw = result.data;

  } else {

   const client = await createSessionClient();
   const auth = await client.auth.getUser();

   if (auth.error || !auth.data.user)
    return error("session_required", 401);

   const result = await client.rpc(
    "fp_cliente_perfil_email",
    {
     p_business_id: id,
     p_avatar: avatar
    }
   );

   if (result.error)
    return failure("email_rpc");

   raw = result.data;
  }

  if (raw === null || raw === undefined)
   return error("session_required", 401);

  const profile = project(raw, id);

  if (!profile || (write && profile.avatar_mode !== avatar))
   return failure("invalid_payload");

  return reply({
   ok: true,
   perfil: profile
  });

 } catch {
  return failure("exception");
 }
}

export async function GET(
 req: NextRequest,
 context: Context
) {
 return handle(req, context, false);
}

export async function POST(
 req: NextRequest,
 context: Context
) {
 return handle(req, context, true);
}
