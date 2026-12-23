import type { DragEvent, Ref } from 'react'
import { faviconUrl, handleIconError } from '../lib/favicon'
import { logOpen } from '../lib/stats'
import type { WeatherScene } from '../lib/weatherScene'
import type { Tile } from '../types'
import { TileWeather } from './TileWeather'

type Props = {
  tile: Tile
  onEdit: () => void
  onRemove: () => void
  onToggleFavorite: () => void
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

export function LinkTile({
  tile,
  onEdit,
  onRemove,
  onToggleFavorite,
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
      // Klick (även Ctrl+klick och Enter) och mittenklick räknas som öppning.
      // Knapparna i rutan stoppar vanliga klick, men mittenklick på dem öppnar länken.
      onClick={() => logOpen(tile.id)}
      onAuxClick={e => {
        if (e.button === 1) logOpen(tile.id)
      }}
    >
      <div className="tile-logo" style={{ backgroundColor: tile.bg }}>
        <img
          src={src}
          alt={tile.name}
          draggable={false} // dra hela rutan, inte bara bilden
          onError={e => handleIconError(e.currentTarget, custom, tile.url)}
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
            className="tile-action tile-action-star"
            title={tile.favorite ? 'Ta bort från favoriter' : 'Gör till favorit'}
            aria-label={`Favorit: ${tile.name}`}
            aria-pressed={tile.favorite}
            onClick={e => {
              e.preventDefault()
              e.stopPropagation()
              onToggleFavorite()
            }}
          >
            <i className={tile.favorite ? 'fa-solid fa-star' : 'fa-regular fa-star'}></i>
          </button>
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
