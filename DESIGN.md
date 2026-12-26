# Izgled

Mirno i zemljano: kadulja, kamen i mahovina. Karta je pozornica, fotografije vode, sučelje se povlači.

- **Boje** (`src/stil/osnova.css`): papir `#dfe3da`, kamen `#e9ece5`, kadulja `#c5cebd`, tinta `#262b22`, mahovina `#2f3a29`. Glina `#9a4a27` označava samo položaj na ruti, a crvena samo pomoć 112.
- **Karta** (`src/skripte/karta.ts`): iste boje. Trasa je mahovina sa svijetlim rubom, a staze su smeđe i isprekidane.
- **Slova**: Brygada 1918 (OFL), s poslužitelja stranice, debljine 400 do 600. Natpisi na karti su Noto Sans.
- **Početna**: karta preko cijelog zaslona, lijevo naslov i pretraga, dolje niz slika. Odabrana ruta postaje list: lijevo fotografija, brojke i profil, desno njezina karta. Na mobitelu je isti redoslijed jedno ispod drugog.
- **Pokret**: jedan trenutak, odabir rute (slika naraste, karta doleti, trasa se iscrta). Isključen je uz `prefers-reduced-motion`.
- **Bez**: sjena na karticama, natpisa iznad naslova, ukrasnih ikona.
