# Plan: Lägg till egna länkar

Egna länkar sparas i localStorage under nyckeln 'custom_links' som en lista med { name, url }.
links.js ändras aldrig.
Gäller alla steg: behåll allt som redan fungerar. Lägg till, ersätt inget.

## L1: Spara och läsa egna länkar

Filer: custom-links.js (ny), index.html

- Skapa custom-links.js med två funktioner:
  - getCustomLinks(): läser 'custom_links' från localStorage och returnerar en lista, eller [] om inget finns.
  - saveCustomLink(name, url): lägger till { name, url } i listan och sparar.
- Omge localStorage med try/catch.
- Lägg till <script src="custom-links.js"></script> i index.html, före app.js.
  Klart när: i konsolen ger saveCustomLink('Test', 'https://example.com') och sedan getCustomLinks() en lista med Test.

## L2: Visa egna länkar

Filer: app.js

- I renderLinks: efter länkarna från LINKS, lägg till länkarna från getCustomLinks() som vanliga a.tile, på samma sätt som de andra (favicon via Google eftersom de saknar logo).
  Klart när: Test-länken från L1 syns sist i rutnätet.

## L3: Plus-ruta och formulär

Filer: app.js, index.html

- I index.html, före scriptraderna: lägg till
  <dialog id="add-link-dialog"> med ett formulär som har input name="name" (placeholder "Namn"), input name="url" (placeholder "Adress") och två knappar: "Spara" (type="submit") och "Avbryt" (type="button").
- I renderLinks: sist i rutnätet, lägg till en div.tile.tile-add med en .tile-logo som innehåller <i class="fa-solid fa-plus"></i> och en .tile-name med texten "Lägg till".
- Klick på .tile-add öppnar dialogen med showModal(). Avbryt stänger den med close().
  Klart när: plus-rutan syns sist, klick öppnar formuläret och Avbryt stänger det.

## L4: Spara från formuläret

Filer: app.js

- När formuläret skickas: preventDefault, läs namn och adress.
- Är något fält tomt: gör ingenting.
- Börjar adressen inte med http:// eller https://: lägg till https:// först.
- Anropa saveCustomLink(namn, adress) och sedan location.reload().
  Klart när: en ny länk som läggs till via formuläret syns i rutnätet och går att söka på.

## L5: Styling

Filer: style.css

- Lägg till regler för .tile-add och #add-link-dialog. Ändra inga befintliga regler.
- .tile-add .tile-logo: streckad ram 2px dashed var(--glass-border), ingen bakgrund, plus-ikonen i var(--muted), 2rem.
- #add-link-dialog: bakgrund var(--surface), färg var(--text), ram 1px solid var(--glass-border), border-radius var(--radius), padding 20px.
- #add-link-dialog::backdrop: rgba(0, 0, 0, 0.6).
- Inputs och knappar i dialogen ska matcha sökfältets stil.
  Klart när: plus-rutan och formuläret ser ut att höra till sidan.

## L6: Ta bort i lagringen

Filer: custom-links.js

- Lägg till removeCustomLink(index): hämtar listan med getCustomLinks(), tar bort posten på det indexet med splice och sparar listan. Omge med try/catch.
  Klart när: i konsolen tar removeCustomLink(0) bort den första egna länken (syns efter omladdning).

## L7: Kryss på egna länkar

Filer: app.js

- I renderLinks, för egna länkar (från getCustomLinks): ge a.tile även klassen tile-custom och sätt dataset.index till länkens index i listan.
- Lägg till en <button class="tile-remove" title="Ta bort">×</button> i varje egen ruta.
- Klick på .tile-remove: anropa event.preventDefault() och event.stopPropagation() först, så länken inte öppnas. Fråga sedan med confirm('Ta bort ' + namn + '?'). Vid ja: removeCustomLink(index) och location.reload().
- Vanliga länkar från LINKS ska inte få något kryss.
  Klart när: klick på krysset frågar, tar bort länken efter ja och öppnar aldrig länken.

## L8: Styling av krysset

Filer: style.css

- Lägg till regler för .tile-custom och .tile-remove. Ändra inga befintliga regler.
- .tile-custom: position: relative.
- .tile-remove: position: absolute; top: 6px; right: 6px; 20x20px, rund, bakgrund rgba(0, 0, 0, 0.6), färg var(--text), ingen ram, cursor pointer, opacity 0.
- .tile-custom:hover .tile-remove: opacity 1.
- .tile-remove:hover: bakgrund #d9534f.
  Klart när: krysset syns bara när musen är över en egen ruta.
