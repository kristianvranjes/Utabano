// Predložak rute iz OpenStreetMapa: node alati/uvoz.mjs <slug>...
// Čita točke iz nacrti.json, a piše src/rute/<slug>/ruta.gpx i osm.json (podloga i sadržaji uz rutu).
// Rezultat je izračunat, a ne prohodan: rutu treba proći prije nego što dobije datum provjere.
import fs from 'node:fs'

const nacrti = JSON.parse(fs.readFileSync('alati/nacrti.json', 'utf8'))
const ZAGLAVLJE = { 'User-Agent': 'utabano-import/0.1' }
const VRSTE = {
  asfalt: ['asphalt', 'concrete', 'paving_stones', 'paved', 'sett'],
  makadam: ['gravel', 'fine_gravel', 'compacted', 'unpaved', 'pebblestone'],
  zemlja: ['dirt', 'ground', 'grass', 'earth', 'mud', 'wood', 'rock', 'sand'],
}

const metri = ([lat1, lon1], [lat2, lon2]) => {
  const r = Math.PI / 180
  const x = (lon2 - lon1) * r * Math.cos(((lat1 + lat2) / 2) * r)
  return 6371000 * Math.hypot(x, (lat2 - lat1) * r)
}

/** Točka malo izvan staze stvara odlazak i povratak istim putem. Ostaju samo oni do točaka označenih kao „cilj“. */
function bezOdvojaka(linija, ciljevi) {
  const cuvaj = new Set(ciljevi.map((c) => {
    const d = linija.map(([lon, lat]) => metri([lat, lon], c))
    return d.indexOf(Math.min(...d))
  }))
  const put = []
  const ista = (a, b) => a && b && metri([a.t[1], a.t[0]], [b.t[1], b.t[0]]) < 1
  linija.forEach((t, i) => {
    const nova = { t, cilj: cuvaj.has(i) }
    if (ista(put.at(-1), nova)) { put.at(-1).cilj ||= nova.cilj; return }
    if (ista(put.at(-2), nova) && !put.at(-1).cilj) { put.pop(); return }
    put.push(nova)
  })
  return put.map((x) => x.t)
}

for (const slug of process.argv.slice(2)) {
  const { profil, tocke } = nacrti[slug]
  const lonlats = tocke.map(([lat, lon]) => `${lon},${lat}`).join('|')
  const url = `https://brouter.de/brouter?lonlats=${lonlats}&profile=${profil}&alternativeidx=0&format=geojson`
  let tekst = ''
  // Javni BRouter pod opterećenjem prekida izračun, pa vrijedi pokušati ponovno.
  for (let i = 0; i < 5 && !tekst.startsWith('{'); i++) {
    if (i) await new Promise((r) => setTimeout(r, 3000))
    tekst = await fetch(url, { headers: ZAGLAVLJE, signal: AbortSignal.timeout(30000) }).then((r) => r.text())
  }
  if (!tekst.startsWith('{')) { console.error(slug, tekst.trim()); process.exitCode = 1; continue }
  const f = JSON.parse(tekst).features[0]
  const linija = bezOdvojaka(f.geometry.coordinates, tocke.filter((t) => t[2] === 'cilj'))

  const podloga = {}, upozorenja = {}
  let ukupno = 0
  for (const red of f.properties.messages.slice(1)) {
    const m = Number(red[3])
    const put = Object.fromEntries(red[9].split(' ').map((x) => x.split('=')))
    const vrsta = Object.keys(VRSTE).find((v) => VRSTE[v].includes(put.surface)) ?? 'nepoznato'
    podloga[vrsta] = (podloga[vrsta] ?? 0) + m
    ukupno += m
    for (const k of ['access', 'foot', 'sac_scale', 'trail_visibility'])
      if (put[k] && !['yes', 'designated', 'permissive'].includes(put[k])) upozorenja[`${k}=${put[k]}`] = (upozorenja[`${k}=${put[k]}`] ?? 0) + m
  }

  const lats = linija.map((t) => t[1]), lons = linija.map((t) => t[0])
  const bbox = [Math.min(...lats) - 0.003, Math.min(...lons) - 0.004, Math.max(...lats) + 0.003, Math.max(...lons) + 0.004]
  const upit = `[out:json][timeout:25][bbox:${bbox}];(nwr[amenity~"^(parking|drinking_water|restaurant|cafe|fast_food)$"];node[natural=spring];nwr[tourism=alpine_hut];);out tags center;`
  const poi = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST', headers: ZAGLAVLJE, body: new URLSearchParams({ data: upit }), signal: AbortSignal.timeout(30000),
  }).then((r) => { if (!r.ok) throw new Error(`Overpass ${r.status}`); return r.json() })
  const usluge = poi.elements.map((e) => {
    const c = e.center ?? e, t = e.tags
    const m = Math.min(...linija.map(([lon, lat]) => metri([lat, lon], [c.lat, c.lon])))
    return { vrsta: t.amenity ?? t.natural ?? t.tourism, naziv: t.name, pristup: t.access, pitka: t.drinking_water, lat: +c.lat.toFixed(5), lon: +c.lon.toFixed(5), odRute: Math.round(m), odPocetka: Math.round(metri([linija[0][1], linija[0][0]], [c.lat, c.lon])) }
  }).filter((u) => (u.vrsta === 'parking' ? u.odPocetka < 400 : u.odRute < 150) && !['private', 'no', 'customers'].includes(u.pristup))

  const dir = `src/rute/${slug}`
  fs.mkdirSync(dir, { recursive: true })
  const tockeGpx = linija.map(([lon, lat, ele]) => `<trkpt lat="${lat}" lon="${lon}"><ele>${ele}</ele></trkpt>`).join('\n')
  fs.writeFileSync(`${dir}/ruta.gpx`, `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Utabano" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><copyright author="OpenStreetMap contributors"><license>https://opendatacommons.org/licenses/odbl/1-0/</license></copyright></metadata>
<trk><name>${slug}</name><trkseg>
${tockeGpx}
</trkseg></trk>
</gpx>
`)
  const udjeli = Object.fromEntries(Object.entries(podloga).map(([v, m]) => [v, Math.round((m / ukupno) * 100)]))
  fs.writeFileSync(`${dir}/osm.json`, JSON.stringify({ udjeli, upozorenja, usluge }, null, 1))
  console.log(slug, Math.round(linija.reduce((m, t, i) => (i ? m + metri([linija[i - 1][1], linija[i - 1][0]], [t[1], t[0]]) : 0), 0)), 'm', JSON.stringify(udjeli), JSON.stringify(upozorenja), `${usluge.length} sadržaja`)
}
