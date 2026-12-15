import { useLocalStorage } from './useLocalStorage'

// Egna ikoner per ruta (id -> data-URL). Bara på den här datorn, se lib/icons.ts.
export function useTileIcons() {
  const [icons, setIcons] = useLocalStorage<Record<string, string>>('tile-icons', {})

  // Sätt en ikon, eller ta bort den med undefined
  function setIcon(id: string, icon: string | undefined) {
    setIcons(prev => {
      const next = { ...prev }
      if (icon) next[id] = icon
      else delete next[id]
      return next
    })
  }

  return { icons, setIcon }
}
