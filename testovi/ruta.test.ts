import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { bezKvacica, citajGpx, oblik, tezina, trajanje, uGpx, uKml, usponSilazak, vrijeme, najblizi, naMetru, profil } from '../src/lib/ruta.ts'

const gpx = (t: number[][]) => t.map(([lat, lon, ele]) => `<trkpt lat="${lat}" lon="${lon}"><ele>${ele}</ele></trkpt>`).join('')

test('duljina: 0,01° geografske širine je oko 1112 m', () => {
  const t = citajGpx(gpx([[45.8, 16, 100], [45.81, 16, 100]]))
  assert.ok(Math.abs(t[1].m - 1112) < 1)
})

test('GPX bez visine ili bez traga se odbija', () => {
  assert.throws(() => citajGpx('<trkpt lat="45" lon="16"></trkpt><trkpt lat="45" lon="16"></trkpt>'))
  assert.throws(() => citajGpx('<gpx></gpx>'))
})

test('uspon zanemaruje šum, a zbraja stvarne promjene', () => {
  const e = (...x: number[]) => x.map((ele) => ({ ele }))
  assert.deepEqual(usponSilazak(e(100, 102, 99, 101, 100)), { uspon: 0, silazak: 0 })
  assert.deepEqual(usponSilazak(e(100, 103, 106, 109, 112, 100)), { uspon: 12, silazak: 12 })
})

test('oblik rute', () => {
  const crta = [0, 1, 2, 3, 4, 5].map((i) => [45.8 + i / 1000, 16, 100])
  assert.equal(oblik(citajGpx(gpx(crta))), 'U jednom smjeru')
  assert.equal(oblik(citajGpx(gpx([...crta, ...crta.toReversed()]))), 'Tamo i natrag')
  assert.equal(oblik(citajGpx(gpx([[45.8, 16, 1], [45.81, 16, 1], [45.81, 16.01, 1], [45.8, 16.01, 1], [45.8, 16, 1]]))), 'Kružna')
})

test('trajanje i težina', () => {
  assert.equal(trajanje('planinarenje', 8000, 600, 0), 180)
  assert.equal(tezina('setnja', 5000, 0, 1), 1)
  assert.equal(tezina('setnja', 1000, 50, 3), 3)
  assert.equal(tezina('planinarenje', 16000, 900, 2), 3)
  assert.equal(tezina('bicikl', 20000, 50, 1), 1)
  assert.equal(vrijeme(178), '3 h')
  assert.equal(vrijeme(96), '1 h 35 min')
})

test('pretraga bez kvačica', () => assert.equal(bezKvacica('Đurđevac Šćž Okić'), 'durdevac scz okic'))

test('izvoz se može ponovno pročitati i ne propušta oznake', () => {
  const t = citajGpx(gpx([[45.8, 16, 100], [45.81, 16, 120]]))
  const x = uGpx('A & <B>', 'opis', 'https://x', t)
  assert.deepEqual(citajGpx(x), t)
  assert.match(x, /A &amp; &lt;B&gt;/)
  assert.match(uKml('A & B', 'opis', t), /16,45\.81,120/)
})

test('svaka ruta ima ispravan GPX i kartu za offline', () => {
  for (const slug of fs.readdirSync('src/rute')) {
    const t = citajGpx(fs.readFileSync(`src/rute/${slug}/ruta.gpx`, 'utf8'))
    assert.ok(t.at(-1)!.m > 500, slug)
    for (let i = 1; i < t.length; i++) assert.ok(t[i].m - t[i - 1].m < 1000, `${slug}: rupa u tragu`)
    assert.ok(fs.existsSync(`public/karte/${slug}.pmtiles`), `${slug}: nema karte`)
  }
})

test('profil, mjesto na ruti i najbliža točka', () => {
  const t = [[16, 45.8, 100, 0], [16.01, 45.8, 200, 1000], [16.02, 45.8, 150, 2000]]
  assert.equal(profil(t), '0.0,190.0 L500.0,20.0 L1000.0,105.0')
  assert.deepEqual(naMetru(t, 0), [16, 45.8, 100])
  assert.equal(naMetru(t, 500)[2], 150)
  assert.equal(naMetru(t, 2000)[2], 150)
  assert.equal(najblizi(t, 45.801, 16.0101).m, 1000)
})
