const LOCATION_NAME = 'Stockholm'

async function fetchWeather() {
  const url =
    'https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/18.07/lat/59.33/data.json?parameters=air_temperature,symbol_code,wind_speed,wind_speed_of_gust,probability_of_precipitation,precipitation_amount_mean'
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    const json = await response.json()
    return json.timeSeries
  } catch (error) {
    console.error('Ett fel uppstod vid hämtning av väderdata:', error)
    return null
  }
}

async function refreshWeather() {
  const data = await fetchWeather()
  if (data) {
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          timestamp: Date.now(),
          data: data,
        })
      )
    } catch (e) {
      console.error('Ett fel uppstod vid skrivning till localStorage:', e)
    }
    updateWeatherUI(data, Date.now())
    return true
  } else {
    const weatherContainer = document.getElementById('weather')
    if (!weatherContainer.textContent.trim()) {
      weatherContainer.textContent = 'Väder ej tillgängligt'
    }
    return false
  }
}

// Starta automatisk uppdatering var 30:e minut
setInterval(
  () => {
    refreshWeather()
  },
  30 * 60 * 1000
)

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

const CACHE_KEY = 'weather_cache'
const CACHE_DURATION = 60 * 60 * 1000 // 60 minuter

function getDailyForecast(timeSeries) {
  // Gruppera posterna per dag (använd svensk tidzon)
  const dailyData = {}

  timeSeries.forEach(post => {
    const date = new Date(post.time)
    // Konvertera till svensk tidzon för att få rätt datum
    const swedishDate = new Date(
      date.toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' })
    )
    const dateStr = swedishDate.toLocaleDateString('sv-SE', {
      timeZone: 'Europe/Stockholm',
    })

    if (!dailyData[dateStr]) {
      dailyData[dateStr] = []
    }
    dailyData[dateStr].push(post)
  })

  // Få de närmaste 5 dagarna (inklusive idag)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = []

  for (let i = 0; i < 5; i++) {
    const date = new Date(today)
    date.setDate(today.getDate() + i)
    const dateStr = date.toLocaleDateString('sv-SE', {
      timeZone: 'Europe/Stockholm',
    })

    if (dailyData[dateStr]) {
      // Hitta min/max temperatur
      let minTemp = Infinity
      let maxTemp = -Infinity
      let symbol = null

      dailyData[dateStr].forEach(post => {
        const temp = post.data.air_temperature
        if (temp < minTemp) minTemp = temp
        if (temp > maxTemp) maxTemp = temp

        // Om detta är närmast 12:00 svensk tid, använd symbolen
        const postDate = new Date(post.time)
        const swedishPostTime = new Date(
          postDate.toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' })
        )
        if (swedishPostTime.getHours() === 12) {
          symbol = post.data.symbol_code
        }
      })

      // Om ingen post är klockan 12, använd den första posten
      if (symbol === null && dailyData[dateStr].length > 0) {
        symbol = dailyData[dateStr][0].data.symbol_code
      }

      // Formatera veckodag
      const dayName = new Date(dateStr).toLocaleDateString('sv-SE', {
        weekday: 'short',
        timeZone: 'Europe/Stockholm',
      })

      days.push({
        day: dayName,
        min: Math.round(minTemp),
        max: Math.round(maxTemp),
        symbol: symbol,
      })
    }
  }

  return days
}

function updateWeatherUI(data, timestamp) {
  if (data && data.length > 0) {
    const weatherContainer = document.getElementById('weather')
    weatherContainer.textContent = ''

    // Hitta index för den post som är närmast nuvarande tid (minus 30 minuter)
    const now = new Date()
    const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000)

    let currentIndex = 0
    for (let i = 0; i < data.length; i++) {
      const postTime = new Date(data[i].time)
      if (postTime >= thirtyMinutesAgo) {
        currentIndex = i
        break
      }
    }

    // Använd den hittade posten som "nu"
    const current = data[currentIndex].data
    const temp = Math.round(current.air_temperature)
    const code = current.symbol_code
    const windSpeed = current.wind_speed
    const symbolText = SYMBOLS[code] || 'Okänd'

    // 1. Skapa och lägg till Platsnamn (Nytt!)
    const locationDiv = document.createElement('div')
    locationDiv.className = 'weather-location'
    locationDiv.textContent = LOCATION_NAME
    weatherContainer.appendChild(locationDiv)

    // 2. Skapa och lägg till weather-now (Temperaturen med gradertecken)
    const nowDiv = document.createElement('div')
    nowDiv.className = 'weather-now'
    if (temp < 0) {
      nowDiv.classList.add('is-cold')
    }
    nowDiv.textContent = temp + '°' // Här lades gradertecknet till
    weatherContainer.appendChild(nowDiv)

    // 3. Skapa och lägg till weather-desc
    const descDiv = document.createElement('div')
    descDiv.className = 'weather-desc'

    let feelsLikeText = ''
    const feels = feelsLike(temp, windSpeed)
    if (Math.abs(feels - temp) >= 1) {
      feelsLikeText = ` (känns som ${Math.round(feels)}°)`
    }

    descDiv.innerHTML = `<i class="fa-solid ${getWeatherIcon(code)}" style="margin-right:5px; font-size:1.1rem; color:var(--accent)"></i> ${symbolText} · vind ${windSpeed} m/s${feelsLikeText}`
    weatherContainer.appendChild(descDiv)

    // 4. Skapa och lägg till uppdaterad-tid
    const updatedDiv = document.createElement('div')
    updatedDiv.className = 'weather-updated'
    updatedDiv.textContent =
      'Uppdaterad: ' +
      new Date(timestamp).toLocaleTimeString('sv-SE', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Stockholm',
      })
    weatherContainer.appendChild(updatedDiv)

    // 5. Skapa och lägg till uppdatera-knapp
    const updateButton = document.createElement('button')
    updateButton.className = 'weather-update-btn'
    updateButton.innerHTML = '<i class="fas fa-rotate-right"></i>'
    updateButton.title = 'Uppdatera väder'
    updateButton.onclick = function (event) {
      event.stopPropagation()
      // Lägg till laddningsklass
      updateButton.classList.add('is-loading')
      refreshWeather().finally(() => {
        // Ta bort laddningsklass när uppdatering är klar
        updateButton.classList.remove('is-loading')
      })
    }
    weatherContainer.appendChild(updateButton)

    // ... resten av din kod (weather-hours och weather-source) är densamma ...
    const hoursDiv = document.createElement('div')
    hoursDiv.className = 'weather-hours'

    // Använd 6 poster från currentIndex istället för data.slice(0, 6)
    const hourData = data.slice(currentIndex, currentIndex + 6)
    if (hourData.length > 0) {
      hourData.forEach(post => {
        const date = new Date(post.time)
        const time = new Intl.DateTimeFormat('sv-SE', {
          timeZone: 'Europe/Stockholm',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(date)

        const fTemp = Math.round(post.data.air_temperature)
        const fRisk = Math.round(post.data.probability_of_precipitation)

        const hourDiv = document.createElement('div')
        hourDiv.className = 'weather-hour'

        // Här använder vi HTML för att skapa den "Timeline"-look du vill ha
        hourDiv.innerHTML = `
          <span class="w-time">${time}</span>
          <span class="w-temp">${fTemp}°</span>
          <span class="w-precip">
            <i class="fa-solid ${getWeatherIcon(post.data.symbol_code)}" style="font-size:0.6rem; opacity:0.5"></i>
            ${fRisk}%
          </span>
        `
        hoursDiv.appendChild(hourDiv)
      })
    }

    weatherContainer.appendChild(hoursDiv)

    // Visa dagsprognos
    const dailyForecast = getDailyForecast(data)
    const daysContainer = document.createElement('div')
    daysContainer.className = 'weather-days'

    dailyForecast.forEach(day => {
      const dayDiv = document.createElement('div')
      dayDiv.className = 'weather-day'

      const symbolText = SYMBOLS[day.symbol] || 'Okänd'

      dayDiv.innerHTML = `
        <span class="w-day">${day.day}</span>
        <span class="w-symbol"><i class="fa-solid ${getWeatherIcon(day.symbol)}"></i> ${symbolText}</span>
        <span class="w-temp">${day.min}° / ${day.max}°</span>
      `

      daysContainer.appendChild(dayDiv)
    })

    // Lägg till dagarna efter timmarna men innan källan
    const sourceDiv = document.createElement('div')
    sourceDiv.className = 'weather-source'
    sourceDiv.textContent = 'Källa: SMHI'
    weatherContainer.appendChild(sourceDiv)

    // Skapa en container för väderdetaljer
    const weatherDetails = document.createElement('div')
    weatherDetails.className = 'weather-details'

    // Lägg till alla detaljer i den nya containern
    weatherDetails.appendChild(hoursDiv)
    weatherDetails.appendChild(daysContainer)
    weatherDetails.appendChild(sourceDiv)

    // Lägg till containern i vädercontainern
    weatherContainer.appendChild(weatherDetails)

    weatherContainer.classList.remove('animate-in')
    void weatherContainer.offsetWidth
    weatherContainer.classList.add('animate-in')
  }
}

async function initWeather() {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) {
      const { timestamp, data } = JSON.parse(cached)
      if (Date.now() - timestamp < CACHE_DURATION) {
        updateWeatherUI(data, timestamp)
        return
      }
    }
  } catch (e) {
    console.error('Ett fel uppstod vid läsning från localStorage:', e)
  }

  await refreshWeather()
}

// Anropa när sidan laddas
initWeather()
