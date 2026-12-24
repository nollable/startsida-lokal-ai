// Ren logik för SMHI-prognosen: typer, symboler, tider och uträkningar.
// Inget här läser från nätet eller lagringen, så allt går att testa direkt.

import type { TFunction } from 'i18next'

const TZ = 'Europe/Stockholm'
export const HOUR_COUNT = 6
export const DAY_COUNT = 5

export const SMHI_PARAMS =
  'air_temperature,symbol_code,wind_speed,wind_speed_of_gust,probability_of_precipitation,precipitation_amount_mean'

// En timme i SMHI:s prognos (bara parametrarna vi ber om)
export type SmhiPost = {
  time: string
  data: {
    air_temperature: number
    symbol_code: number
    wind_speed: number
    wind_speed_of_gust?: number
    probability_of_precipitation?: number
    precipitation_amount_mean?: number
  }
}

// Vädersymbolerna 1-27 i ord. t skickas in, så att filen inte beror på valt språk
export function symbolText(code: number, t: TFunction): string {
  return t(`weather.symbol.${code as 1}`, { defaultValue: t('weather.unknown') })
}

// Köldeffekt (wind chill). Gäller bara under 10° och när det blåser.
export function feelsLike(tempC: number, windMs: number): number {
  const v = windMs * 3.6 // km/h
  if (tempC > 10 || v < 4.8) return tempC
  return 13.12 + 0.6215 * tempC - 11.37 * Math.pow(v, 0.16) + 0.3965 * tempC * Math.pow(v, 0.16)
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100
}

// "Stockholms kommun" -> "Stockholm", "Solna kommun" -> "Solna"
export function shortPlaceName(name: string): string {
  return name.replace(/s? kommun$/i, '')
}

// ---------- Tid (alltid svensk tid) ----------

export const timeFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TZ,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

// Används bara för att räkna, visas aldrig. sv-SE ska stå kvar oavsett språk
const dayHourFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})

// { day: 'ÅÅÅÅ-MM-DD', hour: 0-23 } i svensk tid
export function stockholmParts(date: Date): { day: string; hour: number } {
  const p: Record<string, string> = {}
  for (const { type, value } of dayHourFormat.formatToParts(date)) p[type] = value
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) }
}

// "Nu-timmen": minut 0-39 ger innevarande timme, minut 40-59 nästa timme
export function currentHourStart(ms: number): number {
  const d = new Date(ms)
  const bump = d.getMinutes() >= 40
  d.setMinutes(0, 0, 0)
  return d.getTime() + (bump ? 60 * 60 * 1000 : 0)
}

export function findIndexForHour(data: SmhiPost[], hourStart: number): number {
  const index = data.findIndex(post => Date.parse(post.time) >= hourStart)
  return index === -1 ? data.length - 1 : index
}

// ---------- Det som visas ----------

const WINDY = 8 // m/s, från frisk vind får ikonen en vindslinga

export type HourView = {
  key: string
  label: string
  code: number
  night: boolean
  windy: boolean
  temp: string
  precip: string
  dry: boolean // ingen risk för nederbörd
}
export type DayView = {
  key: string
  label: string
  code: number
  symbol: string
  min: number
  max: number
  // stapelns start och slut i procent av veckans min-max (för stapeln)
  from: number
  to: number
}

export type WeatherView = {
  temp: string
  cold: boolean
  code: number
  night: boolean
  windy: boolean
  symbol: string
  wind: string
  feels: string | null // null om den inte skiljer minst en grad
  hours: HourView[]
  days: DayView[]
}

// Min/max och symbol (helst kl 12) per dag, från idag och framåt
export function dailyForecast(data: SmhiPost[], now: number, t: TFunction): DayView[] {
  const groups = new Map<string, { post: SmhiPost; hour: number }[]>()
  for (const post of data) {
    const { day, hour } = stockholmParts(new Date(post.time))
    const list = groups.get(day) ?? []
    list.push({ post, hour })
    groups.set(day, list)
  }

  const weekdayFormat = new Intl.DateTimeFormat(t('locale'), { timeZone: TZ, weekday: 'short' })
  const today = stockholmParts(new Date(now)).day
  const days: DayView[] = []

  for (const [day, posts] of groups) {
    if (day < today) continue
    if (days.length >= DAY_COUNT) break

    const temps = posts.map(({ post }) => post.data.air_temperature)
    const noon = posts.find(({ hour }) => hour === 12)
    const symbol = (noon ?? posts[0]).post.data.symbol_code

    days.push({
      key: day,
      label: day === today ? t('weather.today') : weekdayFormat.format(new Date(posts[0].post.time)),
      code: symbol,
      symbol: symbolText(symbol, t),
      min: Math.round(Math.min(...temps)),
      max: Math.round(Math.max(...temps)),
      from: 0,
      to: 100,
    })
  }

  // Placera varje dags stapel inom veckans lägsta och högsta temperatur
  const low = Math.min(...days.map(d => d.min))
  const high = Math.max(...days.map(d => d.max))
  const span = Math.max(high - low, 1)
  return days.map(d => ({
    ...d,
    from: ((d.min - low) / span) * 100,
    to: ((d.max - low) / span) * 100,
  }))
}

// Räknar fram allt widgeten visar, utifrån prognosen och klockan
// isNight avgör om ikonerna visar sol eller måne
export function buildWeatherView(
  data: SmhiPost[],
  now: number,
  isNight: (ms: number) => boolean,
  t: TFunction,
): WeatherView {
  const index = findIndexForHour(data, currentHourStart(now))
  const current = data[index].data
  const temp = Math.round(current.air_temperature)
  const wind = current.wind_speed
  const feels = feelsLike(current.air_temperature, wind)

  const hours = data.slice(index, index + HOUR_COUNT).map((post, i) => {
    const risk = post.data.probability_of_precipitation
    return {
      key: post.time,
      label: i === 0 ? t('weather.now') : timeFormat.format(new Date(post.time)),
      code: post.data.symbol_code,
      night: isNight(Date.parse(post.time)),
      windy: post.data.wind_speed >= WINDY,
      temp: `${Math.round(post.data.air_temperature)}°`,
      precip: Number.isFinite(risk) ? `${Math.round(risk as number)}%` : '–',
      dry: !risk,
    }
  })

  return {
    temp: `${temp}°`,
    cold: temp < 0,
    code: current.symbol_code,
    night: isNight(now),
    windy: wind >= WINDY,
    symbol: symbolText(current.symbol_code, t),
    wind: Number.isFinite(wind) ? t('weather.wind', { speed: wind }) : t('weather.windUnknown'),
    feels:
      Math.abs(feels - current.air_temperature) >= 1
        ? t('weather.feelsLike', { temp: Math.round(feels) })
        : null,
    hours,
    days: dailyForecast(data, now, t),
  }
}
