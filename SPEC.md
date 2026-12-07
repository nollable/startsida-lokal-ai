## Kontrakt: id och klasser

- header#clock-area med div#clock och div#date
- form#search-form med input#search
- main#links med en section.group per länkgrupp

## Speed dial

- section.group innehåller h2 och div.tiles
- varje länk: a.tile > div.tile-logo + span.tile-name
- div.tile-logo innehåller alltid en img
- img.src är item.logo om det finns, annars logo/default.svg
- om bilden inte går att ladda (fel sökväg) byts src till logo/default.svg
- item.bg (valfri) sätts som background-color på div.tile-logo
