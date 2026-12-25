// Izreže kartu područja za offline paket: node alati/karte.mjs <slug>...
// Treba pmtiles CLI (github.com/protomaps/go-pmtiles) u PATH-u ili u varijabli PMTILES.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

// Protomaps čuva samo zadnjih tjedan dana, pa se uzima jučerašnja karta.
const dan = new Date(Date.now() - 864e5).toISOString().slice(0, 10).replaceAll('-', '')
for (const slug of process.argv.slice(2)) {
  const gpx = fs.readFileSync(`src/rute/${slug}/ruta.gpx`, 'utf8')
  const t = [...gpx.matchAll(/<trkpt lat="([-\d.]+)" lon="([-\d.]+)"/g)].map((m) => [+m[1], +m[2]])
  const lat = t.map((x) => x[0]), lon = t.map((x) => x[1])
  const bbox = [Math.min(...lon) - 0.02, Math.min(...lat) - 0.014, Math.max(...lon) + 0.02, Math.max(...lat) + 0.014]
  execFileSync(process.env.PMTILES ?? 'pmtiles', ['extract', `https://build.protomaps.com/${dan}.pmtiles`, `public/karte/${slug}.pmtiles`, `--bbox=${bbox.map((x) => x.toFixed(5))}`, '--maxzoom=15'], { stdio: ['ignore', 'ignore', 'inherit'] })
  console.log(slug, (fs.statSync(`public/karte/${slug}.pmtiles`).size / 1e6).toFixed(1), 'MB')
}
