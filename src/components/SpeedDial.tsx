import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { WeatherScene } from '../lib/weatherScene'
import type { Tile } from '../types'
import { AddTile } from './AddTile'
import { LinkTile } from './LinkTile'

type Props = {
  tiles: Tile[]
  canDrag: boolean // av medan man söker, annars blir ordningen förvirrande
  searching: boolean
  dragId: string | null // rutan som dras, delas med kategoriraden
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onToggleFavorite: (id: string) => void
  onReorder: (ids: string[]) => void
  onEdit: (tile: Tile) => void
  onRemove: (id: string) => void
  onAdd: () => void
  showKeys: boolean // visa siffrorna 1-9 i hörnet
  icons: Record<string, string> // egna ikoner per ruta-id
  pressedId: string | null // rutan som trycks ner med siffertangenten
  scene?: WeatherScene // skickas bara med i knappstilen "Väderstyrd"
}

// En rutas plats på sidan (i sidkoordinater, så att scroll inte stör)
type Box = { left: number; top: number; right: number; bottom: number }

function pageBox(el: HTMLElement): Box {
  const r = el.getBoundingClientRect()
  return {
    left: r.left + window.scrollX,
    top: r.top + window.scrollY,
    right: r.right + window.scrollX,
    bottom: r.bottom + window.scrollY,
  }
}

export function SpeedDial({ tiles, canDrag, searching, dragId, onDragStart, onDragEnd, onToggleFavorite, onReorder, onEdit, onRemove, onAdd, showKeys, icons, pressedId, scene }: Props) {
  const { t } = useTranslation()
  // Förhandsordningen medan man drar. null = ingen drag pågår, visa tiles som de är.
  const [order, setOrder] = useState<string[] | null>(null)

  const nodes = useRef(new Map<string, HTMLAnchorElement>()) // DOM-elementen
  const slots = useRef(new Map<string, Box>()) // var varje ruta HÖR HEMMA (utan animering)
  const before = useRef<Map<string, Box> | null>(null) // var rutorna SYNS precis före en ändring

  const byId = new Map(tiles.map(tile => [tile.id, tile]))
  // Förhandsordningen gäller bara under draget. Släpps rutan på en kategori
  // försvinner den härifrån, och då ska den gamla förhandsordningen inte leva kvar
  const shown = dragId && order ? order.flatMap(id => byId.get(id) ?? []) : tiles

  // Spara var rutorna syns just nu, mitt i en ev. pågående animering
  function captureVisible() {
    const map = new Map<string, Box>()
    nodes.current.forEach((el, id) => map.set(id, pageBox(el)))
    before.current = map
  }

  // FLIP-animering efter varje omritning
  useLayoutEffect(() => {
    const from = before.current ?? slots.current
    before.current = null
    const nextSlots = new Map<string, Box>()

    nodes.current.forEach((el, id) => {
      // Avbryt gammal animering så att vi mäter rutans riktiga plats
      el.getAnimations().forEach(a => a.cancel())
      const to = pageBox(el)
      nextSlots.set(id, to)

      const prev = from.get(id)
      if (!prev) return
      const dx = prev.left - to.left
      const dy = prev.top - to.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return

      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: 220, easing: 'cubic-bezier(0.2, 0, 0, 1)' }
      )
    })

    slots.current = nextSlots
  })

  // Ändrar man fönstrets storlek flyttas rutorna utan att React ritar om. Då blir
  // de sparade platserna gamla, och nästa omritning (t.ex. nytt väder) skulle
  // animera rutorna från de gamla platserna. Uppdatera platserna direkt i stället.
  useEffect(() => {
    function refreshSlots() {
      const next = new Map<string, Box>()
      nodes.current.forEach((el, id) => {
        el.getAnimations().forEach(a => a.cancel())
        next.set(id, pageBox(el))
      })
      slots.current = next
    }
    window.addEventListener('resize', refreshSlots)
    return () => window.removeEventListener('resize', refreshSlots)
  }, [])

  // Vilken ruta är musen över? Vi jämför med platserna där rutorna HÖR HEMMA,
  // inte där de syns just nu. Annars hittar musen rutor som är på väg förbi
  // mitt i animeringen, och då börjar allt flimra fram och tillbaka.
  function tileAt(x: number, y: number): string | null {
    for (const [id, box] of slots.current) {
      if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
        return id
      }
    }
    return null // mellanrum: gör ingenting
  }

  function handleDragOver(x: number, y: number) {
    if (!dragId || !byId.has(dragId)) return // t.ex. en ruta från en panel
    const overId = tileAt(x, y)
    if (!overId || overId === dragId) return

    const ids = order ?? tiles.map(tile => tile.id)
    const from = ids.indexOf(dragId)
    const to = ids.indexOf(overId)
    if (from === -1 || to === -1) return

    const next = [...ids]
    next.splice(from, 1)
    next.splice(to, 0, dragId)
    captureVisible()
    setOrder(next)
  }

  function endDrag() {
    captureVisible() // så att rutorna glider tillbaka om man avbryter
    onDragEnd()
    setOrder(null)
  }

  // Väderstyrda rutor gungar i vinden. Under en svag bris hänger de still
  const breeze = scene ? scene.wind + scene.gust * 0.8 : 0
  const classes = ['tiles']
  if (breeze > 0.25) classes.push('is-windy')
  if (scene && scene.thunder > 0.05) classes.push('is-thunder')
  const sway = { '--sway': `${(breeze * 1.5).toFixed(2)}deg` } as CSSProperties

  return (
    <main id="links">
      {searching && tiles.length === 0 && <div id="no-results">{t('search.noResults')}</div>}
      <div
        className={classes.join(' ')}
        style={sway}
        onDragOver={e => {
          if (!dragId) return
          e.preventDefault() // krävs för att släpp ska tillåtas
          handleDragOver(e.pageX, e.pageY)
        }}
        // Ljusskenet: berätta för loggrutan var musen är, CSS ritar resten
        onPointerMove={e => {
          const logo = (e.target as HTMLElement).closest<HTMLElement>('.tile-logo')
          if (!logo) return
          const r = logo.getBoundingClientRect()
          logo.style.setProperty('--mx', `${e.clientX - r.left}px`)
          logo.style.setProperty('--my', `${e.clientY - r.top}px`)
        }}
        onDrop={e => {
          e.preventDefault()
          if (dragId && order) onReorder(order) // spara förhandsordningen på riktigt
          onDragEnd()
          setOrder(null)
        }}
      >
        {shown.map((tile, index) => (
          <LinkTile
            key={tile.id}
            ref={el => {
              if (el) nodes.current.set(tile.id, el)
              else nodes.current.delete(tile.id)
            }}
            tile={tile}
            icon={icons[tile.id]}
            pressed={pressedId === tile.id}
            scene={scene}
            shortcut={showKeys && index < 9 ? index + 1 : undefined}
            onEdit={() => onEdit(tile)}
            onRemove={() => onRemove(tile.id)}
            onToggleFavorite={() => onToggleFavorite(tile.id)}
            draggable={canDrag}
            isDragging={dragId === tile.id}
            onDragStart={() => {
              setOrder(null)
              onDragStart(tile.id)
            }}
            onDragEnd={() => {
              if (dragId) endDrag() // släpptes utanför rutnätet
            }}
          />
        ))}
        <AddTile scene={scene} onClick={onAdd} />
      </div>
    </main>
  )
}
