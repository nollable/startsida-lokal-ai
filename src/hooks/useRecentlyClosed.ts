// Nyligen stängda flikar via chrome.sessions
import { useEffect, useState } from 'react'

// Hur länge sedan. Blir text ("nyss", "5 min", "2 tim") först när den visas
export type Ago = { unit: 'now' | 'minutes' | 'hours' | 'days'; n: number }

export type ClosedTab = {
  sessionId: string
  title: string
  url: string
  icon: string // favicon via Google, samma som rutorna
  ago: Ago
}

// Sidor som inte är värda att återställa, t.ex. andra nya flikar
const SKIP = ['chrome://', 'brave://', 'chrome-extension://', 'about:', 'edge://']

function sessionsApi(): ChromeSessions | undefined {
  return typeof chrome !== 'undefined' ? chrome?.sessions : undefined
}

function timeAgo(seconds: number, nowMs: number): Ago {
  const minutes = Math.floor((nowMs / 1000 - seconds) / 60)
  if (minutes < 1) return { unit: 'now', n: 0 }
  if (minutes < 60) return { unit: 'minutes', n: minutes }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { unit: 'hours', n: hours }
  return { unit: 'days', n: Math.floor(hours / 24) }
}

function toClosedTabs(sessions: ChromeSession[], max: number): ClosedTab[] {
  const now = Date.now()
  const seen = new Set<string>()
  const result: ClosedTab[] = []

  for (const session of sessions) {
    const tab = session.tab // stängda fönster hoppas över
    if (!tab?.sessionId || !tab.url) continue
    if (SKIP.some(prefix => tab.url!.startsWith(prefix))) continue
    if (seen.has(tab.url)) continue
    seen.add(tab.url)

    let host = tab.url
    try {
      host = new URL(tab.url).hostname
    } catch {
      // konstig adress, visa den som den är
    }

    result.push({
      sessionId: tab.sessionId,
      title: tab.title || host,
      url: tab.url,
      icon: `https://www.google.com/s2/favicons?domain=${host}&sz=32`,
      ago: timeAgo(session.lastModified, now),
    })
    if (result.length >= max) break
  }
  return result
}

// Fungerar bara som tillägg. I `npm run dev` är available false och listan tom.
export function useRecentlyClosed(enabled: boolean, max = 6) {
  const [items, setItems] = useState<ClosedTab[]>([])
  const available = sessionsApi() !== undefined

  useEffect(() => {
    const api = sessionsApi()
    if (!enabled || !api) return
    let cancelled = false

    function load() {
      api!
        .getRecentlyClosed({ maxResults: 25 })
        .then(sessions => {
          if (!cancelled) setItems(toClosedTabs(sessions, max))
        })
        .catch(e => console.warn('Kunde inte läsa stängda flikar', e))
    }

    load()
    api.onChanged.addListener(load) // en flik stängs någon annanstans
    return () => {
      cancelled = true
      api.onChanged.removeListener(load)
    }
  }, [enabled, max])

  // Öppnar fliken igen med sin historik (bakåtknappen fungerar)
  function restore(sessionId: string) {
    sessionsApi()
      ?.restore(sessionId)
      .catch(e => console.warn('Kunde inte återställa fliken', e))
  }

  return { available, items: enabled ? items : [], restore }
}
