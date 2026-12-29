/* Redirect kill switch: clear old caches, unregister, send clients to new site */
self.addEventListener('install', (event) => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const client of clients) {
      try {
        const url = new URL(client.url);
        const path = url.pathname === '/index.html' ? '/' : url.pathname;
        client.navigate('https://osher-hasson.pages.dev' + path + url.search + url.hash);
      } catch (e) {}
    }
  })());
});
