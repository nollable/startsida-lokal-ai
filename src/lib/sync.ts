// Synk mellan datorer via webbläsarens egen synk (chrome.storage.sync).
// localStorage är alltid huvudlagringen. När synk är på skickas ändringar
// också till synken, och ändringar från andra datorer läses in.

export const SYNC_KEYS = ['tiles', 'selected-theme', 'settings', 'note']

// Om synk är på sparas bara på den här datorn, aldrig i synken själv.
// Annars skulle man inte kunna ha den på på en dator och av på en annan.
const ENABLED_KEY = 'sync-enabled'

// Synken rymmer max 8192 byte per post, så rutorna delas upp i flera poster:
// tiles_0, tiles_1 ... och tiles_meta som säger hur många de är. Förr låg allt
// i posten "tiles", som fortfarande går att läsa.
const TILES_KEY = 'tiles'
const META_KEY = 'tiles_meta'
const CHUNK_KEY = /^tiles_\d+$/
const MAX_CHUNK_BYTES = 7000 // marginal upp till 8192

// rev är samma i meta och alla delar, så att en halvt överförd lista märks
type Meta = { rev: string; count: number }
type Chunk = { rev: string; tiles: unknown[] }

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

// JSON med nycklarna i bokstavsordning. Synken sorterar om dem, så annars
// skulle samma innehåll se olika ut före och efter.
function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v
  )
}

export function sameValue(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b)
}

/* ---------- Fel, visas i inställningsmenyn ---------- */

// Sparas i localStorage så att felet syns även om menyn öppnas i en senare flik
const ERROR_KEY = 'sync-error'
const NAMES: Record<string, string> = {
  tiles: 'rutorna',
  'selected-theme': 'temat',
  settings: 'inställningarna',
  note: 'anteckningen',
}
const listeners = new Set<() => void>()

function readErrors(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(ERROR_KEY) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

function setError(key: string, message: string | null) {
  const errors = readErrors()
  if ((errors[key] ?? null) === message) return
  if (message) errors[key] = message
  else delete errors[key]
  try {
    localStorage.setItem(ERROR_KEY, JSON.stringify(errors))
  } catch {
    // full eller blockerad lagring
  }
  listeners.forEach(listener => listener())
}

function reason(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e)
  if (text.includes('MAX_WRITE')) return 'för många ändringar på kort tid'
  if (text.includes('QUOTA')) return 'det får inte plats i synken'
  return text
}

export function getSyncError(): string | null {
  return Object.values(readErrors())[0] ?? null
}

export function subscribeSyncError(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener) // ändringar från andra flikar
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

/* ---------- Rutorna i delar ---------- */

// Byte som en post tar: nyckeln + värdet som JSON
function size(key: string, value: unknown): number {
  return new TextEncoder().encode(key + JSON.stringify(value)).length
}

// Kort fingeravtryck av innehållet (FNV-1a). Samma lista ger samma poster,
// och då skickar synken ingen ändring vidare.
function fingerprint(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  }
  return (hash >>> 0).toString(36)
}

function tileItems(tiles: unknown[]): Record<string, unknown> {
  const rev = fingerprint(canonical(tiles))
  const chunks: unknown[][] = [[]]
  for (const tile of tiles) {
    const last = chunks[chunks.length - 1]
    const key = `tiles_${chunks.length - 1}`
    if (last.length > 0 && size(key, { rev, tiles: [...last, tile] }) > MAX_CHUNK_BYTES) {
      chunks.push([tile])
    } else {
      last.push(tile)
    }
  }

  const items: Record<string, unknown> = {
    [META_KEY]: { rev, count: chunks.length } satisfies Meta,
  }
  chunks.forEach((part, i) => {
    items[`tiles_${i}`] = { rev, tiles: part } satisfies Chunk
  })
  return items
}

async function writeTiles(s: ChromeStorage, tiles: unknown[]) {
  const items = tileItems(tiles)
  await s.sync.set(items) // allt i ett anrop: antingen sparas allt eller inget

  // Städa bort delar som blivit över och det gamla formatet
  const all = await s.sync.get(null)
  const leftover = Object.keys(all).filter(
    key => key === TILES_KEY || (CHUNK_KEY.test(key) && !(key in items))
  )
  if (leftover.length > 0) await s.sync.remove(leftover)
}

// Sätter ihop listan. undefined = inget finns, eller allt har inte kommit fram än
function joinTiles(all: Record<string, unknown>): unknown {
  const meta = all[META_KEY] as Meta | undefined
  if (!meta) return all[TILES_KEY] // gamla formatet

  const tiles: unknown[] = []
  for (let i = 0; i < meta.count; i++) {
    const chunk = all[`tiles_${i}`] as Chunk | undefined
    if (!chunk || chunk.rev !== meta.rev) return undefined
    tiles.push(...chunk.tiles)
  }
  return tiles
}

/* ---------- Skicka och hämta ---------- */

// En skrivning i taget, annars kan städningen efter en ta bort delar från nästa
let queue: Promise<void> = Promise.resolve()

function write(s: ChromeStorage, key: string, value: unknown): Promise<void> {
  const next = queue.then(() =>
    key === TILES_KEY && Array.isArray(value)
      ? writeTiles(s, value)
      : s.sync.set({ [key]: value })
  )
  queue = next.catch(() => {})
  return next
}

// Kastar aldrig fel, de visas i inställningsmenyn
export async function pushToSync(key: string, value: unknown): Promise<void> {
  const s = storage()
  if (!s || !isSyncEnabled()) return
  try {
    await write(s, key, value)
    setError(key, null)
  } catch (e) {
    console.warn('Kunde inte synka', key, e)
    setError(
      key,
      `Kunde inte synka ${NAMES[key] ?? key}: ${reason(e)}. Senaste ändringen har inte nått dina andra datorer.`
    )
  }
}

async function read(s: ChromeStorage, key: string): Promise<unknown> {
  if (key !== TILES_KEY) return (await s.sync.get([key]))[key]

  const all = await s.sync.get(null)
  const tiles = joinTiles(all)
  // Bara det gamla formatet finns: flytta över till det nya
  if (!all[META_KEY] && Array.isArray(tiles)) await pushToSync(key, tiles)
  return tiles
}

// Hämta det som ligger i synken för en nyckel (undefined om inget finns)
export async function pullFromSync(key: string): Promise<unknown> {
  const s = storage()
  if (!s || !isSyncEnabled()) return undefined
  try {
    return await read(s, key)
  } catch (e) {
    console.warn('Kunde inte hämta från synk', key, e)
    setError(key, `Kunde inte hämta ${NAMES[key] ?? key} från synken: ${reason(e)}.`)
    return undefined
  }
}

// Lyssna på ändringar från andra datorer. Returnerar en städfunktion.
export function onSyncChange(key: string, callback: (value: unknown) => void) {
  const s = storage()
  if (!s) return () => {}

  const listener: ChromeStorageListener = (changes, areaName) => {
    if (areaName !== 'sync' || !isSyncEnabled()) return

    if (key !== TILES_KEY) {
      const value = changes[key]?.newValue
      if (value !== undefined) callback(value)
      return
    }

    const chunked = Object.keys(changes).some(k => k === META_KEY || CHUNK_KEY.test(k))
    const legacy = changes[TILES_KEY]?.newValue !== undefined
    if (!chunked && !legacy) return
    void s.sync.get(null).then(all => {
      // En dator med gammal version får inte skriva över det nya formatet
      if (!chunked && all[META_KEY]) return
      const tiles = joinTiles(all)
      if (tiles !== undefined) callback(tiles)
    })
  }
  s.onChanged.addListener(listener)
  return () => s.onChanged.removeListener(listener)
}

// Slå på synk. Finns det redan något synkat från en annan dator används det
// ('pulled', sidan behöver laddas om). Annars laddas den här datorns upp ('pushed').
export async function enableSync(): Promise<'pulled' | 'pushed'> {
  const s = storage()
  if (!s) throw new Error('Synk fungerar bara när sidan körs som tillägg.')

  const all = await s.sync.get(null)
  const remote = SYNC_KEYS.map(
    key => [key, key === TILES_KEY ? joinTiles(all) : all[key]] as const
  ).filter(([, value]) => value !== undefined)
  localStorage.setItem(ENABLED_KEY, 'true')

  if (remote.length > 0) {
    for (const [key, value] of remote) {
      localStorage.setItem(key, JSON.stringify(value))
    }
    return 'pulled'
  }

  for (const key of SYNC_KEYS) {
    const raw = localStorage.getItem(key)
    if (raw) await pushToSync(key, JSON.parse(raw))
  }
  const error = getSyncError()
  if (error) {
    disableSync()
    throw new Error(error)
  }
  return 'pushed'
}

export function disableSync() {
  localStorage.setItem(ENABLED_KEY, 'false')
  localStorage.removeItem(ERROR_KEY)
  listeners.forEach(listener => listener())
}
