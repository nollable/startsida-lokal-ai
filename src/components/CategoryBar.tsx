import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CATEGORIES } from '../data/categories'
import type { Category, Tile } from '../types'
import { LinkTile } from './LinkTile'

type Props = {
  tiles: Tile[] // bara de som inte är favoriter
  open: Category | null
  onOpenChange: (category: Category | null) => void
  icons: Record<string, string>
  onEdit: (tile: Tile) => void
  onRemove: (id: string) => void
  onToggleFavorite: (id: string) => void
  dragId: string | null // rutan som dras just nu, härifrån eller från mitten
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onMove: (id: string, category: Category) => void
}

// Raden med kategorier längst ner i mitten, med en panel som fälls upp
export function CategoryBar({
  tiles,
  open,
  onOpenChange,
  icons,
  onEdit,
  onRemove,
  onToggleFavorite,
  dragId,
  onDragStart,
  onDragEnd,
  onMove,
}: Props) {
  const barRef = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState<Category | null>(null) // knappen man håller över
  const [dragging, setDragging] = useState(false)

  // Tomma kategorier visas först i nästa bildruta: ändras sidan mitt i
  // dragstart kan webbläsaren avbryta draget
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setDragging(dragId !== null)
      if (dragId === null) setOver(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [dragId])

  // Berätta för CSS hur hög raden är, så att inget annat hamnar bakom den
  useLayoutEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const root = document.documentElement.style
    const observer = new ResizeObserver(() =>
      root.setProperty('--category-bar-height', `${bar.offsetHeight}px`)
    )
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  // Escape och klick utanför stänger panelen (dialogerna räknas inte som utanför)
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (document.querySelector('dialog[open], .settings-panel.is-open')) return
      const inPanel = document.activeElement?.closest('.category-panel')
      if (inPanel) barRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus()
      onOpenChange(null)
    }
    function onPointer(e: PointerEvent) {
      const target = e.target as Element
      if (!target.closest('.category-panel, .category-bar, dialog')) onOpenChange(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open, onOpenChange])

  const inCategory = (id: Category) => tiles.filter(tile => tile.category === id)
  const shown = CATEGORIES.filter(c => dragging || inCategory(c.id).length > 0)
  // Senast öppnade kategorin ligger kvar, så att panelen har innehåll medan den fälls ihop
  const [last, setLast] = useState(open)
  if (open && open !== last) setLast(open)
  const current = CATEGORIES.find(c => c.id === (open ?? last))

  return (
    <nav className="categories" aria-label="Kategorier">
      <div className={open ? 'category-drawer is-open' : 'category-drawer'} inert={!open}>
        <div className="category-clip">
          {current && (
            <section className="category-panel" id="category-panel" aria-label={current.name}>
              <div className="category-content" key={current.id}>
                <h2>{current.name}</h2>
                <div className="category-tiles">
                  {inCategory(current.id).map(tile => (
                    <LinkTile
                      key={tile.id}
                      tile={tile}
                      icon={icons[tile.id]}
                      pressed={false}
                      onEdit={() => onEdit(tile)}
                      onRemove={() => onRemove(tile.id)}
                      onToggleFavorite={() => onToggleFavorite(tile.id)}
                      draggable
                      isDragging={dragId === tile.id}
                      onDragStart={() => onDragStart(tile.id)}
                      onDragEnd={onDragEnd}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="category-bar" ref={barRef}>
        {shown.map(category => {
          const classes = ['category-button']
          if (over === category.id) classes.push('is-over')
          return (
            <button
              key={category.id}
              type="button"
              className={classes.join(' ')}
              aria-expanded={open === category.id}
              aria-controls={open === category.id ? 'category-panel' : undefined}
              onClick={() => onOpenChange(open === category.id ? null : category.id)}
              onDragOver={e => {
                if (!dragId) return
                e.preventDefault() // krävs för att släpp ska tillåtas
                setOver(category.id)
              }}
              onDragLeave={e => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null)
              }}
              onDrop={e => {
                e.preventDefault()
                setOver(null)
                if (dragId) onMove(dragId, category.id)
              }}
            >
              <span>{category.name}</span>
              <span className="category-count">{inCategory(category.id).length}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
