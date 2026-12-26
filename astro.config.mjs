import { defineConfig } from 'astro/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** Upisuje popis izgrađenih datoteka u service worker i u offline.json. */
const offline = {
  name: 'offline',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const dist = fileURLToPath(dir)
      const sve = fs.readdirSync(dist, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => path.relative(dist, path.join(f.parentPath, f.name)).replaceAll('\\', '/'))
      const kod = sve.filter((f) => /^_astro\/.*\.(js|mjs|css|woff2)$/.test(f))
      const karta = sve.filter((f) => f.startsWith('karta-stil/'))
      const verzija = String(Date.now())
      fs.writeFileSync(path.join(dist, 'offline.json'), JSON.stringify({ verzija, datoteke: [...kod, ...karta] }))
      const sw = fs.readFileSync('src/sw.js', 'utf8')
      // Biblioteka za kartu je velika, pa se sprema tek uz rutu, a ne pri prvom posjetu.
      const osnovno = ['', 'hitno/', 'spremljeno/', 'tezina/', 'ikona.svg', ...kod.filter((f) => !/maplibre|karta/.test(f))]
      fs.writeFileSync(path.join(dist, 'sw.js'), sw.replace('__VERZIJA__', verzija).replace("['__OSNOVNO__']", JSON.stringify(osnovno)))
    },
  },
}

export default defineConfig({
  site: process.env.SITE ?? 'https://kristianvranjes.github.io',
  base: process.env.BASE ?? '/Utabano',
  trailingSlash: 'always',
  integrations: [offline],
})
