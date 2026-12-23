// Siffertangenterna 1-9 öppnar rutorna
import { useEffect, useState } from 'react'
import { logOpen } from '../lib/stats'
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

// Så länge syns tangenten nedtryckt innan sidan öppnas
const PRESS_MS = 130

// 1-9 öppnar ruta nummer 1-9 bland de som syns. Shift + siffra öppnar i ny flik.
// Vi läser e.code ('Digit3', 'Numpad3') och inte e.key, eftersom Shift+3 ger '#'.
// Med animatePress trycks rutan ner först. Returnerar id:t på rutan som är nedtryckt.
export function useTileShortcuts(tiles: Tile[], enabled: boolean, animatePress: boolean) {
  const [pressedId, setPressedId] = useState<string | null>(null)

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
      const newTab = e.shiftKey
      const open = () => {
        logOpen(tile.id)
        if (newTab) window.open(tile.url, '_blank', 'noopener')
        else window.location.href = tile.url
      }
      if (!animatePress) {
        open()
        return
      }
      setPressedId(tile.id)
      window.setTimeout(() => {
        setPressedId(null) // annars är den nere när man backar tillbaka
        open()
      }, PRESS_MS)
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [tiles, enabled, animatePress])

  return pressedId
}
