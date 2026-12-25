import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CategoryBar } from './components/CategoryBar'
import { COMMAND_VAULT_URL } from './data/commandVault'
import { DEFAULT_LOCATION } from './data/weather'
import { currentHourStart, findIndexForHour } from './lib/smhi'
import {
  CLEAR_SCENE,
  dayTimeAt,
  nightFromDayTime,
  sceneFromWeather,
  type WeatherScene,
} from './lib/weatherScene'
import { useWeather } from './hooks/useWeather'
import { BackgroundDrop } from './components/BackgroundDrop'
import { ImageBackground } from './components/ImageBackground'
import { WeatherBackground } from './components/WeatherBackground'
import { WeatherLayer } from './components/WeatherLayer'
import { WeatherDebug } from './components/WeatherDebug'
import { Clock } from './components/Clock'
import { ConfirmDialog } from './components/ConfirmDialog'
import { Greeting } from './components/Greeting'
import { NoteWidget } from './components/NoteWidget'
import { RecentlyClosed } from './components/RecentlyClosed'
import { SearchBar } from './components/SearchBar'
import { SpeedDial } from './components/SpeedDial'
import { SettingsMenu } from './components/SettingsMenu'
import { StatsDialog } from './components/StatsDialog'
import { TileDialog } from './components/TileDialog'
import { WeatherWidget } from './components/WeatherWidget'
import { useRecentlyClosed } from './hooks/useRecentlyClosed'
import { useSettings } from './hooks/useSettings'
import { useBackground, useBackgroundUrl } from './hooks/useBackground'
import { IMAGE_THEME } from './data/themes'
import { useTheme } from './hooks/useTheme'
import { useTileIcons } from './hooks/useTileIcons'
import { useTiles } from './hooks/useTiles'
import { useTileShortcuts } from './hooks/useTileShortcuts'
import { logOpen, pruneLog } from './lib/stats'
import type { Category, Tile } from './types'

export default function App() {
  const { t, i18n } = useTranslation()
  const [search, setSearch] = useState('')
  const { tiles, add, update, remove, reorder, toggleFavorite, moveToCategory } =
    useTiles()
  const { icons, setIcon } = useTileIcons()
  const { background, setImage, update: updateBackground, remove: removeBackground } =
    useBackground()
  const { active, setTheme } = useTheme(background !== null)
  const imageTheme = active.id === IMAGE_THEME ? background : null
  const imageUrl = useBackgroundUrl(imageTheme?.version ?? null, removeBackground)
  const { settings, update: updateSettings } = useSettings()
  const recent = useRecentlyClosed(settings.recentlyClosed)
  // null = stängd, 'new' = lägg till, en Tile = ändra den
  const [editing, setEditing] = useState<Tile | 'new' | null>(null)
  // rutan som väntar på bekräftelse innan den tas bort
  const [removing, setRemoving] = useState<Tile | null>(null)
  const [showStats, setShowStats] = useState(false)

  // Rensa gamla dagar ur statistiken när sidan öppnas
  useEffect(pruneLog, [])

  // Vädret hämtas när något som visar väder används
  const weatherTheme = active.id === 'theme-weather'
  const weatherTiles = settings.tileStyle === 'weather'
  // Vädertemat ritar redan allt väder själv
  const weatherLayer = settings.weatherLayer && !weatherTheme
  const weather = useWeather(
    settings.weatherGeo,
    settings.weather || weatherTheme || weatherTiles || weatherLayer
  )
  // Egna värden från felsökningspanelen, används i stället för SMHI tills "Återställ"
  const [override, setOverride] = useState<WeatherScene | null>(null)

  // Förhandsvisning av årstid och högtider från felsökningspanelen
  const [previewDate, setPreviewDate] = useState<number | null>(null)

  const { result, now } = weather
  const place = result?.place ?? DEFAULT_LOCATION
  const baseScene = useMemo(() => {
    const post =
      result?.data[findIndexForHour(result.data, currentHourStart(now))]
    if (post) return sceneFromWeather(post, place.lat, place.lon, now)
    // Inget väder än: klar himmel, men rätt tid på dygnet
    const dayTime = dayTimeAt(place.lat, place.lon, now)
    return { ...CLEAR_SCENE, dayTime, night: nightFromDayTime(dayTime) }
  }, [result, now, place.lat, place.lon])
  const scene = override ?? baseScene
  // Temat Snöfall har egen snö, två lager blir för mycket
  const layerScene = useMemo(
    () => (active.id === 'theme-snow' ? { ...scene, snow: 0 } : scene),
    [scene, active.id]
  )

  // Språket: useTranslation ritar om alla texter när det byts
  useEffect(() => {
    if (i18n.language !== settings.language) void i18n.changeLanguage(settings.language)
  }, [i18n, settings.language])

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

  // Kategoripanelen som är uppfälld, och rutan som dras
  const [openCategory, setOpenCategory] = useState<Category | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const others = tiles.filter(tile => !tile.favorite)
  // Stäng panelen när sista rutan i den försvinner
  if (openCategory && !others.some(tile => tile.category === openCategory)) {
    setOpenCategory(null)
  }

  // I mitten: favoriterna, eller under sökning träffarna bland alla rutor
  const visible = tiles.filter(tile =>
    search === ''
      ? tile.favorite
      : tile.name.toLowerCase().includes(search.toLowerCase())
  )
  const pressedId = useTileShortcuts(
    visible,
    settings.shortcuts,
    settings.tileStyle === 'keys'
  )

  // Enter i sökfältet: en träff öppnas, annars sök på DuckDuckGo
  function handleSubmit() {
    const text = search.trim()
    if (text === '') return

    if (COMMAND_VAULT_URL && text.startsWith('cv ')) {
      window.location.href =
        COMMAND_VAULT_URL + '?q=' + encodeURIComponent(text.slice(3))
      return
    }

    if (visible.length === 1) {
      logOpen(visible[0].id)
      window.location.href = visible[0].url
    } else {
      window.location.href =
        'https://duckduckgo.com/?q=' + encodeURIComponent(text)
    }
  }

  // En ruta visas på ett ställe i taget: sökning stänger panelen och tvärtom
  function changeSearch(text: string) {
    setSearch(text)
    if (text !== '') setOpenCategory(null)
  }

  function openPanel(category: Category | null) {
    setOpenCategory(category)
    if (category) setSearch('')
  }

  const askRemove = (id: string) =>
    setRemoving(tiles.find(tile => tile.id === id) ?? null)

  // En ny bild visas direkt
  async function changeImage(file: File) {
    await setImage(file)
    setTheme(IMAGE_THEME)
  }

  function handleSave(
    name: string,
    url: string,
    category: Category,
    icon: string | undefined
  ) {
    if (editing === 'new') {
      setIcon(add(name, url, category), icon)
    } else if (editing) {
      update(editing.id, name, url, category)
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
        onOpenStats={() => setShowStats(true)}
        background={background}
        backgroundUrl={imageUrl}
        updateBackground={updateBackground}
        onImage={changeImage}
        onRemoveImage={() => {
          setTheme('default')
          removeBackground()
        }}
      />
      <BackgroundDrop onFile={changeImage} />
      {imageTheme && <ImageBackground background={imageTheme} url={imageUrl} />}
      {weatherTheme && <WeatherBackground scene={scene} date={previewDate ?? now} />}
      {weatherLayer && <WeatherLayer scene={layerScene} />}
      {(weatherTheme || weatherTiles || weatherLayer) && (
        <WeatherDebug
          scene={scene}
          override={override}
          setOverride={setOverride}
          base={baseScene}
          lat={place.lat}
          lon={place.lon}
          now={now}
          previewDate={previewDate}
          setPreviewDate={setPreviewDate}
        />
      )}
      {settings.weather && <WeatherWidget weather={weather} />}
      <header id="clock-area">
        {settings.greeting && <Greeting name={settings.name} />}
        <Clock />
      </header>
      <SearchBar
        search={search}
        setSearch={changeSearch}
        onSubmit={handleSubmit}
      />
      <SpeedDial
        tiles={visible}
        canDrag={search === ''}
        searching={search !== ''}
        dragId={dragId}
        onDragStart={setDragId}
        onDragEnd={() => setDragId(null)}
        onToggleFavorite={toggleFavorite}
        onReorder={reorder}
        onEdit={setEditing}
        onRemove={askRemove}
        onAdd={() => setEditing('new')}
        showKeys={settings.shortcuts}
        icons={icons}
        pressedId={pressedId}
        scene={weatherTiles ? scene : undefined}
      />
      <RecentlyClosed items={recent.items} onRestore={recent.restore} />
      <CategoryBar
        tiles={others}
        open={openCategory}
        onOpenChange={openPanel}
        icons={icons}
        onEdit={setEditing}
        onRemove={askRemove}
        onToggleFavorite={toggleFavorite}
        dragId={dragId}
        onDragStart={setDragId}
        onDragEnd={() => setDragId(null)}
        onMove={(id, category) => {
          moveToCategory(id, category)
          setDragId(null) // rutan kan ha försvunnit innan dragend hinner komma
        }}
      />
      {editing && (
        <TileDialog
          tile={editing === 'new' ? undefined : editing}
          icon={editing === 'new' ? undefined : icons[editing.id]}
          scene={weatherTiles ? scene : undefined}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
      {removing && (
        <ConfirmDialog
          message={t('tile.confirmRemove', { name: removing.name })}
          confirmText={t('common.remove')}
          onConfirm={() => {
            remove(removing.id)
            setIcon(removing.id, undefined)
            setRemoving(null)
          }}
          onClose={() => setRemoving(null)}
        />
      )}
      {showStats && (
        <StatsDialog
          tiles={tiles}
          icons={icons}
          onToggleFavorite={toggleFavorite}
          onClose={() => setShowStats(false)}
        />
      )}
      {settings.note && <NoteWidget />}
    </>
  )
}
