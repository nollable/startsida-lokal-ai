import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_LOCATION } from './data/weather'
import { currentHourStart, findIndexForHour } from './lib/smhi'
import { CLEAR_SCENE, dayTimeAt, nightFromDayTime, sceneFromWeather, type WeatherScene } from './lib/weatherScene'
import { useWeather } from './hooks/useWeather'
import { WeatherBackground } from './components/WeatherBackground'
import { WeatherDebug } from './components/WeatherDebug'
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

  // Vädret hämtas när widgeten, vädertemat ELLER väderstyrda rutor används
  const weatherTheme = active.id === 'theme-weather'
  const weatherTiles = settings.tileStyle === 'weather'
  const weather = useWeather(settings.weatherGeo, settings.weather || weatherTheme || weatherTiles)
  // Egna värden från felsökningspanelen, används i stället för SMHI tills "Återställ"
  const [override, setOverride] = useState<WeatherScene | null>(null)

  const { result, now } = weather
  const place = result?.place ?? DEFAULT_LOCATION
  const baseScene = useMemo(() => {
    const post = result?.data[findIndexForHour(result.data, currentHourStart(now))]
    if (post) return sceneFromWeather(post, place.lat, place.lon, now)
    // Inget väder än: klar himmel, men rätt tid på dygnet
    const dayTime = dayTimeAt(place.lat, place.lon, now)
    return { ...CLEAR_SCENE, dayTime, night: nightFromDayTime(dayTime) }
  }, [result, now, place.lat, place.lon])
  const scene = override ?? baseScene

  // Ljusskenet styrs med en klass på <body>, se style.css
  useEffect(() => {
    document.body.classList.toggle('glow-enabled', settings.glow)
  }, [settings.glow])

  // Knappstilen är också en klass på <body>, bredvid temat
  useEffect(() => {
    if (settings.tileStyle === 'standard') return
    const name = `tiles-${settings.tileStyle}`
    document.body.classList.add(name)
    return () => document.body.classList.remove(name)
  }, [settings.tileStyle])

  const visible = tiles.filter(tile =>
    tile.name.toLowerCase().includes(search.toLowerCase())
  )
  const pressedId = useTileShortcuts(visible, settings.shortcuts, settings.tileStyle === 'keys')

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
      {weatherTheme && <WeatherBackground scene={scene} />}
      {(weatherTheme || weatherTiles) && (
        <WeatherDebug
          scene={scene}
          override={override}
          setOverride={setOverride}
          base={baseScene}
          lat={place.lat}
          lon={place.lon}
          now={now}
        />
      )}
      {settings.weather && <WeatherWidget weather={weather} />}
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
        pressedId={pressedId}
        scene={weatherTiles ? scene : undefined}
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
