import type { APIRoute } from 'astro'
import { sveRute, type Ruta } from '../../../lib/podaci.ts'
import { uGpx, uKml } from '../../../lib/ruta.ts'
import { adresa } from '../../../lib/stranica.ts'

export async function getStaticPaths() {
  return (await sveRute()).flatMap((ruta) =>
    ['gpx', 'kml'].map((vrsta) => ({ params: { slug: ruta.slug, datoteka: `utabano-${ruta.slug}.${vrsta}` }, props: { ruta, vrsta } })))
}
export const GET: APIRoute<{ ruta: Ruta; vrsta: string }> = ({ props: { ruta, vrsta }, site }) =>
  new Response(vrsta === 'gpx'
    ? uGpx(ruta.naziv, ruta.sazetak, new URL(adresa(`/rute/${ruta.slug}/`), site).href, ruta.tocke)
    : uKml(ruta.naziv, ruta.sazetak, ruta.tocke))
