import type { Theme } from '../types'

// Nytt tema: lägg till en .theme-xxx i style.css och en rad här
export const THEMES: Theme[] = [
  { id: 'default', name: 'Standard', bg: '#1b2a4a', accent: '#6cb6ff' },
  { id: 'theme-graphite', name: 'Grafit', bg: '#23262c', accent: '#e2e6ee' },
  { id: 'theme-ocean', name: 'Ocean', bg: '#06375f', accent: '#22d3ee' },
  { id: 'theme-forest', name: 'Skog', bg: '#0d4128', accent: '#5ee787' },
  { id: 'theme-sunset', name: 'Solnedgång', bg: '#5c1f48', accent: '#ff9d5c' },
  { id: 'theme-aurora', name: 'Norrsken', bg: '#0a3440', accent: '#5eead4' },
  { id: 'theme-synthwave', name: 'Synthwave', bg: '#3d0f63', accent: '#ff6ac1' },
  { id: 'theme-matrix', name: 'Matrix', bg: '#00210c', accent: '#2bf06f' },
  { id: 'theme-coffee', name: 'Kaffe', bg: '#4a2b18', accent: '#f0b070' },
  { id: 'theme-space', name: 'Rymd', bg: '#251a5c', accent: '#b3a7ff' },
  { id: 'theme-snow', name: 'Snöfall', bg: '#1d3f73', accent: '#b5e3ff' },
  { id: 'theme-reef', name: 'Korallrev', bg: '#04566b', accent: '#ff7d8f' },
  { id: 'theme-weather', name: 'Väder', bg: '#0f1b30', accent: '#7cc4ff' },
]
