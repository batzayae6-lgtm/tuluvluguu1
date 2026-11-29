const CACHE = "tolovlogoo-v5";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (шинэчлэл шууд орно), сүлжээгүй үед cache-аас. /api/-г cache хийхгүй.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
  );
});

// ---------- Сануулга ----------
// Сервер хоосон push явуулна; текстийг энд утсан дээрх ажлуудаас бүтээнэ.
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("tolovlogoo", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbGet(k) {
  const db = await idb();
  return new Promise((res, rej) => {
    const q = db.transaction("kv").objectStore("kv").get(k);
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}

const MIN = 60000;
function span(diff) {
  const late = diff < 0;
  const m = Math.max(1, Math.round(Math.abs(diff) / MIN));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  let s;
  if (d) s = d + " өдөр" + (h ? " " + h + " цаг" : "");
  else if (h) s = h + " цаг" + (mm ? " " + mm + " мин" : "");
  else s = mm + " мин";
  return late ? s + " хоцорсон" : s + " үлдсэн";
}

function hm(ms) {
  const d = new Date(ms);
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function line(t, now) {
  if (t.due == null) return "• " + t.title;
  if (t.start != null && now < t.start)
    return "• " + hm(t.start) + "–" + hm(t.due) + " " + t.title + " — эхлэхэд " + span(t.start - now).replace(" үлдсэн", "");
  if (t.start != null && now < t.due)
    return "• Одоо: " + t.title + " — " + span(t.due - now);
  return "• " + t.title + " — " + span(t.due - now);
}

async function compose() {
  let tasks = [];
  try { tasks = (await idbGet("tasks")) || []; } catch (e) {}
  const now = Date.now();
  if (!tasks.length) return { title: "Төлөвлөгөө", body: "Хийх ажил алга. Шинэ ажил нэмэх үү?" };
  const anchor = (t) => (t.start != null ? t.start : t.due);
  const timed = tasks.filter((t) => t.due != null).sort((a, b) => anchor(a) - anchor(b));
  const late = timed.filter((t) => t.due < now);
  const active = timed.filter((t) => t.start != null && t.start <= now && now < t.due);
  const upcoming = timed.filter((t) => t.due >= now && !(t.start != null && t.start <= now));
  const noDue = tasks.filter((t) => t.due == null);
  let title = `${tasks.length} ажил үлдсэн`;
  if (late.length) title = `${late.length} ажил хоцорсон · нийт ${tasks.length}`;
  else if (active.length) title = `Одоо: ${active[0].title}`;
  const order = late.concat(active, upcoming, noDue);
  const lines = order.slice(0, 4).map((t) => line(t, now));
  if (order.length > 4) lines.push(`…бас ${order.length - 4} ажил`);
  return { title, body: lines.join("\n") };
}

self.addEventListener("push", (e) => {
  e.waitUntil(
    compose().then(({ title, body }) =>
      self.registration.showNotification(title, {
        body,
        icon: "icon-192.png",
        badge: "icon-192.png",
        tag: "tolovlogoo-remind",
        renotify: true,
        data: { url: "./" },
      })
    )
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
      for (const c of cs) if ("focus" in c) return c.focus();
      return self.clients.openWindow("./");
    })
  );
});
