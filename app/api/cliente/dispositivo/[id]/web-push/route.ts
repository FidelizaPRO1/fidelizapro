import { createHash } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { getVapidPublicStatus } from "@/lib/web-push/vapid";
import {
  validPushPost, parsePushRequest, isPushId, pushError, pushRpcError, projectPushReply,
} from "@/lib/web-push/subscription";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
type Context = { params: Promise<{ id: string }> };

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.5.4.4.2.3
 * Cliente final con sesion personal PIN/cookie HttpOnly.
 * Misma cookie y SHA256 que la ruta de avisos oficiales ya desplegada.
 * No acepta JWT ni digest del navegador.
 * La ficha esperada es una precondicion verificada con el digest real
 * dentro de la transaccion de Supabase; no otorga acceso.
 * La clave de servicio permanece exclusivamente en el servidor.
 */
export async function POST(req: NextRequest, { params }: Context) {
  const { id } = await params;
  if (!isPushId(id) || !validPushPost(req) || req.headers.has("authorization")) {
    return pushError("invalid_request", 400);
  }
  const token = req.cookies.get("__Secure-fp_cliente_" + id.replace(/-/g, ""))?.value ?? "";
  if (!/^[0-9a-f]{64}$/.test(token)) return pushError("session_required", 401);

  const p = await parsePushRequest(req, id);
  if (!p) return pushError("invalid_request", 400);

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) return pushError("service_unavailable", 503);

    const digest = createHash("sha256").update(token, "utf8").digest("hex");
    const client = createServiceClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    // Verifica VAPID antes de solicitar un alta. Status y revoke siguen
    // disponibles si las claves VAPID faltan o el envio esta desactivado.
    // Alta y recuperacion requieren configuracion VAPID preparada.
    if ((p.action === "register" || p.action === "recover") && !getVapidPublicStatus()) {
      return pushError("configuration_unavailable", 503);
    }
    const args = {
      p_business_id: id, p_session_digest: digest,
      p_action: p.action, p_endpoint: p.endpoint,
      p_p256dh: p.p256dh, p_auth_key: p.auth_key, p_language: p.language,
    };
    // V1 exclusivamente para consultar desde una pestana anterior.
    const result = p.legacy_status
      ? await client.rpc("fp_web_push_device_v1", args)
      : await client.rpc("fp_web_push_device_v2", {
          ...args, p_expected_customer_id: p.expected_customer_id,
        });
    if (result.error) return pushRpcError(result.error);
    return projectPushReply(result.data, p);
  } catch {
    // No registrar cookies, digests, credenciales ni payloads.
    return pushError("service_unavailable", 503);
  }
}
