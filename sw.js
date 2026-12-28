/* Service worker : appli disponible hors ligne. */
const VERSION = '__V__';
const SHELL = 'apt-shell-' + VERSION;
const PRECACHE = __PRECACHE__;
const VOICES = __VOICES__;

self.addEventListener('install', e => {
  e.waitUntil(install().then(() => self.skipWaiting()));
});
async function install() {
  // « reload » : sans ça, le navigateur peut remettre en cache l'ancienne page pendant 10 min.
  const shell = await caches.open(SHELL);
  await shell.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })));
  // Les voix ne changent jamais : on ne télécharge que celles qui manquent.
  const voices = await caches.open('apt-voices');
  const have = new Set((await voices.keys()).map(r => new URL(r.url).pathname));
  const missing = [];
  for (const u of VOICES) {
    if (have.has(new URL(u, self.registration.scope).pathname)) continue;
    const old = await caches.match(u);
    if (old) await voices.put(u, old); else missing.push(u);
  }
  // Une voix manquante ne doit pas bloquer la mise à jour : elle sera lue en ligne.
  voicesLater = Promise.all(missing.map(u => voices.add(u).catch(() => { })));
  if (missing.length < 20) await voicesLater;
}
let voicesLater = null;
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('apt-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Audio des sujets : gardé après la première écoute.
  if (url.origin === location.origin && /\/audio\/[^/]+\.mp3$/.test(url.pathname)) {
    e.respondWith(caches.open('apt-audio').then(async c => {
      const hit = await c.match(url.pathname.replace(/^.*\/audio\//, 'audio/')) || await c.match(req, { ignoreSearch: true });
      if (hit) return rangeable(hit, req);
      const r = await fetch(req.url, { headers: {} });
      if (r.ok && r.status === 200) c.put(req.url, r.clone());
      return rangeable(r, req);
    }));
    return;
  }
  // Journal (dépôt GitHub) : réseau d'abord, copie hors ligne ensuite.
  // Les fichiers JSON passent directement : l'appli les garde elle-même. Seul l'audio a une copie hors ligne.
  if (url.hostname === 'raw.githubusercontent.com' && url.pathname.endsWith('.mp3')) {
    e.respondWith(timeout(fetch(req), 20000).then(r => { if (r.status === 200) { const cl = r.clone(); caches.open('apt-runtime').then(c => c.put(url.origin + url.pathname, cl)); } return r; })
      .catch(() => caches.open('apt-runtime').then(c => c.match(url.origin + url.pathname)).then(h => h ? offline(h, req) : Response.error())));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(h => h ? rangeable(h, req) : fetch(req).catch(() => caches.match('./'))));
  }
});
function timeout(p, ms) { return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]); }
// Vieille copie servie faute de réseau : marquée pour que l'appli ne la prenne pas pour une réponse fraîche.
async function offline(h, req) {
  const headers = new Headers(h.headers); headers.set('x-apt-offline', '1');
  return rangeable(new Response(await h.arrayBuffer(), { status: 200, headers }), req);
}
// Safari demande souvent les MP3 par morceaux (Range) : on découpe la réponse en cache.
async function rangeable(resp, req) {
  const range = req.headers.get('range');
  if (!range || resp.status !== 200) return resp;
  const buf = await resp.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? +m[1] : 0, end = m && m[2] ? +m[2] : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), { status: 206, headers: { 'Content-Type': resp.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
