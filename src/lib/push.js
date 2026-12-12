// Zapnutí push notifikací v tomto zařízení
import * as api from "../api.js";

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

export function isPushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function isPushEnabled() {
  if (!isPushSupported()) return false;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  return subscription !== null;
}

export async function enablePush() {
  if (!isPushSupported()) {
    throw new Error("Tento prohlížeč neumí notifikace. Na iPhonu nejdřív přidej apku na plochu (Sdílet → Přidat na plochu).");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notifikace nejsou povolené.");

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: base64ToBytes(VAPID_PUBLIC_KEY),
  });

  const json = subscription.toJSON();
  await api.savePushSubscription(json.endpoint, json.keys.p256dh, json.keys.auth);
}

export async function disablePush() {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  await api.deletePushSubscription(subscription.endpoint);
  await subscription.unsubscribe();
}

// Kontrola přímo v telefonu (bez serveru): ukáže oznámení a vrátí, co telefon hlásí
export async function localTest() {
  const lines = [];
  lines.push("Povolení oznámení: " + (("Notification" in window) ? Notification.permission : "nepodporováno"));
  const registration = await navigator.serviceWorker.getRegistration();
  lines.push("Service worker: " + (registration?.active ? "běží" : "NEBĚŽÍ"));
  const subscription = await registration?.pushManager.getSubscription();
  lines.push("Odběr v telefonu: " + (subscription ? "ano (" + new URL(subscription.endpoint).host + ")" : "NE"));
  try {
    await registration.showNotification("Rodinná tabule", { body: "Oznámení přímo z telefonu funguje.", icon: "icon-192.png" });
    lines.push("Oznámení odesláno do telefonu – mělo by se teď ukázat.");
  } catch (err) {
    lines.push("Oznámení se nepodařilo ukázat: " + err.message);
  }
  return lines;
}

// VAPID klíč je v base64url, prohlížeč chce bajty
function base64ToBytes(text) {
  const padded = text + "=".repeat((4 - (text.length % 4)) % 4);
  const base64 = padded.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}
