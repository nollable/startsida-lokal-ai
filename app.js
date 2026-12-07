function updateClock() {
  const now = new Date()

  // Update clock (HH:MM)
  const clockElement = document.getElementById('clock')
  clockElement.textContent = now.toLocaleTimeString('sv-SE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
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
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search');
  
  // Set focus on search input when page loads
  searchInput.focus();
  
  // Handle form submission
  searchForm.addEventListener('submit', function(event) {
    event.preventDefault(); // Stop default behavior
    
    const searchText = searchInput.value.trim();
    
    if (searchText !== '') {
      // Navigate to DuckDuckGo search
      window.location.href = "https://duckduckgo.com/?q=" + encodeURIComponent(searchText);
    }
  });
}

// Handle keyboard shortcuts
document.addEventListener('keydown', function(event) {
  // Check if the key is "/" and we're not already focused on an input or textarea
  if (event.key === '/' && 
      !(document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
    event.preventDefault();
    document.getElementById('search').focus();
  }
});

function renderLinks(groups) {
  const linksContainer = document.getElementById('links')

  groups.forEach(group => {
    // Create section element
    const section = document.createElement('section')
    section.className = 'group'

    // Create h2 element for group name
    const heading = document.createElement('h2')
    heading.textContent = group.group

    // Create tiles container
    const tilesContainer = document.createElement('div')
    tilesContainer.className = 'tiles'

    // Add each item to the tiles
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
        img.src = item.logo;
      } else {
        img.src = 'logo/default.svg';
      }
      
      // Handle image loading errors
      img.onerror = function() {
        this.src = 'logo/default.svg';
        this.onerror = null;
      };
      
      // Set background color if specified
      if (item.bg) {
        tileLogo.style.backgroundColor = item.bg;
      }
      
      // Append img to tile-logo
      tileLogo.appendChild(img);
      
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

    // Assemble the section
    section.appendChild(heading)
    section.appendChild(tilesContainer)

    // Add section to links container
    linksContainer.appendChild(section)
  })
}

// Call the function with the global LINKS variable
renderLinks(LINKS)

// Update clock immediately and then every second
updateClock()
setInterval(updateClock, 1000);

// Setup search functionality
setupSearch();
