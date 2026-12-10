<a id="readme-top"></a>

<div align="center">

# Startsida

**En personlig startsida med speed dial och SMHI-väder, byggd av lokala AI-modeller som körs på min egen dator**

![HTML](https://img.shields.io/badge/HTML-5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)
![aider](https://img.shields.io/badge/aider-0.86.2-14B014)
![Ollama](https://img.shields.io/badge/Ollama-lokalt-000000?logo=ollama&logoColor=white)
![SMHI](https://img.shields.io/badge/SMHI-Open%20Data-0069B4)

[Funktioner](#funktioner) · [Så byggdes den](#så-byggdes-den) · [Hur det har gått](#hur-det-har-gått) · [Lärdomar](#lärdomar) · [Kom igång](#kom-igång)

</div>

Det här är startsidan jag har i webbläsaren varje dag: en klocka, ett sökfält, mina länkar som rutor och en liten väderwidget i hörnet. Men sidan i sig är inte den stora grejen. Den stora grejen är **hur** den är byggd.

Nästan all kod är skriven av lokala AI-modeller som körs på mitt eget grafikkort, styrda av mig via prompts. Projektet är min övningsbana för prompt engineering och för att jobba med AI utan att vara beroende av molnet.

> [!NOTE]
> Projektet pågår löpande. Jag fortsätter bygga nya saker här för att öva, så räkna med att sidan växer och ändras.

<details>
<summary><b>Innehåll</b></summary>

- [Varför det här projektet](#varför-det-här-projektet)
- [Funktioner](#funktioner)
- [Så byggdes den](#så-byggdes-den)
- [Hur det har gått](#hur-det-har-gått)
- [Lärdomar](#lärdomar)
- [Teknik](#teknik)
- [Kom igång](#kom-igång)
- [Arkitektur](#arkitektur)
- [Projektstruktur](#projektstruktur)

</details>

<p align="center">
  <img src="docs/screenshot.png" alt="Startsidan med klocka, sökfält, länkrutor, en egen länk med kryss för att ta bort, plus-rutan och väderwidgeten" width="800">
</p>

## Varför det här projektet

Jag ville svara på en fråga: hur långt kommer man med lokala modeller om man ger dem rätt förutsättningar?

- **Öva på att prompta.** Att få en mindre modell att göra rätt kräver tydliga uppgifter, rätt underlag och hårda gränser. Det är en färdighet, och den går att träna.
- **Köra lokalt.** Ingen kod, inga prompts och ingen data lämnar datorn. Inga kostnader per anrop och inget beroende av någon tjänst.
- **Lära mig var gränserna går.** När klarar modellen sig själv, och när behöver den hjälp? Det lär man sig bara genom att testa.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Funktioner

| Funktion | Vad den gör |
|---|---|
| Klocka och datum | Visar tiden (HH:MM) och datum på svenska, uppdateras varje sekund |
| Sök | Filtrerar länkrutorna medan du skriver. Enter öppnar länken om bara en ruta matchar, annars söker den på DuckDuckGo. Escape rensar |
| Kortkommando | `/` hoppar till sökfältet |
| Speed dial | Länkarna i `links.js` visas som rutor med logga. Saknas loggan hämtas sajtens favicon, och går ingen bild att ladda visas `logo/default.svg` |
| Egna länkar | Plus-rutan öppnar ett formulär för namn och adress. `https://` läggs till automatiskt. Egna länkar har ett kryss för att ta bort dem |
| Väderwidget | Plats, temperatur, väder, vind och "känns som" från SMHI. Klicka, eller tryck Enter/Mellanslag, för att fälla ut kommande timmar och fem dagars min/max |
| Plats | Tar positionen från webbläsaren om du tillåter det och hämtar ortnamnet från BigDataCloud. Annars används standardplatsen i `weather-config.js` |
| Uppdatera väder | "Uppdaterad 08:40" längst ned i den utfällda delen hämtar ny prognos. Widgeten uppdaterar sig också själv var 30:e minut, när fliken blir synlig igen och när datorn kommer online. Är datan äldre än två timmar blir texten gul |
| Tider som följer klockan | Från minut 40 räknas nästa hel timme som "Nu", och timlistan flyttar sig med klockan utan ny hämtning |
| Cache | Väderdatan sparas per plats i `localStorage` i 30 minuter, så SMHI inte anropas vid varje sidladdning |
| Felhantering | En misslyckad hämtning behåller det som redan visas. "Väder ej tillgängligt" visas bara om ingen data finns alls |
| Ny flik | `manifest.json` gör att sidan kan laddas som webbläsartillägg och ersätta ny flik |

<details>
<summary><b>Väderwidgeten utfälld</b></summary>

<p align="center">
  <img src="docs/screenshot-expanded.png" alt="Startsidan med utfälld väderwidget och hover på en länkruta" width="800">
</p>

</details>

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Så byggdes den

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
3. **aider och små steg.** aider är lättare och snabbare, och när uppgifterna blev små och tydliga började det fungera på riktigt. Det är där det här projektet byggs.
4. **Två modeller i stället för en.** Med tiden märkte jag att qwen är stark på logik men inte på design, och att `gemma4:12b` passar bättre för utseendet. Nu får varje modell det den är bra på.

Claude har använts minimalt: för att komma igång, formulera planer och prompts, ta fram underlaget om SMHI:s API och felsöka när modellen körde fast. Faviconen och en finputsning av väderwidgetens layout gjorde Claude direkt. Resten av koden har de lokala modellerna skrivit.

### Arbetssättet

1. **Spec och plan.** `SPEC.md` beskriver kontraktet (id:n och klasser som inte får ändras) och `PLAN.md` delar upp jobbet i små uppgifter. Större funktioner får en egen plan i `docs/`.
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

Över 80 commits, nästan alla gjorda av aider. De flesta stegen gick igenom på första försöket när uppgiften var liten och tydlig. Det som strulade var nästan alltid samma sorts saker:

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

## Teknik

| Del | Vad |
|---|---|
| Sidan | HTML, CSS och vanilla JavaScript, inga ramverk och inget byggsteg |
| Ikoner | Font Awesome 6.4.0 via cdnjs |
| Väder | SMHI Open Data, punktprognos `snow1g` version 1 |
| Favicons | Googles favicon-tjänst för länkar utan egen logga |
| Lagring | `localStorage` för vädercache och egna länkar |
| AI | Ollama med `qwen3-coder:30b` och `gemma4:12b`, styrda via aider 0.86.2 |

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Kom igång

Inget att installera. Klona och öppna:

```bash
git clone https://github.com/nollable/startsida-lokal-ai.git
```

Öppna sedan `index.html` i webbläsaren, eller sätt den som startsida.

**Som ny flik i Chrome eller Edge:** gå till `chrome://extensions`, slå på utvecklarläget, välj "Läs in okomprimerat tillägg" och peka på mappen. Efter ändringar i koden klickar du på uppdatera-pilen på tillägget.

**Gör den till din egen:**

- Fasta länkar ligger i `links.js`. Varje länk har `name`, `url` och valfritt `logo` och `bg`.
- Egna länkar lägger du till direkt på sidan med plus-rutan.
- Privata adresser (till exempel en IP i ditt hemnätverk) lägger du i `links.private.js`, som git ignorerar. Där skriver du över adressen för en länk i `links.js` efter namn, så den aldrig hamnar på GitHub.
- Vädret följer webbläsarens position om du tillåter platsåtkomst. Nekar du, eller om positionen ligger utanför SMHI:s prognos, används standardplatsen i `weather-config.js` (`useGeolocation: false` stänger av positionen helt).
- En egen standardplats lägger du i `weather-config.private.js`, som git ignorerar. Där skriver du över värdena i `weather-config.js`, till exempel:

```js
WEATHER_CONFIG.name = 'Solna'
WEATHER_CONFIG.lat = 59.36
WEATHER_CONFIG.lon = 18.00
```

> [!TIP]
> Koordinaterna hittar du genom att högerklicka på en plats i Google Maps. SMHI:s prognos täcker ungefär Norden och Baltikum.

> [!NOTE]
> Egna länkar och vädercachen ligger i webbläsarens `localStorage`. De följer alltså inte med till en annan webbläsare, och tillägget och en vanlig flik med `index.html` har var sin lagring.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Arkitektur

```mermaid
flowchart TD
    HTML[index.html] --> CSS[style.css]
    HTML --> W[weather.js]
    HTML --> L[links.js]
    HTML --> C[custom-links.js]
    HTML --> A[app.js]
    L -- LINKS --> A
    C -- egna länkar --> A
    W -- fetch --> SMHI[(SMHI Open Data)]
    W <--> LS[(localStorage)]
    C <--> LS
```

### Så laddas vädret

```mermaid
sequenceDiagram
    autonumber
    participant Sida as index.html
    participant W as weather.js
    participant LS as localStorage
    participant SMHI as SMHI API

    Sida->>W: initWeather()
    Note over W: resolveLocation(): webbläsarens position eller WEATHER_CONFIG
    W->>LS: getItem('weather_cache_<lat>_<lon>')
    alt Cachen är yngre än 30 minuter
        rect rgba(46, 160, 67, 0.2)
        LS-->>W: sparad prognos
        W->>W: renderWeather(data)
        end
    else Ingen giltig cache
        W->>SMHI: fetchSmhi(plats)
        alt Prognos hämtad
            rect rgba(46, 160, 67, 0.2)
            SMHI-->>W: timeSeries
            W->>LS: setItem('weather_cache_<lat>_<lon>')
            W->>W: renderWeather(data)
            end
        else Hämtningen misslyckades
            rect rgba(218, 54, 51, 0.2)
            SMHI--)W: fel
            Note over W: äldre cache eller standardplatsen, annars
            W->>Sida: "Väder ej tillgängligt"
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

`buildWeatherWidget()` bygger widgeten en gång. `renderWeather()` byter sedan bara texter och ikoner, och anropar `getDailyForecast()`, som grupperar prognosen per dag i svensk tid och räknar ut min och max.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Projektstruktur

```
startsida-lokal-ai/
├── index.html          # Sidans struktur och formuläret för egna länkar
├── style.css           # Allt utseende
├── app.js              # Klocka, sök, kortkommandon, länkrutor och formuläret
├── links.js            # Mina fasta länkar (ändras aldrig av modellen)
├── custom-links.js     # Läser, sparar och tar bort egna länkar i localStorage
├── weather.js          # Väderwidgeten: plats, hämtning, cache och rendering
├── weather-config.js   # Standardplats för vädret (skrivs över av weather-config.private.js)
├── favicon.svg         # Sidans ikon
├── manifest.json       # Gör sidan till ett tillägg som ersätter ny flik
├── logo/               # Loggor till länkrutorna och tilläggets ikoner
├── SPEC.md             # Kontrakt: id:n och klasser som inte får ändras
├── PLAN.md             # Uppgifterna för startsidan (T01–T08)
├── CLAUDE.md           # Regler som modellerna arbetar efter
└── docs/
    ├── PLAN-weather.md     # Uppgifterna för väderwidgeten (W1–W12)
    ├── PLAN-addlink.md     # Uppgifterna för egna länkar (L1–L8)
    ├── smhi.md             # Underlag om SMHI:s API till modellen
    └── smhi-example.json   # Riktigt API-svar som facit
```

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>
