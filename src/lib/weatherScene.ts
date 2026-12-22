// Ren logik för vädertemat: scen (väder + tid på dygnet), solens tider och glidning.
// Inget här läser från React, lagringen eller nätet. Solformeln är NOAA:s förenklade variant.

import type { SmhiPost } from './smhi'

export type WeatherScene = {
  cloud: number // 0 klart … 1 mulet
  rain: number // regnintensitet
  snow: number // snöintensitet (snöblandat = både rain och snow)
  wind: number // medelvind, wind_speed / 15 m/s, max 1
  gust: number // byighet, (gust - wind) / 10 m/s, max 1
  thunder: number // 0 eller 1, hur ofta det blixtrar
  fog: number // dimma
  dayTime: number // 0–6 runt dygnet: 0 natt, 1 morgon, 2 förmiddag, 3 dag,
  // 4 eftermiddag, 5 kväll, 6 = natt igen (samma som 0)
  night: number // 0 ljust … 1 mörkt, härlett från dayTime, styr stjärnor och mörkare moln
}

export type SkyColor = { top: string; horizon: string }

export type SunTimes = { sunrise: number; noon: number; sunset: number } | 'polarNight' | 'midnightSun'

export const CLEAR_SCENE: WeatherScene = {
  cloud: 0,
  rain: 0,
  snow: 0,
  wind: 0,
  gust: 0,
  thunder: 0,
  fog: 0,
  dayTime: 3,
  night: 0,
}

const DAY_MS = 86_400_000
const MIN_MS = 60_000
const RAD = Math.PI / 180
const LON_MS = 4 * MIN_MS // solen går 4 minuter per grad longitud

// ---------- Hjälp ----------

function clamp01(n: number): number {
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0
}

// Håller ett dygnsvärde i 0–6 (6 = 0)
function wrapDay(d: number): number {
  return ((d % 6) + 6) % 6
}

// ---------- Solen ----------

// Lokal dag (heltal) för platsen. Lokal tid = UTC + longitud * 4 min
function localDayIndex(lon: number, ms: number): number {
  return Math.floor((ms + lon * LON_MS) / DAY_MS)
}

// Deklination (radianer) och tidsekvation (minuter) för ett UTC-ögonblick
function solarParams(ms: number): { decl: number; eot: number } {
  const t = (ms / DAY_MS + 2440587.5 - 2451545) / 36525 // juliansk århundrade från J2000
  const l0 = 280.46646 + t * (36000.76983 + t * 0.0003032) // medelsolens longitud, grader
  const m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RAD // medelanomali
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t) // banans excentricitet
  const c =
    Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m) * 0.000289
  const omega = (125.04 - 1934.136 * t) * RAD
  const apparent = (l0 + c - 0.00569 - 0.00478 * Math.sin(omega)) * RAD
  const obliq =
    (23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(omega)) *
    RAD
  const decl = Math.asin(Math.sin(obliq) * Math.sin(apparent))

  const y = Math.tan(obliq / 2) ** 2
  const l0r = l0 * RAD
  const eot =
    4 *
    ((y * Math.sin(2 * l0r) -
      2 * e * Math.sin(m) +
      4 * e * y * Math.sin(m) * Math.cos(2 * l0r) -
      0.5 * y * y * Math.sin(4 * l0r) -
      1.25 * e * e * Math.sin(2 * m)) /
      RAD)
  return { decl, eot }
}

// Soltider för en lokal dag. Solens högsta punkt ligger kl 12 lokal tid minus tidsekvationen
function solarDay(lat: number, lon: number, day: number): SunTimes {
  const start = day * DAY_MS
  const { decl, eot } = solarParams(start + 720 * MIN_MS)
  const noon = start + (720 - 4 * lon - eot) * MIN_MS

  // Timvinkel vid soluppgång/solnedgång, med -0.833° för refraktion och solskivans radie
  const latR = lat * RAD
  const cosH =
    (Math.sin(-0.833 * RAD) - Math.sin(latR) * Math.sin(decl)) / (Math.cos(latR) * Math.cos(decl))
  if (cosH > 1) return 'polarNight'
  if (cosH < -1) return 'midnightSun'

  const halfDay = (Math.acos(cosH) / RAD) * 4 * MIN_MS
  return { sunrise: noon - halfDay, noon, sunset: noon + halfDay }
}

// Soluppgång, solens högsta punkt och solnedgång för den lokala dagen i ms
export function sunTimes(lat: number, lon: number, ms: number): SunTimes {
  return solarDay(lat, lon, localDayIndex(lon, ms))
}

// Tid på dygnet (0–6). Linjärt mellan sex punkter: natt, soluppgång, mitt på morgonen,
// solar noon, mitt på eftermiddagen och solnedgång. Natt-punkten ligger mitt mellan solnedgång och nästa soluppgång
export function dayTimeAt(lat: number, lon: number, ms: number): number {
  const today = localDayIndex(lon, ms)
  const current = solarDay(lat, lon, today)
  if (current === 'polarNight') return 0
  if (current === 'midnightSun') return 3

  // Soltider från två dygn före till en dag efter. Polardygn hoppas över
  const days = new Map<number, Extract<SunTimes, object>>()
  for (let d = today - 2; d <= today + 1; d++) {
    const s = solarDay(lat, lon, d)
    if (typeof s === 'object') days.set(d, s)
  }

  // Punkter i tidsordning. Värdena räknas upp så att de är sammanhängande över dygnsgränser:
  // dagen 'today' har värden 0–6 och varje dag före/efter förskjuts med 6
  const points: { t: number; v: number }[] = []
  for (let d = today - 1; d <= today + 1; d++) {
    const cur = days.get(d)
    if (!cur) continue
    const prev = days.get(d - 1)
    const off = 6 * (d - today)
    if (prev) points.push({ t: (prev.sunset + cur.sunrise) / 2, v: off }) // natt
    points.push(
      { t: cur.sunrise, v: off + 1 },
      { t: (cur.sunrise + cur.noon) / 2, v: off + 2 },
      { t: cur.noon, v: off + 3 },
      { t: (cur.noon + cur.sunset) / 2, v: off + 4 },
      { t: cur.sunset, v: off + 5 },
    )
  }

  if (points.length === 0) return 0
  if (ms <= points[0].t) return wrapDay(points[0].v)
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    if (ms < b.t) return wrapDay(a.v + ((b.v - a.v) * (ms - a.t)) / (b.t - a.t))
  }
  return wrapDay(points[points.length - 1].v)
}

// Natt 1 vid 0 och 6, 0 mellan 1.5 och 4.5, linjärt däremellan
export function nightFromDayTime(dayTime: number): number {
  const d = wrapDay(dayTime)
  if (d <= 1.5) return 1 - d / 1.5
  if (d >= 4.5) return (d - 4.5) / 1.5
  return 0
}

// Sant från solnedgång till soluppgång
export function isDark(lat: number, lon: number, ms: number): boolean {
  const d = dayTimeAt(lat, lon, ms)
  return d < 1 || d >= 5
}

// ---------- Väder ----------

type Layers = Pick<WeatherScene, 'cloud' | 'rain' | 'snow' | 'thunder' | 'fog'>

// Mappning symbol_code → lager. Lager som inte står här är 0
const SYMBOL_LAYERS: Partial<Record<number, Partial<Layers>>> = {
  1: { cloud: 0 },
  2: { cloud: 0.2 },
  3: { cloud: 0.4 },
  4: { cloud: 0.6 },
  5: { cloud: 0.8 },
  6: { cloud: 1 },
  7: { cloud: 0.7, fog: 1 },
  8: { cloud: 0.6, rain: 0.3 },
  9: { cloud: 0.7, rain: 0.6 },
  10: { cloud: 0.8, rain: 1 },
  11: { cloud: 0.9, rain: 0.7, thunder: 1 },
  12: { cloud: 0.7, rain: 0.2, snow: 0.2 },
  13: { cloud: 0.8, rain: 0.4, snow: 0.4 },
  14: { cloud: 0.9, rain: 0.6, snow: 0.6 },
  15: { cloud: 0.6, snow: 0.3 },
  16: { cloud: 0.7, snow: 0.6 },
  17: { cloud: 0.8, snow: 1 },
  18: { cloud: 1, rain: 0.3 },
  19: { cloud: 1, rain: 0.6 },
  20: { cloud: 1, rain: 1 },
  21: { cloud: 1, rain: 0.8, thunder: 1 },
  22: { cloud: 1, rain: 0.2, snow: 0.2 },
  23: { cloud: 1, rain: 0.4, snow: 0.4 },
  24: { cloud: 1, rain: 0.6, snow: 0.6 },
  25: { cloud: 1, snow: 0.3 },
  26: { cloud: 1, snow: 0.6 },
  27: { cloud: 1, snow: 1 },
}

// Okänd symbolkod: halvmulet, inget annat
const UNKNOWN_LAYERS: Partial<Layers> = { cloud: 0.5 }

// En SMHI-timme + plats och tid → scen. Vädervärden klampas till 0–1
export function sceneFromWeather(post: SmhiPost, lat: number, lon: number, ms: number): WeatherScene {
  const layers: Layers = {
    cloud: 0,
    rain: 0,
    snow: 0,
    thunder: 0,
    fog: 0,
    ...(SYMBOL_LAYERS[post.data.symbol_code] ?? UNKNOWN_LAYERS),
  }

  const windSpeed = post.data.wind_speed
  const gustSpeed = post.data.wind_speed_of_gust ?? windSpeed
  const dayTime = dayTimeAt(lat, lon, ms)

  return {
    cloud: clamp01(layers.cloud),
    rain: clamp01(layers.rain),
    snow: clamp01(layers.snow),
    wind: clamp01(windSpeed / 15),
    gust: clamp01((gustSpeed - windSpeed) / 10),
    thunder: clamp01(layers.thunder),
    fog: clamp01(layers.fog),
    dayTime,
    night: nightFromDayTime(dayTime),
  }
}

// ---------- Glidning ----------

// Kortaste skillnaden från a till b på dygnscirkeln, i -3…3
function shortestDayDiff(a: number, b: number): number {
  return ((((b - a + 3) % 6) + 6) % 6) - 3
}

// Glider scenen mot målet. Varje fält: v += (mål - v) * (1 - exp(-dt / tau))
export function approachScene(
  current: WeatherScene,
  target: WeatherScene,
  dtSeconds: number,
  tau = 4,
): WeatherScene {
  const k = 1 - Math.exp(-dtSeconds / tau)
  const glide = (from: number, to: number): number => from + (to - from) * k

  const dayTime = wrapDay(current.dayTime + shortestDayDiff(current.dayTime, target.dayTime) * k)

  return {
    cloud: glide(current.cloud, target.cloud),
    rain: glide(current.rain, target.rain),
    snow: glide(current.snow, target.snow),
    wind: glide(current.wind, target.wind),
    gust: glide(current.gust, target.gust),
    thunder: glide(current.thunder, target.thunder),
    fog: glide(current.fog, target.fog),
    dayTime,
    night: nightFromDayTime(dayTime),
  }
}

// ---------- Färger ----------

// Klar himmel, topp → horisont. Index 0–5 motsvarar dayTime-punkterna natt … kväll
export const SKY_COLORS: readonly SkyColor[] = [
  { top: '#0a1024', horizon: '#1a2340' }, // 0 natt
  { top: '#3b4a7a', horizon: '#f2a27a' }, // 1 morgon
  { top: '#4a86c5', horizon: '#bcd9ef' }, // 2 förmiddag
  { top: '#3f7fd0', horizon: '#a9d2f2' }, // 3 dag
  { top: '#4a7fc0', horizon: '#d8c9a8' }, // 4 eftermiddag
  { top: '#2c2f5e', horizon: '#f08a5d' }, // 5 kväll
]
