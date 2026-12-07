// TODO(loop) T01
function renderLinks(groups) {
  // En <section class="group"> per grupp i #links, med <h2> och <ul> av <a>.
}

// TODO(loop) T02
function updateClock() {
  // HH:MM i #clock, veckodag + datum i #date (sv-SE).
}

// TODO(loop) T03
function setupSearch() {
  // Enter i #search öppnar DuckDuckGo med frågan. Tom fråga gör ingenting.
}

renderLinks(LINKS)
updateClock()
setInterval(updateClock, 1000)
setupSearch()
