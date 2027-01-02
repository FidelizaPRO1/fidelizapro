import "server-only";
import { createECDH, timingSafeEqual } from "node:crypto";

/**
 * FidelizaPRO - FP-24.2.3.10.1.4.6.3.4.6.3.7.5.7
 * Configuracion exclusivamente del servidor Node.js.
 * Recuperacion matematica de la clave publica P-256 desde la privada.
 * Diagnostico por codigo fijo, sin imprimir credenciales.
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
  | "MISSING_PRIVATE_KEY"
  | "MISSING_SUBJECT"
  | "INVALID_SUBJECT"
  | "INVALID_PRIVATE_KEY_FORMAT"
  | "INVALID_PRIVATE_SCALAR"
  | "PRIVATE_KEY_IN_PUBLIC_CONFIG"
  | "KEY_PAIR_MISMATCH"
  | "UNEXPECTED_ERROR"
  | "OK_PUBLIC_KEY_DERIVED"
  | "OK";

type VapidFailure = Exclude<VapidDiagnostic, "OK" | "OK_PUBLIC_KEY_DERIVED">;

let lastDiagnostic: VapidDiagnostic | null = null;
function reportDiagnostic(code: VapidDiagnostic): void {
  if (lastDiagnostic === code) return;
  lastDiagnostic = code;
  if (code === "OK" || code === "OK_PUBLIC_KEY_DERIVED") {
    console.info("[FP_VAPID_DIAGNOSTICO] " + code);
  } else {
    console.warn("[FP_VAPID_DIAGNOSTICO] " + code);
  }
}
function fail(code: VapidFailure): null {
  reportDiagnostic(code);
  return null;
}

export function getVapidServerConfig(): VapidServerConfig | null {
  let privateBytes: Buffer | null = null;
  let configuredPublicBytes: Buffer | null = null;
  let derived: Buffer | null = null;
  try {
    const configuredPublic = (process.env.FP_WEB_PUSH_VAPID_PUBLIC_KEY ?? "").trim();
    const privateKey = (process.env.FP_WEB_PUSH_VAPID_PRIVATE_KEY ?? "").trim();
    const subject = (process.env.FP_WEB_PUSH_VAPID_SUBJECT ?? "").trim();

    if (!privateKey) return fail("MISSING_PRIVATE_KEY");
    if (!subject) return fail("MISSING_SUBJECT");
    if (!validSubject(subject)) return fail("INVALID_SUBJECT");

    privateBytes = canonicalBase64Url(privateKey, 32);
    if (!privateBytes) return fail("INVALID_PRIVATE_KEY_FORMAT");

    // Si por error se guardo la misma clave privada en la variable Config
    // publica, detener la configuracion. No emitir ni registrar ese valor.
    const possiblyPrivate = canonicalBase64Url(configuredPublic, 32);
    if (possiblyPrivate) {
      try {
        if (timingSafeEqual(possiblyPrivate, privateBytes)) {
          return fail("PRIVATE_KEY_IN_PUBLIC_CONFIG");
        }
      } finally {
        possiblyPrivate.fill(0);
      }
    }

    // P-256 permite calcular exactamente el punto publico desde su escalar
    // privado. Esta operacion no crea una pareja nueva, ni hace red.
    const curve = createECDH("prime256v1");
    try {
      curve.setPrivateKey(privateBytes);
    } catch {
      return fail("INVALID_PRIVATE_SCALAR");
    }
    derived = curve.getPublicKey(undefined, "uncompressed");
    if (derived.length !== 65 || derived[0] !== 4) return fail("UNEXPECTED_ERROR");

    // La configuracion publica existente es una verificacion adicional.
    // Si tiene formato valido pero corresponde a otra pareja, detenerse:
    // evita aceptar un cambio accidental de pareja en despliegues futuros.
    // Si esta ausente o mal formada, recuperar la publica desde la privada.
    configuredPublicBytes = canonicalBase64Url(configuredPublic, 65);
    const configuredIsUsable = configuredPublicBytes !== null && configuredPublicBytes[0] === 4;
    if (configuredIsUsable && configuredPublicBytes &&
        !timingSafeEqual(derived, configuredPublicBytes)) {
      return fail("KEY_PAIR_MISMATCH");
    }

    const publicKey = derived.toString("base64url");
    reportDiagnostic(configuredIsUsable ? "OK" : "OK_PUBLIC_KEY_DERIVED");
    return Object.freeze({ publicKey, privateKey, subject });
  } catch {
    return fail("UNEXPECTED_ERROR");
  } finally {
    privateBytes?.fill(0);
    configuredPublicBytes?.fill(0);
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
