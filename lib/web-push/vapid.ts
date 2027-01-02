import "server-only";
import { createECDH, timingSafeEqual } from "node:crypto";

/**
 * FidelizaPRO - FP-24.2.3.10.1.4.6.3.4.6.3.7.5.1
 * Configuracion exclusivamente del servidor Node.js.
 * Diagnostico privado por codigo fijo, sin imprimir credenciales.
 * No envia push ni activa interruptores de Supabase.
 * La clave privada es para el futuro emisor; nunca se serializa a la interfaz.
 */
export type VapidServerConfig = Readonly<{
  publicKey: string;
  privateKey: string;
  subject: string;
}>;

function canonicalBase64Url(value: string, size: number): Buffer | null {
  const length = Math.ceil(size * 8 / 6);
  if (value.length !== length || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const bytes = Buffer.from(value, "base64url");
  if (bytes.length !== size || bytes.toString("base64url") !== value) {
    bytes.fill(0);
    return null;
  }
  return bytes;
}

function validSubject(value: string): boolean {
  // VAPID admite un contacto mailto o HTTPS. No se realiza ninguna solicitud
  // de red a esta URL; solo se comprueba el formato.
  if (!value || value.length > 512 || /[\s\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith("mailto:")) {
    const email = value.slice(7);
    return /^[A-Za-z0-9.!#$%&'*+/=_^\x60{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/.test(email);
  }
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !!u.hostname && !u.username &&
      !u.password && !u.hash && !u.search;
  } catch {
    return false;
  }
}

type VapidDiagnostic =
  | "MISSING_PUBLIC_KEY"
  | "MISSING_PRIVATE_KEY"
  | "MISSING_SUBJECT"
  | "INVALID_SUBJECT"
  | "INVALID_PUBLIC_KEY_FORMAT"
  | "INVALID_PRIVATE_KEY_FORMAT"
  | "INVALID_PRIVATE_SCALAR"
  | "KEY_PAIR_MISMATCH"
  | "UNEXPECTED_ERROR"
  | "OK";

// Solo imprime un codigo fijo en el registro del servidor, una vez por
// cambio de estado en cada instancia. Nunca imprime valores ni errores.
let lastDiagnostic: VapidDiagnostic | null = null;
function reportDiagnostic(code: VapidDiagnostic): void {
  if (lastDiagnostic === code) return;
  lastDiagnostic = code;
  if (code === "OK") {
    console.info("[FP_VAPID_DIAGNOSTICO] OK");
  } else {
    console.warn("[FP_VAPID_DIAGNOSTICO] " + code);
  }
}
function fail(code: Exclude<VapidDiagnostic, "OK">): null {
  reportDiagnostic(code);
  return null;
}

export function getVapidServerConfig(): VapidServerConfig | null {
  let privateBytes: Buffer | null = null;
  let publicBytes: Buffer | null = null;
  let derived: Buffer | null = null;
  try {
    const publicKey = (process.env.FP_WEB_PUSH_VAPID_PUBLIC_KEY ?? "").trim();
    const privateKey = (process.env.FP_WEB_PUSH_VAPID_PRIVATE_KEY ?? "").trim();
    const subject = (process.env.FP_WEB_PUSH_VAPID_SUBJECT ?? "").trim();

    if (!publicKey) return fail("MISSING_PUBLIC_KEY");
    if (!privateKey) return fail("MISSING_PRIVATE_KEY");
    if (!subject) return fail("MISSING_SUBJECT");
    if (!validSubject(subject)) return fail("INVALID_SUBJECT");

    publicBytes = canonicalBase64Url(publicKey, 65);
    if (!publicBytes || publicBytes[0] !== 4) return fail("INVALID_PUBLIC_KEY_FORMAT");
    privateBytes = canonicalBase64Url(privateKey, 32);
    if (!privateBytes) return fail("INVALID_PRIVATE_KEY_FORMAT");

    const curve = createECDH("prime256v1");
    try {
      curve.setPrivateKey(privateBytes);
    } catch {
      return fail("INVALID_PRIVATE_SCALAR");
    }
    derived = curve.getPublicKey(undefined, "uncompressed");
    if (derived.length !== publicBytes.length || !timingSafeEqual(derived, publicBytes)) {
      return fail("KEY_PAIR_MISMATCH");
    }

    reportDiagnostic("OK");
    return Object.freeze({ publicKey, privateKey, subject });
  } catch {
    return fail("UNEXPECTED_ERROR");
  } finally {
    privateBytes?.fill(0);
    publicBytes?.fill(0);
    derived?.fill(0);
  }
}

/**
 * Proyeccion publica deliberadamente limitada.
 * "vapidConfigured" no significa que el registro, la cola o el envio esten activos.
 */
export function getVapidPublicStatus(): { vapidConfigured: true; publicKey: string } | null {
  const config = getVapidServerConfig();
  return config ? { vapidConfigured: true, publicKey: config.publicKey } : null;
}
