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

// VAPID klíč je v base64url, prohlížeč chce bajty
function base64ToBytes(text) {
  const padded = text + "=".repeat((4 - (text.length % 4)) % 4);
  const base64 = padded.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}
