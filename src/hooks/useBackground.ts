import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import i18n from '../i18n'
import {
  BACKGROUND_KEY,
  parseBackground,
  prepareBackground,
  type Background,
} from '../lib/background'
import { deleteImage, loadImage, saveImage } from '../lib/imageStore'
import { useLocalStorage } from './useLocalStorage'

// Den egna bakgrundsbilden: inställningarna för den, och att byta eller ta bort den
export function useBackground() {
  const [stored, setStored] = useLocalStorage<unknown>(BACKGROUND_KEY, null)
  const background = useMemo(() => parseBackground(stored), [stored])

  // Färgerna läses av .theme-image i style.css. Layout-effekt så att de finns
  // på plats innan sidan visas
  const bg = background?.bg
  const accent = background?.accent ?? background?.autoAccent
  useLayoutEffect(() => {
    const style = document.body.style
    if (bg && accent) {
      style.setProperty('--image-bg', bg)
      style.setProperty('--image-accent', accent)
    } else {
      style.removeProperty('--image-bg')
      style.removeProperty('--image-accent')
    }
  }, [bg, accent])

  // Kastar ett fel med en text som kan visas
  async function setImage(file: File) {
    const next = await prepareBackground(file)
    try {
      await saveImage(next.image)
    } catch {
      throw new Error(i18n.t('error.backgroundSave'))
    }
    setStored(next.background)
  }

  function update(changes: Partial<Background>) {
    setStored((prev: unknown) => {
      const current = parseBackground(prev)
      return current ? { ...current, ...changes } : prev
    })
  }

  function remove() {
    setStored(null)
    deleteImage().catch(e => console.warn('Kunde inte ta bort bakgrundsbilden', e))
  }

  return { background, setImage, update, remove }
}

// Läser in den stora bilden. version = null när den inte behövs.
// onMissing körs om bilden är borta, t.ex. om webbläsaren rensats.
export function useBackgroundUrl(version: number | null, onMissing: () => void) {
  const [loaded, setLoaded] = useState<{ version: number; url: string } | null>(null)

  useEffect(() => {
    if (version === null) return
    let url: string | undefined
    let cancelled = false
    loadImage()
      .then(blob => {
        if (cancelled) return
        if (!blob) {
          onMissing()
          return
        }
        url = URL.createObjectURL(blob)
        setLoaded({ version, url })
      })
      .catch(e => console.warn('Kunde inte läsa bakgrundsbilden', e))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
    // onMissing är en ny funktion vid varje omritning, bilden ska inte läsas om för det
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])

  return loaded && loaded.version === version ? loaded.url : undefined
}
