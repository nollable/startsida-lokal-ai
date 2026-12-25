# TODO

Löpande lista över vad som ska byggas på startsidan. Bocka av med `[x]` när något är klart.

## Sök

- [ ] Sökprefix: `g ` (Google), `gh ` (GitHub), `yt ` (YouTube), `sl ` (SL reseplanerare). Ren funktion i `src/lib/search.ts`, utan prefix går det som nu till DuckDuckGo
- [ ] Filtrera tiles på URL-domänen också, inte bara `tile.name` (t.ex. "hass" ska hitta Home Assistant)
- [ ] Kommandopalett (Ctrl+K) som söker över tiles, bokmärken och historik. Kräver `bookmarks` och `history` i `manifest.json`

## Widgets

- [ ] Väderwidget: porta `legacy/weather.js` till `WeatherWidget.tsx` + `useWeather`. Underlag i `docs/smhi.md`, `docs/smhi-example.json` och `docs/PLAN-weather.md`. Standardplats Stockholm, egen plats i gitignorad privat config. Av/på och plats i inställningsmenyn
- [ ] GitHub-widget: senaste aktiviteten i mina repos (commits, PR:er). Användarnamn i inställningarna
- [ ] Home Assistant-widget: visa utvalda entiteter (temperatur, lampor m.m.) via HA:s REST-API. URL och token i privat config eller inställningarna, aldrig i repot
- [ ] Homelab-status på tiles: statusprick per tile som visar om tjänsten svarar (egen session)
- [ ] SL-avgångar från närmaste hållplats, hållplatsen i privat config

## Tester och CI

- [ ] Sätt upp Vitest + Testing Library
- [ ] Tester för sökprefixen (`lib/search.ts`)
- [ ] Tester för `lib/backup.ts` (export/import, trasig fil)
- [ ] Tester för `lib/sync.ts`
- [ ] Komponenttester för `SearchBar` och `TileDialog`
- [ ] GitHub Action: lint, test och build på varje push/PR
- [ ] GitHub Action: bifoga `dist` som zip i en release vid ny tagg

## Dokumentation

- [ ] Uppdatera README till React-versionen: ny stack (Vite, React, TypeScript), badges, funktioner, hur man laddar den som Brave-extension
- [ ] Nya skärmdumpar i `docs/`
- [ ] Beskriv vad som byggts av lokala modeller och vad av Claude

## Senare

- [ ] Teman efter tid på dygnet
- [ ] Teman efter tid på väder på SMHI API't

## Klart

- [x] Väder ovanpå temat: regn, snö, åska och dimma över valfritt tema och egen bild, av/på i menyn
- [x] Egen bild som bakgrund, med färger från bilden, mörkhet, oskärpa och fokuspunkt
- [x] Språkbyte svenska/engelska med react-i18next
- [x] React-omskrivning (Vite + React + TS), mergad till main
- [x] Inställningsmeny med av/på för det mesta
- [x] Backup export/import
- [x] Synk mellan enheter som går att stänga av
- [x] Redigerbara tiles, egna ikoner och drag and drop
- [x] Siffertangenter 1-9 för tiles
- [x] Nyligen stängda flikar
- [x] Snabbanteckning
- [x] Teman
- [x] Favoriter och kategorier för tiles: stjärna, kategorirad med paneler, drag till kategori
- [x] Synken delar upp tiles i flera poster och visar fel i inställningarna
- [x] Statistik i menyn: antal dagar per ruta de senaste 30 dagarna, från egen logg och (valfritt) webbläsarhistoriken
