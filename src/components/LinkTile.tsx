import type { DragEvent } from 'react'
import type { Tile } from '../types'

type Props = {
  tile: Tile
  onEdit: () => void
  onRemove: () => void
  // Drag and drop, skickas in från SpeedDial
  draggable: boolean
  isDragging: boolean
  isDragOver: boolean
  onDragStart: () => void
  onDragOver: () => void
  onDrop: () => void
  onDragEnd: () => void
}

const FALLBACK_LOGO = 'logo/default.svg'

function faviconUrl(url: string): string {
  try {
    return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=128`
  } catch {
    return FALLBACK_LOGO // ogiltig adress
  }
}

export function LinkTile(props: Props) {
  const { tile, onEdit, onRemove } = props
  const src = tile.logo ? tile.logo : faviconUrl(tile.url)

  const classes = ['tile', 'tile-custom']
  if (props.isDragging) classes.push('is-dragging')
  if (props.isDragOver) classes.push('is-drag-over')

  return (
    <a
      className={classes.join(' ')}
      href={tile.url}
      draggable={props.draggable}
      onDragStart={(e: DragEvent) => {
        e.dataTransfer.effectAllowed = 'move'
        props.onDragStart()
      }}
      onDragOver={(e: DragEvent) => {
        if (!props.draggable) return
        e.preventDefault() // krävs för att släpp ska tillåtas
        props.onDragOver()
      }}
      onDrop={(e: DragEvent) => {
        e.preventDefault()
        props.onDrop()
      }}
      onDragEnd={props.onDragEnd}
    >
      <div className="tile-logo" style={{ backgroundColor: tile.bg }}>
        <img
          src={src}
          alt={tile.name}
          draggable={false} // dra hela rutan, inte bara bilden
          onError={e => {
            // byt bara en gång, annars loopar det om reservbilden också saknas
            if (!e.currentTarget.src.endsWith(FALLBACK_LOGO)) {
              e.currentTarget.src = FALLBACK_LOGO
            }
          }}
        />
      </div>
      <span className="tile-name">{tile.name}</span>

      <button
        type="button"
        className="tile-edit"
        title="Ändra"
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
        className="tile-remove"
        title="Ta bort"
        onClick={e => {
          e.preventDefault()
          e.stopPropagation()
          if (confirm(`Ta bort ${tile.name}?`)) onRemove()
        }}
      >
        ×
      </button>
    </a>
  )
}
