const VERZIJA = '__VERZIJA__'
const OSNOVNO = ['__OSNOVNO__']
const SPREMISTE = 'osnovno-' + VERZIJA
const korijen = new URL('./', self.location).href

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(SPREMISTE).then((c) => c.addAll(OSNOVNO.map((f) => new Request(korijen + f, { cache: 'reload' })))))
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Spremišta ruta (ruta-*) pripadaju korisniku i ovdje se nikad ne brišu.
    for (const k of await caches.keys()) if (k.startsWith('osnovno-') && k !== SPREMISTE) await caches.delete(k)
    await self.clients.claim()
  })())
})

const nadi = (url) => caches.match(url, { ignoreSearch: true, ignoreVary: true })

/** Karta se čita u dijelovima (Range), a u spremištu je cijela datoteka. */
async function dio(req) {
  const spremljeno = await nadi(req.url)
  if (!spremljeno) return fetch(req)
  const blob = await spremljeno.blob()
  const [, od, doKraja] = req.headers.get('range').match(/bytes=(\d+)-(\d*)/)
  const kraj = Math.min(doKraja ? Number(doKraja) : Infinity, blob.size - 1)
  return new Response(blob.slice(Number(od), kraj + 1), {
    status: 206,
    headers: { 'Content-Range': `bytes ${od}-${kraj}/${blob.size}`, 'Content-Length': String(kraj + 1 - od) },
  })
}

/** Svježe s mreže, a kad je signal loš ili ga nema, spremljena kopija. */
async function mrezaPaSpremiste(req) {
  const mreza = fetch(req)
  const spremljeno = await nadi(req.url)
  if (!spremljeno) return mreza.catch(() => (req.mode === 'navigate' ? nadi(korijen + 'spremljeno/') : Response.error()))
  const sporo = new Promise((r) => setTimeout(r, 3000, spremljeno))
  return Promise.race([mreza.catch(() => spremljeno), sporo])
}

self.addEventListener('fetch', (e) => {
  const { request: req } = e
  if (req.method !== 'GET' || !req.url.startsWith(korijen)) return
  if (req.headers.has('range')) return e.respondWith(dio(req))
  const stalno = /\/(_astro|karta-stil)\//.test(req.url)
  // cache: 'reload' šalje gumb „Osvježi“, koji mora zaobići staru kopiju.
  if (req.cache === 'reload') return
  e.respondWith(stalno ? nadi(req.url).then((r) => r ?? fetch(req)) : mrezaPaSpremiste(req))
})
