import type { Theme } from '../types'

// Temat med en egen bild som bakgrund. Går bara att visa när det finns en bild
export const IMAGE_THEME = 'theme-image'

// Nytt tema: lägg till en .theme-xxx i style.css och en rad här,
// och namnet under "theme" i i18n/locales/sv.json och en.json
export const THEMES: Theme[] = [
  { id: 'default', bg: '#1b2a4a', accent: '#6cb6ff' },
  { id: 'theme-graphite', bg: '#23262c', accent: '#e2e6ee' },
  { id: 'theme-ocean', bg: '#06375f', accent: '#22d3ee' },
  { id: 'theme-forest', bg: '#0d4128', accent: '#5ee787' },
  { id: 'theme-sunset', bg: '#5c1f48', accent: '#ff9d5c' },
  { id: 'theme-aurora', bg: '#0a3440', accent: '#5eead4' },
  { id: 'theme-synthwave', bg: '#3d0f63', accent: '#ff6ac1' },
  { id: 'theme-matrix', bg: '#00210c', accent: '#2bf06f' },
  { id: 'theme-coffee', bg: '#4a2b18', accent: '#f0b070' },
  { id: 'theme-space', bg: '#251a5c', accent: '#b3a7ff' },
  { id: 'theme-snow', bg: '#1d3f73', accent: '#b5e3ff' },
  { id: 'theme-reef', bg: '#04566b', accent: '#ff7d8f' },
  { id: 'theme-weather', bg: '#0f1b30', accent: '#7cc4ff' },
  // Färgerna kommer från bilden, se hooks/useBackground.ts
  { id: IMAGE_THEME, bg: '#10131a', accent: '#6cb6ff' },
]
