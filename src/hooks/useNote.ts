// Snabbanteckningen, sparas med fördröjning
import { useEffect, useRef, useState } from 'react'
import { pushToSync } from '../lib/sync'
import { useLocalStorage } from './useLocalStorage'

// Webbläsarens synk tar max 8 kB per värde. åäö tar 2 byte, så 3000 tecken räcker gott.
export const NOTE_MAX = 3000

// Synken tillåter bara runt 120 skrivningar i minuten. Därför sparas texten
// först när man har slutat skriva en sekund, inte vid varje tangent.
const SAVE_DELAY = 1000

export function useNote() {
  const [stored, setStored] = useLocalStorage<string>('note', '', { sync: true })
  const [text, setTextState] = useState(stored)
  const [dirty, setDirty] = useState(false) // osparade ändringar finns

  // Texten ändrades på en annan dator: visa den, om man inte håller på att skriva
  const [seen, setSeen] = useState(stored)
  if (stored !== seen) {
    setSeen(stored)
    if (!dirty) setTextState(stored)
  }

  function setText(value: string) {
    setTextState(value.slice(0, NOTE_MAX))
    setDirty(true)
  }

  // Spara direkt, t.ex. när fältet tappar fokus eller panelen stängs
  function flush() {
    if (!dirty) return
    setStored(text)
    setDirty(false)
  }

  useEffect(() => {
    if (!dirty) return
    const id = setTimeout(() => {
      setStored(text)
      setDirty(false)
    }, SAVE_DELAY)
    return () => clearTimeout(id)
  }, [text, dirty, setStored])

  // Stängs fliken mitt i skrivandet hinner inte timern gå. Spara då direkt.
  const latest = useRef({ text, dirty })
  useEffect(() => {
    latest.current = { text, dirty }
  })
  useEffect(() => {
    function onHide() {
      if (!latest.current.dirty) return
      try {
        localStorage.setItem('note', JSON.stringify(latest.current.text))
      } catch {
        // full eller blockerad lagring
      }
      pushToSync('note', latest.current.text)
    }
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
  }, [])

  return { text, setText, flush, saved: !dirty }
}
