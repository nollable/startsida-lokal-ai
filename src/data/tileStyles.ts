import type { TileStyle } from '../types'

// Ny knappstil: lägg till regler under .tiles-xxx i style.css och en rad här.
// id blir klassen tiles-<id> på <body> ('standard' = ingen klass).
// Namnet står under "tileStyle" i i18n/locales
export const TILE_STYLES: { id: TileStyle; icon: string }[] = [
  { id: 'standard', icon: 'fa-regular fa-square' },
  { id: 'weather', icon: 'fa-regular fa-snowflake' },
  { id: 'keys', icon: 'fa-regular fa-keyboard' },
  { id: 'neon', icon: 'fa-regular fa-lightbulb' },
  { id: 'sticker', icon: 'fa-regular fa-note-sticky' },
]
