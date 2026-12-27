/* Keeps pictures the player has already seen on their device, so they show straight away next time.
   The game page itself is never kept, so updates always come through. */
const BOX = 'rf-pictures-1', MAX = 2500;
const HOSTS = ['raw.githubusercontent.com', 'images.pokemontcg.io', 'images.scrydex.com'];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
let adds = 0;
async function keep(req, res) {
  try {
    const c = await caches.open(BOX);
    await c.put(req.url, res);
    if (++adds % 50 === 0) { const k = await c.keys(); for (const old of k.slice(0, Math.max(0, k.length - MAX))) await c.delete(old); }
  } catch (e) { /* storage full or blocked: carry on without it */ }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  const mine = u.origin === self.location.origin && u.pathname === '/_vercel/image';
  if (r.method !== 'GET' || !(mine || HOSTS.includes(u.hostname))) return;
  e.respondWith((async () => {
    const hit = await caches.match(r.url).catch(() => null);
    if (hit) return hit;
    let res;
    if (mine) res = await fetch(r);
    else {
      /* a readable copy can be checked and kept; if the site doesn't allow that, just show the picture */
      try { res = await fetch(r.url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }); }
      catch (x) { return fetch(r); }
    }
    if (res.ok && /^image\//.test(res.headers.get('content-type') || '')) e.waitUntil(keep(r, res.clone()));
    return res;
  })());
});
