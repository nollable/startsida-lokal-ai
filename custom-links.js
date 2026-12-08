function getCustomLinks() {
  try {
    const links = localStorage.getItem('custom_links')
    return links ? JSON.parse(links) : []
  } catch (error) {
    console.error('Fel vid läsning av custom_links från localStorage:', error)
    return []
  }
}

function saveCustomLink(name, url) {
  try {
    const links = getCustomLinks()
    links.push({ name, url })
    localStorage.setItem('custom_links', JSON.stringify(links))
  } catch (error) {
    console.error('Fel vid sparning av custom_link till localStorage:', error)
  }
}

function removeCustomLink(index) {
  try {
    const links = getCustomLinks()
    links.splice(index, 1)
    localStorage.setItem('custom_links', JSON.stringify(links))
  } catch (error) {
    console.error('Fel vid borttagning av custom_link från localStorage:', error)
  }
}
