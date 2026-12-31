"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * FidelizaPRO — FP-24.2.3.10.1.4.6.3.4.4.2
 * Registro tecnico del Service Worker, independiente de los permisos.
 * No ejecuta requestPermission(), subscribe(), unsubscribe() ni envios.
 */
export type PushWorkerResult =
  | { status: "ready"; registration: ServiceWorkerRegistration }
  | { status: "unsupported" | "conflict" | "unavailable"; registration: null };

const WORKER_PATH = "/fp-sw.js";
let pending: Promise<PushWorkerResult> | null = null;

function result(status: "unsupported" | "conflict" | "unavailable"): PushWorkerResult {
  return { status, registration: null };
}

function owned(registration: ServiceWorkerRegistration): boolean {
  const scope = new URL("/", window.location.origin).href;
  const script = new URL(WORKER_PATH, window.location.origin).href;
  const workers = [registration.installing, registration.waiting, registration.active]
    .filter((worker): worker is ServiceWorker => worker !== null);
  return registration.scope === scope &&
    workers.length > 0 && workers.every(worker => worker.scriptURL === script);
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => window.setTimeout(resolve, ms));
}

async function activateWorker(): Promise<PushWorkerResult> {
  if (typeof window === "undefined" ||
      !window.isSecureContext ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)) return result("unsupported");

  try {
    const serviceWorkers = navigator.serviceWorker;
    const existing = await serviceWorkers.getRegistrations();
    // No reemplazar workers anteriores ni competir con scopes de otras PWA.
    if (existing.some(registration => !owned(registration))) return result("conflict");

    const registration = existing[0] ??
      await serviceWorkers.register(WORKER_PATH, {
        scope: "/",
        updateViaCache: "none",
      });

    // Esperar solo este worker, nunca resolver con otro registro del origen.
    // Una actualizacion puede esperar hasta que se cierren otras pestanas.
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
      if (!owned(registration)) {
        if (registration.installing || registration.waiting || registration.active) {
          return result("conflict");
        }
      } else if (registration.active?.state === "activated") {
        return { status: "ready", registration };
      }
      await delay(150);
    }
    return result("unavailable");
  } catch {
    // No bloquear el panel por incompatibilidad o errores del navegador.
    return result("unavailable");
  }
}

/** Reutilizable desde el futuro boton Activar notificaciones. */
export function ensurePushWorker(): Promise<PushWorkerResult> {
  if (!pending) {
    pending = activateWorker().finally(() => {
      pending = null;
    });
  }
  return pending;
}

function eligiblePath(pathname: string): boolean {
  if (pathname === "/maestro/acceso" || pathname.startsWith("/maestro/acceso/")) return false;
  return pathname === "/maestro" || pathname.startsWith("/maestro/") ||
    pathname === "/panel" || pathname.startsWith("/panel/") ||
    /^\/negocio\/[0-9a-f-]{36}\/cliente(?:\/|$)/i.test(pathname);
}

export default function RegistroWebPush() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || !eligiblePath(pathname)) return;
    const prepare = () => {
      if (document.visibilityState === "visible") void ensurePushWorker();
    };
    prepare();
    window.addEventListener("online", prepare);
    window.addEventListener("focus", prepare);
    return () => {
      window.removeEventListener("online", prepare);
      window.removeEventListener("focus", prepare);
    };
  }, [pathname]);

  return null;
}
