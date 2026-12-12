// Service worker: umožní instalaci apky a zobrazí push notifikace.
// Verze se mění při každé úpravě, aby si telefon nový worker stáhl hned.
const VERSION = "2026-12-12-2";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Přečte obsah zprávy; když to není JSON, použije text (oznámení se ukáže vždy)
function readMessage(event) {
  if (!event.data) return { title: "Rodinná tabule", body: "" };
  try {
    const data = event.data.json();
    return { title: data.title || "Rodinná tabule", body: data.body || "" };
  } catch {
    return { title: "Rodinná tabule", body: event.data.text() };
  }
}

// Ukáže oznámení. Každé má vlastní značku, aby se nepřepisovala, a vibraci,
// aby si ho člověk všiml i v kapse.
function show(title, body) {
  return self.registration.showNotification(title, {
    body,
    icon: "icon-192.png", // barevná ikona vedle textu
    badge: "badge-96.png", // bílá silueta do horní lišty Androidu
    tag: "rt-" + Date.now(),
    renotify: true,
    vibrate: [200, 100, 200],
    timestamp: Date.now(),
    data: { url: self.registration.scope },
  });
}

// Přišla push zpráva ze serveru (edge funkce send-reminders)
self.addEventListener("push", (event) => {
  const { title, body } = readMessage(event);
  event.waitUntil(show(title, body));
});

// Zkouška z aplikace (tlačítko „Vyzkoušet oznámení v telefonu“)
self.addEventListener("message", (event) => {
  if (event.data?.type === "test-notification") {
    event.waitUntil(show("Rodinná tabule", "Oznámení přímo z telefonu funguje (" + VERSION + ")."));
  }
});

// Google / prohlížeč vyměnil odběr -> hned si vzít nový (aplikace ho při dalším
// otevření uloží na server)
self.addEventListener("pushsubscriptionchange", (event) => {
  const options = event.oldSubscription?.options;
  if (!options) return;
  event.waitUntil(self.registration.pushManager.subscribe(options));
});

// Klik na oznámení -> otevřít apku
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "./";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      if (windows.length > 0) return windows[0].focus();
      return self.clients.openWindow(url);
    })
  );
});
