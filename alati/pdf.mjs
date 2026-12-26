// Nakon gradnje ispisuje svaku rutu u PDF: node alati/pdf.mjs
import { chromium } from '@playwright/test'
import { preview } from 'astro'
import fs from 'node:fs'

const server = await preview({ root: '.', server: { port: 4399 }, logLevel: 'error' })
const baza = `http://localhost:${server.port}${(process.env.BASE ?? '/Utabano').replace(/\/$/, '')}`
const preglednik = await chromium.launch()
try {
  const rute = fs.readdirSync('dist/rute')
  const ispisi = async () => {
    for (let slug; (slug = rute.pop()); ) {
      const s = await preglednik.newPage({ viewport: { width: 760, height: 1000 }, deviceScaleFactor: 2, serviceWorkers: 'block' })
      await s.goto(`${baza}/rute/${slug}/`)
      await s.addStyleTag({ content: '@media screen{#karta{height:410px!important}.maplibregl-ctrl-top-right{display:none}}' })
      await s.locator('#karta').scrollIntoViewIfNeeded()
      await s.locator('#karta[data-spremna]').waitFor({ timeout: 60000 })
      // WebGL platno se ne ispisuje pouzdano, pa u PDF ide slika karte.
      const slika = (await s.locator('#karta').screenshot({ type: 'jpeg', quality: 85 })).toString('base64')
      await s.evaluate((b) => { document.querySelector('#karta').innerHTML = `<img alt="" src="data:image/jpeg;base64,${b}">` }, slika)
      await s.waitForFunction(() => document.querySelector('#karta img').complete)
      await s.pdf({ path: `dist/rute/${slug}/utabano-${slug}.pdf`, preferCSSPageSize: true, printBackground: true, tagged: true })
      await s.close()
      console.log('PDF', slug)
    }
  }
  await Promise.all([ispisi(), ispisi(), ispisi()])
} finally {
  await preglednik.close()
  await server.stop()
}
