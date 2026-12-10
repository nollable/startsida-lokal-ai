function updateClock() {
  const now = new Date()

  // Update clock (HH:MM)
  const clockElement = document.getElementById('clock')
  clockElement.textContent = now.toLocaleTimeString('sv-SE', {
    hour: '2-digit',
    minute: '2-digit',
  })

  // Update date (weekday, day, month)
  const dateElement = document.getElementById('date')
  dateElement.textContent = now.toLocaleDateString('sv-SE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function setupSearch() {
  const searchForm = document.getElementById('search-form')
  const searchInput = document.getElementById('search')
  const tiles = document.querySelectorAll('a.tile')

  // Set focus on search input when page loads
  setTimeout(() => {
    searchInput.focus()
  }, 10)

  // Handle live filtering
  searchInput.addEventListener('input', function () {
    const searchText = this.value.trim()

    tiles.forEach(tile => {
      const tileName = tile.querySelector('.tile-name').textContent

      if (searchText === '') {
        // Show all tiles when search is empty
        tile.style.display = ''
      } else if (tileName.toLowerCase().includes(searchText.toLowerCase())) {
        // Show matching tiles (case-insensitive)
        tile.style.display = ''
      } else {
        // Hide non-matching tiles
        tile.style.display = 'none'
      }
    })

    const noResults = document.getElementById('no-results')
    const visibleTiles = Array.from(tiles).filter(
      tile => tile.style.display !== 'none'
    )

    if (searchText !== '' && visibleTiles.length === 0) {
      noResults.style.display = 'block'
    } else {
      noResults.style.display = 'none'
    }
  })

  // Handle form submission
  searchForm.addEventListener('submit', function (event) {
    event.preventDefault() // Stop default behavior

    const searchText = searchInput.value.trim()

    // If search text is empty, do nothing
    if (searchText === '') {
      return
    }

    // Count visible tiles
    const visibleTiles = Array.from(tiles).filter(
      tile => tile.style.display !== 'none'
    )

    if (visibleTiles.length === 1) {
      // If exactly one tile is visible, navigate to its href
      window.location.href = visibleTiles[0].href
    } else {
      // Otherwise search on DuckDuckGo
      window.location.href =
        'https://duckduckgo.com/?q=' + encodeURIComponent(searchText)
    }
  })

  // Handle Escape key to clear search and show all tiles
  searchInput.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      this.value = ''
      tiles.forEach(tile => {
        tile.style.display = ''
      })
    }
  })
}

// Handle keyboard shortcuts
document.addEventListener('keydown', function (event) {
  // Check if the key is "/" and we're not already focused on an input or textarea
  if (
    event.key === '/' &&
    !(
      document.activeElement.tagName === 'INPUT' ||
      document.activeElement.tagName === 'TEXTAREA'
    )
  ) {
    event.preventDefault()
    document.getElementById('search').focus()
  }
})

function renderLinks(groups) {
  const linksContainer = document.getElementById('links')

  // Create a single tiles container for all links
  const tilesContainer = document.createElement('div')
  tilesContainer.className = 'tiles'

  // Add all items from all groups to the single grid
  groups.forEach(group => {
    group.items.forEach(item => {
      const link = document.createElement('a')
      link.href = item.url
      link.className = 'tile'

      // Create tile-logo div
      const tileLogo = document.createElement('div')
      tileLogo.className = 'tile-logo'

      // Create img element
      const img = document.createElement('img')
      img.alt = item.name

      // Set image source
      if (item.logo) {
        img.src = item.logo
      } else {
        // Ingen lokal logga: hämta sajtens egen favicon
        img.src = `https://www.google.com/s2/favicons?domain=${new URL(item.url).hostname}&sz=128`
      }

      // Handle image loading errors
      img.onerror = function () {
        this.src = 'logo/default.svg'
        this.onerror = null
      }

      // Set background color if specified
      if (item.bg) {
        tileLogo.style.backgroundColor = item.bg
      }

      // Append img to tile-logo
      tileLogo.appendChild(img)

      // Create tile-name span
      const tileName = document.createElement('span')
      tileName.className = 'tile-name'
      tileName.textContent = item.name

      // Assemble the tile
      link.appendChild(tileLogo)
      link.appendChild(tileName)

      // Add tile to tiles container
      tilesContainer.appendChild(link)
    })
  })

  // Add custom links after regular links
  const customLinks = getCustomLinks()
  customLinks.forEach((item, index) => {
    const link = document.createElement('a')
    link.href = item.url
    link.className = 'tile tile-custom'
    link.dataset.index = index

    // Create tile-logo div
    const tileLogo = document.createElement('div')
    tileLogo.className = 'tile-logo'

    // Create img element
    const img = document.createElement('img')
    img.alt = item.name

    // For custom links without logo, use Google favicon
    img.src = `https://www.google.com/s2/favicons?domain=${new URL(item.url).hostname}&sz=128`

    // Handle image loading errors
    img.onerror = function () {
      this.src = 'logo/default.svg'
      this.onerror = null
    }

    // Append img to tile-logo
    tileLogo.appendChild(img)

    // Create tile-name span
    const tileName = document.createElement('span')
    tileName.className = 'tile-name'
    tileName.textContent = item.name

    // Create remove button
    const removeButton = document.createElement('button')
    removeButton.className = 'tile-remove'
    removeButton.title = 'Ta bort'
    removeButton.textContent = '×'

    // Assemble the tile
    link.appendChild(tileLogo)
    link.appendChild(tileName)
    link.appendChild(removeButton)

    // Add tile to tiles container
    tilesContainer.appendChild(link)
  })

  // Add plus tile at the end
  const addTile = document.createElement('div')
  addTile.className = 'tile tile-add'
  
  const addTileLogo = document.createElement('div')
  addTileLogo.className = 'tile-logo'
  addTileLogo.innerHTML = '<i class="fa-solid fa-plus"></i>'
  
  const addTileName = document.createElement('span')
  addTileName.className = 'tile-name'
  addTileName.textContent = 'Lägg till'
  
  addTile.appendChild(addTileLogo)
  addTile.appendChild(addTileName)
  
  tilesContainer.appendChild(addTile)

  // Add tiles container directly to links container
  linksContainer.appendChild(tilesContainer)
}

// Toggle weather details visibility
document.getElementById('weather').addEventListener('click', function () {
  this.classList.toggle('is-expanded')
})

// Call the function with the global LINKS variable
renderLinks(LINKS)

// Add event listener for the plus tile
document.addEventListener('click', function(event) {
  if (event.target.closest('.tile-add')) {
    const dialog = document.getElementById('add-link-dialog')
    dialog.showModal()
  }
})

// Add event listener for cancel button
document.getElementById('cancel-button').addEventListener('click', function() {
  const dialog = document.getElementById('add-link-dialog')
  dialog.close()
})

// Add event listener for form submission
document.querySelector('#add-link-dialog form').addEventListener('submit', function(event) {
  event.preventDefault()
  
  const nameInput = this.elements.name
  const urlInput = this.elements.url
  
  // Check if fields are empty
  if (!nameInput.value.trim() || !urlInput.value.trim()) {
    return
  }
  
  let url = urlInput.value.trim()
  
  // Add https:// prefix if missing
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url
  }
  
  // Save the link and reload
  saveCustomLink(nameInput.value.trim(), url)
  location.reload()
})

// Add event listener for remove buttons
document.addEventListener('click', function(event) {
  if (event.target.closest('.tile-remove')) {
    event.preventDefault()
    event.stopPropagation()
    
    const tile = event.target.closest('.tile')
    const index = tile.dataset.index
    const name = tile.querySelector('.tile-name').textContent
    
    if (confirm('Ta bort ' + name + '?')) {
      removeCustomLink(index)
      location.reload()
    }
  }
})

// Update clock immediately and then every second
updateClock()
setInterval(updateClock, 1000)

// Setup search functionality
setupSearch()


// Teman: id = CSS-klass, bg/accent används bara till färgplupparna i menyn
const THEMES = [
  { id: 'default', name: 'Standard', bg: '#111418', accent: '#6cb6ff' },
  { id: 'theme-graphite', name: 'Grafit', bg: '#000000', accent: '#d4d4d4' },
  { id: 'theme-ocean', name: 'Ocean', bg: '#0a192f', accent: '#22d3ee' },
  { id: 'theme-forest', name: 'Skog', bg: '#061a14', accent: '#4ade80' },
  { id: 'theme-sunset', name: 'Solnedgång', bg: '#1a0f0f', accent: '#fb923c' },
  { id: 'theme-aurora', name: 'Norrsken', bg: '#050b14', accent: '#5eead4' },
  { id: 'theme-synthwave', name: 'Synthwave', bg: '#12061f', accent: '#f472b6' },
  { id: 'theme-matrix', name: 'Matrix', bg: '#000000', accent: '#22c55e' },
  { id: 'theme-coffee', name: 'Kaffe', bg: '#17110d', accent: '#d4a373' },
]

function setupTheme() {
  const body = document.body
  const button = document.getElementById('theme-button')
  const menu = document.getElementById('theme-menu')
  const nameLabel = document.getElementById('theme-name')
  let current = localStorage.getItem('selected-theme') || 'default'
  if (!THEMES.some((t) => t.id === current)) current = 'default'

  function apply(id) {
    body.classList.remove(...[...body.classList].filter((c) => c.startsWith('theme-')))
    if (id !== 'default') body.classList.add(id)
  }

  function setOpen(open) {
    menu.classList.toggle('is-open', open)
    button.setAttribute('aria-expanded', String(open))
    if (!open) apply(current) // avbryt eventuell förhandsvisning
  }

  function select(id) {
    current = id
    localStorage.setItem('selected-theme', id)
    nameLabel.textContent = THEMES.find((t) => t.id === id).name
    menu.querySelectorAll('.theme-option').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.theme === id)
    })
    apply(id)
  }

  // Bygg menyn
  THEMES.forEach((theme) => {
    const option = document.createElement('button')
    option.type = 'button'
    option.className = 'theme-option'
    option.dataset.theme = theme.id
    option.setAttribute('role', 'menuitem')

    const swatch = document.createElement('span')
    swatch.className = 'theme-swatch'
    swatch.style.background = `radial-gradient(circle at 30% 30%, ${theme.accent} 0%, ${theme.bg} 75%)`

    const label = document.createElement('span')
    label.textContent = theme.name

    option.append(swatch, label)
    // Förhandsvisa temat när man håller musen över
    option.addEventListener('mouseenter', () => apply(theme.id))
    option.addEventListener('mouseleave', () => apply(current))
    option.addEventListener('click', () => {
      select(theme.id)
      setOpen(false)
    })
    menu.appendChild(option)
  })

  button.addEventListener('click', (event) => {
    event.stopPropagation()
    setOpen(!menu.classList.contains('is-open'))
  })

  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target)) setOpen(false)
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setOpen(false)
      button.focus()
    }
  })

  select(current)
}

// Setup theme functionality
setupTheme()
