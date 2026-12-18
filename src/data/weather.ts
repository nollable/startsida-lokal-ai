import type { WeatherLocation } from '../types'

// Platsen som används när webbläsarens position inte finns eller är avstängd.
// Vill du ha en egen plats utan att den hamnar i repot: skapa
// src/data/weather.private.ts (gitignorad) med
//   export const WEATHER_LOCATION = { name: 'Min ort', lat: 59.33, lon: 18.07 }
const STOCKHOLM: WeatherLocation = { name: 'Stockholm', lat: 59.33, lon: 18.07 }

const privateFiles = import.meta.glob<{ WEATHER_LOCATION?: WeatherLocation }>(
  './weather.private.ts',
  { eager: true }
)

export const DEFAULT_LOCATION: WeatherLocation =
  Object.values(privateFiles)[0]?.WEATHER_LOCATION ?? STOCKHOLM
