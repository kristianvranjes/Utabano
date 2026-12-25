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
  paint: { 'line-color': '#7a4a1e', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.6, 16, 2], 'line-dasharray': [3, 1.5] },
} as gl.LineLayerSpecification
const boje = namedFlavor('light')
// Izvan izrezane karte nema podataka; pozadina u boji tla ne izgleda kao greška.
const osnovni = layers('protomaps', { ...boje, background: boje.earth }, { lang: 'hr' })
const prviNatpis = osnovni.findIndex((l) => l.type === 'symbol')

export function napraviKartu(el: HTMLElement, naziv: string, granice: Granice, najvise?: Granice, prstima = false) {
  const karta = new gl.Map({
    container: el, bounds: granice, fitBoundsOptions: { padding: 36 }, maxBounds: najvise, maxZoom: 17,
    dragRotate: false, pitchWithRotate: false, locale: HR, cooperativeGestures: prstima, attributionControl: false,
    style: {
      version: 8,
      glyphs: korijen + 'karta-stil/fonts/{fontstack}/{range}.pbf',
      sprite: korijen + 'karta-stil/light',
      sources: { protomaps: { type: 'vector', url: `pmtiles://${korijen}karte/${naziv}.pmtiles`, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://protomaps.com">Protomaps</a>' } },
      layers: [...osnovni.slice(0, prviNatpis), STAZE, ...osnovni.slice(prviNatpis)],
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

export function dodajRute(karta: gl.Map, rute: { slug: string; naziv: string; linija: number[][] }[]) {
  karta.addSource('rute', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: rute.map((r) => ({ type: 'Feature', properties: { slug: r.slug, naziv: r.naziv }, geometry: { type: 'LineString', coordinates: r.linija } })) },
  })
  const oblik = { 'line-cap': 'round', 'line-join': 'round' } as const
  karta.addLayer({ id: 'rute-rub', type: 'line', source: 'rute', layout: oblik, paint: { 'line-color': '#fff', 'line-width': 8 } })
  karta.addLayer({ id: 'rute', type: 'line', source: 'rute', layout: oblik, paint: { 'line-color': '#c4122a', 'line-width': 4 } })
}

export function oznaka(karta: gl.Map, klasa: string, [lon, lat]: number[]) {
  const el = document.createElement('div')
  el.className = klasa
  return new gl.Marker({ element: el }).setLngLat([lon, lat]).addTo(karta)
}
export { gl }
