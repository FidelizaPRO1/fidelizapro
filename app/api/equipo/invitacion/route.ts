// FidelizaPRO | NEG-38.4.2.2
// app/api/equipo/invitacion/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TOKEN = /^[a-f0-9]{64}$/;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const PATH = "/api/equipo/invitacion";
const SECURE = process.env.NODE_ENV === "production";
const COOKIE = SECURE ? "__Secure-fp_team_invite" : "fp_team_invite_dev";
const TTL = 30 * 60;
const MAX_BODY = 1024;

const HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "Pragma": "no-cache",
  "Vary": "Cookie",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin"
};

type Obj = Record<string, unknown>;
const record = (v: unknown): Obj =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? v as Obj : {};
const validVersion = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v)
  && v >= 1 && v <= 2147483647;
const uuid = (v: unknown): v is string =>
  typeof v === "string" && UUID.test(v);

function reply(body: Obj, status = 200) {
  return NextResponse.json(body, { status, headers: HEADERS });
}
function cookie(res: NextResponse, value: string, maxAge: number) {
  res.cookies.set(COOKIE, value, {
    httpOnly: true, secure: SECURE, sameSite: "lax",
    path: PATH, maxAge
  });
  return res;
}
function readToken(req: NextRequest): string | null {
  const all = req.cookies.getAll(COOKIE);
  if (all.length !== 1) return null;
  const value = all[0].value;
  return TOKEN.test(value) ? value : null;
}
function sameOrigin(req: NextRequest, write: boolean): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin" && (write || site !== "none")) {
    return false;
  }
  const origin = req.headers.get("origin");
  return write ? origin === req.nextUrl.origin
    : origin === null || origin === req.nextUrl.origin;
}
function permittedKeys(body: Obj, keys: string[]) {
  return Object.keys(body).length === keys.length
    && keys.every(k => Object.prototype.hasOwnProperty.call(body, k));
}
async function readBody(req: NextRequest): Promise<Obj | null> {
  const mime = req.headers.get("content-type")?.split(";")[0].trim();
  if (mime !== "application/json") return null;
  const length = req.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BODY)) {
    return null;
  }
  const reader = req.body?.getReader();
  if (!reader) return null;
  try {
    const parts: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > MAX_BODY) {
        await reader.cancel();
        return null;
      }
      parts.push(item.value);
    }
    const data = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) {
      data.set(part, offset);
      offset += part.byteLength;
    }
    const raw: unknown = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(data));
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    return raw as Obj;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function preview(raw: unknown) {
  const d = record(raw);
  if (!uuid(d.id) || !uuid(d.business_id) || !validVersion(d.version)
    || typeof d.business_name !== "string" || !d.business_name.trim()
    || d.business_name.length > 500
    || (d.role !== "admin" && d.role !== "employee")
    || typeof d.expires_at !== "string" || !Number.isFinite(Date.parse(d.expires_at))
    || typeof d.ready !== "boolean" || !Array.isArray(d.permissions)
    || d.permissions.length > 100
    || !d.permissions.every(p => typeof p === "string" && /^[a-z_]{1,64}$/.test(p))) {
    return null;
  }
  return {
    id:d.id, business_name:d.business_name, role:d.role,
    version:d.version, expires_at:d.expires_at,
    permissions:d.permissions as string[], ready:d.ready
  };
}
function rpcError(code?: string) {
  if (code === "42501") return reply({ok:false,state:"unavailable"},403);
  if (code === "40001") return reply({ok:false,state:"changed"},409);
  return reply({ok:false,state:"service_unavailable"},503);
}
async function session() {
  const supabase = await createClient();
  const {data:{user},error} = await supabase.auth.getUser();
  if (!user || error) {
    if (error && error.name !== "AuthSessionMissingError"
      && error.status !== 401 && error.status !== 403) {
      return {supabase, user:null, failed:true};
    }
    return {supabase, user:null, failed:false};
  }
  return {supabase, user, failed:false};
}

// Lee la invitacion pendiente sin devolver el token.
export async function GET(req: NextRequest) {
  if (!sameOrigin(req,false) || req.nextUrl.search) {
    return reply({ok:false,state:"invalid_request"},403);
  }
  try {
    const token = readToken(req);
    if (!token) return reply({ok:true,state:"missing"});
    const s = await session();
    if (s.failed) return reply({ok:false,state:"service_unavailable"},503);
    if (!s.user) return reply({ok:true,state:"auth_required"});
    if (!s.user.email || !s.user.email_confirmed_at) {
      return reply({ok:true,state:"email_unconfirmed"});
    }

    const r = await s.supabase.rpc("fp_team_invite_preview",{p_token:token});
    if (r.error) {
      if (r.error.code === "42501") {
        return reply({ok:true,state:"unavailable",email:s.user.email});
      }
      return rpcError(r.error.code);
    }
    const data = preview(r.data);
    if (!data) return reply({ok:false,state:"service_unavailable"},503);
    return reply({ok:true,state:"preview",email:s.user.email,invitation:data});
  } catch {
    return reply({ok:false,state:"service_unavailable"},503);
  }
}

// Solo acepta solicitudes JSON provenientes del mismo origen.
export async function POST(req: NextRequest) {
  if (!sameOrigin(req,true) || req.nextUrl.search) {
    return reply({ok:false,state:"invalid_request"},403);
  }
  const body = await readBody(req);
  if (!body) return reply({ok:false,state:"invalid_request"},400);

  try {
    if (body.action === "prepare") {
      if (!permittedKeys(body,["action","token"])
        || typeof body.token !== "string" || !TOKEN.test(body.token)) {
        return reply({ok:false,state:"invalid_request"},400);
      }
      // El token solo queda en una cookie HttpOnly temporal.
      // No se confirma identidad ni se consume la invitacion en este paso.
      return cookie(reply({ok:true,state:"prepared"}),body.token,TTL);
    }

    if (body.action === "clear" && permittedKeys(body,["action"])) {
      return cookie(reply({ok:true,state:"missing"}),"",0);
    }

    if (body.action !== "accept"
      || !permittedKeys(body,["action","invitation_id","version"])
      || !uuid(body.invitation_id) || !validVersion(body.version)) {
      return reply({ok:false,state:"invalid_request"},400);
    }

    const token = readToken(req);
    if (!token) return reply({ok:false,state:"missing"},409);

    const s = await session();
    if (s.failed) return reply({ok:false,state:"service_unavailable"},503);
    if (!s.user) return reply({ok:false,state:"auth_required"},401);
    if (!s.user.email || !s.user.email_confirmed_at) {
      return reply({ok:false,state:"email_unconfirmed"},403);
    }

    // La identidad, version, negocio y activacion se verifican en Supabase.
    const r = await s.supabase.rpc("fp_team_invite_accept",{
      p_token:token,
      p_expected_invitation:body.invitation_id,
      p_expected_version:body.version
    });
    if (r.error) return rpcError(r.error.code);

    const result = record(r.data);
    if (result.id !== body.invitation_id) {
      return reply({ok:false,state:"service_unavailable"},503);
    }
    if (result.status === "activated"
      && result.activated === true && result.active === true) {
      return cookie(reply({ok:true,state:"activated"}),"",0);
    }
    if (result.status === "pending"
      && result.activated === false && result.code === "ROLLOUT_PENDING") {
      // Mantener el enlace mientras el despliegue siga cerrado.
      return reply({ok:true,state:"rollout_pending"});
    }
    if (result.status === "verified" && result.activated === false) {
      // El token ya fue consumido por el motor. No volver a emitirlo.
      return cookie(reply({ok:true,state:"owner_review"}),"",0);
    }
    return reply({ok:false,state:"service_unavailable"},503);
  } catch {
    return reply({ok:false,state:"service_unavailable"},503);
  }
}
