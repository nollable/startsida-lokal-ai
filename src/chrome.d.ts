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
    get(keys: string[] | null): Promise<Record<string, unknown>> // null = allt
    set(items: Record<string, unknown>): Promise<void>
    remove(keys: string[]): Promise<void>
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

// chrome.permissions: för behörigheter som användaren godkänner i efterhand
interface ChromePermissions {
  contains(permissions: { permissions: string[] }): Promise<boolean>
  request(permissions: { permissions: string[] }): Promise<boolean>
}

// chrome.history: finns först när behörigheten "history" är godkänd
interface ChromeHistory {
  search(query: {
    text: string
    startTime?: number
    maxResults?: number
  }): Promise<{ url?: string }[]>
  getVisits(details: { url: string }): Promise<{ visitTime?: number }[]>
}

declare const chrome:
  | {
      storage?: ChromeStorage
      sessions?: ChromeSessions
      permissions?: ChromePermissions
      history?: ChromeHistory
    }
  | undefined
