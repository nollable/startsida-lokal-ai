<a id="readme-top"></a>

<div align="center">

# Startsida

**En levande ny flik med favoriter, kategorier och ett landskap som följer vädret utanför. Började som ett experiment med lokala AI-modeller**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tillägg](https://img.shields.io/badge/Tillägg-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![SMHI](https://img.shields.io/badge/SMHI-Open%20Data-0069B4)
![Ollama](https://img.shields.io/badge/Ollama-första%20versionen-000000?logo=ollama&logoColor=white)

[Funktioner](#funktioner) · [Vädertemat](#vädertemat) · [Kom igång](#kom-igång) · [Så byggdes den](#så-byggdes-den) · [Lärdomar](#lärdomar)

</div>

Det här är startsidan jag har i webbläsaren varje dag. Den körs som ett tillägg och ersätter ny flik: klocka, sökfält, mina favoriter i mitten och resten av länkarna undanstoppade i kategorier längst ner. Bakom allt ligger ett animerat landskap som följer vädret, vinden, tiden på dygnet och årstiden.

<p align="center">
  <img src="docs/screenshot.png" alt="Startsidan i vädertemat: klocka, sökfält, favoritrutor, kategorirad och ett landskap med sol, stuga, björkar och en räv" width="900">
</p>
<p align="center"><sub>Väder och årstid på bilden är valda i förhandsvisningen. Ortnamnet är borttaget.</sub></p>

> [!NOTE]
> Projektet pågår löpande. Vad som är på gång står i [TODO.md](TODO.md).

<details>
<summary><b>Innehåll</b></summary>

- [Funktioner](#funktioner)
- [Vädertemat](#vädertemat)
- [Kom igång](#kom-igång)
- [Data och integritet](#data-och-integritet)
- [Teknik](#teknik)
- [Arkitektur](#arkitektur)
- [Projektstruktur](#projektstruktur)
- [Varför det här projektet](#varför-det-här-projektet)
- [Så byggdes den](#så-byggdes-den)
- [Hur det har gått](#hur-det-har-gått)
- [Lärdomar](#lärdomar)

</details>

## Funktioner

### Länkar

| Funktion | Vad den gör |
|---|---|
| Favoriter | Rutorna i mitten. Stjärnan på en ruta slår av och på favorit |
| Kategorier | Övriga rutor ligger i en rad längst ner: Utveckling, Homelab, Handla, Fritid, Jobb, Vardag och Övrigt. Klicka för att fälla upp en panel |
| Drag and drop | Dra för att ändra ordning, eller släpp en ruta på en kategori för att flytta dit den |
| Lägg till och ändra | Klistra in en adress så föreslås namn, kategori och ikon, med förhandsvisning av rutan. Egen ikon (SVG eller PNG, max 100 kB) väljs eller dras dit |
| Sök | Söker bland alla rutor, även de som ligger i kategorierna. Enter öppnar rutan om det bara finns en träff, annars söker den på DuckDuckGo |
| Statistik | Visar hur många dagar varje ruta använts de senaste 30 dagarna. Kan räkna med webbläsarhistoriken om du tillåter det |

### Resten av sidan

| Funktion | Vad den gör |
|---|---|
| Väderwidget | Temperatur, vind och "känns som" från SMHI. Klicka för timprognos och kommande dagar |
| Nyligen stängda | De senast stängda flikarna, klicka för att öppna igen |
| Snabbanteckning | En liten anteckning uppe till höger som sparas av sig själv |
| Teman | 13 teman, från Grafit och Synthwave till det animerade Väder |
| Egen bild | Välj en bild i temamenyn eller släpp den på sidan. Färgerna plockas ur bilden, och mörkhet, oskärpa, accentfärg och fokuspunkt går att justera |
| Väder ovanpå temat | Regn, snö, åska och dimma från SMHI över valfritt tema eller egen bild. Slås på i inställningarna |
| Knappstilar | Standard, Väderstyrd, Tangenter, Neon och Klistermärken. I Väderstyrd lägger sig snön på rutorna, och den rasar när du drar musen över |
| Språk | Svenska eller engelska, byts direkt i inställningarna |
| Backup | Exportera och importera rutor, ikoner, tema, inställningar och anteckning som en JSON-fil. Bakgrundsbilden är valfri |
| Synk | Valfri synk mellan dina datorer via webbläsarens egen synk. Egna ikoner och bakgrundsbilden följer inte med, men kan sparas i backupen |

Det mesta går att slå av och på i menyn uppe till höger.

### Kortkommandon

| Tangent | Gör |
|---|---|
| `/` | Hoppar till sökfältet |
| `1` till `9` | Öppnar ruta 1 till 9 i mitten |
| `Shift` + siffra | Öppnar rutan i en ny flik |
| `Escape` | Rensar sökningen eller stänger panelen |
| `Alt` + `Shift` + `D` | Förhandsvisning av väder, tid och datum (i vädertemat, med väderstyrda rutor eller med väder ovanpå temat) |

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Vädertemat

Landskapet ritas på en canvas och glider mjukt mellan olika väder i stället för att byta tvärt.

- **Väder:** sol, moln, regn, snö, snöblandat, åska och dimma, utifrån SMHI:s prognos för timmen.
- **Vind:** granarna vajar, röken från stugan driver iväg och löven virvlar när det blåser.
- **Dygn:** himlen följer solens riktiga upp- och nedgång på platsen, inte klockan.
- **Årstid:** björkar och rönnar knoppas, grönskar, gulnar och tappar löven.
- **Högtider:** advent, lucia, jul, påsk, valborg, nationaldagen, midsommar och halloween syns kring stugan.
- **Djur:** älg, björn, rådjur, räv och hare promenerar förbi ibland.

Det finns också en överraskning, men den får du hitta själv.

> [!TIP]
> Vill du inte vänta på åska? Tryck `Alt` + `Shift` + `D` och välj "Visa alla väder", eller byt datum för att se en annan årstid.

Animationen pausas när fliken är dold. Har du valt minskad rörelse i systemet visas en stillbild.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Kom igång

Du behöver Node 20.19 eller senare i 20-serien, 22.13 eller senare i 22-serien, eller Node 24 och uppåt.

```bash
git clone https://github.com/nollable/startsida-lokal-ai.git
cd startsida-lokal-ai
npm install
npm run build
```

**Som ny flik i Brave, Chrome eller Edge:**

1. Gå till webbläsarens tilläggssida, till exempel `brave://extensions` eller `chrome://extensions`.
2. Slå på utvecklarläget.
3. Välj "Läs in okomprimerat tillägg" och peka på mappen `dist`.

Efter ändringar i koden kör du `npm run build` igen och klickar på uppdatera-pilen på tillägget.

**För utveckling:** `npm run dev` startar sidan i en vanlig flik. Nyligen stängda, synk och webbläsarhistorik fungerar bara när sidan körs som tillägg.

**Gör den till din egen:**

- Lägg till, ändra och ta bort rutor direkt på sidan. Startlistan för en ny installation ligger i `src/data/links.ts`.
- Texterna på sidan ligger i `src/i18n/locales/sv.json` och `en.json`.
- Domänerna som styr kategoriförslagen ligger i `src/data/domains.ts`.
- Vädret använder webbläsarens position om du tillåter det, annars Stockholm. En egen standardplats lägger du i `src/data/weather.private.ts`, som git ignorerar:

```ts
export const WEATHER_LOCATION = { name: 'Solna', lat: 59.36, lon: 18.0 }
```

> [!WARNING]
> Den privata platsen byggs in i `dist`. Dela alltså inte din egen `dist`-mapp om du vill hålla platsen för dig själv.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Data och integritet

Rutor, inställningar, anteckning och statistik sparas i webbläsarens `localStorage`, och en egen bakgrundsbild i `IndexedDB`. Statistiken lämnar aldrig datorn och är varken med i synken eller backupen. Det här hämtas utifrån:

| Tjänst | Används till | Får veta |
|---|---|---|
| SMHI Open Data | Väderprognosen | Koordinater, avrundade till två decimaler |
| BigDataCloud | Ortnamnet, bara om du tillåter position | Samma koordinater |
| Google | Favicons till rutor utan egen ikon, och till stängda flikar | Sajtens domän |
| cdnjs | Font Awesome | Inget om dina länkar |

Behörigheten till webbläsarhistoriken är valfri. Den efterfrågas först när du klickar på knappen i statistiken.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Teknik

| Del | Vad |
|---|---|
| Sidan | React 19 och TypeScript 6, byggd med Vite 8 |
| Språk | i18next och react-i18next |
| Grafik | Canvas 2D och SVG, inga grafikbibliotek |
| Stil | Vanlig CSS i en fil, teman som klasser på `<body>` |
| Tillägg | Manifest V3 |
| Väder | SMHI Open Data, punktprognos `snow1g` version 1 |
| Ikoner | Font Awesome 6.4.0 via cdnjs |
| Lagring | `localStorage`, och `chrome.storage.sync` om synken är på |

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Arkitektur

```mermaid
flowchart TD
    App[App.tsx] --> SD[SpeedDial: favoriter]
    App --> CB[CategoryBar: kategorier]
    App --> WW[WeatherWidget]
    App --> WB[WeatherBackground]
    App --> SM[SettingsMenu]
    App --> ST[StatsDialog]
    App --> UT[useTiles]
    App --> UW[useWeather]
    UT <--> LS[(localStorage)]
    LS <-. valfri synk .-> CS[(chrome.storage.sync)]
    UW --> LW[lib/weather.ts]
    LW -- fetch --> SMHI[(SMHI Open Data)]
    LW <--> LS
    WB --> WR[lib/weatherRender.ts]
```

<details>
<summary><b>Så laddas vädret</b></summary>

```mermaid
sequenceDiagram
    autonumber
    participant UW as useWeather
    participant W as lib/weather.ts
    participant LS as localStorage
    participant SMHI as SMHI API

    UW->>W: loadWeather(useGeo, force)
    Note over W: resolvePlace(): webbläsarens position eller standardplatsen
    W->>LS: readCache(place)
    alt Cachen är yngre än 30 minuter
        rect rgba(46, 160, 67, 0.2)
        LS-->>W: sparad prognos
        W-->>UW: WeatherResult
        end
    else Ingen färsk cache, eller manuell uppdatering
        W->>SMHI: fetchSmhi(place)
        alt Prognos hämtad
            rect rgba(46, 160, 67, 0.2)
            SMHI-->>W: timeSeries
            W->>LS: writeCache(place, entry)
            W-->>UW: WeatherResult
            end
        else Hämtningen misslyckades
            rect rgba(218, 54, 51, 0.2)
            SMHI--)W: fel
            Note over W: äldre cache om den finns, annars standardplatsen
            W-->>UW: WeatherResult eller null
            end
        end
    end
```

| Symbol | Betyder |
|---|---|
| Heldragen pil | Anrop |
| Streckad pil | Svar |
| Öppen spets | Fel |
| Grön ruta | Det gick bra |
| Röd ruta | Det gick fel |
| `alt` / `else` | Fungerar som if/else, bara en av rutorna händer |

</details>

Vädret översätts sedan av `sceneFromWeather()` till en scen med värden för moln, regn, snö, vind och tid på dygnet. `approachScene()` låter scenen glida mot nya värden, och `weatherRender.ts` ritar den.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Projektstruktur

```
startsida-lokal-ai/
├── public/             # manifest.json, favicon och loggor
├── src/
│   ├── App.tsx         # Binder ihop allt
│   ├── components/     # Rutor, kategorier, meny, statistik, väder m.m.
│   ├── hooks/          # Logik för rutor, tema, inställningar, väder och anteckning
│   ├── data/           # Startlänkar, kategorier, domäner, teman och standardplats
│   ├── i18n/           # Språkval och alla texter på svenska och engelska
│   ├── lib/            # SMHI, synk, backup, statistik, årstider och scenen
│   │   └── weatherArt/ # Himmel, moln, nederbörd, mark, träd, djur och högtider
│   ├── types.ts        # Gemensamma typer
│   └── style.css       # Allt utseende
├── docs/               # Planer, SMHI-underlag och skärmdump
├── legacy/             # Första versionen, byggd av lokala modeller
├── CLAUDE.md           # Regler som AI:n arbetar efter
└── TODO.md             # Vad som är klart och vad som är på gång
```

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Varför det här projektet

Det började med en fråga: hur långt kommer man med lokala modeller om man ger dem rätt förutsättningar?

- **Öva på att prompta.** Att få en mindre modell att göra rätt kräver tydliga uppgifter, rätt underlag och hårda gränser. Det är en färdighet, och den går att träna.
- **Köra lokalt.** Med lokala modeller lämnar varken kod eller prompts datorn. Inga kostnader per anrop och inget beroende av någon tjänst.
- **Lära mig var gränserna går.** När klarar modellen sig själv, och när behöver den hjälp? Det lär man sig bara genom att testa.

När grunden satt ville jag bygga vidare: öva på React och TypeScript, och göra en sida som är rolig att öppna.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Så byggdes den

Projektet har två delar, och de är byggda på olika sätt:

| Del | Byggd med |
|---|---|
| Första versionen, i `legacy/` (HTML, CSS och vanilla JavaScript) | Nästan bara lokala modeller via aider |
| React-versionen, i `src/` (det som körs idag) | Till stor del Claude, styrd av mig via prompts och planer |

Resten av det här avsnittet handlar om den första versionen och arbetet med de lokala modellerna.

### Verktygen

Allt körs på min stationära dator med ett RTX 4080. Modellerna körs i **Ollama**, och jag styr dem med **aider**, ett terminalverktyg där modellen läser och ändrar filer utifrån mina prompts och committar varje ändring.

| Modell | Används till | Varför |
|---|---|---|
| `qwen3-coder:30b` | JavaScript och logik: hämtning, cache, datumhantering, formulär | Bäst på kod och logik av det som får plats på kortet |
| `gemma4:12b` | CSS och utseende | Snabbare, och bra på design och styling |

### Hur jag landade i qwen och gemma

Det här är inte mitt första försök, och uppsättningen har vuxit fram genom att testa:

1. **Ett helt projekt på en gång.** Först lät jag `qwen3-coder:30b` bygga ett Spring Boot-API i en automatisk loop, uppgift för uppgift. Det fungerade inte. Modellen skrev bra logik men föll på formen: fel filvägar, trasigt redigeringsformat och påhittad testdata. Uppgifterna var helt enkelt för stora och för många.
2. **Claude Code mot en lokal modell.** Nästa försök var att köra Claude Code i VS Code mot Ollama. Det fungerade, men var alldeles för långsamt för att vara användbart.
3. **aider och små steg.** aider är lättare och snabbare, och när uppgifterna blev små och tydliga började det fungera på riktigt. Det var så den första versionen byggdes.
4. **Två modeller i stället för en.** Med tiden märkte jag att qwen är stark på logik men inte på design, och att `gemma4:12b` passar bättre för utseendet. Nu får varje modell det den är bra på.

I den första versionen användes Claude minimalt: för att komma igång, formulera planer och prompts, ta fram underlaget om SMHI:s API och felsöka när modellen körde fast. Faviconen och en finputsning av väderwidgetens layout gjorde Claude direkt. Mot slutet skrev Claude också om väderwidgeten med geoposition. Resten av koden skrev de lokala modellerna.

### Arbetssättet

1. **Spec och plan.** `legacy/SPEC.md` beskriver kontraktet (id:n och klasser som inte får ändras) och `legacy/PLAN.md` delar upp jobbet i små uppgifter. Större funktioner får en egen plan i `docs/`.
2. **En uppgift i taget.** Varje uppgift säger vilka filer som får ändras, vad som ska göras och hur man ser att det är klart ("Klart när").
3. **Rätt filer, rätt rättigheter.** Bara filerna som ska ändras läggs till med `/add`. Planen, API-underlaget och filer modellen bara behöver se läggs till med `/read-only`.
4. **Kontrollera och backa.** Jag testar varje steg i webbläsaren. Blir det fel kör jag `/undo` och skriver om prompten i stället för att laga i efterhand.

```mermaid
flowchart LR
    A[Uppgift i planen] --> B[Prompt i aider]
    B --> C[Modellen ändrar filer]
    C --> D{Klart när uppfyllt?}
    D -- Ja --> E[Commit, nästa uppgift]
    D -- Nej --> F["/undo och tydligare prompt"]
    F --> B
```

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Hur det har gått

Den första versionen tog över 80 commits, nästan alla gjorda av aider. De flesta stegen gick igenom på första försöket när uppgiften var liten och tydlig. Det som strulade var nästan alltid samma sorts saker:

| Vad som hände | Varför | Lösningen |
|---|---|---|
| Ändringen hamnade aldrig i filen | Modellen svarade som om den gjort ändringen, men aider kunde inte applicera den | Kolla alltid att aider skriver "Applied edit" |
| Tidigare steg försvann | Modellen ersatte det som fanns i stället för att bygga på | "Lägg till, ersätt inget" i varje steg |
| Hela skriptet slutade fungera | `return` utanför en funktion gav ett syntaxfel | Felmeddelandet från konsolen in i prompten |
| Dagsprognosen började på fel dag | Datum räknades i UTC i stället för svensk tid | Skriv fallgropen i underlaget innan steget körs |
| Uppdatera-knappen fällde ihop widgeten | Klicket bubblade vidare till widgeten | Nämn `stopPropagation()` i prompten |
| "kick.com" godtogs inte som adress | Fältet hade `type="url"`, så webbläsaren stoppade formuläret | Byt till `type="text"` och låt koden lägga till `https://` |

Mönstret är tydligt: modellen klarar logiken, men känner inte till fallgroparna i förväg. När jag skriver ner dem i planen går det oftast rätt direkt. Funktionen för egna länkar (åtta steg, L1 till L8) byggdes nästan helt utan omtag, eftersom planen redan tog upp fallgroparna.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Lärdomar

Det här har gjort störst skillnad för att få en lokal modell att lyckas:

- **Ge den riktig data.** Utan ett äkta API-svar gissar modellen, och gissar ofta på en gammal version. SMHI bytte API 2026 och modellen kände bara till det gamla.
- **"Lägg till, ersätt inget."** Annars skriver modellen gärna över det som byggts i tidigare steg.
- **"Ändra ENDAST..."** En uppgift om felhantering kan annars sluta med att hela utseendet görs om.
- **Begränsa filerna.** Det modellen inte har tillgång till kan den inte ändra. Frågar aider om att lägga till en fil som inte står i uppgiften är svaret nej.
- **Klistra in felmeddelandet.** "Det funkar inte" ger dåliga svar. Texten från konsolen ger bra.
- **Lita inte på svaret, kolla filen.** Ibland svarar modellen som om den gjort ändringen, utan att ha gjort den.
- **Skriv ner fallgroparna i förväg.** Tidszoner, klick som bubblar och webbläsarens egen validering är saker modellen inte tänker på själv.
- **Små steg.** Ett steg som går att se i webbläsaren slår ett stort steg varje gång.
- **Rätt modell till rätt jobb.** Logik och styling är olika uppgifter.
- **En plan per funktion.** Blandas planerna ihop kör man lätt fel uppgift.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>
