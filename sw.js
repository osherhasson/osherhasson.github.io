/* אושר חסון | מאסטר NLP, service worker */
const CACHE = 'osher-hasson-root-v91';
const CORE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/assets/logo.svg',
  '/mentor-leyazamim-tzeirim.html',
  '/letzet-mimerutz-haachbarim.html',
  '/pahad-lehathil-esek.html',
  '/emunot-magbilot-kesef.html',
  '/zugiyut-nlp.html',
  '/letzet-mehaminus.html',
  '/mentor-nlp-hadera.html',
  '/livuy-ishi.html',
  '/terms.html',
  '/privacy.html',
  '/accessibility.html',
  '/privacy-requests.html',
  '/legal.css',
  '/legal.js',
  '/harda-hevratit.html',
  '/bitahon-atzmi-namuch.html',
  '/lehathil-esek-mehabayit.html',
  '/dahyanut.html',
  '/pahad-mikishalon.html',
  '/lehafsik-lidhot.html',
  '/lama-mefahed-ma-yagidu.html',
  '/letzet-mehaminus-bli-halvaa.html',
  '/lehafsik-lahshov-al-haex.html',
  '/lehathil-esek-bli-kesef.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.allSettled(CORE.map((u) => cache.add(u)))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      const freshFirst = req.mode === 'navigate' || /\.(?:html|css|js)$/.test(url.pathname);
      const network = fetch(req, freshFirst ? {cache:'no-store'} : undefined).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return freshFirst ? network : (cached || network);
    })
  );
});
