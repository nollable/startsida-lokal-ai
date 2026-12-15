// Siffertangenterna 1-9 öppnar rutorna
import { useEffect } from 'react'
import type { Tile } from '../types'

// Skriver man i ett fält ska siffrorna hamna där, inte öppna en ruta
function isTyping(): boolean {
  const el = document.activeElement
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    (el instanceof HTMLElement && el.isContentEditable)
  )
}

// 1-9 öppnar ruta nummer 1-9 bland de som syns. Shift + siffra öppnar i ny flik.
// Vi läser e.code ('Digit3', 'Numpad3') och inte e.key, eftersom Shift+3 ger '#'.
export function useTileShortcuts(tiles: Tile[], enabled: boolean) {
  useEffect(() => {
    if (!enabled) return

    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
      if (isTyping()) return
      if (document.querySelector('dialog[open], .settings-panel.is-open')) return

      const match = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
      if (!match) return
      const tile = tiles[Number(match[1]) - 1]
      if (!tile) return

      e.preventDefault()
      if (e.shiftKey) {
        window.open(tile.url, '_blank', 'noopener')
      } else {
        window.location.href = tile.url
      }
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [tiles, enabled])
}
