import { adresa } from '../lib/stranica.ts'

const spremiste = (slug: string) => `ruta-${slug}`
const VERZIJA = adresa('/spremljena-verzija')

export const jeSpremljena = (slug: string) => caches.has(spremiste(slug))
export const obrisiRutu = (slug: string) => caches.delete(spremiste(slug))
export const verzijaRute = async (slug: string) => (await caches.match(VERZIJA, { cacheName: spremiste(slug) }))?.text()

/** Sprema stranicu rute sa svime što joj treba. Stara kopija ostaje dok nova nije cijela. */
export async function spremiRutu(slug: string) {
  // Bez ovoga preglednik smije sam obrisati kopiju kad ponestane mjesta.
  await navigator.storage?.persist?.()
  const zahtjev = (put: string) => new Request(put, { cache: 'reload' })
  const popis = await fetch(zahtjev(adresa('/offline.json')))
  if (!popis.ok) throw new Error('offline.json')
  const { verzija, datoteke } = (await popis.json()) as { verzija: string; datoteke: string[] }
  const stranica = adresa(`/rute/${slug}/`)
  const html = await fetch(zahtjev(stranica)).then((r) => { if (!r.ok) throw new Error(stranica); return r.text() })
  const slike = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('main img')].map((i) => i.getAttribute('src')!)
  const putovi = [stranica, adresa(`/karte/${slug}.pmtiles`), ...['gpx', 'kml', 'pdf'].map((v) => `${stranica}utabano-${slug}.${v}`), ...slike, ...datoteke.map((d) => adresa('/' + encodeURI(d)))]

  const novo = spremiste(slug) + '-novo'
  await caches.delete(novo)
  try {
    const c = await caches.open(novo)
    await c.addAll([...new Set(putovi)].map(zahtjev))
    const cilj = await caches.open(spremiste(slug))
    const svi = await c.keys()
    for (const k of svi) await cilj.put(k, (await c.match(k))!)
    const trebaju = new Set(svi.map((k) => k.url))
    for (const k of await cilj.keys()) if (!trebaju.has(k.url)) await cilj.delete(k)
    await cilj.put(VERZIJA, new Response(verzija))
  } finally {
    await caches.delete(novo)
  }
}
