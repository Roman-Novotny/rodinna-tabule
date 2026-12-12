// Push notifikace v tomto zařízení: zapnutí, automatická oprava odběru a zkouška.
import * as api from "../api.js";

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

export function isPushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function isPushEnabled() {
  if (!isPushSupported() || Notification.permission !== "granted") return false;
  const registration = await navigator.serviceWorker.ready;
  return (await registration.pushManager.getSubscription()) !== null;
}

// Zapnutí z tlačítka: zeptá se na povolení a uloží odběr
export async function enablePush() {
  if (!isPushSupported()) {
    throw new Error("Tento prohlížeč neumí notifikace. Na iPhonu nejdřív přidej apku na plochu (Sdílet → Přidat na plochu).");
  }
  if (!VAPID_PUBLIC_KEY) throw new Error("Chybí nastavení VAPID_PUBLIC_KEY – notifikace nejde zapnout.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notifikace nejsou povolené.");
  await syncPush();
}

// Při každém otevření aplikace: když jsou notifikace povolené, zkontroluje odběr
// a uloží ho na server. Opraví tak vyměněný odběr (Google ho občas změní),
// odběr s jiným klíčem serveru i telefon, který dřív patřil jinému členovi.
export async function syncPush() {
  if (!isPushSupported() || Notification.permission !== "granted" || !VAPID_PUBLIC_KEY) return false;
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  // Odběr vytvořený s jiným klíčem serveru by nikdy nedostal zprávu -> obnovit
  if (subscription && !sameKey(subscription.options?.applicationServerKey, base64ToBytes(VAPID_PUBLIC_KEY))) {
    await subscription.unsubscribe();
    subscription = null;
  }
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64ToBytes(VAPID_PUBLIC_KEY),
    });
  }

  const json = subscription.toJSON();
  await api.savePushSubscription(json.endpoint, json.keys.p256dh, json.keys.auth);
  return true;
}

export async function disablePush() {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  await api.deletePushSubscription(subscription.endpoint);
  await subscription.unsubscribe();
}

// Zkouška přímo v telefonu (bez serveru): ukáže oznámení a vypíše, co telefon hlásí
export async function localTest() {
  const lines = [];
  const add = (ok, text) => lines.push((ok ? "✓ " : "✗ ") + text);

  add(Notification.permission === "granted", "Povolení oznámení: " + Notification.permission);
  const registration = await navigator.serviceWorker.getRegistration();
  add(Boolean(registration?.active), "Service worker: " + (registration?.active ? "běží" : "neběží"));
  if (!registration?.active) return lines;

  try {
    await syncPush();
  } catch (err) {
    add(false, "Uložení odběru: " + err.message);
  }
  const subscription = await registration.pushManager.getSubscription();
  add(Boolean(subscription), "Odběr v telefonu: " + (subscription ? new URL(subscription.endpoint).host : "chybí"));
  if (subscription) {
    const known = await api.hasPushSubscription(subscription.endpoint).catch(() => false);
    add(known, "Server tenhle telefon zná: " + (known ? "ano" : "ne"));
  }

  // Oznámení ukáže service worker (stejná cesta jako zprávy ze serveru)
  const before = (await registration.getNotifications()).length;
  registration.active.postMessage({ type: "test-notification" });
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const shown = (await registration.getNotifications()).length > before;
  add(
    shown,
    shown
      ? "Android oznámení přijal – je v liště oznámení. Když nevyskočilo, je kanál nastavený jako tichý."
      : "Android oznámení nezobrazil – oznámení pro tuto aplikaci jsou v telefonu vypnutá."
  );
  return lines;
}

function sameKey(a, b) {
  if (!a) return true; // starší prohlížeče klíč nevrací -> nekontrolovat
  const bytes = new Uint8Array(a);
  return bytes.length === b.length && bytes.every((value, i) => value === b[i]);
}

// VAPID klíč je v base64url, prohlížeč chce bajty
function base64ToBytes(text) {
  const padded = text + "=".repeat((4 - (text.length % 4)) % 4);
  const base64 = padded.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}
