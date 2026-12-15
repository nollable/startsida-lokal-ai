PLAN
T01 Fyll i renderLinks() i app.js
Klart när: alla grupper i links.js syns med rubrik och länklista. Länkarna öppnas i samma flik.

T02 Fyll i updateClock() i app.js
Klart när: #clock visar t.ex. 21:15 och #date visar t.ex. "måndag 7 december". Tiden ändras utan omladdning.

T03 Fyll i setupSearch() i app.js
Klart när: sökfältet har fokus när sidan laddas. Enter med "test" öppnar https://duckduckgo.com/?q=test. Tomt fält gör ingenting.

T04 Skriv style.css under TODO(loop)
Klart när: mörkt tema med variablerna i :root, grupperna som kort i grid, en kolumn under 600 px, hover-effekt på länkar. Ändra bara style.css.

T05 Lägg till kortkommando i app.js
Klart när: "/" flyttar fokus till sökfältet, utom när man redan skriver i ett fält.

T06 Skriv om renderLinks() i app.js till speed dial
Ändra bara app.js. Varje grupp: section.group med h2 och div.tiles.
  Varje länk: <a class="tile" href="url"><div class="tile-logo"></div><span class="tile-name">namn</span></a>.
  Lägg alltid en <img alt="namn"> i .tile-logo.
  img.src = item.logo om det finns, annars "logo/default.svg".
  Sätt img.onerror så att src byts till "logo/default.svg" och onerror sätts till null efteråt (så det inte loopar om default.svg saknas).
  Om item.bg finns: sätt style.backgroundColor på .tile-logo.
  Använd textContent för namnet, inte innerHTML. Använd inte item.icon.
  Klart när: alla länkar syns som a.tile i rätt grupp, länkar utan logo visar logo/default.svg, en felstavad logo-sökväg visar också default.svg, och inga ul/li finns kvar.

T07 Speed dial-stil i style.css
Ändra bara style.css. Ta bort kortstilen på .group (ingen bakgrund, ingen padding).
  #links: flex-kolumn, max-width 1100px, centrerad.
  .group h2: 0.9rem, var(--muted), versaler, letter-spacing 1px.
  .tiles: grid, grid-template-columns repeat(auto-fill, minmax(160px, 1fr)), gap 24px.
  .tile: flex-kolumn, centrerad, ingen understrykning, färg var(--text).
  .tile-logo: aspect-ratio 16/9, width 100%, border-radius 8px, var(--surface) som bakgrund, flex centrerat, overflow hidden.
  .tile-logo img: max-width 60%, max-height 60%, object-fit contain.
  .tile-name: 0.85rem, margin-top 8px, en rad med ellipsis.
  Hover: .tile-logo translateY(-3px) och outline 2px var(--accent).
  Under 600px: minmax(120px, 1fr).
  Klart när: sidan ser ut som en rutnät av logorutor med namn under.

T08 Bakgrund i style.css
Ändra bara style.css. body: min-height 100vh, background radial-gradient(ellipse at top, #1f2530 0%, var(--bg) 70%) med background-attachment fixed.
Klart när: bakgrunden är en mjuk gradient som inte rullar med sidan.
