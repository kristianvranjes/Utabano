export type Tocka = { lat: number; lon: number; ele: number; m: number }

export const AKTIVNOSTI = { planinarenje: 'Planinarenje', setnja: 'Šetnja', trcanje: 'Trčanje', bicikl: 'Bicikl' } as const
export type Aktivnost = keyof typeof AKTIVNOSTI

export const TEZINE = ['Lagana', 'Umjerena', 'Zahtjevna', 'Vrlo zahtjevna'] as const

/** Udaljenost u metrima; dovoljno točna za udaljenosti unutar jedne rute. */
export function udaljenost(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180
  const x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r)
  return 6371000 * Math.hypot(x, (b.lat - a.lat) * r)
}

export function citajGpx(xml: string): Tocka[] {
  const tocke: Tocka[] = []
  for (const [, atributi, sadrzaj] of xml.matchAll(/<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g)) {
    const lat = Number(atributi.match(/\blat=["']([^"']+)/)?.[1])
    const lon = Number(atributi.match(/\blon=["']([^"']+)/)?.[1])
    const ele = Number(sadrzaj.match(/<ele>\s*([^<\s]+)/)?.[1])
    if (![lat, lon, ele].every(Number.isFinite)) throw new Error('GPX: svaka točka mora imati lat, lon i <ele>')
    const prije = tocke.at(-1)
    tocke.push({ lat, lon, ele, m: prije ? prije.m + udaljenost(prije, { lat, lon }) : 0 })
  }
  if (tocke.length < 2) throw new Error('GPX: nema traga (<trkpt>)')
  return tocke
}

/** Promjene manje od praga su šum visinskog modela i ne zbrajaju se. */
export function usponSilazak(tocke: { ele: number }[], prag = 5) {
  let uspon = 0, silazak = 0, oslonac = tocke[0].ele
  for (const { ele } of tocke) {
    const d = ele - oslonac
    if (Math.abs(d) < prag) continue
    if (d > 0) uspon += d
    else silazak -= d
    oslonac = ele
  }
  return { uspon: Math.round(uspon), silazak: Math.round(silazak) }
}

/** „Tamo i natrag“ ako se većina rute prolazi dvaput. */
export function oblik(tocke: Tocka[]) {
  if (udaljenost(tocke[0], tocke.at(-1)!) > 150) return 'U jednom smjeru'
  const dvaput = tocke.filter((a) => tocke.some((b) => Math.abs(a.m - b.m) > 80 && udaljenost(a, b) < 15)).length
  return dvaput / tocke.length > 0.6 ? 'Tamo i natrag' : 'Kružna'
}

const TEMPO = {
  planinarenje: { ravno: 4, gore: 300, dolje: 500 },
  setnja: { ravno: 4.5, gore: 300, dolje: 500 },
  trcanje: { ravno: 9, gore: 700, dolje: 1500 },
  bicikl: { ravno: 15, gore: 500, dolje: 3000 },
}

/** Minute bez pauza, po pravilu iz DIN 33466: veće vrijeme plus pola manjeg. */
export function trajanje(aktivnost: Aktivnost, metara: number, uspon: number, silazak: number) {
  const t = TEMPO[aktivnost]
  const ravno = metara / 1000 / t.ravno
  const visina = uspon / t.gore + silazak / t.dolje
  return Math.round((Math.max(ravno, visina) + Math.min(ravno, visina) / 2) * 60)
}

/** Jedina ljestvica težine, opisana na stranici /tezina/. Vraća 1 do 4. */
export function tezina(aktivnost: Aktivnost, metara: number, uspon: number, teren: number) {
  const km = metara / 1000 / (aktivnost === 'bicikl' ? 4 : 1)
  const napor = km + uspon / 100
  return Math.max(teren, napor < 8 ? 1 : napor < 16 ? 2 : napor < 28 ? 3 : 4)
}

// Karta i profil rade s točkama [lon, lat, visina, metara od početka].
/** Točke visinskog profila za SVG širok 1000 i visok 200. */
export function profil(t: number[][]) {
  const visine = t.map((p) => p[2]), najniza = Math.min(...visine)
  // Najmanje 50 m raspona, da ravna ruta ne izgleda kao brdo.
  const raspon = Math.max(50, Math.max(...visine) - najniza)
  return t.map((p) => `${((p[3] / t.at(-1)![3]) * 1000).toFixed(1)},${(190 - ((p[2] - najniza) / raspon) * 170).toFixed(1)}`).join(' L')
}

/** Mjesto na ruti [lon, lat, visina] na zadanoj udaljenosti od početka. */
export function naMetru(t: number[][], m: number) {
  const i = Math.max(1, t.findIndex((p) => p[3] >= m)), a = t[i - 1], b = t[i]
  const u = b[3] === a[3] ? 0 : (m - a[3]) / (b[3] - a[3])
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u)
}

/** Najbliža točka rute: udaljenost do nje i metri od početka. */
export function najblizi(t: number[][], lat: number, lon: number) {
  let naj = { d: Infinity, m: 0 }
  for (const p of t) { const d = udaljenost({ lat, lon }, { lat: p[1], lon: p[0] }); if (d < naj.d) naj = { d, m: p[3] } }
  return naj
}

export const bezKvacica = (s: string) =>
  s.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '')

export const km = (m: number) => (m / 1000).toLocaleString('hr-HR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km'

export function vrijeme(min: number) {
  const zaokruzeno = Math.max(5, Math.round(min / 5) * 5)
  const h = Math.floor(zaokruzeno / 60), m = zaokruzeno % 60
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ')
}

export const datum = (d: Date) => d.toLocaleDateString('hr-HR', { timeZone: 'UTC' })

const xml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function uGpx(naziv: string, opis: string, url: string, tocke: Tocka[]) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Utabano" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
<metadata><name>${xml(naziv)}</name><desc>${xml(opis)}</desc><copyright author="OpenStreetMap contributors"><license>https://opendatacommons.org/licenses/odbl/1-0/</license></copyright><link href="${xml(url)}"/></metadata>
<trk><name>${xml(naziv)}</name><trkseg>
${tocke.map((t) => `<trkpt lat="${t.lat}" lon="${t.lon}"><ele>${t.ele}</ele></trkpt>`).join('\n')}
</trkseg></trk>
</gpx>
`
}

export function uKml(naziv: string, opis: string, tocke: Tocka[]) {
  const p = tocke[0]
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xml(naziv)}</name><description>${xml(opis)} Podaci: © OpenStreetMap suradnici, ODbL.</description>
<Style id="ruta"><LineStyle><color>ff2e10c8</color><width>4</width></LineStyle></Style>
<Placemark><name>${xml(naziv)}</name><styleUrl>#ruta</styleUrl><LineString><tessellate>1</tessellate><coordinates>
${tocke.map((t) => `${t.lon},${t.lat},${t.ele}`).join('\n')}
</coordinates></LineString></Placemark>
<Placemark><name>Početak</name><Point><coordinates>${p.lon},${p.lat},${p.ele}</coordinates></Point></Placemark>
</Document></kml>
`
}
