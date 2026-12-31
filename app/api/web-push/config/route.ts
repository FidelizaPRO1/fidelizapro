import { getVapidPublicStatus } from "../../../../lib/web-push/vapid";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const headers = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

/**
 * FidelizaPRO - FP-24.2.3.10.1.4.6.3.4.2.2
 * Solo lectura. La clave publica VAPID esta destinada al navegador.
 * La respuesta NO contiene clave privada, contacto, credenciales, sesiones
 * ni informacion sobre dispositivos. No registra ni envia notificaciones.
 * El estado de activacion se consultara aparte con la API protegida.
 */
export async function GET() {
  const cfg = getVapidPublicStatus();
  if (!cfg) {
    return Response.json(
      { ok: false, vapid_configured: false, code: "configuration_unavailable" },
      { status: 503, headers },
    );
  }
  return Response.json(
    {
      ok: true,
      vapid_configured: true,
      public_key: cfg.publicKey,
    },
    { status: 200, headers },
  );
}
