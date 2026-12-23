import type { Category } from '../types'

// Kategorierna i den ordning de visas längst ner på sidan
export const CATEGORIES: { id: Category; name: string }[] = [
  { id: 'utveckling', name: 'Utveckling' },
  { id: 'homelab', name: 'Homelab' },
  { id: 'handla', name: 'Handla' },
  { id: 'fritid', name: 'Fritid' },
  { id: 'jobb', name: 'Jobb' },
  { id: 'vardag', name: 'Vardag' },
  { id: 'ovrigt', name: 'Övrigt' },
]
