"use client";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.5.4.4.3.1
 * Cierre best-effort, limitado en tiempo. Nunca impide salir de la cuenta,
 * ni instala workers, solicita permisos o elimina el canal del navegador.
 * La desvinculacion se hace en servidor; permite recuperar el canal sin
 * carreras entre el cierre de una pestana y el alta de otra.
 * Los tokens se mantienen solo durante esta operacion.
 */
export type PushLogoutScope =
  | { profile: "master"; businessId: null; customerId: null }
  | { profile: "business"; businessId: string; customerId: null }
  | { profile: "customer"; businessId: string; customerId: string };

type AuthSession = { accessToken: string; userId: string };
type Owned = {
  registration: ServiceWorkerRegistration;
  subscription: PushSubscription;
  scope: PushLogoutScope;
  notices: Notification[];
};

export type PushLogoutPlan = {
  // Llamar tras el resultado del cierre original. Un fallo de Push
  // no debe convertirse en un fallo de inicio/cierre de sesion.
  finish: (logoutConfirmed: boolean) => Promise<void>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const WORKER = "/fp-sw.js";
const EMPTY: PushLogoutPlan = { finish: async () => {} };
function validScope(s: PushLogoutScope): boolean {
  if (s.profile === "master") return s.businessId === null && s.customerId === null;
  if (s.profile === "business") return UUID.test(s.businessId) && s.customerId === null;
  return s.profile === "customer" && UUID.test(s.businessId) && UUID.test(s.customerId);
}
function limited<T>(operation: () => Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise(resolve => {
    let done = false;
    const timer = setTimeout(() => {
      done = true;
      resolve(fallback);
    }, ms);
    const end = (value: T) => {
      if (!done) { done = true; clearTimeout(timer); resolve(value); }
    };
    try { void operation().then(end, () => end(fallback)); }
    catch { end(fallback); }
  });
}

async function post(path: string, token: string | null,
  body: Record<string, unknown> | null, ms: number): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    const r = await fetch(path, {
      method: "POST", headers, cache: "no-store", credentials: "same-origin",
      redirect: "error", signal: controller.signal,
      ...(body === null ? {} : { body: JSON.stringify(body) }),
    });
    const data: unknown = await r.json();
    return r.ok && !!data && typeof data === "object" && !Array.isArray(data)
      ? data as Record<string, unknown> : null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}

function ownedWorker(registration: ServiceWorkerRegistration): boolean {
  const origin = window.location.origin;
  const script = new URL(WORKER, origin).href;
  const workers = [registration.active, registration.installing, registration.waiting]
    .filter((item): item is ServiceWorker => item !== null);
  return registration.scope === new URL("/", origin).href &&
    registration.active?.state === "activated" &&
    workers.length > 0 && workers.every(item => item.scriptURL === script);
}

async function currentWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !window.isSecureContext ||
      !("serviceWorker" in navigator)) return null;
  try {
    const all = await navigator.serviceWorker.getRegistrations();
    // No se modifica otra PWA ni se registra un worker durante la salida.
    return all.find(ownedWorker) ?? null;
  } catch { return null; }
}

async function capture(scope: PushLogoutScope, token: string | null): Promise<Owned | null> {
  if (!validScope(scope)) return null;
  const registration = await limited(currentWorker, 400, null);
  if (!registration) return null;
  const subscription = await limited(() => registration.pushManager.getSubscription(), 400, null);
  if (!subscription) return null;
  const body:Record<string, unknown> = {
    action: "status", endpoint: subscription.endpoint, expected_customer_id: scope.customerId, language: "es",
  };
  let path = "/api/web-push/subscription";
  if (token) {
    body.profile = scope.profile;
    body.business_id = scope.businessId;
  } else {
    if (scope.profile !== "customer") return null;
    path = "/api/cliente/dispositivo/" + scope.businessId + "/web-push";
  }
  const data = await limited(() => post(path, token, body, 900), 1000, null);
  // active es importante: registrado por la misma identidad NO implica
  // vinculado a esta sesion. Nunca usar solo registered para limpiar avisos.
  if (!data || data.ok !== true || data.scope !== "web_push_self_only" ||
      data.profile !== scope.profile || data.business_id !== scope.businessId ||
      data.customer_id !== scope.customerId ||
      data.registered !== true || data.active !== true) return null;
  const notices = await limited(() => captureScopedPushNotices(registration, scope), 200, []);
  return { registration, subscription, scope, notices };
}

/** Captura solo notificaciones visibles del perfil/negocio comprobado.
 * No incluye historial ni modifica permisos. La carga push es generica.
 */
export async function captureScopedPushNotices(
  registration: ServiceWorkerRegistration, scope: PushLogoutScope,
): Promise<Notification[]> {
  if (!validScope(scope)) return [];
  try {
    const notices = await registration.getNotifications();
    return notices.filter(notice => {
      const item = notice.data;
      return notice.tag.startsWith("fp-push:") && item?.v === 1 &&
        item.profile === scope.profile && item.business_id === scope.businessId;
    });
  } catch { return []; }
}

export function closeCapturedPushNotices(notices: Notification[]): void {
  for (const notice of notices) {
    try { notice.close(); } catch { /* No afecta al cierre de sesion. */ }
  }
}

/** Compatibilidad con la version anterior del motor. */
export async function clearScopedPushNotices(
  registration: ServiceWorkerRegistration, scope: PushLogoutScope,
): Promise<void> {
  closeCapturedPushNotices(await captureScopedPushNotices(registration, scope));
}

function plan(owned: Owned | null, serverClosed: boolean): PushLogoutPlan {
  let finished = false;
  return {
    finish: async (logoutConfirmed) => {
      if (finished) return;
      finished = true;
      if (owned && (serverClosed || logoutConfirmed)) {
        // Solo avisos capturados antes del cierre. Nunca desuscribir:
        // otra pestana puede recuperar el mismo canal tras la revocacion.
        closeCapturedPushNotices(owned.notices);
      }
    },
  };
}

/** Se captura el JWT de la sesion que solicita salir, no el de otra cuenta. */
export async function prepareAuthPushLogout(
  getSession: () => Promise<AuthSession | null>,
  scope: PushLogoutScope | null,
  expectedUserId?: string | null,
): Promise<PushLogoutPlan> {
  try {
    const session = await limited(getSession, 700, null);
    if (!session || !UUID.test(session.userId) ||
        (expectedUserId && expectedUserId !== session.userId) ||
        !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(session.accessToken)) return EMPTY;
    const own = scope ? await limited(() => capture(scope, session.accessToken), 1600, null) : null;
    // Exclusivamente la sesion firmada por el JWT capturado.
    const closed = await limited(
      () => post("/api/web-push/session-close", session.accessToken, null, 1300), 1500, null);
    return plan(own, closed?.ok === true && closed.scope === "web_push_own_auth_session_closed");
  } catch { return EMPTY; }
}

/** La ruta PIN de logout existente cambia el digest. El trigger SQL
 * revoca en la misma transaccion las suscripciones de ese digest.
 * No se vuelve a pedir PIN ni se llama a logout si no lo pide la UI.
 */
export async function prepareDevicePushLogout(scope: PushLogoutScope): Promise<PushLogoutPlan> {
  if (scope.profile !== "customer") return EMPTY;
  try {
    const own = await limited(() => capture(scope, null), 1600, null);
    return plan(own, false);
  } catch { return EMPTY; }
}
