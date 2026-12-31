/* FidelizaPRO — FP-24.2.3.10.1.4.6.3.4.4.1
 * Service Worker exclusivo para Web Push.
 * No intercepta fetch, no crea cache y no cambia sesiones.
 * No pide permisos, no suscribe dispositivos, no envia notificaciones.
 */
"use strict";

const FP_VERSION = 1;
const FP_TAG = "fp-push:";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EVENT_KEY = /^[A-Za-z0-9:_-]{1,160}$/;

const MESSAGES = {
  es: "Tienes una nueva notificación. Abre FidelizaPRO para consultarla.",
  en: "You have a new notification. Open FidelizaPRO to view it.",
  pt: "Você tem uma nova notificação. Abra o FidelizaPRO para consultá-la.",
  fr: "Vous avez une nouvelle notification. Ouvrez FidelizaPRO pour la consulter.",
  it: "Hai una nuova notifica. Apri FidelizaPRO per consultarla.",
};

function isUuid(value) {
  return typeof value === "string" && UUID.test(value);
}

function targetPath(value) {
  if (!value || value.v !== FP_VERSION || !isUuid(value.delivery_id)) return null;
  if (value.profile === "master" && value.business_id === null) return "/maestro";
  if (!isUuid(value.business_id)) return null;
  if (value.profile === "business") return "/panel";
  if (value.profile === "customer") {
    return "/negocio/" + value.business_id.toLowerCase() + "/cliente";
  }
  return null;
}

function readPayload(event) {
  if (!event.data) return null;
  try {
    const raw = event.data.text();
    if (!raw || raw.length > 2048) return null;
    const value = JSON.parse(raw);
    if (!targetPath(value)) return null;
    if (typeof value.event_key !== "string" || !EVENT_KEY.test(value.event_key)) return null;
    const validKind =
      (value.event_kind === "official_notice" &&
        (value.profile === "business" || value.profile === "customer") &&
        /^official:[0-9a-f-]{36}$/i.test(value.event_key) &&
        isUuid(value.event_key.slice(9))) ||
      (value.event_kind === "master_security" && value.profile === "master") ||
      (value.event_kind === "business_agenda" && value.profile === "business") ||
      (value.event_kind === "customer_personal" && value.profile === "customer");
    if (!validKind || typeof value.expires_at !== "string" ||
        value.expires_at.length > 40) return null;
    const expiration = Date.parse(value.expires_at);
    if (!Number.isFinite(expiration) || expiration <= Date.now()) return null;
    const language = typeof value.language === "string" &&
      Object.prototype.hasOwnProperty.call(MESSAGES, value.language)
      ? value.language : "es";
    return {
      v: FP_VERSION,
      delivery_id: value.delivery_id.toLowerCase(),
      profile: value.profile,
      business_id: value.business_id === null ? null : value.business_id.toLowerCase(),
      language,
    };
  } catch {
    return null;
  }
}

self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    const item = readPayload(event);
    if (!item) return;
    // El identificador es estable para cada trabajo de la cola.
    // Una notificacion visible con la misma etiqueta se reemplaza sin
    // pedir una nueva alerta. No garantiza entrega exactamente una vez.
    await self.registration.showNotification("FidelizaPRO", {
      body: MESSAGES[item.language],
      lang: item.language,
      tag: FP_TAG + item.delivery_id,
      renotify: false,
      data: {
        v: item.v,
        delivery_id: item.delivery_id,
        profile: item.profile,
        business_id: item.business_id,
      },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    // La ruta se deriva de datos validados. Nunca se acepta una URL remota.
    const path = targetPath(event.notification.data);
    if (!path) return;
    const target = new URL(path, self.location.origin);
    const windows = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    });
    for (const client of windows) {
      const url = new URL(client.url);
      if (url.origin === target.origin && url.pathname === target.pathname &&
          !url.search && !url.hash && typeof client.focus === "function") {
        try {
          await client.focus();
          return;
        } catch {
          // Si la ventana desaparece, se abre una nueva.
        }
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target.href);
  })());
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil((async () => {
    // No se vuelve a suscribir sin comprobar sesion y autorizacion.
    // La futura interfaz reconciliara el cambio con las rutas protegidas.
    const windows = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin) {
        client.postMessage({ type: "FP_WEB_PUSH_SUBSCRIPTION_CHANGED", version: FP_VERSION });
      }
    }
  })());
});

self.addEventListener("message", (event) => {
  // Preparado para que la interfaz limpie alertas visibles al cerrar sesion.
  // No cancela suscripciones ni altera las preferencias del usuario.
  if (!event.data || event.data.type !== "FP_WEB_PUSH_CLEAR_VISIBLE" ||
      event.data.version !== FP_VERSION || !event.source ||
      typeof event.source.url !== "string") return;
  try {
    if (new URL(event.source.url).origin !== self.location.origin) return;
  } catch {
    return;
  }
  event.waitUntil((async () => {
    const items = await self.registration.getNotifications();
    for (const item of items) {
      if (typeof item.tag === "string" && item.tag.startsWith(FP_TAG)) item.close();
    }
  })());
});

// No se usa skipWaiting ni clients.claim: no se fuerzan actualizaciones
// de pestanas abiertas. No hay eventos fetch, cache ni recarga automatica.
