"use client";

import { ensurePushWorker } from "../../app/RegistroWebPush";
import {captureScopedPushNotices, closeCapturedPushNotices} from "./session-close";

/**
 * FidelizaPRO | FP-24.2.3.10.1.4.6.3.4.5.4.4.3.2
 * Motor de navegador: consulta, consentimiento, alta y baja protegida.
 * No solicita permisos al montar, no envia mensajes, no guarda JWT,
 * endpoints ni claves en localStorage. No cambia interruptores globales.
 */
export type PushLanguage = "es" | "en" | "pt" | "fr" | "it";
type Profile = "master" | "business" | "customer";
type Permission = NotificationPermission | "unsupported";
type Reason =
  | "ready" | "active" | "inactive" | "registration_disabled"
  | "permission_denied" | "permission_dismissed" | "continue_activation"
  | "unsupported" | "install_required" | "worker_conflict" | "worker_unavailable"
  | "subscription_conflict" | "recovery_available" | "key_changed" | "refresh_required" | "busy"
  | "session_required" | "context_changed" | "limit_reached"
  | "configuration_unavailable" | "subscription_unavailable"
  | "local_cleanup_pending" | "invalid_request" | "service_unavailable";

type Identity =
  | { profile: "master"; businessId: null; customerId: null }
  | { profile: "business"; businessId: string; customerId: null }
  | { profile: "customer"; businessId: string; customerId: string };

type Access =
  | {
      mode: "auth";
      userId: string;
      // Debe usar la sesion del mismo perfil, no una sesion global distinta.
      getSession: () => Promise<{ accessToken: string; userId: string } | null>;
    }
  | { mode: "device" };

export type PushContext = Identity & Access & {
  language: PushLanguage;
  // La futura interfaz cancela el contexto al cerrar sesion, cambiar
  // negocio, ficha o perfil. No es una autorizacion del servidor.
  isCurrent: () => boolean;
  signal?: AbortSignal;
};

export type PushState = Readonly<{
  reason: Reason;
  permission: Permission;
  registrationEnabled: boolean | null;
  dispatchEnabled: boolean | null;
  registered: boolean;
  active: boolean;
  canActivate: boolean;
  canDeactivate: boolean;
  canRecover: boolean;
}>;

type ServerStatus = {
  registration_enabled: boolean;
  dispatch_enabled: boolean;
  registered: boolean;
  active: boolean;
};
type Prepared = {
  registration: ServiceWorkerRegistration;
  subscription: PushSubscription | null;
  server: ServerStatus;
  key: Uint8Array<ArrayBuffer> | null;
  at: number;
  reason: Reason;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LANGUAGES = ["es", "en", "pt", "fr", "it"];
const PREPARED_MS = 90000;
const ERROR_CODES: Reason[] = [
  "session_required", "invalid_request", "registration_disabled",
  "subscription_unavailable", "limit_reached", "configuration_unavailable",
  "service_unavailable", "context_changed",
];
let mutationBusy = false;

class PushIssue extends Error {
  constructor(readonly reason: Reason) { super(reason); }
}

function fail(reason: Reason): never { throw new PushIssue(reason); }
function reasonOf(error: unknown): Reason {
  return error instanceof PushIssue ? error.reason : "service_unavailable";
}
function obj(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function id(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}
function validContext(c: PushContext): boolean {
  if (!LANGUAGES.includes(c.language)) return false;
  if (c.mode === "auth") {
    if (!id(c.userId) || typeof c.getSession !== "function") return false;
  } else if (c.mode !== "device" || c.profile !== "customer") return false;
  if (c.profile === "master") return c.businessId === null && c.customerId === null;
  if (c.profile === "business") return id(c.businessId) && c.customerId === null;
  return c.profile === "customer" && id(c.businessId) && id(c.customerId);
}
function current(c: PushContext): boolean {
  try { return !c.signal?.aborted && c.isCurrent(); } catch { return false; }
}
function requireCurrent(c: PushContext) {
  if (!current(c)) fail("context_changed");
}
function permission(): Permission {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}
function iosNeedsInstall(): boolean {
  if (typeof window === "undefined") return false;
  const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return appleMobile && !standalone;
}
function encode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeVapid(value: unknown): Uint8Array<ArrayBuffer> | null {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{87}$/.test(value)) return null;
  try {
    const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=");
    const bytes = Uint8Array.from(raw, char => char.charCodeAt(0));
    return bytes.length === 65 && bytes[0] === 4 && encode(bytes) === value ? bytes : null;
  } catch { return null; }
}
function sameKey(subscription: PushSubscription, key: Uint8Array): boolean {
  const actual = subscription.options.applicationServerKey;
  return !!actual && encode(new Uint8Array(actual)) === encode(key);
}
function keys(subscription: PushSubscription) {
  const p = subscription.getKey("p256dh");
  const a = subscription.getKey("auth");
  if (!p || !a || p.byteLength !== 65 || a.byteLength !== 16) fail("subscription_unavailable");
  return { p256dh: encode(new Uint8Array(p)), auth_key: encode(new Uint8Array(a)) };
}

async function json(c: PushContext, path: string, init: RequestInit): Promise<Record<string, unknown>> {
  requireCurrent(c);
  const controller = new AbortController();
  const abort = () => controller.abort();
  c.signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 12000);
  try {
    requireCurrent(c);
    const response = await fetch(path, {
      ...init, cache: "no-store", credentials: "same-origin",
      redirect: "error", signal: controller.signal,
    });
    const data: unknown = await response.json();
    requireCurrent(c);
    if (!response.ok || !obj(data) || data.ok !== true) {
      const code = obj(data) && typeof data.code === "string" ? data.code as Reason : null;
      if (response.status === 401 || response.status === 403) fail("session_required");
      fail(code && ERROR_CODES.includes(code) ? code : "service_unavailable");
    }
    return data;
  } finally {
    clearTimeout(timer);
    c.signal?.removeEventListener("abort", abort);
  }
}

async function api(c: PushContext, action: "status" | "register" | "revoke" | "recover",
  subscription: PushSubscription | null): Promise<ServerStatus> {
  requireCurrent(c);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const body: Record<string, unknown> = {
    action, endpoint: subscription?.endpoint ?? null, language: c.language,
    // V2: no autoriza una ficha; exige coincidencia con la identidad
    // resuelta por la cookie/JWT de esta peticion, incluso entre pestanas.
    expected_customer_id: c.customerId,
  };
  if (action === "register" || action === "recover") {
    if (!subscription) fail("invalid_request");
    Object.assign(body, keys(subscription));
  }
  let path: string;
  if (c.mode === "auth") {
    const session = await c.getSession();
    requireCurrent(c);
    if (!session || session.userId !== c.userId ||
        !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(session.accessToken)) {
      fail("session_required");
    }
    headers.Authorization = "Bearer " + session.accessToken;
    path = "/api/web-push/subscription";
    body.profile = c.profile;
    body.business_id = c.businessId;
  } else {
    // La cookie personal HttpOnly se envia automaticamente. No se lee.
    path = "/api/cliente/dispositivo/" + c.businessId + "/web-push";
  }
  const data = await json(c, path, { method: "POST", headers, body: JSON.stringify(body) });
  if (data.scope !== "web_push_self_only" || data.profile !== c.profile ||
      data.business_id !== c.businessId || data.customer_id !== c.customerId) {
    fail("context_changed");
  }
  if (typeof data.registration_enabled !== "boolean" ||
      typeof data.dispatch_enabled !== "boolean" ||
      typeof data.registered !== "boolean" || typeof data.active !== "boolean" ||
      (data.active && !data.registered) ||
      ((action === "register" || action === "recover") && (!data.active || !data.registered)) ||
      (action === "revoke" && (data.active || data.registered))) fail("service_unavailable");
  return {
    registration_enabled: data.registration_enabled, dispatch_enabled: data.dispatch_enabled,
    registered: data.registered, active: data.active,
  };
}

function view(reason: Reason, server: ServerStatus | null = null): PushState {
  const p = permission();
  return {
    reason, permission: p,
    registrationEnabled: server?.registration_enabled ?? null,
    dispatchEnabled: server?.dispatch_enabled ?? null,
    registered: server?.registered ?? false,
    active: p === "granted" && (server?.active ?? false),
    canActivate: !!server?.registration_enabled && p !== "denied" && p !== "unsupported" &&
      ["ready", "inactive", "continue_activation", "permission_dismissed"].includes(reason),
    canDeactivate: server?.active ?? false,
    canRecover: !!server?.registration_enabled && p === "granted" && reason === "recovery_available",
  };
}

export function createWebPushMotor(context: PushContext) {
  // Contexto fijo para esta instancia; crear otra al cambiar de perfil.
  const c = { ...context } as PushContext;
  let prepared: Prepared | null = null;
  let revision = 0;

  async function inspect(): Promise<PushState> {
    const seq = ++revision;
    prepared = null;
    if (!validContext(c)) return view("invalid_request");
    if (!current(c)) return view("context_changed");
    if (mutationBusy) return view("busy");
    if (typeof window === "undefined") return view("unsupported");
    if (iosNeedsInstall()) return view("install_required");
    let server: ServerStatus | null = null;
    try {
      const worker = await ensurePushWorker();
      requireCurrent(c);
      if (worker.status !== "ready") return view(
        worker.status === "unsupported" ? "unsupported" :
        worker.status === "conflict" ? "worker_conflict" : "worker_unavailable");
      const subscription = await worker.registration.pushManager.getSubscription();
      server = await api(c, "status", subscription);
      let key: Uint8Array<ArrayBuffer> | null = null;
      let why: Reason;
      if (permission() === "denied") why = "permission_denied";
      else if (permission() === "unsupported") why = "unsupported";
      else if (server.active && permission() === "granted") why = "active";
      else if (!server.registration_enabled) why = "registration_disabled";
      else {
        const config = await json(c, "/api/web-push/config", { method: "GET" });
        key = config.vapid_configured === true ? decodeVapid(config.public_key) : null;
        if (!key) why = "configuration_unavailable";
        else if (subscription && !sameKey(subscription, key)) why = "key_changed";
        else if (subscription) why = permission() === "granted" ? "recovery_available" : "subscription_conflict";
        else why = "ready";
      }
      requireCurrent(c);
      if (seq !== revision) return view("refresh_required");
      prepared = { registration: worker.registration, subscription, server, key, at: Date.now(), reason: why };
      return view(why, server);
    } catch (error) { return view(reasonOf(error), server); }
  }

  async function complete(snapshot: Prepared, subscription: PushSubscription,
    newlyCreated: boolean): Promise<PushState> {
    try {
      requireCurrent(c);
      if (!snapshot.key || !sameKey(subscription, snapshot.key)) fail("key_changed");
      const latest = await api(c, "status", subscription);
      if (!latest.registration_enabled) fail("registration_disabled");
      if (!newlyCreated && !latest.registered) fail("subscription_conflict");
      const saved = await api(c, "register", subscription);
      requireCurrent(c);
      return view("active", saved);
    } catch (error) {
      // subscribe() puede devolver una suscripcion que otra pestana acaba
      // de crear. No cancelar el canal local; la asignacion se confirma en servidor.
      // Ante un alta incierta, el siguiente inspect reconcilia el servidor;
      // si sigue sin titular confirmado, ofrecer recuperacion expresa.
      return view(current(c) ? reasonOf(error) : "context_changed");
    }
  }

  async function subscribe(snapshot: Prepared): Promise<PushState> {
    if (!snapshot.key) return view("configuration_unavailable");
    requireCurrent(c);
    if (snapshot.subscription) return view("recovery_available", snapshot.server);
    let subscription: PushSubscription;
    try {
      // Llamar sin peticiones de red previas desde el gesto del usuario.
      subscription = await snapshot.registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: snapshot.key,
      });
    } catch {
      // Algunos navegadores exigen otro gesto despues de conceder permiso.
      return view(permission() === "granted" ? "continue_activation" : "permission_denied", snapshot.server);
    }
    return complete(snapshot, subscription, true);
  }

  /**
   * Invocar directamente desde onClick, no desde useEffect ni temporizador.
   * inspect() debe haberse ejecutado antes de habilitar el boton.
   */
  function activate(): Promise<PushState> {
    if (!current(c)) return Promise.resolve(view("context_changed"));
    if (mutationBusy) return Promise.resolve(view("busy"));
    const snapshot = prepared;
    if (!snapshot || Date.now() - snapshot.at > PREPARED_MS) {
      return Promise.resolve(view("refresh_required"));
    }
    const initial = view(snapshot.reason, snapshot.server);
    if (!initial.canActivate || !snapshot.key) return Promise.resolve(initial);
    ++revision;
    mutationBusy = true;
    let operation: Promise<PushState>;
    try {
      // requestPermission ocurre sin await previa, dentro del clic.
      if (permission() === "default") {
        operation = Notification.requestPermission().then(value => {
          requireCurrent(c);
          if (value !== "granted") {
            return view(value === "denied" ? "permission_denied" : "permission_dismissed", snapshot.server);
          }
          return subscribe(snapshot);
        });
      } else if (permission() === "granted") {
        operation = subscribe(snapshot);
      } else {
        operation = Promise.resolve(view("permission_denied", snapshot.server));
      }
    } catch (error) { operation = Promise.resolve(view(reasonOf(error))); }
    return operation.catch(error => view(reasonOf(error))).then(state => {
      prepared = state.reason === "continue_activation" || state.reason === "permission_dismissed"
        ? { ...snapshot, reason: state.reason, at: Date.now() } : null;
      return state;
    }).finally(() => { mutationBusy = false; });
  }

  /** Solo tras la confirmacion visible del usuario. No cambia permisos ni
   * elimina el canal. Supabase decide atomicamente si puede reasignarse.
   */
  async function recover(): Promise<PushState> {
    if (!current(c)) return view("context_changed");
    if (mutationBusy) return view("busy");
    const snapshot = prepared;
    if (!snapshot || Date.now() - snapshot.at > PREPARED_MS) return view("refresh_required");
    if (!snapshot.subscription || !snapshot.key || !view(snapshot.reason, snapshot.server).canRecover) {
      return view("refresh_required");
    }
    ++revision;
    prepared = null;
    mutationBusy = true;
    try {
      const subscription = await snapshot.registration.pushManager.getSubscription();
      requireCurrent(c);
      if (!subscription || subscription.endpoint !== snapshot.subscription.endpoint || permission() !== "granted") {
        return view("refresh_required");
      }
      if (!sameKey(subscription, snapshot.key)) return view("key_changed");
      const before = keys(snapshot.subscription);
      const after = keys(subscription);
      if (before.p256dh !== after.p256dh || before.auth_key !== after.auth_key) {
        return view("refresh_required");
      }
      const latest = await api(c, "status", subscription);
      if (!latest.registration_enabled) return view("registration_disabled", latest);
      if (latest.active) return view("active", latest);
      // V2 exige claves coincidentes y session anterior no vigente
      // cuando el endpoint pertenece a otra vinculacion.
      requireCurrent(c);
      if (permission() !== "granted") return view("refresh_required");
      const saved = await api(c, "recover", subscription);
      return view("active", saved);
    } catch (error) { return view(reasonOf(error)); }
    finally { mutationBusy = false; }
  }

  async function deactivate(): Promise<PushState> {
    if (!current(c)) return view("context_changed");
    if (mutationBusy) return view("busy");
    const snapshot = prepared;
    if (!snapshot || Date.now() - snapshot.at > PREPARED_MS) return view("refresh_required");
    if (!snapshot.subscription || !snapshot.server.active) return view("subscription_conflict");
    ++revision;
    prepared = null;
    mutationBusy = true;
    try {
      const subscription = await snapshot.registration.pushManager.getSubscription();
      if (!subscription || subscription.endpoint !== snapshot.subscription.endpoint) return view("refresh_required");
      const checked = await api(c, "status", subscription);
      if (!checked.active) return view("subscription_conflict");
      // Capturar avisos antes de revocar; no eliminar el canal compartido.
      const notices = await captureScopedPushNotices(snapshot.registration, c);
      requireCurrent(c);
      const revoked = await api(c, "revoke", subscription);
      closeCapturedPushNotices(notices);
      return view("inactive", revoked);
    } catch (error) { return view(reasonOf(error)); }
    finally { mutationBusy = false; }
  }

  function invalidate() {
    ++revision;
    prepared = null;
  }

  return { inspect, activate, deactivate, recover, invalidate };
}
