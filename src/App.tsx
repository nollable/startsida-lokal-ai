import { useState } from 'react'
import { Clock } from './components/Clock'
import { SearchBar } from './components/SearchBar'
import { SpeedDial } from './components/SpeedDial'
import { LINKS } from './data/links'

export default function App() {
  const [search, setSearch] = useState('')
  const links = LINKS.flatMap(group => group.items)

  const visible = links.filter(link =>
    link.name.toLowerCase().includes(search.toLowerCase())
  )

  // Enter i sökfältet: en träff öppnas, annars sök på DuckDuckGo
  function handleSubmit() {
    const text = search.trim()
    if (text === '') return

    if (visible.length === 1) {
      window.location.href = visible[0].url
    } else {
      window.location.href =
        'https://duckduckgo.com/?q=' + encodeURIComponent(text)
    }
  }

  return (
    <>
      <Clock />
      <SearchBar
        search={search}
        setSearch={setSearch}
        onSubmit={handleSubmit}
      />
      <SpeedDial links={visible} />
    </>
  )
}
