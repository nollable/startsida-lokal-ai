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

// Anropa när sidan laddas
fetchWeather().then(data => {
  console.log(data);
});
