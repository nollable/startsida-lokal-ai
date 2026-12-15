import { useState } from 'react'
import type { Tile } from '../types'
import { AddTile } from './AddTile'
import { LinkTile } from './LinkTile'

type Props = {
  tiles: Tile[]
  canDrag: boolean // av medan man söker, annars blir ordningen förvirrande
  onMove: (fromId: string, toId: string) => void
  onEdit: (tile: Tile) => void
  onRemove: (id: string) => void
  onAdd: () => void
}

export function SpeedDial({ tiles, canDrag, onMove, onEdit, onRemove, onAdd }: Props) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  function endDrag() {
    setDragId(null)
    setOverId(null)
  }

  return (
    <main id="links">
      {tiles.length === 0 && <div id="no-results">Inga resultat hittades</div>}
      <div className="tiles">
        {tiles.map(tile => (
          <LinkTile
            key={tile.id}
            tile={tile}
            onEdit={() => onEdit(tile)}
            onRemove={() => onRemove(tile.id)}
            draggable={canDrag}
            isDragging={dragId === tile.id}
            isDragOver={overId === tile.id && dragId !== tile.id}
            onDragStart={() => setDragId(tile.id)}
            onDragOver={() => setOverId(tile.id)}
            onDrop={() => {
              if (dragId) onMove(dragId, tile.id)
              endDrag()
            }}
            onDragEnd={endDrag}
          />
        ))}
        <AddTile onClick={onAdd} />
      </div>
    </main>
  )
}
