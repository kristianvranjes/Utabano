# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primarni posjetitelj bira izlet: kod kuće je, još ne zna kamo će, i želi rutu koja izgleda lijepo i odgovara njegovoj kondiciji. Sekundarno: netko tko već zna mjesto i treba kartu i preuzimanje, te netko tko je već na stazi s mobitelom u jednoj ruci, na suncu i bez signala.

## Product Purpose

Besplatno mjesto s odabranim rutama za trčanje, šetnju, planinarenje i bicikl po Hrvatskoj. Uspjeh je da posjetitelj odabere rutu, preuzme je ili spremi i stvarno krene.

## Positioning

Mali izbor umjesto velike količine, za sve aktivnosti na jednom mjestu. Sve što treba na stazi radi bez računa, bez plaćanja i bez signala.

## Capabilities and Constraints

- Statična stranica (Astro, TypeScript, MapLibre, PMTiles), objava na GitHub Pagesu u podmapi `/Utabano/`.
- Sadržaj je na hrvatskom. Font mora imati č, ć, đ, š, ž.
- Ništa se ne učitava s tuđih poslužitelja: fontovi, karte i slike su na stranici i rade offline.
- Tekst se na slabom signalu pojavljuje prije karte.
- Trenutačno sedam ruta. Trase su izračunate iz OpenStreetMapa i nisu provjerene na terenu.

## Brand Commitments

- Ime: Utabano.
- Korisnik je tražio jednostavnu, modernu stranicu sa zemljanim, smirujućim bojama.

## Evidence on Hand

- Rute: `src/rute/*/ruta.yaml`, s GPX tragom i visinama.
- Slike s Wikimedia Commonsa uz svaku rutu, s autorom i licencom koji se moraju navesti.
- Nema korisnika, ocjena, medija ni statistika. Ne izmišljati ih.

## Product Principles

1. Priroda i ruta vode, sučelje se povlači.
2. Iskreno stanje: neprovjereno se ne prikazuje kao provjereno.
3. Na stazi je sigurnost ispred izgleda.
4. Manje, ali bolje odabrano.

## Accessibility & Inclusion

WCAG 2.2 AA: kontrast, tipkovnica, čitač ekrana, težina ne samo bojom. Veliki gumbi za jednu ruku i čitljivost na suncu.
