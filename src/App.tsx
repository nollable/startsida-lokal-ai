import { useEffect, useState } from 'react'
import { Clock } from './components/Clock'
import { ConfirmDialog } from './components/ConfirmDialog'
import { Greeting } from './components/Greeting'
import { NoteWidget } from './components/NoteWidget'
import { RecentlyClosed } from './components/RecentlyClosed'
import { SearchBar } from './components/SearchBar'
import { SpeedDial } from './components/SpeedDial'
import { SettingsMenu } from './components/SettingsMenu'
import { TileDialog } from './components/TileDialog'
import { WeatherWidget } from './components/WeatherWidget'
import { useRecentlyClosed } from './hooks/useRecentlyClosed'
import { useSettings } from './hooks/useSettings'
import { useTheme } from './hooks/useTheme'
import { useTileIcons } from './hooks/useTileIcons'
import { useTiles } from './hooks/useTiles'
import { useTileShortcuts } from './hooks/useTileShortcuts'
import type { Tile } from './types'

export default function App() {
  const [search, setSearch] = useState('')
  const { tiles, add, update, remove, reorder } = useTiles()
  const { icons, setIcon } = useTileIcons()
  const { active, setTheme } = useTheme()
  const { settings, update: updateSettings } = useSettings()
  const recent = useRecentlyClosed(settings.recentlyClosed)
  // null = stängd, 'new' = lägg till, en Tile = ändra den
  const [editing, setEditing] = useState<Tile | 'new' | null>(null)
  // rutan som väntar på bekräftelse innan den tas bort
  const [removing, setRemoving] = useState<Tile | null>(null)

  // Ljusskenet styrs med en klass på <body>, se style.css
  useEffect(() => {
    document.body.classList.toggle('glow-enabled', settings.glow)
  }, [settings.glow])

  const visible = tiles.filter(tile =>
    tile.name.toLowerCase().includes(search.toLowerCase())
  )
  useTileShortcuts(visible, settings.shortcuts)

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

  function handleSave(name: string, url: string, icon: string | undefined) {
    if (editing === 'new') {
      setIcon(add(name, url), icon)
    } else if (editing) {
      update(editing.id, name, url)
      setIcon(editing.id, icon)
    }
    setEditing(null)
  }

  return (
    <>
      <SettingsMenu
        activeTheme={active}
        setTheme={setTheme}
        settings={settings}
        updateSettings={updateSettings}
      />
      {settings.weather && <WeatherWidget useGeo={settings.weatherGeo} />}
      <header id="clock-area">
        {settings.greeting && <Greeting name={settings.name} />}
        <Clock />
      </header>
      <SearchBar
        search={search}
        setSearch={setSearch}
        onSubmit={handleSubmit}
      />
      <SpeedDial
        tiles={visible}
        canDrag={search === ''}
        onReorder={reorder}
        onEdit={setEditing}
        onRemove={id => setRemoving(tiles.find(tile => tile.id === id) ?? null)}
        onAdd={() => setEditing('new')}
        showKeys={settings.shortcuts}
        icons={icons}
      />
      <RecentlyClosed items={recent.items} onRestore={recent.restore} />
      {editing && (
        <TileDialog
          tile={editing === 'new' ? undefined : editing}
          icon={editing === 'new' ? undefined : icons[editing.id]}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
      {removing && (
        <ConfirmDialog
          message={`Vill du ta bort ${removing.name}?`}
          confirmText="Ta bort"
          onConfirm={() => {
            remove(removing.id)
            setIcon(removing.id, undefined)
            setRemoving(null)
          }}
          onClose={() => setRemoving(null)}
        />
      )}
      {settings.note && <NoteWidget />}
    </>
  )
}
