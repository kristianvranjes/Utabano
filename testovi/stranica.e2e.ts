import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const MEDVEDGRAD = { latitude: 45.86953, longitude: 15.94073 }

test('pretraga bez kvačica i filtri', async ({ page }) => {
  await page.goto('./')
  const popis = page.locator('.popis > li:visible')
  await expect(popis).toHaveCount(7)
  await page.getByRole('searchbox').fill('okic')
  await expect(popis).toHaveCount(1)
  await expect(popis).toContainText('Stari grad Okić')
  await page.getByRole('button', { name: 'Očisti filtre' }).click()
  await page.getByRole('radio', { name: 'Bicikl' }).check()
  await expect(popis).toHaveCount(3)
  await page.getByText('Duljina, uspon, težina, regija').click()
  await page.getByLabel('Duljina').selectOption('više od 10 km')
  await expect(popis).toHaveCount(1)
  await page.getByLabel('Težina').selectOption('Zahtjevna')
  await expect(page.locator('#prazno')).toBeVisible()
})

test('početna: odabrana ruta otvara list, karta je prati, a natrag vraća sve', async ({ page }) => {
  await page.goto('./')
  await page.locator('#karta').scrollIntoViewIfNeeded()
  await expect(page.locator('#karta[data-spremna]')).toBeVisible({ timeout: 20000 })
  await expect(page.locator('.oznaka-ruta:visible')).toHaveCount(7)
  await page.getByRole('link', { name: 'Maksimirska jezera' }).click()
  await expect(page).toHaveURL(/#maksimir$/)
  const list = page.getByRole('region', { name: 'Maksimirska jezera' })
  await expect(list.getByRole('heading')).toBeFocused()
  await expect(page.locator('.oznaka-ruta:visible')).toHaveCount(1)
  await expect(list.getByRole('link', { name: 'Otvori rutu' })).toHaveAttribute('href', '/Utabano/rute/maksimir/')
  await list.getByRole('slider').focus()
  await page.keyboard.press('End')
  await expect(list).toContainText('4,6 km od početka')
  await expect(page.locator('.oznaka-tu')).toBeVisible()
  await list.getByRole('button', { name: 'Sljedeća ruta' }).click()
  await expect(page).toHaveURL(/#medvedgrad$/)
  await page.goBack()
  await expect(list).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await expect(page.locator('.oznaka-ruta:visible')).toHaveCount(7)
})

test('početna: poveznica s oznakom odmah otvara rutu', async ({ page }) => {
  await page.goto('./#okic')
  await expect(page.getByRole('region', { name: 'Stari grad Okić' })).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
})

test('ruta: profil je povezan s kartom i radi tipkovnicom', async ({ page }) => {
  await page.goto('rute/medvedgrad/')
  await page.locator('#karta').scrollIntoViewIfNeeded()
  await expect(page.locator('#karta[data-spremna]')).toBeVisible({ timeout: 20000 })
  await page.getByRole('slider', { name: 'Položaj na ruti' }).focus()
  await page.keyboard.press('End')
  await expect(page.locator('#ocitanje')).toContainText('6,8 km od početka')
  await expect(page.locator('.oznaka-tu')).toBeVisible()
})

test('moja lokacija u odnosu na rutu', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ ...MEDVEDGRAD, accuracy: 10 })
  await page.goto('rute/medvedgrad/')
  await page.locator('#karta').scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Pokaži moju lokaciju' }).click({ timeout: 20000 })
  await expect(page.locator('#moja')).toContainText('Do najbliže točke rute imaš 40 m')
  await context.setGeolocation({ latitude: 45.8582, longitude: 15.949, accuracy: 10 })
  await expect(page.locator('#moja')).toContainText('Na ruti si')
  await context.setGeolocation({ latitude: 45.8, longitude: 15.9, accuracy: 10 })
  await expect(page.locator('#moja')).toContainText('km zračne linije')
})

test('preuzimanja postoje i ispravne su vrste', async ({ request }) => {
  for (const [v, pocetak] of [['gpx', '<?xml'], ['kml', '<?xml'], ['pdf', '%PDF']]) {
    const r = await request.get(`rute/okic/utabano-okic.${v}`)
    expect(r.ok(), v).toBeTruthy()
    expect((await r.body()).toString('latin1').startsWith(pocetak), v).toBeTruthy()
  }
})

test('spremljena ruta, karta i hitna stranica rade bez signala', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ ...MEDVEDGRAD, accuracy: 10 })
  await page.goto('rute/medvedgrad/')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  await page.getByRole('button', { name: /Spremi za offline/ }).click()
  await expect(page.locator('#spremi-stanje')).toContainText('Radi i bez signala', { timeout: 25000 })

  await context.setOffline(true)
  await page.goto('rute/medvedgrad/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Medvedgrad i Kraljičino vrelo')
  await page.locator('#karta').scrollIntoViewIfNeeded()
  await expect(page.locator('#karta[data-spremna]')).toBeVisible({ timeout: 20000 })
  // Pločice stvarno dolaze iz spremljene datoteke.
  const dio = await page.evaluate(async () => {
    const r = await fetch('/Utabano/karte/medvedgrad.pmtiles', { headers: { Range: 'bytes=0-6' } })
    return [r.status, (await r.text())]
  })
  expect(dio).toEqual([206, 'PMTiles'])
  for (const img of await page.locator('main .slike img').all()) {
    await img.scrollIntoViewIfNeeded()
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  }
  await page.goto('hitno/')
  await page.getByRole('button', { name: 'Pokaži gdje sam' }).click()
  await expect(page.locator('#koord')).toHaveText('45.86953, 15.94073')

  // Nespremljena ruta vodi na popis spremljenih, a ne na grešku preglednika.
  await page.goto('rute/jarun/')
  await expect(page.getByRole('link', { name: 'Medvedgrad i Kraljičino vrelo' })).toBeVisible()
})

for (const put of ['./', 'rute/bliznec-sljeme/', 'hitno/', 'tezina/', 'pravila/', 'izvori/', 'uvjeti/', 'privatnost/', 'kontakt/', 'spremljeno/'])
  test(`pristupačnost i širina: ${put}`, async ({ page }) => {
    await page.goto(put)
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
    const hitno = (await page.getByRole('link', { name: 'Hitno 112' }).boundingBox())!
    expect(hitno.x + hitno.width).toBeLessThan(page.viewportSize()!.width)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })

test('mali zaslon i širok font: ništa ne izlazi s ekrana', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const put of ['./', 'rute/bliznec-sljeme/', 'hitno/', 'tezina/']) {
    await page.goto(put)
    await page.addStyleTag({ content: ':root { font-family: Verdana, "DejaVu Sans", sans-serif !important }' })
    const izvan = await page.evaluate(() => [...document.querySelectorAll('header a, main a.gumb, main button.gumb, h1, input, select')].filter((e) => e.checkVisibility())
      .filter((e) => e.getBoundingClientRect().right > 320 && !e.closest('.karta')).map((e) => e.outerHTML.slice(0, 80)))
    expect(izvan, put).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth), put).toBeLessThanOrEqual(320)
  }
})
