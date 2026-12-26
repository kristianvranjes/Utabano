import { adresa } from '../lib/stranica.ts'
export const GET = () =>
  new Response(JSON.stringify({
    name: 'Utabano', short_name: 'Utabano', lang: 'hr', description: 'Rute za trčanje, šetnju, planinarenje i bicikl. Besplatno i bez računa.',
    start_url: adresa('/'), scope: adresa('/'), display: 'standalone', background_color: '#dfe3da', theme_color: '#dfe3da',
    icons: [192, 512].map((n) => ({ src: adresa(`/ikona-${n}.png`), sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })),
  }), { headers: { 'Content-Type': 'application/manifest+json' } })
