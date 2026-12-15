// Den lilla del av webbläsarens tilläggs-API som sidan använder.
// Det finns ett färdigt paket (@types/chrome), men vi behöver bara det här.
// `chrome.storage` finns bara när sidan körs som tillägg, inte i `npm run dev`.

interface ChromeStorageChange {
  oldValue?: unknown
  newValue?: unknown
}

type ChromeStorageListener = (
  changes: Record<string, ChromeStorageChange>,
  areaName: string
) => void

interface ChromeStorage {
  sync: {
    get(keys: string[]): Promise<Record<string, unknown>>
    set(items: Record<string, unknown>): Promise<void>
  }
  onChanged: {
    addListener(callback: ChromeStorageListener): void
    removeListener(callback: ChromeStorageListener): void
  }
}

// chrome.sessions: nyligen stängda flikar. Kräver behörigheterna "sessions"
// och "tabs" (utan "tabs" saknas adress och titel).
interface ChromeSessionTab {
  sessionId?: string
  url?: string
  title?: string
  favIconUrl?: string
}

interface ChromeSession {
  lastModified: number // sekunder sedan 1970, inte millisekunder
  tab?: ChromeSessionTab
  window?: { sessionId?: string; tabs?: ChromeSessionTab[] }
}

interface ChromeSessions {
  getRecentlyClosed(filter?: { maxResults?: number }): Promise<ChromeSession[]>
  restore(sessionId?: string): Promise<ChromeSession>
  onChanged: {
    addListener(callback: () => void): void
    removeListener(callback: () => void): void
  }
}

declare const chrome: { storage?: ChromeStorage; sessions?: ChromeSessions } | undefined
