import "server-only";
import { createECDH, timingSafeEqual } from "node:crypto";

/**
 * FidelizaPRO - FP-24.2.3.10.1.4.6.3.4.2.1
 * Configuracion exclusivamente del servidor Node.js.
 * No imprime credenciales, no envia push y no activa interruptores de Supabase.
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

export function getVapidServerConfig(): VapidServerConfig | null {
  let privateBytes: Buffer | null = null;
  try {
    const publicKey = (process.env.FP_WEB_PUSH_VAPID_PUBLIC_KEY ?? "").trim();
    const privateKey = (process.env.FP_WEB_PUSH_VAPID_PRIVATE_KEY ?? "").trim();
    const subject = (process.env.FP_WEB_PUSH_VAPID_SUBJECT ?? "").trim();

    if (!validSubject(subject)) return null;
    const publicBytes = canonicalBase64Url(publicKey, 65);
    privateBytes = canonicalBase64Url(privateKey, 32);
    if (!publicBytes || publicBytes[0] !== 4 || !privateBytes) return null;

    // La misma curva P-256 se utiliza para comprobar matematicamente
    // que la clave publica corresponde al escalar privado VAPID.
    // No se reutiliza este par como clave de cifrado de contenido.
    const curve = createECDH("prime256v1");
    curve.setPrivateKey(privateBytes);
    const derived = curve.getPublicKey(undefined, "uncompressed");
    if (derived.length !== publicBytes.length || !timingSafeEqual(derived, publicBytes)) {
      return null;
    }

    return Object.freeze({ publicKey, privateKey, subject });
  } catch {
    // No retornar errores de OpenSSL ni valores de entorno al navegador.
    return null;
  } finally {
    privateBytes?.fill(0);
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
