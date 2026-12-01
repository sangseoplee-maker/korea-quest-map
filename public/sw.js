// 서울 퀘스트 맵 서비스 워커: 푸시 알림 받기·누르면 열기
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { title: "Seoul Quest Map", body: event.data ? event.data.text() : "" };
  }
  const base = self.registration.scope;
  event.waitUntil(
    self.registration.showNotification(d.title || "Seoul Quest Map", {
      body: d.body || "",
      icon: base + "icon-192.png",
      badge: base + "badge-72.png",
      tag: d.tag,
      data: { url: d.url || base },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if (c.url.startsWith(self.registration.scope) && "focus" in c) return c.focus();
      return self.clients.openWindow(url);
    }),
  );
});
