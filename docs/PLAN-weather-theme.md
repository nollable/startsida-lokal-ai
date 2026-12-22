# Plan: Vädertema som följer SMHI

Ett nytt tema, "Väder", där bakgrunden animeras efter det lokala vädret och tiden på dygnet: moln, regn, snö, snöblandat, vind, åska, dimma, samt morgon, förmiddag, dag, eftermiddag, kväll och natt. Blandningar uppstår automatiskt eftersom varje väderdel är ett eget lager med en egen styrka 0–1. Övergångar sker genom att styrkorna glider mot nya värden, så inget klipper.

## Hur det hänger ihop

```
SMHI-post (symbol_code, wind_speed, wind_speed_of_gust, precipitation_amount_mean)
        │
        ▼
sceneFromWeather()  →  WeatherScene { cloud, rain, snow, wind, gust, thunder, fog, dayTime, night }
        (väder 0–1, dayTime 0–6 runt dygnet, se "Tider på dygnet")
        │
        ▼
WeatherBackground (canvas)  glider mjukt mot målvärdena varje frame och ritar lagren
```

## Läget i koden idag

- `src/lib/smhi.ts` hämtar redan `symbol_code`, `wind_speed`, `wind_speed_of_gust`, `precipitation_amount_mean`. Symbolkoderna 1–27 finns i `SYMBOLS`.
- `src/hooks/useWeather.ts` används bara inne i `WeatherWidget`. Bakgrunden behöver samma data, så hooken lyfts till `App`.
- Teman är CSS-klasser på `<body>` (`src/data/themes.ts` + `style.css`). Temabyte tonas med View Transitions i `useTheme.ts`. Det fungerar för att byta TILL vädertemat, men väderändringar inuti temat sköts av canvasen.
- Befintliga animerade teman (`theme-snow`, `theme-space`) lägger sina lager med `z-index: -1` på `body::before/::after` och `#root::before`. Canvasen ska ligga på samma sätt, bakom allt.
- Ingen testrunner finns. Verifiering = `npm run build` och `npm run lint`.

## Datatyper

```ts
// src/lib/weatherScene.ts
export type WeatherScene = {
  cloud: number    // 0 klart … 1 mulet
  rain: number     // regnintensitet
  snow: number     // snöintensitet (snöblandat = både rain och snow)
  wind: number     // medelvind, wind_speed / 15 m/s, max 1
  gust: number     // byighet, (gust - wind) / 10 m/s, max 1
  thunder: number  // 0 eller 1, hur ofta det blixtrar
  fog: number      // dimma
  dayTime: number  // 0–6 runt dygnet: 0 natt, 1 morgon, 2 förmiddag, 3 dag,
                   // 4 eftermiddag, 5 kväll, 6 = natt igen (samma som 0)
  night: number    // 0 ljust … 1 mörkt, härlett från dayTime, styr stjärnor och mörkare moln
}
```

## Mappningstabell (symbol_code → scen)

Värden som inte står i tabellen är 0. `wind`, `gust` och `night` räknas separat.

| Kod | Betydelse | cloud | rain | snow | thunder | fog |
|---|---|---|---|---|---|---|
| 1 | Klart | 0 | | | | |
| 2 | Lätt molnighet | 0.2 | | | | |
| 3 | Halvklart | 0.4 | | | | |
| 4 | Molnigt | 0.6 | | | | |
| 5 | Mycket moln | 0.8 | | | | |
| 6 | Mulet | 1 | | | | |
| 7 | Dimma | 0.7 | | | | 1 |
| 8 / 9 / 10 | Regnskurar | 0.6 / 0.7 / 0.8 | 0.3 / 0.6 / 1 | | | |
| 11 | Åskskur | 0.9 | 0.7 | | 1 | |
| 12 / 13 / 14 | By av regn och snö | 0.7 / 0.8 / 0.9 | 0.2 / 0.4 / 0.6 | 0.2 / 0.4 / 0.6 | | |
| 15 / 16 / 17 | Snöbyar | 0.6 / 0.7 / 0.8 | | 0.3 / 0.6 / 1 | | |
| 18 / 19 / 20 | Regn | 1 | 0.3 / 0.6 / 1 | | | |
| 21 | Åska | 1 | 0.8 | | 1 | |
| 22 / 23 / 24 | Snöblandat regn | 1 | 0.2 / 0.4 / 0.6 | 0.2 / 0.4 / 0.6 | | |
| 25 / 26 / 27 | Snöfall | 1 | | 0.3 / 0.6 / 1 | | |
| okänd | | 0.5 | | | | |

## Tider på dygnet

Tiderna utgår från soluppgång, solnedgång och solens högsta punkt (solar noon) för platsen och dagen, inte från klockan. Då blir det rätt både i december, när dagen är kort, och i juni. Räkna dem med en enkel solformel från lat/lon och datum, ingen ny dependency.

Sex nyckelpunkter under dygnet. `dayTime` är ett flyttal som går linjärt mellan dem, så färgerna glider mjukt och aldrig hoppar:

| dayTime | Tid | Infaller (t = tid) | Klar himmel, topp → horisont |
|---|---|---|---|
| 0 / 6 | Natt | mitt mellan solnedgång och nästa soluppgång | `#0a1024` → `#1a2340` |
| 1 | Morgon | soluppgång | `#3b4a7a` → `#f2a27a` |
| 2 | Förmiddag | mitt mellan soluppgång och solar noon | `#4a86c5` → `#bcd9ef` |
| 3 | Dag | solar noon | `#3f7fd0` → `#a9d2f2` |
| 4 | Eftermiddag | mitt mellan solar noon och solnedgång | `#4a7fc0` → `#d8c9a8` |
| 5 | Kväll | solnedgång | `#2c2f5e` → `#f08a5d` |

Exempel: halvvägs mellan soluppgång och "förmiddag"-punkten blir `dayTime = 1.5`, och himlen blandas 50/50 mellan morgonens och förmiddagens färger.

- `night` härleds ur `dayTime`: 1 vid 0/6, 0 mellan 1.5 och 4.5, linjärt däremellan.
- Moln och mulet väder: blanda den klara himlen mot grått med samma ljushet, med andelen `cloud * 0.8`. Då blir en mulen kväll grå-orange och en mulen natt nästan svart, inte ljusgrå.
- Om solen inte går upp eller ned (polarnatt eller midnattssol): lås på natt respektive dag. Händer inte i Stockholm men ska inte krascha.
- Färgerna är en start. De justeras i F5.

## Faser

Varje fas körs i en ny Claude Code-session (`/clear` mellan faserna). Prompten pekar på den här filen, så Claude behöver inte utforska repot. Det sparar mest usage.

| Fas | Vad | Modell | Uppskattad usage (vecka, Pro) |
|---|---|---|---|
| F1 | Mappning + soltider och dayTime (ren logik) | Haiku | ca 1–2 % |
| F2 | Koppla ihop: lyft useWeather, temat, debug-panel | Sonnet | ca 3–4 % |
| F3 | Canvas-MVP: himmel med tider på dygnet, moln, regn, snö, mjuka övergångar | Sonnet | ca 5–7 % |
| **Stopp** | Kolla mätaren. Fortsätt nu eller nästa vecka | | |
| F4 | Vind, byar, åska, dimma, stjärnor, solsken vid horisonten | Sonnet | ca 4–6 % |
| F5 | Finlir, små riktade ändringar | Sonnet (Haiku för rena siffror) | ca 1 % per ändring |

Opus behövs inte. Ta till det bara om F3 eller F4 kör fast efter två försök.

Byt modell i Claude Code med `/model haiku` eller `/model sonnet` innan du klistrar in prompten.

---

### F1: Mappning (Haiku)

**Filer:** ny `src/lib/weatherScene.ts`. Rör inget annat.

**Klart när:** build och lint går igenom, och en snabb kontroll med några koder ger rätt värden enligt tabellen.

Prompt:
```
Läs docs/PLAN-weather-theme.md. Gör bara fas F1.

Skapa src/lib/weatherScene.ts med:
- typen WeatherScene exakt som i planen
- export const CLEAR_SCENE: WeatherScene (vädret 0, dayTime 3, night 0)
- export function sunTimes(lat: number, lon: number, ms: number): { sunrise: number; noon: number; sunset: number } | 'polarNight' | 'midnightSun'
  (tider i ms för den dagen, enkel solformel med deklination och timvinkel, ingen dependency)
- export function dayTimeAt(lat: number, lon: number, ms: number): number
  0–6 enligt avsnittet "Tider på dygnet": linjärt mellan de sex nyckelpunkterna.
  Natt-punkten ligger mitt mellan solnedgång och nästa soluppgång, så före soluppgång
  behövs gårdagens solnedgång och efter solnedgång morgondagens soluppgång.
  Polarnatt ger 0, midnattssol ger 3.
- export function nightFromDayTime(dayTime: number): number enligt planen.
- export function sceneFromWeather(post: SmhiPost, lat: number, lon: number, ms: number): WeatherScene
  enligt mappningstabellen, plus wind, gust, dayTime och night enligt planen.
  Vädervärden klampas till 0–1.
- export function approachScene(current: WeatherScene, target: WeatherScene, dtSeconds: number, tau = 4): WeatherScene
  exponentiell glidning: v += (mål - v) * (1 - exp(-dt / tau)) för alla fält.
  dayTime går runt (6 = 0): glid den kortaste vägen runt cirkeln och håll resultatet i 0–6.
  night räknas om från det nya dayTime i stället för att glida separat.
- export const SKY_COLORS: sex par { top, horizon } enligt färgtabellen i planen, index 0–5.

Kontrollera med några tider för Stockholm (59.33, 18.07): 22 dec kl 12 ska ge nära 3,
22 dec kl 15 ska ge nära 5 (solnedgång runt 14.50), 22 dec kl 02 ska ge nära 0.

Importera SmhiPost från ./smhi. Ren logik, ingen React, ingen lagring, inget nätverk.
Kommentera på svenska i samma ton som smhi.ts.
Kör npm run build och npm run lint. Rör inga andra filer.
```

---

### F2: Koppla ihop (Sonnet)

**Filer:** `App.tsx`, `WeatherWidget.tsx`, `data/themes.ts`, `style.css`, ny `components/WeatherBackground.tsx` (tom stub), ny `components/WeatherDebug.tsx`.

**Klart när:** temat "Väder" går att välja, widgeten fungerar som förut med bara en hämtning, och debug-panelen visar aktuell scen och kan tvinga fram värden.

Prompt:
```
Läs docs/PLAN-weather-theme.md. Gör bara fas F2. F1 är klar (src/lib/weatherScene.ts).

1. Lyft useWeather från WeatherWidget till App. WeatherWidget tar emot resultatet som props
   i stället för att anropa hooken själv. Beteendet i widgeten ska vara oförändrat.
   Hooken ska köras när väderwidgeten är på ELLER vädertemat är valt.
2. Lägg till { id: 'theme-weather', name: 'Väder', ... } i THEMES och en .theme-weather i style.css
   med en neutral mörkblå bakgrund som fallback.
3. När theme-weather är aktivt: rendera <WeatherBackground scene={...} /> i App.
   Scenen räknas med sceneFromWeather från aktuell timmes post och platsens lat/lon.
   Utan väderdata: CLEAR_SCENE. WeatherBackground är bara en stub i den här fasen
   (en fixed div bakom allt med z-index -1 som skriver ut scenen som text).
4. WeatherDebug: en liten panel som visas/döljs med Alt+Shift+D, bara när vädertemat är aktivt.
   Visar aktuell scen, aktuell tid på dygnet i text (t.ex. "Eftermiddag → Kväll") och
   dagens soluppgång och solnedgång. Ett reglage per fält (dayTime 0–6 med steg 0.05),
   plus en dropdown med symbolkoderna 1–27.
   Knappen "Spola dygnet" låter dayTime gå ett varv på 30 sekunder så att man ser alla övergångar.
   När något ändras i panelen används de värdena i stället för SMHI tills man trycker "Återställ".
   Stil som övriga paneler (glas, samma variabler).

Kör npm run build och npm run lint.
```

---

### F3: Canvas-MVP (Sonnet)

**Filer:** `components/WeatherBackground.tsx`, ev. ny `lib/weatherRender.ts`, `style.css`.

**Klart när:** alla symbolkoder och ett helt varv med "Spola dygnet" går att köra i debug-panelen utan att något hoppar, och sidan känns lika snabb som förut.

Prompt:
```
Läs docs/PLAN-weather-theme.md. Gör bara fas F3. F1 och F2 är klara.

Bygg WeatherBackground som en fullskärms-canvas bakom allt (position fixed, z-index -1,
pointer-events none). Lägg ritlogiken i src/lib/weatherRender.ts, React-komponenten bara
håller canvas, requestAnimationFrame och aktuell scen.

Lager i ordning:
1. Himmel: vertikal gradient från SKY_COLORS. Interpolera mellan de två närmaste
   tiderna efter dayTime (t.ex. 4.3 = 70 % eftermiddag, 30 % kväll), och blanda sedan
   mot grått med samma ljushet efter cloud * 0.8, enligt "Tider på dygnet" i planen.
2. Moln: 3–4 mjuka lager (radiella gradienter eller förritade offscreen-moln) som driver
   åt höger. Antal och täckning styrs av cloud. Molnens färg följer himlen: ljusa på dagen,
   varma kanter morgon och kväll, mörka när night är högt.
3. Regn: streck-partiklar. Antal styrs av rain. Lätt lutning.
4. Snö: runda flingor som svajar. Antal styrs av snow. Snöblandat = båda samtidigt.

Övergångar: komponenten håller en "aktuell" scen och glider mot målscenen varje frame
med approachScene. Partiklar läggs till och tas bort gradvis, aldrig alla på en gång.
Första renderingen sätter aktuell = mål direkt.

Prestanda:
- devicePixelRatio max 1.5, hantera resize
- pausa loopen när document.hidden
- prefers-reduced-motion: rita en stillbild av himmel + moln, inga partiklar
- tak på antal partiklar (t.ex. 400 regn, 250 snö)

Läsbarhet: lägg en lätt mörk ton över canvasen så att rutor, klocka och sök syns
mot både klar himmel och snö. Justera i .theme-weather om det behövs.

Kör npm run build och npm run lint.
```

---

### Stopp: kolla mätaren

Öppna Inställningar → Användning. Ligger veckan under ca 25 % kan du köra F4 direkt. Annars vänta till nästa vecka. MVP:n fungerar på egen hand.

---

### F4: Vind, åska, dimma, stjärnor, solsken (Sonnet)

**Filer:** `lib/weatherRender.ts`, `components/WeatherBackground.tsx`.

**Klart när:** alla fält i debug-panelen ger en synlig effekt och kombinationer (t.ex. 21 + mycket vind) ser rimliga ut.

Prompt:
```
Läs docs/PLAN-weather-theme.md. Gör bara fas F4. F1–F3 är klara.

Utöka renderingen i src/lib/weatherRender.ts:
- wind: regnets lutning och fart, snöns sidodrift och molnens fart ökar med wind.
- gust: vinden pulserar slumpmässigt (byar på 1–3 s) med styrka efter gust.
- thunder: slumpmässiga blixtar, var 4–15:e sekund när thunder = 1, glesare när lägre.
  En blixt = snabb ljus flash över himlen (100–200 ms, ibland dubbel) och ev. en tunn
  sicksack-stråle. Respektera prefers-reduced-motion (inga blixtar alls då).
- fog: 2 lager mjuka, långsamt drivande dimbankar över molnen, plus sänkt kontrast.
- night: stjärnor (statiska, svagt blinkande) tonas in med night och tonas ut med cloud,
  osynliga när cloud > 0.7.
- solsken: runt morgon (dayTime ca 0.6–1.6) och kväll (ca 4.4–5.4) ett mjukt varmt sken
  lågt vid horisonten, åt vänster på morgonen och åt höger på kvällen. Svagare ju mer moln.

Allt ska fortsätta glida mjukt via approachScene. Inga nya dependencies.
Kör npm run build och npm run lint.
```

---

### F5: Finlir

Gör det mesta själv i debug-panelen: hitta värden som ser bra ut och skriv ner dem. Be sedan om små, exakta ändringar i stället för "gör det snyggare". En ändring per prompt.

Mallprompt (Haiku för rena siffror, Sonnet om något ska ritas annorlunda):
```
Läs docs/PLAN-weather-theme.md för sammanhang. Ändra bara följande i src/lib/weatherRender.ts:
<exakt ändring, t.ex. "regnstrecken ska vara 30 % kortare och alpha 0.35 i stället för 0.5">
Kör npm run build. Rör inget annat.
```

## Spara usage

- `/clear` mellan faserna. Gammal kontext kostar i varje nytt meddelande.
- Låt prompten peka på planen i stället för att Claude letar i repot.
- Rätta själv om något litet blir fel (en färg, ett tal) i stället för att be om det.
- F1 kan också köras av aider + Ollama om du vill spara ännu mer. Det är ren logik med en tydlig tabell.
