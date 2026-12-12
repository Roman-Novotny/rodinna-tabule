// Service worker: umožní instalaci apky a zobrazí push notifikace.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Přišla push zpráva ze serveru (edge funkce send-reminders)
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : { title: "Rodinná tabule", body: "" };
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "icon-192.png",
      badge: "icon-192.png",
    })
  );
});

// Klik na notifikaci -> otevřít apku
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((windows) => {
      if (windows.length > 0) return windows[0].focus();
      return self.clients.openWindow("./");
    })
  );
});

