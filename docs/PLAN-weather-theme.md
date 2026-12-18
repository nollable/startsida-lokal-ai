# Plan: Vädertema som följer SMHI

Ett nytt tema, "Väder", där bakgrunden animeras efter det lokala vädret: moln, regn, snö, snöblandat, vind, åska, dimma och natt. Blandningar uppstår automatiskt eftersom varje väderdel är ett eget lager med en egen styrka 0–1. Övergångar sker genom att styrkorna glider mot nya värden, så inget klipper.

## Hur det hänger ihop

```
SMHI-post (symbol_code, wind_speed, wind_speed_of_gust, precipitation_amount_mean)
        │
        ▼
sceneFromWeather()  →  WeatherScene { cloud, rain, snow, wind, gust, thunder, fog, night }  (alla 0–1)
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
  night: number    // 0 dag … 1 natt, mjuk övergång i skymningen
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

Natt: räkna solens höjd från lat/lon och tid (enkel solformel, ingen ny dependency). `night = 1` när solen är under -6°, `0` över +2°, linjärt däremellan.

## Faser

Varje fas körs i en ny Claude Code-session (`/clear` mellan faserna). Prompten pekar på den här filen, så Claude behöver inte utforska repot. Det sparar mest usage.

| Fas | Vad | Modell | Uppskattad usage (vecka, Pro) |
|---|---|---|---|
| F1 | Mappning + solhöjd (ren logik) | Haiku | ca 1–2 % |
| F2 | Koppla ihop: lyft useWeather, temat, debug-panel | Sonnet | ca 3–4 % |
| F3 | Canvas-MVP: himmel, moln, regn, snö, mjuka övergångar | Sonnet | ca 4–6 % |
| **Stopp** | Kolla mätaren. Fortsätt nu eller nästa vecka | | |
| F4 | Vind, byar, åska, dimma, natt med stjärnor | Sonnet | ca 4–6 % |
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
- export const CLEAR_SCENE: WeatherScene (allt 0)
- export function sunElevation(lat: number, lon: number, ms: number): number
  (solens höjd i grader, enkel formel med deklination och timvinkel, ingen dependency)
- export function sceneFromWeather(post: SmhiPost, lat: number, lon: number, ms: number): WeatherScene
  enligt mappningstabellen, plus wind, gust och night enligt planen.
  Alla värden klampas till 0–1.
- export function approachScene(current: WeatherScene, target: WeatherScene, dtSeconds: number, tau = 4): WeatherScene
  exponentiell glidning: v += (mål - v) * (1 - exp(-dt / tau)). thunder och övriga fält glider likadant.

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
   Visar aktuell scen och har ett reglage per fält plus en dropdown med symbolkoderna 1–27.
   När något ändras i panelen används de värdena i stället för SMHI tills man trycker "Återställ".
   Stil som övriga paneler (glas, samma variabler).

Kör npm run build och npm run lint.
```

---

### F3: Canvas-MVP (Sonnet)

**Filer:** `components/WeatherBackground.tsx`, ev. ny `lib/weatherRender.ts`, `style.css`.

**Klart när:** alla symbolkoder går att växla mellan i debug-panelen utan att något hoppar, och sidan känns lika snabb som förut.

Prompt:
```
Läs docs/PLAN-weather-theme.md. Gör bara fas F3. F1 och F2 är klara.

Bygg WeatherBackground som en fullskärms-canvas bakom allt (position fixed, z-index -1,
pointer-events none). Lägg ritlogiken i src/lib/weatherRender.ts, React-komponenten bara
håller canvas, requestAnimationFrame och aktuell scen.

Lager i ordning:
1. Himmel: vertikal gradient som blandas efter cloud (klar blå → grå). Ingen natt än.
2. Moln: 3–4 mjuka lager (radiella gradienter eller förritade offscreen-moln) som driver
   åt höger. Antal och täckning styrs av cloud.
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

### F4: Vind, åska, dimma, natt (Sonnet)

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
- night: himlen blandas mot mörk natt-gradient, molnen blir mörkare, stjärnor
  (statiska, svagt blinkande) syns när night > 0.5 och cloud < 0.7.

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
