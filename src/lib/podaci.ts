import { getCollection } from 'astro:content'
import fs from 'node:fs'
import { citajGpx, tezina, trajanje, usponSilazak } from './ruta.ts'

export async function sveRute() {
  const rute = await getCollection('rute')
  return rute
    .map(({ id, data }) => {
      const tocke = citajGpx(fs.readFileSync(`src/rute/${id}/ruta.gpx`, 'utf8'))
      const metara = tocke.at(-1)!.m
      const visina = usponSilazak(tocke)
      return {
        slug: id, ...data, tocke, metara, ...visina,
        tezina: tezina(data.aktivnosti[0], metara, visina.uspon, data.teren),
        trajanja: data.aktivnosti.map((a) => ({ aktivnost: a, min: trajanje(a, metara, visina.uspon, visina.silazak) })),
        kartaMb: fs.statSync(`public/karte/${id}.pmtiles`).size / 1e6,
      }
    })
    .sort((a, b) => a.naziv.localeCompare(b.naziv, 'hr'))
}
export type Ruta = Awaited<ReturnType<typeof sveRute>>[number]
