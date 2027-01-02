import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { validPushPost, readBearer, pushReply, pushError, pushRpcError } from "@/lib/web-push/subscription";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.5.4.3.1
 * Cierra SOLO el subsistema Web Push de la sesion Auth del JWT.
 * No ejecuta signOut, no recibe identidad ni usa service_role.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: NextRequest) {
  // Peticion deliberadamente sin cuerpo. No se lee ni se usa contenido
  // aportado por el solicitante, incluso si no hay content-length.
  if (!validPushPost(req) || (req.headers.get("content-length") ?? "0") !== "0") {
    return pushError("invalid_request", 400);
  }
  const bearer = readBearer(req);
  if (typeof bearer !== "string") return pushError("session_required", 401);
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return pushError("service_unavailable", 503);
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { Authorization: "Bearer " + bearer } },
    });
    const { data: auth, error: authError } = await client.auth.getUser(bearer);
    if (authError || !auth.user) return pushError("session_required", 401);
    const { data, error } = await client.rpc("fp_web_push_close_auth_session_v1");
    if (error) return pushRpcError(error);
    if (!data || data.ok !== true || data.scope !== "web_push_own_auth_session_closed") {
      return pushError("service_unavailable", 503);
    }
    return pushReply({ ok: true, scope: "web_push_own_auth_session_closed" });
  } catch {
    return pushError("service_unavailable", 503);
  }
}
