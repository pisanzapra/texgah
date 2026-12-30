/* Arayüzü internetsiz de açar. Önce ağa bakar, böylece yeni sürüm hemen gelir.
   Derleyici dosyaları (tex/) burada değil, uygulama.js içinde IndexedDB'de saklanır. */
const DEPO = 'texgah-arayuz';
const KABUK = [
  "./",
  "index.html",
  "uygulama.js",
  "sablon.json",
  "uygulama.webmanifest",
  "pdf/pdf.min.js",
  "pdf/pdf.worker.min.js",
  "ikon/192.png",
  "ikon/512.png",
  "onizleme/tasinanlar.png",
  "onizleme/envanter.png",
  "onizleme/bos.png",
  "onizleme/makale.png",
  "onizleme/rapor.png",
  "onizleme/deney.png",
  "onizleme/sunum.png",
  "onizleme/odev.png",
  "onizleme/dilekce.png",
  "onizleme/ozgecmis.png"
];
self.addEventListener('install', e => e.waitUntil(caches.open(DEPO).then(c => c.addAll(KABUK.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/tex/')) return;
  e.respondWith((async () => {
    const c = await caches.open(DEPO), eski = () => c.match(e.request, { ignoreSearch: true });
    const ag = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    ag.catch(() => {});
    // Bağlantı 4 saniye yanıt vermezse saklanan kopyayı göster
    const r = await Promise.race([ag.catch(() => null), new Promise(r => setTimeout(r, 4000, null))]);
    return r?.ok ? r : await eski() || ag;
  })());
});
