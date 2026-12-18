// Ren logik för SMHI-prognosen: typer, symboler, tider och uträkningar.
// Inget här läser från nätet eller lagringen, så allt går att testa direkt.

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

const SYMBOLS: Record<number, string> = {
  1: 'Klart',
  2: 'Lätt molnighet',
  3: 'Halvklart',
  4: 'Molnigt',
  5: 'Mycket moln',
  6: 'Mulet',
  7: 'Dimma',
  8: 'Lätt regnskur',
  9: 'Regnskur',
  10: 'Kraftig regnskur',
  11: 'Åskskur',
  12: 'Lätt by av regn och snö',
  13: 'By av regn och snö',
  14: 'Kraftig by av regn och snö',
  15: 'Lätt snöby',
  16: 'Snöby',
  17: 'Kraftig snöby',
  18: 'Lätt regn',
  19: 'Regn',
  20: 'Kraftigt regn',
  21: 'Åska',
  22: 'Lätt snöblandat regn',
  23: 'Snöblandat regn',
  24: 'Kraftigt snöblandat regn',
  25: 'Lätt snöfall',
  26: 'Snöfall',
  27: 'Ymnigt snöfall',
}

export function symbolText(code: number): string {
  return SYMBOLS[code] ?? 'Okänd'
}

// Font Awesome-ikon för en SMHI-symbolkod
export function weatherIcon(code: number): string {
  if (code === 1) return 'fa-sun'
  if (code === 2 || code === 3) return 'fa-cloud-sun'
  if (code === 7) return 'fa-smog'
  if ([8, 12, 13, 14, 18, 22, 23, 24].includes(code)) return 'fa-cloud-rain'
  if ([9, 10, 19, 20].includes(code)) return 'fa-cloud-showers-heavy'
  if (code === 11 || code === 21) return 'fa-cloud-bolt'
  if ([15, 16, 17, 25, 26, 27].includes(code)) return 'fa-snowflake'
  return 'fa-cloud'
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

const dayHourFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})

const weekdayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'short' })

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

export type HourView = {
  key: string
  label: string
  icon: string
  temp: string
  precip: string
  dry: boolean // ingen risk för nederbörd
}
export type DayView = {
  key: string
  label: string
  icon: string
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
  icon: string
  symbol: string
  wind: string
  feels: string | null // null om den inte skiljer minst en grad
  hours: HourView[]
  days: DayView[]
}

// Min/max och symbol (helst kl 12) per dag, från idag och framåt
export function dailyForecast(data: SmhiPost[], now: number): DayView[] {
  const groups = new Map<string, { post: SmhiPost; hour: number }[]>()
  for (const post of data) {
    const { day, hour } = stockholmParts(new Date(post.time))
    const list = groups.get(day) ?? []
    list.push({ post, hour })
    groups.set(day, list)
  }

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
      label: day === today ? 'Idag' : weekdayFormat.format(new Date(posts[0].post.time)),
      icon: weatherIcon(symbol),
      symbol: symbolText(symbol),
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
export function buildWeatherView(data: SmhiPost[], now: number): WeatherView {
  const index = findIndexForHour(data, currentHourStart(now))
  const current = data[index].data
  const temp = Math.round(current.air_temperature)
  const wind = current.wind_speed
  const feels = feelsLike(current.air_temperature, wind)

  const hours = data.slice(index, index + HOUR_COUNT).map((post, i) => {
    const risk = post.data.probability_of_precipitation
    return {
      key: post.time,
      label: i === 0 ? 'Nu' : timeFormat.format(new Date(post.time)),
      icon: weatherIcon(post.data.symbol_code),
      temp: `${Math.round(post.data.air_temperature)}°`,
      precip: Number.isFinite(risk) ? `${Math.round(risk as number)}%` : '–',
      dry: !risk,
    }
  })

  return {
    temp: `${temp}°`,
    cold: temp < 0,
    icon: weatherIcon(current.symbol_code),
    symbol: symbolText(current.symbol_code),
    wind: Number.isFinite(wind) ? `Vind ${wind} m/s` : 'Vind –',
    feels:
      Math.abs(feels - current.air_temperature) >= 1 ? `känns som ${Math.round(feels)}°` : null,
    hours,
    days: dailyForecast(data, now),
  }
}
