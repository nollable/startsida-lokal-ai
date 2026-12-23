// Ren datumlogik för vädertemat: årstidens utseende på lövträden och vilka högtider som gäller.

export type Holiday =
  | 'advent'
  | 'lucia'
  | 'christmasEve'
  | 'christmas'
  | 'easter'
  | 'valborg'
  | 'nationalDay'
  | 'midsummer'
  | 'halloween'
  | 'secret'

export type Foliage = {
  leaves: number // 0 kalt … 1 full krona
  birch: [number, number, number]
  rowan: [number, number, number]
  blossom: number // rönnens vita blomklasar
  berries: number
  ripe: number // 0 gröna bär … 1 röda
  falling: number // löv som släpper
}

export type Calendar = {
  foliage: Foliage
  holidays: ReadonlySet<Holiday>
  candles: number // tända adventsljus, 0–4
}

const DAY_MS = 86_400_000

// Dagnummer utan klockslag och sommartid. month är 1–12
function dayNumber(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day) / DAY_MS
}

// 0 = söndag
function weekday(n: number): number {
  return new Date(n * DAY_MS).getUTCDay()
}

// Påskdagen enligt den gregorianska computus-formeln
function easterSunday(year: number): number {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  return dayNumber(year, month, ((h + l - 7 * m + 114) % 31) + 1)
}

// Nyckeldagar under året: [månad, dag, lövmängd, björkens färg, rönnens färg, blom, bär, mognad, lövfall]
type Key = [number, number, number, Foliage['birch'], Foliage['rowan'], number, number, number, number]

const BUD: Foliage['birch'] = [168, 204, 92]
const GREEN: Foliage['birch'] = [96, 152, 66]
const DARK: Foliage['rowan'] = [72, 128, 62]
const YELLOW: Foliage['birch'] = [240, 190, 48]
const RED: Foliage['rowan'] = [196, 66, 42]

const KEYS: Key[] = [
  [1, 15, 0, YELLOW, RED, 0, 0.25, 1, 0],
  [3, 1, 0, BUD, BUD, 0, 0.1, 1, 0],
  [3, 25, 0.12, BUD, BUD, 0, 0, 0, 0],
  [4, 20, 0.4, BUD, BUD, 0, 0, 0, 0],
  [5, 15, 0.85, BUD, GREEN, 1, 0, 0, 0],
  [6, 10, 1, GREEN, DARK, 0.7, 0, 0, 0],
  [7, 5, 1, GREEN, DARK, 0, 0.5, 0, 0],
  [8, 20, 1, GREEN, DARK, 0, 1, 0.7, 0],
  [9, 15, 0.95, [196, 184, 62], [200, 112, 46], 0, 1, 1, 0.3],
  [10, 10, 0.75, YELLOW, RED, 0, 1, 1, 1],
  [11, 10, 0.15, [204, 146, 48], [160, 62, 40], 0, 0.6, 1, 0.5],
  [12, 1, 0, YELLOW, RED, 0, 0.4, 1, 0],
]

// Glider mellan nyckeldagarna så att årstiderna går gradvis över i varandra
function foliageAt(year: number, today: number): Foliage {
  const points = [year - 1, year, year + 1].flatMap((y) => KEYS.map((key) => ({ n: dayNumber(y, key[0], key[1]), key })))
  const next = points.findIndex((p) => p.n > today)
  const a = points[next - 1]
  const b = points[next]
  const t = (today - a.n) / (b.n - a.n)
  const lerp = (from: number, to: number): number => from + (to - from) * t
  const color = (from: Foliage['birch'], to: Foliage['birch']): Foliage['birch'] => [
    lerp(from[0], to[0]),
    lerp(from[1], to[1]),
    lerp(from[2], to[2]),
  ]
  return {
    leaves: lerp(a.key[2], b.key[2]),
    birch: color(a.key[3], b.key[3]),
    rowan: color(a.key[4], b.key[4]),
    blossom: lerp(a.key[5], b.key[5]),
    berries: lerp(a.key[6], b.key[6]),
    ripe: lerp(a.key[7], b.key[7]),
    falling: lerp(a.key[8], b.key[8]),
  }
}

export function calendarAt(ms: number): Calendar {
  const date = new Date(ms)
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const today = dayNumber(year, month, day)
  const holidays = new Set<Holiday>()
  const between = (from: number, to: number): boolean => today >= from && today <= to

  // Fjärde advent är sista söndagen före juldagen
  const christmasDay = dayNumber(year, 12, 25)
  const firstAdvent = christmasDay - (weekday(christmasDay) || 7) - 21
  const advent = between(firstAdvent, dayNumber(year, 12, 24))
  const candles = advent ? Math.min(4, Math.floor((today - firstAdvent) / 7) + 1) : 0
  if (advent) holidays.add('advent')
  // Julpyntet står kvar till tjugondag Knut
  if (today >= firstAdvent || (month === 1 && day <= 13)) holidays.add('christmas')
  if (month === 12 && day === 13) holidays.add('lucia')
  if (month === 12 && day === 24) holidays.add('christmasEve')

  const easter = easterSunday(year)
  if (between(easter - 3, easter + 1)) holidays.add('easter') // skärtorsdag–annandag påsk
  if ((month === 4 && day === 30) || (month === 5 && day === 1)) holidays.add('valborg')
  if (month === 6 && day === 6) holidays.add('nationalDay')

  // Midsommarafton är fredagen 19–25 juni, pyntet står över helgen
  const june19 = dayNumber(year, 6, 19)
  const midsummerEve = june19 + ((5 - weekday(june19) + 7) % 7)
  if (between(midsummerEve, midsummerEve + 2)) holidays.add('midsummer')

  if ((month === 10 && day >= 29) || (month === 11 && day === 1)) holidays.add('halloween')
  if (month === 4 && day === 4) holidays.add('secret')

  return { foliage: foliageAt(year, today), holidays, candles }
}
