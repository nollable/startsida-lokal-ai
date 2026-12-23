import { useMemo } from 'react'
import { CATEGORIES } from '../data/categories'
import { suggestCategory } from '../data/domains'
import { LINKS } from '../data/links'
import type { Category, StoredTile, Tile } from '../types'
import { useLocalStorage } from './useLocalStorage'

// Startlistan första gången: standardlänkarna + ev. egna från förra versionen
function createInitialTiles(): StoredTile[] {
  const tiles: StoredTile[] = LINKS.flatMap(group => group.items).map(link => ({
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

// Fyller i det som saknas i äldre data (localStorage, backup eller synk):
// rutan blir favorit och får kategori efter sin domän
function normalize(tile: StoredTile): Tile {
  const known = CATEGORIES.some(c => c.id === tile.category)
  return {
    ...tile,
    category: known && tile.category ? tile.category : suggestCategory(tile.url),
    favorite: tile.favorite ?? true,
  }
}

// All logik för rutorna på ett ställe: lägga till, ändra, ta bort och flytta
export function useTiles() {
  const [stored, setStored] = useLocalStorage<StoredTile[]>('tiles', createInitialTiles, {
    sync: true,
  })
  const tiles = useMemo(() => stored.map(normalize), [stored])

  function change(fn: (tiles: Tile[]) => Tile[]) {
    setStored(prev => fn(prev.map(normalize)))
  }

  function patch(id: string, changes: Partial<Tile>) {
    change(prev => prev.map(tile => (tile.id === id ? { ...tile, ...changes } : tile)))
  }

  // Returnerar den nya rutans id, så att en egen ikon kan kopplas till den
  function add(name: string, url: string, category: Category): string {
    const id = crypto.randomUUID()
    change(prev => [...prev, { id, name, url, category, favorite: true }])
    return id
  }

  function update(id: string, name: string, url: string, category: Category) {
    change(prev =>
      prev.map(tile => {
        if (tile.id !== id) return tile
        const next = { ...tile, name, url, category }
        // Ny sajt: släpp den gamla loggan så att sajtens favicon används
        if (hostname(tile.url) !== hostname(url)) {
          delete next.logo
          delete next.bg
        }
        return next
      })
    )
  }

  function remove(id: string) {
    change(prev => prev.filter(tile => tile.id !== id))
  }

  function toggleFavorite(id: string) {
    change(prev =>
      prev.map(tile => (tile.id === id ? { ...tile, favorite: !tile.favorite } : tile))
    )
  }

  // Släppt på en kategoriknapp: flytta dit och sluta vara favorit
  function moveToCategory(id: string, category: Category) {
    patch(id, { category, favorite: false })
  }

  // Spara en ny ordning för rutorna i listan. De byter plats med varandra,
  // alla andra (t.ex. de i kategoripanelerna) står kvar där de är.
  function reorder(ids: string[]) {
    change(prev => {
      const byId = new Map(prev.map(tile => [tile.id, tile]))
      const queue = ids.flatMap(id => byId.get(id) ?? [])
      const moving = new Set(ids)
      let next = 0
      return prev.map(tile => (moving.has(tile.id) ? queue[next++] : tile))
    })
  }

  return { tiles, add, update, remove, reorder, toggleFavorite, moveToCategory }
}
