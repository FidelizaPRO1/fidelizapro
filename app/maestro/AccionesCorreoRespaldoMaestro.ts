"use server";

import { createMasterServerClient } from "@/lib/maestro/supabase-servidor";
import { createClient } from "@supabase/supabase-js";
import { createHmac, randomInt } from "node:crypto";

type Resultado = { ok: boolean; estado: string };
type Vista = {
  verified_email: string | null;
  verified_at: string | null;
  pending_email: string | null;
  challenge_active: boolean;
};
type Consulta = { ok: true; datos: Vista; envio: boolean } | { ok: false; estado: string };

function configuracion() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.FP_MASTER_SECURITY_FROM;
  const pepper = process.env.FP_MASTER_RECOVERY_PEPPER;
  if (!url || !service || !key || !from || !pepper || pepper.length < 32) return null;
  return { url, service, key, from, pepper };
}

async function propietario(reciente: boolean) {
  const supabase = await createMasterServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("denegado");
  const r = await supabase.rpc(reciente ? "fp_master_recovery_email_actor_v1" : "fp_master_access_v1");
  if (r.error || r.data !== (reciente ? data.user.id : "authorized")) throw new Error("denegado");
  return { supabase, id: data.user.id };
}

function clientePrivado(cfg: NonNullable<ReturnType<typeof configuracion>>) {
  return createClient(cfg.url, cfg.service, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function hash(pepper: string, actor: string, codigo: string) {
  return createHmac("sha256", pepper).update("fp-master-recovery-v1:" + actor + ":" + codigo).digest("hex");
}

export async function consultarCorreoRespaldo(): Promise<Consulta> {
  try {
    const { supabase } = await propietario(false);
    const r = await supabase.rpc("fp_master_recovery_email_overview_v1");
    if (r.error || !r.data) return { ok: false, estado: "no_disponible" };
    const d = r.data;
    return { ok: true, envio: !!configuracion(), datos: {
      verified_email: typeof d.verified_email === "string" ? d.verified_email : null,
      verified_at: typeof d.verified_at === "string" ? d.verified_at : null,
      pending_email: typeof d.pending_email === "string" ? d.pending_email : null,
      challenge_active: d.challenge_active === true,
    }};
  } catch { return { ok: false, estado: "denegado" }; }
}

export async function guardarCorreoRespaldo(email: string | null, accion: "pending" | "cancelled" | "removed"): Promise<Resultado> {
  try {
    if (!["pending","cancelled","removed"].includes(accion) ||
      (email !== null && (typeof email !== "string" || email.length > 254))) return { ok: false, estado: "invalid_email" };
    const { supabase } = await propietario(true);
    const r = await supabase.rpc("fp_master_recovery_email_save_v1", { p_email: email, p_action: accion });
    if (r.error) return { ok: false, estado: r.error.code === "22023" ? "invalid_email" : "no_disponible" };
    return { ok: true, estado: accion };
  } catch { return { ok: false, estado: "denegado" }; }
}

export async function enviarCodigoCorreoRespaldo(): Promise<Resultado> {
  try {
    const { id } = await propietario(true);
    const cfg = configuracion();
    if (!cfg) return { ok: false, estado: "sin_correo" };
    const privado = clientePrivado(cfg);
    const codigo = randomInt(0, 100000000).toString().padStart(8,"0");
    const digest = hash(cfg.pepper, id, codigo);
    const emitido = await privado.rpc("fp_master_recovery_email_issue_v1", { p_actor: id, p_hash: digest });
    if (emitido.error || !emitido.data) return { ok: false, estado: "no_disponible" };
    if (emitido.data.status !== "issued" || typeof emitido.data.email !== "string")
      return { ok: false, estado: emitido.data.status === "rate_limit" ? "rate_limit" : "no_pending" };
    // Enviar solo al correo pendiente obtenido del registro privado, nunca al que mande el navegador.
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST", cache: "no-store", signal: AbortSignal.timeout(15000),
        headers: { Authorization: "Bearer " + cfg.key, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: cfg.from, to: [emitido.data.email],
          subject: "FidelizaPRO | Verifica tu correo de respaldo",
          text: "Tu código de verificación de correo de respaldo es: " + codigo +
            ". Vence en 10 minutos. No lo compartas. Este código no permite entrar a FidelizaPRO ni sustituye tu autenticador. Si no solicitaste el cambio, ignora el mensaje y revisa la seguridad de tu cuenta.",
        }),
      });
      if (!r.ok) throw new Error("delivery");
      return { ok: true, estado: "sent" };
    } catch {
      await privado.rpc("fp_master_recovery_email_delivery_failed_v1", { p_actor: id, p_hash: digest });
      return { ok: false, estado: "delivery_failed" };
    }
  } catch { return { ok: false, estado: "denegado" }; }
}

export async function verificarCodigoCorreoRespaldo(codigo: string): Promise<Resultado> {
  try {
    if (typeof codigo !== "string" || !/^\d{8}$/.test(codigo)) return { ok: false, estado: "invalid" };
    const { id } = await propietario(true);
    const cfg = configuracion();
    if (!cfg) return { ok: false, estado: "sin_correo" };
    const r = await clientePrivado(cfg).rpc("fp_master_recovery_email_verify_v1", {
      p_actor: id, p_hash: hash(cfg.pepper, id, codigo),
    });
    if (r.error) return { ok: false, estado: "no_disponible" };
    return r.data === "verified" ? { ok: true, estado: "verified" } :
      { ok: false, estado: r.data === "expired" ? "expired" : "invalid" };
  } catch { return { ok: false, estado: "denegado" }; }
}
