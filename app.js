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

// Setup theme functionality
setupTheme()

function setupTheme() {
  const themeSelect = document.getElementById('theme-select')
  const body = document.body
  const savedTheme = localStorage.getItem('selected-theme') || 'default'

  // Applicera sparad tema
  themeSelect.value = savedTheme
  if (savedTheme !== 'default') {
    body.classList.add(savedTheme)
  }

  // Lyssna på ändringar
  themeSelect.addEventListener('change', (event) => {
    const selectedTheme = event.target.value
    localStorage.setItem('selected-theme', selectedTheme)

    // Ta bort alla temaklasser
    body.classList.remove('theme-ocean', 'theme-forest', 'theme-sunset')

    // Lägg till den nya klassen om den inte är default
    if (selectedTheme !== 'default') {
      body.classList.add(selectedTheme)
    }
  })
}
