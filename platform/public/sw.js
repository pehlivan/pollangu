/*
 * Pollangu service worker: yalnız web push bildirimleri (önbellek/çevrimdışı yok, fetch dinlenmez).
 * Sunucu (src/lib/bildirim/sunucu.ts) FCM ile yalnız veri gönderir: { baslik, govde, link, tur }.
 * Bildirime dokununca açık bir Pollangu sekmesi varsa o öne gelip /app'e gider, yoksa /app açılır.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let p = {};
  try {
    p = e.data ? e.data.json() : {};
  } catch {
    p = {};
  }
  const d = p.data || {};
  const n = p.notification || {};
  const baslik = d.baslik || n.title || "Pollangu";
  const govde = d.govde || n.body || "";
  e.waitUntil(
    self.registration.showNotification(baslik, {
      body: govde,
      icon: "/img/simge-192.png",
      badge: "/img/simge-192.png",
      lang: "tr",
      tag: "pollangu-" + (d.tur || "bildirim"),
      data: { link: d.link || "/app" },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const hedef = new URL((e.notification.data && e.notification.data.link) || "/app", self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((sekmeler) => {
      for (const s of sekmeler) {
        if (new URL(s.url).origin === self.location.origin && "focus" in s) {
          return s.focus().then((o) => (o && "navigate" in o ? o.navigate(hedef) : o));
        }
      }
      return self.clients.openWindow(hedef);
    }),
  );
});
