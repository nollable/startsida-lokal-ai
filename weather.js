/* global WEATHER_CONFIG */

// Väderwidgeten. Platsen kommer från webbläsaren om användaren tillåter det,
// annars från WEATHER_CONFIG (weather-config.js, ev. överskriven av
// weather-config.private.js).

const WEATHER_TZ = 'Europe/Stockholm'
const WEATHER_CACHE_PREFIX = 'weather_cache_'
const PLACE_CACHE_PREFIX = 'weather_place_'
const LAST_LOCATION_KEY = 'weather_last_location'
const OLD_CACHE_KEY = 'weather_cache'
const REFRESH_INTERVAL = 30 * 60 * 1000 // 30 minuter
const STALE_AFTER = 2 * 60 * 60 * 1000 // 2 timmar
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000 // rensa gamla platser efter ett dygn
const HOUR_COUNT = 6
const DAY_COUNT = 5
const SMHI_PARAMS =
  'air_temperature,symbol_code,wind_speed,wind_speed_of_gust,probability_of_precipitation,precipitation_amount_mean'

const SYMBOLS = {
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

function getWeatherIcon(code) {
  switch (code) {
    case 1:
      return 'fa-sun'
    case 2:
    case 3:
      return 'fa-cloud-sun'
    case 4:
    case 5:
    case 6:
      return 'fa-cloud'
    case 7:
      return 'fa-smog'
    case 8:
    case 12:
    case 13:
    case 14:
    case 18:
    case 22:
    case 23:
    case 24:
      return 'fa-cloud-rain'
    case 9:
    case 10:
    case 19:
    case 20:
      return 'fa-cloud-showers-heavy'
    case 11:
    case 21:
      return 'fa-cloud-bolt'
    case 15:
    case 16:
    case 17:
    case 25:
    case 26:
    case 27:
      return 'fa-snowflake'
    default:
      return 'fa-cloud'
  }
}

function feelsLike(tempC, windMs) {
  const V = windMs * 3.6 // km/h
  if (tempC > 10 || V < 4.8) {
    return tempC
  }
  const feels =
    13.12 +
    0.6215 * tempC -
    11.37 * Math.pow(V, 0.16) +
    0.3965 * tempC * Math.pow(V, 0.16)
  return feels
}

// ---------- Tid (alltid svensk tid, utan new Date(toLocaleString(...))) ----------

const timeFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: WEATHER_TZ,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const dayHourFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: WEATHER_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})

const weekdayFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: WEATHER_TZ,
  weekday: 'short',
})

// Ger { day: 'ÅÅÅÅ-MM-DD', hour: 0–23 } i svensk tid
function stockholmParts(date) {
  const p = {}
  for (const { type, value } of dayHourFormat.formatToParts(date)) {
    p[type] = value
  }
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) }
}

// "Nu-timmen": minut 0–39 → innevarande timme, minut 40–59 → nästa timme
function currentHourStart(ms) {
  const d = new Date(ms)
  const bump = d.getMinutes() >= 40
  d.setMinutes(0, 0, 0)
  return d.getTime() + (bump ? 60 * 60 * 1000 : 0)
}

function findIndexForHour(data, hourStart) {
  const index = data.findIndex(post => Date.parse(post.time) >= hourStart)
  return index === -1 ? data.length - 1 : index
}

// ---------- Lagring ----------

function storageGet(key) {
  try {
    return localStorage.getItem(key)
  } catch (e) {
    return null
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch (e) {
    console.warn('Kunde inte spara i localStorage:', e)
  }
}

function storageRemove(key) {
  try {
    localStorage.removeItem(key)
  } catch (e) {
    // ignoreras
  }
}

// ---------- Plats ----------

function round2(n) {
  return Math.round(n * 100) / 100
}

function locationKey(loc) {
  return `${loc.lat.toFixed(2)}_${loc.lon.toFixed(2)}`
}

function defaultLocation() {
  return {
    name: WEATHER_CONFIG.name,
    lat: round2(WEATHER_CONFIG.lat),
    lon: round2(WEATHER_CONFIG.lon),
    isGeo: false,
  }
}

function getPosition() {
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

// "Stockholms kommun" -> "Stockholm", "Solna kommun" -> "Solna"
function shortPlaceName(name) {
  return name.replace(/s? kommun$/i, '')
}

async function getPlaceName(lat, lon) {
  const key = PLACE_CACHE_PREFIX + `${lat.toFixed(2)}_${lon.toFixed(2)}`
  const cached = storageGet(key)
  if (cached) return shortPlaceName(cached)

  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=sv`
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const json = await response.json()
    const name = shortPlaceName(json.locality || json.city || 'Min plats')
    storageSet(key, name)
    return name
  } catch (e) {
    console.warn('Kunde inte hämta ortnamn:', e)
    return 'Min plats'
  }
}

async function resolveLocation() {
  if (!WEATHER_CONFIG.useGeolocation) return defaultLocation()
  const coords = await getPosition()
  if (!coords) return defaultLocation()
  const lat = round2(coords.latitude)
  const lon = round2(coords.longitude)
  return { name: await getPlaceName(lat, lon), lat, lon, isGeo: true }
}

function readLastLocation() {
  try {
    const loc = JSON.parse(storageGet(LAST_LOCATION_KEY))
    if (loc && typeof loc.name === 'string' && Number.isFinite(loc.lat) && Number.isFinite(loc.lon)) {
      return loc
    }
  } catch (e) {
    // ogiltig post, ignoreras
  }
  return null
}

// ---------- Väderdata (cache per position) ----------

function readWeatherCache(loc) {
  try {
    const entry = JSON.parse(storageGet(WEATHER_CACHE_PREFIX + locationKey(loc)))
    if (entry && entry.timestamp && Array.isArray(entry.data) && entry.data.length) {
      return entry
    }
  } catch (e) {
    // ogiltig cache, ignoreras
  }
  return null
}

function pruneWeatherCache() {
  try {
    const keys = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(WEATHER_CACHE_PREFIX)) keys.push(key)
    }
    keys.forEach(key => {
      let timestamp = 0
      try {
        timestamp = JSON.parse(localStorage.getItem(key)).timestamp || 0
      } catch (e) {
        // trasig post tas bort
      }
      if (Date.now() - timestamp > CACHE_MAX_AGE) localStorage.removeItem(key)
    })
  } catch (e) {
    // ignoreras
  }
}

function writeWeatherCache(loc, entry) {
  pruneWeatherCache()
  storageSet(WEATHER_CACHE_PREFIX + locationKey(loc), JSON.stringify(entry))
}

async function fetchSmhi(loc) {
  const url = `https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/${loc.lon}/lat/${loc.lat}/data.json?parameters=${SMHI_PARAMS}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`SMHI svarade ${response.status}`)
  const json = await response.json()
  if (!Array.isArray(json.timeSeries) || !json.timeSeries.length) {
    throw new Error('SMHI gav ingen prognos')
  }
  return json.timeSeries
}

// Färsk cache → används direkt. Annars hämtas ny data; misslyckas det
// används äldre cache för samma plats om den finns.
async function getWeatherFor(loc, force) {
  const cached = readWeatherCache(loc)
  if (!force && cached && Date.now() - cached.timestamp < REFRESH_INTERVAL) {
    return { location: loc, timestamp: cached.timestamp, data: cached.data }
  }
  try {
    const data = await fetchSmhi(loc)
    const entry = { timestamp: Date.now(), data }
    writeWeatherCache(loc, entry)
    return { location: loc, timestamp: entry.timestamp, data }
  } catch (e) {
    console.warn('Kunde inte hämta väderdata:', e)
    return cached ? { location: loc, timestamp: cached.timestamp, data: cached.data } : null
  }
}

// ---------- Dagsprognos ----------

function getDailyForecast(timeSeries) {
  const groups = new Map()
  timeSeries.forEach(post => {
    const { day, hour } = stockholmParts(new Date(post.time))
    if (!groups.has(day)) groups.set(day, [])
    groups.get(day).push({ post, hour })
  })

  const today = stockholmParts(new Date()).day
  const days = []

  for (const [day, posts] of groups) {
    if (day < today) continue
    if (days.length >= DAY_COUNT) break

    let min = Infinity
    let max = -Infinity
    let symbol = null
    posts.forEach(({ post, hour }) => {
      const temp = post.data.air_temperature
      if (temp < min) min = temp
      if (temp > max) max = temp
      if (hour === 12) symbol = post.data.symbol_code
    })
    if (symbol === null) symbol = posts[0].post.data.symbol_code

    days.push({
      label: day === today ? 'Idag' : weekdayFormat.format(new Date(posts[0].post.time)),
      min: Math.round(min),
      max: Math.round(max),
      symbol,
    })
  }

  return days
}

// ---------- DOM ----------

const weatherState = {
  root: document.getElementById('weather'),
  refs: null,
  location: null,
  data: null,
  timestamp: 0,
  nowHour: null,
  rendered: false,
  loading: false,
}

function createEl(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function createIcon(baseClass) {
  const icon = createEl('i', baseClass)
  icon.dataset.base = baseClass
  icon.setAttribute('aria-hidden', 'true')
  return icon
}

// Kort övertoning på element som fått nytt värde (inte vid första renderingen)
function flash(node) {
  if (!weatherState.rendered) return
  node.classList.remove('is-updated')
  void node.offsetWidth
  node.classList.add('is-updated')
}

function setText(node, text) {
  if (node.textContent === text) return
  node.textContent = text
  flash(node)
}

function setIcon(node, iconClass) {
  if (node.dataset.icon === iconClass) return
  node.dataset.icon = iconClass
  node.className = `fa-solid ${iconClass} ${node.dataset.base}`
  flash(node)
}

function buildWeatherWidget() {
  const root = weatherState.root
  root.textContent = ''
  root.setAttribute('role', 'button')
  root.setAttribute('tabindex', '0')
  root.setAttribute('aria-expanded', 'false')

  const location = createEl('div', 'weather-location')

  const main = createEl('div', 'weather-main')
  const now = createEl('div', 'weather-now')
  const summary = createEl('div', 'weather-summary')
  const desc = createEl('div', 'weather-desc')
  const icon = createIcon('weather-icon')
  const symbol = createEl('span', 'weather-symbol')
  desc.append(icon, symbol)
  const meta = createEl('div', 'weather-meta')
  const wind = createEl('span', 'weather-wind')
  const feels = createEl('span', 'weather-feels')
  meta.append(wind, feels)
  summary.append(desc, meta)
  main.append(now, summary)

  const details = createEl('div', 'weather-details')
  const inner = createEl('div', 'weather-details-inner')

  const hoursWrap = createEl('div', 'weather-hours')
  const hours = []
  for (let i = 0; i < HOUR_COUNT; i++) {
    const slot = {
      root: createEl('div', 'weather-hour'),
      time: createEl('span', 'w-time'),
      icon: createIcon('w-icon'),
      temp: createEl('span', 'w-temp'),
      precip: createEl('span', 'w-precip'),
    }
    slot.root.append(slot.time, slot.icon, slot.temp, slot.precip)
    hoursWrap.appendChild(slot.root)
    hours.push(slot)
  }

  const daysWrap = createEl('div', 'weather-days')
  const days = []
  for (let i = 0; i < DAY_COUNT; i++) {
    const slot = {
      root: createEl('div', 'weather-day'),
      day: createEl('span', 'w-day'),
      symbolWrap: createEl('span', 'w-symbol'),
      icon: createIcon('w-day-icon'),
      symbol: createEl('span', 'w-symbol-text'),
      temp: createEl('span', 'w-temp'),
    }
    slot.symbolWrap.append(slot.icon, slot.symbol)
    slot.root.append(slot.day, slot.symbolWrap, slot.temp)
    daysWrap.appendChild(slot.root)
    days.push(slot)
  }

  const footer = createEl('div', 'weather-footer')
  const refresh = createEl('button', 'weather-refresh')
  refresh.type = 'button'
  refresh.tabIndex = -1
  const refreshText = createEl('span', 'weather-refresh-text')
  const refreshIcon = createEl('span', 'weather-refresh-icon', '↻')
  refreshIcon.setAttribute('aria-hidden', 'true')
  refresh.append(refreshText, refreshIcon)
  footer.append(refresh, createEl('span', 'weather-source', 'SMHI'))

  refresh.addEventListener('click', event => {
    event.stopPropagation()
    loadWeather(true)
  })

  inner.append(hoursWrap, daysWrap, footer)
  details.appendChild(inner)
  root.append(location, main, details)

  weatherState.refs = {
    location,
    now,
    icon,
    symbol,
    wind,
    feels,
    hours,
    days,
    refresh,
    refreshText,
  }

  root.classList.add('animate-in')
}

function renderWeather(data) {
  const r = weatherState.refs
  const nowHour = currentHourStart(Date.now())
  weatherState.nowHour = nowHour
  const index = findIndexForHour(data, nowHour)

  // Huvudraden
  const current = data[index].data
  const rawTemp = current.air_temperature
  const temp = Math.round(rawTemp)
  const code = current.symbol_code
  const wind = current.wind_speed

  setText(r.location, weatherState.location.name)
  setText(r.now, `${temp}°`)
  r.now.classList.toggle('is-cold', temp < 0)
  setIcon(r.icon, getWeatherIcon(code))
  setText(r.symbol, SYMBOLS[code] || 'Okänd')
  setText(r.wind, Number.isFinite(wind) ? `Vind ${wind} m/s` : 'Vind –')

  const feels = feelsLike(rawTemp, wind)
  const showFeels = Math.abs(feels - rawTemp) >= 1
  setText(r.feels, showFeels ? `känns som ${Math.round(feels)}°` : '')
  r.feels.hidden = !showFeels

  // Timlistan
  r.hours.forEach((slot, i) => {
    const post = data[index + i]
    slot.root.hidden = !post
    if (!post) return
    const risk = post.data.probability_of_precipitation
    setText(slot.time, i === 0 ? 'Nu' : timeFormat.format(new Date(post.time)))
    setIcon(slot.icon, getWeatherIcon(post.data.symbol_code))
    setText(slot.temp, `${Math.round(post.data.air_temperature)}°`)
    setText(slot.precip, Number.isFinite(risk) ? `${Math.round(risk)}%` : '–')
  })

  // Dagsprognosen
  const forecast = getDailyForecast(data)
  r.days.forEach((slot, i) => {
    const day = forecast[i]
    slot.root.hidden = !day
    if (!day) return
    setText(slot.day, day.label)
    setIcon(slot.icon, getWeatherIcon(day.symbol))
    setText(slot.symbol, SYMBOLS[day.symbol] || 'Okänd')
    setText(slot.temp, `${day.min}° / ${day.max}°`)
  })

  updateFooter()
  weatherState.rendered = true
}

function updateFooter() {
  const r = weatherState.refs
  if (!r) return
  const loading = weatherState.loading
  const stale = Date.now() - weatherState.timestamp > STALE_AFTER

  r.refreshText.textContent = loading
    ? 'Uppdaterar…'
    : `Uppdaterad ${timeFormat.format(new Date(weatherState.timestamp))}`
  r.refresh.classList.toggle('is-loading', loading)
  r.refresh.classList.toggle('is-stale', stale)
  r.refresh.title = stale ? 'Väderdatan kan vara inaktuell' : 'Hämta ny väderdata'
}

function showWeather({ location, timestamp, data }) {
  weatherState.location = location
  weatherState.timestamp = timestamp
  weatherState.data = data
  storageSet(LAST_LOCATION_KEY, JSON.stringify(location))
  if (!weatherState.refs) buildWeatherWidget()
  renderWeather(data)
}

function toggleWeather() {
  if (!weatherState.refs) return
  const expanded = weatherState.root.classList.toggle('is-expanded')
  weatherState.root.setAttribute('aria-expanded', String(expanded))
  weatherState.refs.refresh.tabIndex = expanded ? 0 : -1
}

// ---------- Hämtning ----------

async function loadWeather(force = false) {
  if (weatherState.loading) return
  weatherState.loading = true
  updateFooter()
  try {
    const location = await resolveLocation()
    let result = await getWeatherFor(location, force)
    // Utanför SMHI:s täckning eller annat fel för egen position → standardplatsen
    if (!result && location.isGeo) {
      result = await getWeatherFor(defaultLocation(), force)
    }
    if (result) {
      showWeather(result)
    } else if (!weatherState.data) {
      weatherState.root.textContent = 'Väder ej tillgängligt'
    }
  } catch (e) {
    console.warn('Väderuppdateringen misslyckades:', e)
  } finally {
    weatherState.loading = false
    updateFooter()
  }
}

function onMinuteTick() {
  if (!weatherState.data) return
  if (currentHourStart(Date.now()) !== weatherState.nowHour) {
    renderWeather(weatherState.data)
  } else {
    updateFooter()
  }
}

function initWeather() {
  const root = weatherState.root

  root.addEventListener('click', toggleWeather)
  root.addEventListener('keydown', event => {
    if (event.target !== root) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggleWeather()
    }
  })

  storageRemove(OLD_CACHE_KEY)

  // Visa senast använda plats direkt medan positionen tas fram
  const last = readLastLocation()
  const cached = last && readWeatherCache(last)
  if (cached) {
    showWeather({ location: last, timestamp: cached.timestamp, data: cached.data })
  }

  loadWeather()

  setInterval(() => loadWeather(true), REFRESH_INTERVAL)
  setInterval(onMinuteTick, 60 * 1000)

  document.addEventListener('visibilitychange', () => {
    if (
      document.visibilityState === 'visible' &&
      Date.now() - weatherState.timestamp > REFRESH_INTERVAL
    ) {
      loadWeather()
    }
  })
  window.addEventListener('online', () => loadWeather())
}

initWeather()
