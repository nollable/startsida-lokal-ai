// Allt vädret behöver från omvärlden: position, ortnamn, SMHI och cache.
// Cachen ligger per position i localStorage, så sidan kan visa vädret
// direkt när den öppnas och klarar sig om SMHI inte svarar.

import { DEFAULT_LOCATION } from '../data/weather'
import type { WeatherLocation } from '../types'
import { round2, shortPlaceName, SMHI_PARAMS, type SmhiPost } from './smhi'

// Sparas som namn när ortnamnet är okänt. Widgeten visar det på valt språk
export const UNKNOWN_PLACE = 'Min plats'

export const REFRESH_INTERVAL = 30 * 60 * 1000 // 30 minuter
export const STALE_AFTER = 2 * 60 * 60 * 1000 // 2 timmar
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000 // gamla platser rensas efter ett dygn

const WEATHER_CACHE_PREFIX = 'weather_cache_'
const PLACE_CACHE_PREFIX = 'weather_place_'
const LAST_LOCATION_KEY = 'weather_last_location'

export type Place = WeatherLocation & { isGeo: boolean }

export type WeatherResult = {
  place: Place
  timestamp: number
  data: SmhiPost[]
}

type CacheEntry = { timestamp: number; data: SmhiPost[] }

// ---------- Lagring ----------

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch (e) {
    console.warn('Kunde inte spara vädret:', e)
  }
}

function placeKey(lat: number, lon: number) {
  return `${lat.toFixed(2)}_${lon.toFixed(2)}`
}

function readCache(place: WeatherLocation): CacheEntry | null {
  const entry = readJson(WEATHER_CACHE_PREFIX + placeKey(place.lat, place.lon)) as CacheEntry | null
  if (entry && typeof entry.timestamp === 'number' && Array.isArray(entry.data) && entry.data.length) {
    return entry
  }
  return null
}

function pruneCache() {
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(WEATHER_CACHE_PREFIX)) keys.push(key)
    }
    for (const key of keys) {
      const entry = readJson(key) as Partial<CacheEntry> | null
      if (Date.now() - (entry?.timestamp ?? 0) > CACHE_MAX_AGE) localStorage.removeItem(key)
    }
  } catch {
    // ignoreras
  }
}

function writeCache(place: WeatherLocation, entry: CacheEntry) {
  pruneCache()
  write(WEATHER_CACHE_PREFIX + placeKey(place.lat, place.lon), JSON.stringify(entry))
}

// Senast visade plats och väder, så widgeten kan visas direkt vid start
export function readLastResult(): WeatherResult | null {
  const place = readJson(LAST_LOCATION_KEY) as Place | null
  if (
    !place ||
    typeof place.name !== 'string' ||
    !Number.isFinite(place.lat) ||
    !Number.isFinite(place.lon)
  ) {
    return null
  }
  const cached = readCache(place)
  return cached ? { place, ...cached } : null
}

export function saveLastPlace(place: Place) {
  write(LAST_LOCATION_KEY, JSON.stringify(place))
}

// ---------- Plats ----------

function defaultPlace(): Place {
  return {
    name: DEFAULT_LOCATION.name,
    lat: round2(DEFAULT_LOCATION.lat),
    lon: round2(DEFAULT_LOCATION.lon),
    isGeo: false,
  }
}

function getPosition(): Promise<GeolocationCoordinates | null> {
  return new Promise(resolve => {
    if (!('geolocation' in navigator)) {
      resolve(null)
      return
    }
    // Spärr om ingen svarar på frågan om platsåtkomst
    const guard = setTimeout(() => resolve(null), 10000)
    navigator.geolocation.getCurrentPosition(
      pos => {
        clearTimeout(guard)
        resolve(pos.coords)
      },
      () => {
        clearTimeout(guard)
        resolve(null)
      },
      { timeout: 8000, maximumAge: 60 * 60 * 1000 }
    )
  })
}

type ReverseGeocode = { locality?: string; city?: string }

async function getPlaceName(lat: number, lon: number): Promise<string> {
  const key = PLACE_CACHE_PREFIX + placeKey(lat, lon)
  try {
    const cached = localStorage.getItem(key)
    if (cached) return shortPlaceName(cached)
  } catch {
    // ignoreras
  }

  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=sv`
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const json = (await response.json()) as ReverseGeocode
    const name = shortPlaceName(json.locality || json.city || UNKNOWN_PLACE)
    write(key, name)
    return name
  } catch (e) {
    console.warn('Kunde inte hämta ortnamn:', e)
    return UNKNOWN_PLACE
  }
}

async function resolvePlace(useGeo: boolean): Promise<Place> {
  if (!useGeo) return defaultPlace()
  const coords = await getPosition()
  if (!coords) return defaultPlace()
  const lat = round2(coords.latitude)
  const lon = round2(coords.longitude)
  return { name: await getPlaceName(lat, lon), lat, lon, isGeo: true }
}

// ---------- SMHI ----------

async function fetchSmhi(place: WeatherLocation): Promise<SmhiPost[]> {
  const url = `https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/${place.lon}/lat/${place.lat}/data.json?parameters=${SMHI_PARAMS}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`SMHI svarade ${response.status}`)
  const json = (await response.json()) as { timeSeries?: SmhiPost[] }
  if (!Array.isArray(json.timeSeries) || !json.timeSeries.length) {
    throw new Error('SMHI gav ingen prognos')
  }
  return json.timeSeries
}

// Färsk cache används direkt. Annars hämtas ny data, och misslyckas det
// används äldre cache för samma plats om den finns.
async function getWeatherFor(place: Place, force: boolean): Promise<WeatherResult | null> {
  const cached = readCache(place)
  if (!force && cached && Date.now() - cached.timestamp < REFRESH_INTERVAL) {
    return { place, ...cached }
  }
  try {
    const entry = { timestamp: Date.now(), data: await fetchSmhi(place) }
    writeCache(place, entry)
    return { place, ...entry }
  } catch (e) {
    console.warn('Kunde inte hämta väderdata:', e)
    return cached ? { place, ...cached } : null
  }
}

// Hämta vädret för rätt plats. Utanför SMHI:s täckning (eller annat fel
// för egen position) faller den tillbaka på standardplatsen.
export async function loadWeather(useGeo: boolean, force: boolean): Promise<WeatherResult | null> {
  const place = await resolvePlace(useGeo)
  const result = await getWeatherFor(place, force)
  if (result || !place.isGeo) return result
  return getWeatherFor(defaultPlace(), force)
}
