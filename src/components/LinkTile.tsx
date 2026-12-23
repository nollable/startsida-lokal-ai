import type { DragEvent, Ref } from 'react'
import type { WeatherScene } from '../lib/weatherScene'
import type { Tile } from '../types'
import { TileWeather } from './TileWeather'

type Props = {
  tile: Tile
  onEdit: () => void
  onRemove: () => void
  ref?: Ref<HTMLAnchorElement> // SpeedDial behöver elementet för animeringen
  // Drag and drop, skickas in från SpeedDial
  draggable: boolean
  isDragging: boolean
  onDragStart: () => void
  onDragEnd: () => void
  shortcut?: number // siffran i hörnet, 1-9
  icon?: string // egen uppladdad ikon, går före loggan
  pressed: boolean // nedtryckt med siffertangenten
  scene?: WeatherScene // väder på rutan, bara i knappstilen "Väderstyrd"
}

const FALLBACK_LOGO = 'logo/default.svg'

function faviconUrl(url: string): string {
  try {
    return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=128`
  } catch {
    return FALLBACK_LOGO // ogiltig adress
  }
}

export function LinkTile({
  tile,
  onEdit,
  onRemove,
  ref,
  draggable,
  isDragging,
  onDragStart,
  onDragEnd,
  shortcut,
  icon,
  pressed,
  scene,
}: Props) {
  const custom = icon ?? tile.logo
  const src = custom ?? faviconUrl(tile.url)

  const classes = ['tile', 'tile-custom']
  if (isDragging) classes.push('is-dragging')
  if (pressed) classes.push('is-pressed')

  return (
    <a
      ref={ref}
      className={classes.join(' ')}
      href={tile.url}
      draggable={draggable}
      onDragStart={(e: DragEvent) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', tile.id)
        onDragStart()
      }}
      onDragEnd={onDragEnd}
    >
      <div className="tile-logo" style={{ backgroundColor: tile.bg }}>
        <img
          src={src}
          alt={tile.name}
          draggable={false} // dra hela rutan, inte bara bilden
          onError={e => {
            // Trasig egen ikon: prova sajtens favicon, sedan reservbilden.
            // Byt bara framåt, annars loopar det om reservbilden också saknas.
            const img = e.currentTarget
            const favicon = faviconUrl(tile.url)
            if (custom && img.src !== favicon && !img.src.endsWith(FALLBACK_LOGO)) {
              img.src = favicon
            } else if (!img.src.endsWith(FALLBACK_LOGO)) {
              img.src = FALLBACK_LOGO
            }
          }}
        />
        {scene && <TileWeather scene={scene} />}
        {shortcut !== undefined && (
          <span className="tile-key" aria-hidden="true">
            {shortcut}
          </span>
        )}

        {/* Knapparna ligger i loggrutan så att de följer med när den lyfts */}
        <div className="tile-actions">
          <button
            type="button"
            className="tile-action tile-action-edit"
            title="Ändra"
            aria-label={`Ändra ${tile.name}`}
            onClick={e => {
              e.preventDefault() // öppna inte länken
              e.stopPropagation()
              onEdit()
            }}
          >
            <i className="fa-solid fa-pen"></i>
          </button>
          <button
            type="button"
            className="tile-action tile-action-remove"
            title="Ta bort"
            aria-label={`Ta bort ${tile.name}`}
            onClick={e => {
              e.preventDefault()
              e.stopPropagation()
              onRemove()
            }}
          >
            <i className="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>
      <span className="tile-name">{tile.name}</span>
    </a>
  )
}
