import { useState } from 'react'
import { Clock } from './components/Clock'
import { SearchBar } from './components/SearchBar'
import { SpeedDial } from './components/SpeedDial'
import { ThemePicker } from './components/ThemePicker'
import { TileDialog } from './components/TileDialog'
import { useTiles } from './hooks/useTiles'
import type { Tile } from './types'

export default function App() {
  const [search, setSearch] = useState('')
  const { tiles, add, update, remove, move } = useTiles()
  // null = stängd, 'new' = lägg till, en Tile = ändra den
  const [editing, setEditing] = useState<Tile | 'new' | null>(null)

  const visible = tiles.filter(tile =>
    tile.name.toLowerCase().includes(search.toLowerCase())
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

  function handleSave(name: string, url: string) {
    if (editing === 'new') {
      add(name, url)
    } else if (editing) {
      update(editing.id, name, url)
    }
    setEditing(null)
  }

  return (
    <>
      <header id="clock-area">
        <Clock />
        <ThemePicker />
      </header>
      <SearchBar
        search={search}
        setSearch={setSearch}
        onSubmit={handleSubmit}
      />
      <SpeedDial
        tiles={visible}
        canDrag={search === ''}
        onMove={move}
        onEdit={setEditing}
        onRemove={remove}
        onAdd={() => setEditing('new')}
      />
      {editing && (
        <TileDialog
          tile={editing === 'new' ? undefined : editing}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
