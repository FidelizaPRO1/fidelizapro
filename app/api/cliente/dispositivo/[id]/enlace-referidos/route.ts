// FidelizaPRO | NEG-25.2.4.2.5.6.3.2
// app/api/cliente/dispositivo/[id]/enlace-referidos/route.ts
// Solo POST: provision de un enlace para la ficha autenticada.
// El token de referido se consulta mediante la lectura privada ya existente.
import { createHash } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSessionClient } from "../../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
type Access = "device" | "email";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const MAX_BODY = 128;
const HEADERS = {
 "Cache-Control": "private, no-store, max-age=0",
 "Pragma": "no-cache",
 "Vary": "Cookie",
 "X-Content-Type-Options": "nosniff",
 "Referrer-Policy": "no-referrer",
 "Cross-Origin-Resource-Policy": "same-origin"
};

function reply(body: Record<string, unknown>, status = 200) {
 return NextResponse.json(body, { status, headers: HEADERS });
}
function error(code: string, status: number) {
 return reply({ ok: false, code }, status);
}
function failure(stage: string) {
 console.warn("[FP-ENLACE-REFERIDOS]", stage);
 return error("service_unavailable", 503);
}
function accessMode(q: URLSearchParams): Access | null {
 let valid = true;
 q.forEach((_value, key) => {
  if (key !== "modo" || q.getAll(key).length !== 1) valid = false;
 });
 const value = q.get("modo");
 return valid && (value === "device" || value === "email") ? value : null;
}

function service() {
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 const secret = process.env.SUPABASE_SECRET_KEY;
 if (!url || !secret) throw new Error("Servicio no configurado");
 return createServiceClient(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
 });
}

// El cuerpo permitido es exclusivamente {}. No recibe identificadores de clientes,
// tokens de otros enlaces, premios, ni ningun dato que modifique la atribucion.
async function emptyJson(req: NextRequest): Promise<boolean> {
 const length = req.headers.get("content-length");
 if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BODY)) return false;
 const reader = req.body?.getReader();
 if (!reader) return false;
 try {
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
   const part = await reader.read();
   if (part.done) break;
   size += part.value.byteLength;
   if (size > MAX_BODY) { await reader.cancel(); return false; }
   chunks.push(part.value);
  }
  const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  return value !== null && typeof value === "object" && !Array.isArray(value)
   && Object.keys(value).length === 0;
 } catch { return false; }
 finally { reader.releaseLock(); }
}

export async function POST(req: NextRequest, context: Context) {
 const { id } = await context.params;
 const mode = accessMode(req.nextUrl.searchParams);
 if (!UUID.test(id) || !mode) return error("invalid_request", 400);

 // Solo las solicitudes del portal del mismo origen pueden aprovisionar.
 if (req.headers.get("origin") !== req.nextUrl.origin ||
  (req.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin")
  return error("forbidden", 403);

 if ((req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() !== "application/json"
  || !(await emptyJson(req))) return error("invalid_request", 400);

 try {
  let resultData: unknown;
  if (mode === "device") {
   const name = "__Secure-fp_cliente_" + id.replace(/-/g, "");
   const token = req.cookies.get(name)?.value ?? "";
   if (!TOKEN.test(token)) return error("session_required", 401);
   const digest = createHash("sha256").update(token, "utf8").digest("hex");
   const result = await service().rpc("fp_cliente_provisionar_referido_dispositivo", {
    p_business_id: id, p_session_digest: digest
   });
   if (result.error) return failure("device_rpc");
   resultData = result.data;
  } else {
   const client = await createSessionClient();
   const auth = await client.auth.getUser();
   if (auth.error || !auth.data.user) return error("session_required", 401);
   const result = await client.rpc("fp_cliente_provisionar_referido_email", {
    p_business_id: id
   });
   if (result.error) return failure("email_rpc");
   resultData = result.data;
  }
  if (resultData === null) return error("session_required", 401);
  if (resultData === "available" || resultData === "inactive_program" || resultData === "inactive_link")
   return reply({ ok: true, estado: resultData });
  return failure("invalid_payload");
 } catch { return failure("exception"); }
}
