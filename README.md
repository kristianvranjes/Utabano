# Utabano

Besplatna stranica s rutama za trčanje, šetnju, planinarenje i bicikl po Hrvatskoj. Bez računa, a spremljena ruta radi i bez signala.

## Pokretanje

Treba Node 22.23 ili noviji.

```
npm install
npx playwright install chromium   # za PDF i testove u pregledniku
npm run dev                       # http://localhost:4321/Utabano/
```

| Naredba | Što radi |
| --- | --- |
| `npm run build` | gradi stranicu i PDF-ove u `dist/` |
| `npm run preview` | pokreće izgrađenu stranicu; offline način radi samo ovdje, ne u `dev` |
| `npm test` | testovi izračuna i podataka |
| `npm run test:e2e` | testovi u pregledniku, nakon `npm run build` |
| `npm run check` | provjera tipova |

## Nova ruta

1. Napravi mapu `src/rute/<slug>/` i u nju stavi `ruta.gpx`. Svaka točka mora imati visinu (`<ele>`).
2. Dodaj slike i `ruta.yaml` po uzoru na postojeće. Schema u `src/content.config.ts` odbija nepotpune podatke.
3. Izreži kartu za offline: `node alati/karte.mjs <slug>`. Treba [pmtiles CLI](https://github.com/protomaps/go-pmtiles/releases).
4. Pokreni `npm test` i `npm run build`.

Duljina, uspon, trajanje, težina i oblik računaju se iz GPX-a. Status `otvorena` traži datum u polju `provjereno`: upiši ga tek kad je netko rutu stvarno prošao.

Bez vlastitog GPX-a trasu može složiti `node alati/uvoz.mjs <slug>` iz točaka u `alati/nacrti.json`. Zapisuje i `osm.json` s podlogom, sadržajima i upozorenjima. Ako u njemu piše `access=no` ili `access=private`, rutu nemoj objaviti dok to ne provjeriš.

## Objava

1. U postavkama repozitorija otvori **Pages** i za izvor odaberi **GitHub Actions**.
2. Pod **Actions → Provjera i objava** pokreni **Run workflow**. Objava je namjerno ručna.
3. Pod **Settings → Secrets and variables → Actions → Variables** dodaj `SITE_URL` s adresom stranice. Tada `nadzor.yml` svakih pola sata provjerava radi li, a GitHub šalje mail kad padne.

Za vlastitu domenu postavi `SITE` i `BASE=/` u `.github/workflows/objava.yml`. Poslužitelj mora podržavati HTTP Range zbog karata.

**Sigurnosne kopije:** sav sadržaj je u Gitu, pa su GitHub i svaki lokalni klon potpuna kopija. Baze nema.

## Podaci

Karta i trase: © OpenStreetMap suradnici, [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Autori slika navedeni su uz svaku sliku i na stranici „Izvori i autori“.
