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
  const [tiles, setTiles] = useLocalStorage<Tile[]>('tiles', createInitialTiles, {
    sync: true,
  })

  // Returnerar den nya rutans id, så att en egen ikon kan kopplas till den
  function add(name: string, url: string): string {
    const id = crypto.randomUUID()
    setTiles(prev => [...prev, { id, name, url }])
    return id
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

  // Spara en ny ordning, given som en lista med id:n
  function reorder(ids: string[]) {
    setTiles(prev => {
      const byId = new Map(prev.map(tile => [tile.id, tile]))
      const sorted = ids.flatMap(id => byId.get(id) ?? [])
      // rutor som inte fanns i listan hamnar sist, så att inget försvinner
      const rest = prev.filter(tile => !ids.includes(tile.id))
      return [...sorted, ...rest]
    })
  }

  return { tiles, add, update, remove, reorder }
}
