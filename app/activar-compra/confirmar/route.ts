import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Callback exclusivo del registro del comprador; no modifica el callback
// general de FidelizaPRO ni utiliza la sesion del Panel Maestro.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const destination = new URL("/activar-compra", url.origin);
  destination.searchParams.set("confirmacion", "error");

  if (code && code.length <= 4096) {
    try {
      const supabase = await createClient();
      const result = await supabase.auth.exchangeCodeForSession(code);
      if (!result.error) {
        destination.searchParams.set("confirmacion", "ok");
      }
    } catch {
      // No exponer el codigo de confirmacion ni errores del proveedor.
    }
  }

  const response = NextResponse.redirect(destination, 303);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
