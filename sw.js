// Service worker: เก็บไฟล์แอปและไลบรารีไว้ในเครื่อง เพื่อให้เปิดใช้ได้แม้ไม่มีอินเทอร์เน็ต
// - ไฟล์ของแอปเอง (HTML/JSON): ดึงจากเน็ตก่อน ถ้าไม่มีเน็ตค่อยใช้ของที่เก็บไว้ จึงได้เวอร์ชันล่าสุดเสมอเมื่อมีสัญญาณ
// - ไลบรารีจาก CDN: เก็บไว้ใช้ก่อน เพราะเวอร์ชันถูกตรึงไว้แล้ว
const CACHE = "barcode-app-v2";
const LIBS = [
  "https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js",
  "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"
];
const APP_FILES = ["./", "./index.html", "./manifest.json"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll([...APP_FILES, ...LIBS])).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(request) {
  return fetch(request).then(res => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return res;
  }).catch(() => caches.match(request).then(c => c || caches.match("./index.html")));
}

function cacheFirst(request) {
  return caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(res => {
      if (res && (res.ok || res.type === "opaque")) {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return res;
    });
  });
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(req));
  } else {
    event.respondWith(cacheFirst(req));
  }
});
