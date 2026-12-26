import { layers, namedFlavor } from '@protomaps/basemaps'
import * as gl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import radnik from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { Protocol } from 'pmtiles'

gl.setWorkerUrl(radnik)
gl.addProtocol('pmtiles', new Protocol().tile)

const korijen = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/'), location.href).href

type Granice = [number, number, number, number]

const HR = {
  'GeolocateControl.FindMyLocation': 'Pokaži moju lokaciju', 'GeolocateControl.LocationNotAvailable': 'Lokacija nije dostupna',
  'NavigationControl.ZoomIn': 'Približi', 'NavigationControl.ZoomOut': 'Udalji',
  'AttributionControl.ToggleAttribution': 'Prikaži izvore karte', 'Map.Title': 'Karta',
  'CooperativeGesturesHandler.WindowsHelpText': 'Za približavanje drži Ctrl i okreći kotačić',
  'CooperativeGesturesHandler.MacHelpText': 'Za približavanje drži ⌘ i okreći kotačić',
  'CooperativeGesturesHandler.MobileHelpText': 'Kartu pomiči s dva prsta',
}

// Osnovni stil staze crta jedva vidljivo, a na terenu su najvažnije.
const STAZE = {
  id: 'staze', type: 'line', source: 'protomaps', 'source-layer': 'roads', minzoom: 12, filter: ['==', ['get', 'kind'], 'path'],
  paint: { 'line-color': '#8a5a35', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.6, 16, 2], 'line-dasharray': [3, 1.5] },
} as gl.LineLayerSpecification
// Karta u bojama stranice: kadulja za šume, kamen za tlo.
const boje = namedFlavor('light')
const TLO = '#e6e9e1', SUMA = '#c5cebd'
const boja = (ime: string, prije: string) =>
  /wood|park|scrub|zoo/.test(ime) ? SUMA : ime === 'water' ? '#a5b7b3' : /halo/.test(ime) ? '#f0f2ec' : /label/.test(ime) ? '#4b5345'
  : /casing|buildings|boundaries/.test(ime) ? '#c3cab9' : /railway/.test(ime) ? '#9aa392' : /minor|major|highway|link|other|service/.test(ime) ? '#f8f9f5' : prije.startsWith('#') ? TLO : prije
const kadulja = Object.fromEntries(Object.entries(boje).map(([ime, b]) => [ime, typeof b === 'string' ? boja(ime, b) : b])) as unknown as typeof boje
kadulja.landcover = Object.fromEntries(Object.keys(boje.landcover!).map((ime) => [ime, ime === 'forest' ? SUMA : TLO])) as unknown as typeof boje.landcover
kadulja.pois = Object.fromEntries(Object.keys(boje.pois!).map((ime) => [ime, '#4b5345'])) as unknown as typeof boje.pois
// Izvan izrezane karte nema podataka; pozadina u boji tla ne izgleda kao greška.
const slojevi = (izvor: string) => {
  const svi = layers(izvor, kadulja, { lang: 'hr' }), prviNatpis = svi.findIndex((l) => l.type === 'symbol')
  return [...svi.slice(0, prviNatpis), { ...STAZE, source: izvor }, ...svi.slice(prviNatpis)] as gl.LayerSpecification[]
}
const izvorKarte = (naziv: string) => ({ type: 'vector', url: `pmtiles://${korijen}karte/${naziv}.pmtiles`, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://protomaps.com">Protomaps</a>' }) as const

export function napraviKartu(el: HTMLElement, naziv: string, granice: Granice, najvise?: Granice, prstima = false) {
  const karta = new gl.Map({
    container: el, bounds: granice, fitBoundsOptions: { padding: 36 }, maxBounds: najvise, maxZoom: 17,
    dragRotate: false, pitchWithRotate: false, locale: HR, cooperativeGestures: prstima, attributionControl: false,
    style: {
      version: 8,
      glyphs: korijen + 'karta-stil/fonts/{fontstack}/{range}.pbf',
      sprite: korijen + 'karta-stil/light',
      sources: { protomaps: izvorKarte(naziv) },
      layers: slojevi('protomaps'),
    },
  })
  karta.touchZoomRotate.disableRotation()
  karta.addControl(new gl.AttributionControl({ compact: false }))
  karta.addControl(new gl.NavigationControl({ showCompass: false }), 'top-right')
  const lokacija = new gl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true })
  karta.addControl(lokacija, 'top-right')
  // MapLibre ga imenuje tek nakon provjere dopuštenja, a čitač ekrana ga vidi odmah.
  el.querySelector('.maplibregl-ctrl-geolocate')?.setAttribute('aria-label', HR['GeolocateControl.FindMyLocation'])
  karta.addControl(new gl.ScaleControl(), 'bottom-left')
  // Playwright i PDF čekaju ovu oznaku.
  karta.once('idle', () => { el.dataset.spremna = 'da' })
  return { karta, lokacija }
}

type Linija = { slug: string; naziv: string; linija: number[][] }
export const podaciRuta = (rute: Linija[]) =>
  ({ type: 'FeatureCollection' as const, features: rute.map((r) => ({ type: 'Feature' as const, properties: { slug: r.slug, naziv: r.naziv }, geometry: { type: 'LineString' as const, coordinates: r.linija.map((t) => t.slice(0, 2)) } })) })

export function dodajRute(karta: gl.Map, rute: Linija[]) {
  karta.addSource('rute', { type: 'geojson', promoteId: 'slug', data: podaciRuta(rute) })
  const jako = (da: number, ne: number) => ['case', ['boolean', ['feature-state', 'jako'], false], da, ne] as unknown as number
  const oblik = { 'line-cap': 'round', 'line-join': 'round' } as const
  karta.addLayer({ id: 'rute-rub', type: 'line', source: 'rute', layout: oblik, paint: { 'line-color': '#f0f2ec', 'line-width': jako(14, 9) } })
  karta.addLayer({ id: 'rute', type: 'line', source: 'rute', layout: oblik, paint: { 'line-color': '#2f3a29', 'line-width': jako(8, 4.5) } })
  // Nevidljiva široka crta, da se tanka trasa lakše pogodi.
  karta.addLayer({ id: 'rute-dodir', type: 'line', source: 'rute', paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 28 } })
}

/** Preko pregledne karte Hrvatske stavlja detaljnu kartu jedne rute, a prethodnu uklanja. */
export function dodajDetalje(karta: gl.Map, slug?: string) {
  const id = `detalji-${slug}`
  if (slug && karta.getSource(id)) return
  for (const l of karta.getStyle().layers) if (l.id.startsWith('detalji-')) karta.removeLayer(l.id)
  for (const s of Object.keys(karta.getStyle().sources)) if (s.startsWith('detalji-')) karta.removeSource(s)
  if (!slug) return
  karta.addSource(id, izvorKarte(slug))
  for (const l of slojevi(id)) if (l.type !== 'background') karta.addLayer({ ...l, id: `${id}-${l.id}` }, 'rute-rub')
}

export function oznaka(karta: gl.Map, klasa: string, [lon, lat]: number[]) {
  const el = document.createElement('div')
  el.className = klasa
  return new gl.Marker({ element: el }).setLngLat([lon, lat]).addTo(karta)
}
export { gl }
