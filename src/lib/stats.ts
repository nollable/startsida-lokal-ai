// Statistik över vilka dagar rutorna använts. Allt stannar på den här datorn:
// loggen har en egen nyckel som varken synkas eller tas med i backupen.

const LOG_KEY = 'tile-stats'
const KEEP_DAYS = 90
export const STATS_DAYS = 30

// Ruta-id -> datum (lokal tid, "2026-03-07") då rutan öppnats från startsidan
export type OpenLog = Record<string, string[]>

export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// Midnatt för den första dagen i en period på `days` dagar, idag inräknad
function periodStart(days: number): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1))
}

function prune(log: OpenLog): OpenLog {
  const oldest = dayKey(periodStart(KEEP_DAYS))
  return Object.fromEntries(
    Object.entries(log)
      .map(([id, days]) => [id, days.filter(day => day >= oldest)] as const)
      .filter(([, days]) => days.length > 0)
  )
}

// Läser loggen utan det som blivit för gammalt
export function readLog(): OpenLog {
  try {
    return prune(JSON.parse(localStorage.getItem(LOG_KEY) ?? '{}') as OpenLog)
  } catch {
    return {} // trasig logg, börja om
  }
}

function writeLog(log: OpenLog) {
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(log))
  } catch {
    // full eller blockerad lagring
  }
}

// Rensar gammalt även om inget nytt loggas
export function pruneLog() {
  writeLog(readLog())
}

// Sparas direkt och inte via state: sidan byts ofta i samma ögonblick
export function logOpen(id: string) {
  const log = readLog()
  const today = dayKey(new Date())
  const days = log[id] ?? []
  if (days.includes(today)) return
  log[id] = [...days, today]
  writeLog(log)
}

// Värdnamnet utan "www.", tom sträng om adressen är ogiltig
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

// Antal olika dagar: loggen och historiken slås ihop utan dubbelräkning
export function countDays(logged: string[] = [], history?: Set<string>): number {
  const first = dayKey(periodStart(STATS_DAYS))
  const days = new Set([...logged, ...(history ?? [])])
  return [...days].filter(day => day >= first).length
}

/* ---------- Webbläsarhistoriken (valfri behörighet) ---------- */

const HISTORY = { permissions: ['history'] }

function permissionsApi(): ChromePermissions | undefined {
  return typeof chrome !== 'undefined' ? chrome?.permissions : undefined
}

export function historyAvailable(): boolean {
  return permissionsApi() !== undefined
}

export async function hasHistoryAccess(): Promise<boolean> {
  return (await permissionsApi()?.contains(HISTORY)) ?? false
}

// Måste anropas direkt från ett klick, annars visar webbläsaren ingen fråga
export async function requestHistoryAccess(): Promise<boolean> {
  return (await permissionsApi()?.request(HISTORY)) ?? false
}

// Värdnamn -> dagar i perioden då sajten besökts enligt historiken
export async function historyDays(hosts: string[]): Promise<Map<string, Set<string>>> {
  const api = typeof chrome !== 'undefined' ? chrome?.history : undefined
  if (!api) throw new Error('Historiken går inte att läsa.')

  const start = periodStart(STATS_DAYS).getTime()
  const wanted = new Set(hosts)
  const result = new Map<string, Set<string>>()
  const pages = await api.search({ text: '', startTime: start, maxResults: 1_000_000 })

  // search ger bara senaste besöket per adress, getVisits ger alla
  await Promise.all(
    pages.map(async ({ url }) => {
      const host = url ? hostOf(url) : ''
      if (!url || !wanted.has(host)) return
      const days = result.get(host) ?? new Set<string>()
      result.set(host, days)
      for (const visit of await api.getVisits({ url })) {
        if (visit.visitTime !== undefined && visit.visitTime >= start) {
          days.add(dayKey(new Date(visit.visitTime)))
        }
      }
    })
  )
  return result
}
