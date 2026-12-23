import type { TileStyle } from '../types'

// Ny knappstil: lägg till regler under .tiles-xxx i style.css och en rad här.
// id blir klassen tiles-<id> på <body> ('standard' = ingen klass)
export const TILE_STYLES: { id: TileStyle; name: string; icon: string }[] = [
  { id: 'standard', name: 'Standard', icon: 'fa-regular fa-square' },
  { id: 'weather', name: 'Väderstyrd', icon: 'fa-regular fa-snowflake' },
  { id: 'keys', name: 'Tangenter', icon: 'fa-regular fa-keyboard' },
  { id: 'neon', name: 'Neon', icon: 'fa-regular fa-lightbulb' },
  { id: 'sticker', name: 'Klistermärken', icon: 'fa-regular fa-note-sticky' },
]
