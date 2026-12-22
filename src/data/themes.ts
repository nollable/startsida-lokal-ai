import type { Theme } from '../types'

// Nytt tema: lägg till en .theme-xxx i style.css och en rad här
export const THEMES: Theme[] = [
  { id: 'default', name: 'Standard', bg: '#111418', accent: '#6cb6ff' },
  { id: 'theme-graphite', name: 'Grafit', bg: '#000000', accent: '#d4d4d4' },
  { id: 'theme-ocean', name: 'Ocean', bg: '#0a192f', accent: '#22d3ee' },
  { id: 'theme-forest', name: 'Skog', bg: '#061a14', accent: '#4ade80' },
  { id: 'theme-sunset', name: 'Solnedgång', bg: '#1a0f0f', accent: '#fb923c' },
  { id: 'theme-aurora', name: 'Norrsken', bg: '#050b14', accent: '#5eead4' },
  { id: 'theme-synthwave', name: 'Synthwave', bg: '#12061f', accent: '#f472b6' },
  { id: 'theme-matrix', name: 'Matrix', bg: '#000000', accent: '#22c55e' },
  { id: 'theme-coffee', name: 'Kaffe', bg: '#17110d', accent: '#d4a373' },
  { id: 'theme-space', name: 'Rymd', bg: '#070814', accent: '#a5b4fc' },
  { id: 'theme-snow', name: 'Snöfall', bg: '#0b1424', accent: '#bae6fd' },
  { id: 'theme-reef', name: 'Korallrev', bg: '#032a36', accent: '#fb7185' },
  { id: 'theme-weather', name: 'Väder', bg: '#0f1b30', accent: '#7cc4ff' },
]
