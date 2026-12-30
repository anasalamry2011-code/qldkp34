/* Service worker: opens the app offline while always preferring the newest published files.
   Audio (about 60 MB) is deliberately not cached; offline, lessons play with on-screen text. */
const CACHE = 'beeati-v15';
const FONTS = 'beeati-fonts-v1';
const WAIT = 4000;
const SHELL = ['./', 'manifest.webmanifest', 'pwa.js', 'icons/icon-192.png', 'fonts/aref-ruqaa-700.woff2',
  ...['world', 'story', 'art', 'envs', 'film', 'data', 'colloq', 'pron', 'audio', 'videoplus', 'exams', 'bank', 'slides', 'deck', 'night', 'sheet', 'book', 'biomes', 'planet', 'touch', 'cert', 'account', 'app'].map(n => n + '.js'),
  ...['autumn', 'bare', 'burnt', 'city', 'cloud', 'deep', 'desert', 'factory', 'farm', 'forest', 'lab', 'lake', 'marsh', 'meadow', 'mount', 'night', 'oasis', 'ocean', 'polar', 'rain', 'reef', 'river', 'sarawat', 'savanna', 'shore', 'sky', 'snow', 'soil', 'space', 'taiga', 'tundra', 'volcano'].map(n => 'bg/' + n + '.svg')];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('beeati-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const put = (name, key, res) => caches.open(name).then(c => c.put(key, res)).catch(() => {});

/* fetch and store a good copy */
async function fresh(req, name, key) {
  const res = await fetch(req);
  if (res.status === 200 && !res.redirected) await put(name, key, res.clone());
  return res;
}

/* newest file first; the saved copy if the network fails or is too slow */
async function networkFirst(e, key) {
  const net = fresh(e.request, CACHE, key);
  e.waitUntil(net.catch(() => {}));
  const hit = await caches.match(key, { cacheName: CACHE });
  if (!hit) return net;
  return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(r, WAIT, hit))]);
}

/* saved copy first, refreshed in the background */
async function cacheFirst(e, name) {
  const net = fresh(e.request, name, e.request);
  e.waitUntil(net.catch(() => {}));
  return (await caches.match(e.request, { cacheName: name })) || net;
}

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    /* the stylesheet is requested without CORS, which would hide its status; ask for it openly */
    e.respondWith(caches.match(r.url, { cacheName: FONTS }).then(hit => hit ||
      fresh(new Request(r.url, { mode: 'cors', credentials: 'omit' }), FONTS, r.url)));
    return;
  }
  if (u.origin !== location.origin || r.headers.has('range') || /\/(audio|api)\//.test(u.pathname)) return;
  if (r.mode === 'navigate') {
    if (u.href.split(/[?#]/)[0] === self.registration.scope) e.respondWith(networkFirst(e, self.registration.scope));
    return;
  }
  if (/\/(bg|papers|icons|wb)\//.test(u.pathname)) e.respondWith(cacheFirst(e, CACHE));
  else e.respondWith(networkFirst(e, r));
});
