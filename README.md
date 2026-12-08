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

[Funktioner](#funktioner) · [Så byggdes den](#så-byggdes-den) · [Lärdomar](#lärdomar) · [Kom igång](#kom-igång)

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
- [Lärdomar](#lärdomar)
- [Teknik](#teknik)
- [Kom igång](#kom-igång)
- [Arkitektur](#arkitektur)
- [Projektstruktur](#projektstruktur)

</details>

<p align="center">
  <img src="docs/screenshot.png" alt="Startsidan med klocka, sökfält, länkrutor och väderwidget" width="800">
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
| Väderwidget | Plats, temperatur, väder och vind från SMHI. Klicka för att fälla ut kommande timmar och fem dagars min/max |
| Cache | Väderdatan sparas i `localStorage` i 60 minuter, så SMHI inte anropas vid varje sidladdning |
| Felhantering | Visar "Väder ej tillgängligt" om hämtningen misslyckas |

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

| Modell | Användes till | Varför |
|---|---|---|
| `qwen3-coder:30b` | JavaScript och logik: hämtning, cache, datumhantering, dagsprognos | Bäst på kod och logik av det som får plats på kortet |
| `gemma4:12b` | CSS och utseende | Snabbare, och bra på design och styling |

Claude har använts minimalt: för att komma igång, formulera planer och prompts, ta fram underlaget om SMHI:s API och felsöka när modellen körde fast. Koden har modellerna skrivit.

### Arbetssättet

1. **Spec och plan.** `SPEC.md` beskriver kontraktet (id:n och klasser som inte får ändras) och `PLAN.md` delar upp jobbet i små uppgifter. Väderwidgeten har en egen plan i `docs/PLAN-weather.md`.
2. **En uppgift i taget.** Varje uppgift säger vilka filer som får ändras, vad som ska göras och hur man ser att det är klart ("Klart när").
3. **Underlag som read-only.** Modellen får `docs/smhi.md` och ett riktigt API-svar (`docs/smhi-example.json`) att läsa men inte ändra.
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

## Lärdomar

Det här har gjort störst skillnad för att få en lokal modell att lyckas:

- **Ge den riktig data.** Utan ett äkta API-svar gissar modellen, och gissar ofta på en gammal version. SMHI bytte API 2026 och modellen kände bara till det gamla.
- **"Lägg till, ersätt inget."** Annars skriver modellen gärna över det som byggts i tidigare steg.
- **"Ändra ENDAST..."** En uppgift om felhantering kan annars sluta med att hela utseendet görs om.
- **Begränsa filerna.** Det modellen inte har tillgång till kan den inte ändra.
- **Klistra in felmeddelandet.** "Det funkar inte" ger dåliga svar. Texten från konsolen ger bra.
- **Lita inte på svaret, kolla filen.** Ibland svarar modellen som om den gjort ändringen, utan att ha gjort den.
- **Små steg.** Ett steg som går att se i webbläsaren slår ett stort steg varje gång.
- **Rätt modell till rätt jobb.** Logik och styling är olika uppgifter.

> [!TIP]
> Svåra steg, som att gruppera prognosen per dag i svensk tid, är där en tydlig beskrivning i underlaget gör mest nytta. Skriv ner fallgroparna innan modellen hittar dem.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Teknik

| Del | Vad |
|---|---|
| Sidan | HTML, CSS och vanilla JavaScript, inga ramverk och inget byggsteg |
| Ikoner | Font Awesome 6.4.0 via cdnjs |
| Väder | SMHI Open Data, punktprognos `snow1g` version 1 |
| Favicons | Googles favicon-tjänst för länkar utan egen logga |
| AI | Ollama med `qwen3-coder:30b` och `gemma4:12b`, styrda via aider 0.86.2 |

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Kom igång

Inget att installera. Klona och öppna:

```bash
git clone https://github.com/nollable/startsida.git
```
<!-- TODO: kontrollera användarnamn och reponamn när repot är skapat på GitHub -->

Öppna sedan `index.html` i webbläsaren, eller sätt den som startsida.

**Gör den till din egen:**

- Länkarna ligger i `links.js`. Varje länk har `name`, `url` och valfritt `logo` och `bg`.
- Platsnamnet är `LOCATION_NAME` högst upp i `weather.js`.
- Koordinaterna sitter i URL:en i `fetchWeather()` (`lon/18.07/lat/59.33`).

> [!TIP]
> Koordinaterna hittar du genom att högerklicka på en plats i Google Maps. SMHI:s prognos täcker ungefär Norden och Baltikum.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Arkitektur

```mermaid
flowchart TD
    HTML[index.html] --> CSS[style.css]
    HTML --> W[weather.js]
    HTML --> L[links.js]
    HTML --> A[app.js]
    L -- LINKS --> A
    W -- fetch --> SMHI[(SMHI Open Data)]
    W <--> LS[(localStorage)]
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
    W->>LS: getItem('weather_cache')
    alt Cachen är yngre än 60 minuter
        rect rgba(46, 160, 67, 0.2)
        LS-->>W: sparad prognos
        W->>W: updateWeatherUI(data)
        end
    else Ingen giltig cache
        W->>SMHI: fetchWeather()
        alt Prognos hämtad
            rect rgba(46, 160, 67, 0.2)
            SMHI-->>W: timeSeries
            W->>LS: setItem('weather_cache')
            W->>W: updateWeatherUI(data)
            end
        else Hämtningen misslyckades
            rect rgba(218, 54, 51, 0.2)
            SMHI--)W: fel
            Note over W: catch i fetchWeather()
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

`updateWeatherUI()` bygger widgeten och anropar `getDailyForecast()`, som grupperar prognosen per dag i svensk tid och räknar ut min och max.

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>

## Projektstruktur

```
startsida/
├── index.html          # Sidans struktur
├── style.css           # Allt utseende
├── app.js              # Klocka, sök, kortkommandon och länkrutor
├── links.js            # Mina länkar (ändras aldrig av modellen)
├── weather.js          # Väderwidgeten: hämtning, cache och rendering
├── logo/               # Loggor till länkrutorna
├── SPEC.md             # Kontrakt: id:n och klasser som inte får ändras
├── PLAN.md             # Uppgifterna för startsidan (T01–T08)
├── CLAUDE.md           # Regler som modellerna arbetar efter
└── docs/
    ├── PLAN-weather.md     # Uppgifterna för väderwidgeten (W1–W12)
    ├── smhi.md             # Underlag om SMHI:s API till modellen
    └── smhi-example.json   # Riktigt API-svar som facit
```

<p align="right"><a href="#readme-top">Till toppen ↑</a></p>
