import { createClient as createApiClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { getVapidPublicStatus } from "@/lib/web-push/vapid";
import {
  validPushPost, parsePushRequest, readBearer, pushError, pushRpcError, projectPushReply,
} from "@/lib/web-push/subscription";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.3.2
 * Sesiones Supabase: maestro AAL2, negocio autorizado y cliente por correo.
 * Acepta un JWT de la sesion existente (util para cliente maestro independiente)
 * o cookies SSR. Nunca usa la clave service_role en esta ruta.
 * La RPC verifica sesion, identidad, membresia, perfil y permisos en BD.
 */
export async function POST(req: NextRequest) {
  if (!validPushPost(req)) return pushError("invalid_request", 400);
  const bearer = readBearer(req);
  if (bearer === false) return pushError("session_required", 401);

  const p = await parsePushRequest(req, null);
  if (!p) return pushError("invalid_request", 400);

  try {
    let client;
    if (bearer !== null) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !key) return pushError("service_unavailable", 503);
      client = createApiClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { headers: { Authorization: "Bearer " + bearer } },
      });
    } else {
      client = await createSessionClient();
    }

    const auth = bearer !== null ? await client.auth.getUser(bearer) : await client.auth.getUser();
    if (auth.error || !auth.data.user) return pushError("session_required", 401);
    if (p.action === "register" && !getVapidPublicStatus()) {
      return pushError("configuration_unavailable", 503);
    }

    const result = await client.rpc("fp_web_push_auth_v1", {
      p_profile: p.profile, p_business_id: p.business_id,
      p_action: p.action, p_endpoint: p.endpoint,
      p_p256dh: p.p256dh, p_auth_key: p.auth_key, p_language: p.language,
    });
    if (result.error) return pushRpcError(result.error);
    return projectPushReply(result.data, p);
  } catch {
    // No registrar JWT, endpoint, auth_key ni detalles del error remoto.
    return pushError("service_unavailable", 503);
  }
}
