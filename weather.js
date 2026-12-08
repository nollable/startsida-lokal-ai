async function fetchWeather() {
  const url = "https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/18.07/lat/59.33/data.json?timeseries=12&parameters=air_temperature,symbol_code,wind_speed,wind_speed_of_gust,probability_of_precipitation,precipitation_amount_mean";
  try {
    const response = await fetch(url);
    const json = await response.json();
    return json.timeSeries;
  } catch (error) {
    console.error("Ett fel uppstod vid hämtning av väderdata:", error);
  }
}

const SYMBOLS = {
  1: "Klart",
  2: "Lätt molnighet",
  3: "Halvklart",
  4: "Molnigt",
  5: "Mycket moln",
  6: "Mulet",
  7: "Dimma",
  8: "Lätt regnskur",
  9: "Regnskur",
  10: "Kraftig regnskur",
  11: "Åskskur",
  12: "Lätt by av regn och snö",
  13: "By av regn och snö",
  14: "Kraftig by av regn och snö",
  15: "Lätt snöby",
  16: "Snöby",
  17: "Kraftig snöby",
  18: "Lätt regn",
  19: "Regn",
  20: "Kraftigt regn",
  21: "Åska",
  22: "Lätt snöblandat regn",
  23: "Snöblandat regn",
  24: "Kraftigt snöblandat regn",
  25: "Lätt snöfall",
  26: "Snöfall",
  27: "Ymnigt snöfall"
};

const CACHE_KEY = 'weather_cache';
const CACHE_DURATION = 60 * 60 * 1000; // 60 minuter

function updateWeatherUI(data) {
  if (data && data.length > 0) {
    const weatherContainer = document.getElementById('weather');
    // Töm containern
    weatherContainer.textContent = '';
    
    const current = data[0].data;
    const temp = Math.round(current.air_temperature);
    const code = current.symbol_code;
    const windSpeed = current.wind_speed;
    const symbolText = SYMBOLS[code] || "Okänd";

    // Skapa och lägg till weather-now
    const nowDiv = document.createElement('div');
    nowDiv.className = 'weather-now';
    nowDiv.textContent = temp;
    weatherContainer.appendChild(nowDiv);

    // Skapa och lägg till weather-desc
    const descDiv = document.createElement('div');
    descDiv.className = 'weather-desc';
    descDiv.innerHTML = `<i class="fas fa-wind" style="margin-right:5px; opacity:0.7"></i> ${symbolText} ${windSpeed} m/s`;
    weatherContainer.appendChild(descDiv);

    // Skapa och lägg till weather-hours
    const hoursDiv = document.createElement('div');
    hoursDiv.className = 'weather-hours';
    
    data.slice(0, 6).forEach(post => {
      const date = new Date(post.time);
      const time = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Europe/Stockholm',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(date);
      
      const fTemp = Math.round(post.data.air_temperature);
      const fRisk = Math.round(post.data.probability_of_precipitation);
      
      const hourDiv = document.createElement('div');
      hourDiv.className = 'weather-hour';
      hourDiv.textContent = `${time}, ${fTemp}°, ${fRisk}%`;
      hoursDiv.appendChild(hourDiv);
    });
    
    weatherContainer.appendChild(hoursDiv);

    // Skapa och lägg till weather-source
    const sourceDiv = document.createElement('div');
    sourceDiv.className = 'weather-source';
    sourceDiv.textContent = "Källa: SMHI";
    weatherContainer.appendChild(sourceDiv);
  }
}

async function initWeather() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const { timestamp, data } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_DURATION) {
        updateWeatherUI(data);
        return;
      }
    }
  } catch (e) {
    console.error("Ett fel uppstod vid läsning från localStorage:", e);
  }

  const data = await fetchWeather();
  if (data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        timestamp: Date.now(),
        data: data
      }));
    } catch (e) {
      console.error("Ett fel uppstod vid skrivning till localStorage:", e);
    }
    updateWeatherUI(data);
  } else {
    document.getElementById('weather').textContent = "Väder ej tillgängligt";
  }
}

// Anropa när sidan laddas
initWeather();
