// Synk mellan datorer via webbläsarens egen synk (chrome.storage.sync).
// localStorage är alltid huvudlagringen. När synk är på skickas ändringar
// också till synken, och ändringar från andra datorer läses in.

export const SYNC_KEYS = ['tiles', 'selected-theme', 'settings', 'note']

// Om synk är på sparas bara på den här datorn, aldrig i synken själv.
// Annars skulle man inte kunna ha den på på en dator och av på en annan.
const ENABLED_KEY = 'sync-enabled'

function storage(): ChromeStorage | undefined {
  return typeof chrome !== 'undefined' ? chrome?.storage : undefined
}

export function syncAvailable(): boolean {
  return Boolean(storage()?.sync)
}

export function isSyncEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) === 'true'
  } catch {
    return false
  }
}

export function pushToSync(key: string, value: unknown) {
  const s = storage()
  if (!s || !isSyncEnabled()) return
  s.sync.set({ [key]: value }).catch(e => console.warn('Kunde inte synka', key, e))
}

// Hämta det som ligger i synken för en nyckel (undefined om inget finns)
export async function pullFromSync(key: string): Promise<unknown> {
  const s = storage()
  if (!s || !isSyncEnabled()) return undefined
  const result = await s.sync.get([key])
  return result[key]
}

// Lyssna på ändringar från andra datorer. Returnerar en städfunktion.
export function onSyncChange(key: string, callback: (value: unknown) => void) {
  const s = storage()
  if (!s) return () => {}

  const listener: ChromeStorageListener = (changes, areaName) => {
    if (areaName !== 'sync' || !isSyncEnabled() || !(key in changes)) return
    const value = changes[key].newValue
    if (value !== undefined) callback(value)
  }
  s.onChanged.addListener(listener)
  return () => s.onChanged.removeListener(listener)
}

// Slå på synk. Finns det redan något synkat från en annan dator används det
// ('pulled', sidan behöver laddas om). Annars laddas den här datorns upp ('pushed').
export async function enableSync(): Promise<'pulled' | 'pushed'> {
  const s = storage()
  if (!s) throw new Error('Synk fungerar bara när sidan körs som tillägg.')

  const remote = await s.sync.get(SYNC_KEYS)
  localStorage.setItem(ENABLED_KEY, 'true')

  if (Object.keys(remote).length > 0) {
    for (const [key, value] of Object.entries(remote)) {
      localStorage.setItem(key, JSON.stringify(value))
    }
    return 'pulled'
  }

  const items: Record<string, unknown> = {}
  for (const key of SYNC_KEYS) {
    const raw = localStorage.getItem(key)
    if (raw) items[key] = JSON.parse(raw)
  }
  await s.sync.set(items)
  return 'pushed'
}

export function disableSync() {
  localStorage.setItem(ENABLED_KEY, 'false')
}
