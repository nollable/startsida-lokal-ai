import { LINKS } from '../data/links'
import type { Tile } from '../types'
import { useLocalStorage } from './useLocalStorage'

// Startlistan första gången: standardlänkarna + ev. egna från förra versionen
function createInitialTiles(): Tile[] {
  const tiles: Tile[] = LINKS.flatMap(group => group.items).map(link => ({
    id: crypto.randomUUID(),
    name: link.name,
    url: link.url,
    logo: link.logo,
    bg: link.bg,
  }))

  try {
    const old = JSON.parse(localStorage.getItem('custom_links') ?? '[]') as {
      name: string
      url: string
    }[]
    old.forEach(link =>
      tiles.push({ id: crypto.randomUUID(), name: link.name, url: link.url })
    )
    localStorage.removeItem('custom_links')
  } catch {
    // inga gamla länkar
  }

  return tiles
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

// All logik för rutorna på ett ställe: lägga till, ändra, ta bort och flytta
export function useTiles() {
  const [tiles, setTiles] = useLocalStorage<Tile[]>('tiles', createInitialTiles)

  function add(name: string, url: string) {
    setTiles(prev => [...prev, { id: crypto.randomUUID(), name, url }])
  }

  function update(id: string, name: string, url: string) {
    setTiles(prev =>
      prev.map(tile => {
        if (tile.id !== id) return tile
        // Ny sajt: släpp den gamla loggan så att sajtens favicon används
        const sameSite = hostname(tile.url) === hostname(url)
        return sameSite
          ? { ...tile, name, url }
          : { id: tile.id, name, url }
      })
    )
  }

  function remove(id: string) {
    setTiles(prev => prev.filter(tile => tile.id !== id))
  }

  // Flytta rutan fromId till den plats där toId ligger
  function move(fromId: string, toId: string) {
    if (fromId === toId) return
    setTiles(prev => {
      const from = prev.findIndex(tile => tile.id === fromId)
      const to = prev.findIndex(tile => tile.id === toId)
      if (from === -1 || to === -1) return prev
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    })
  }

  return { tiles, add, update, remove, move }
}
