import React, { useState } from 'react';

function Weather() {
  const [city, setCity] = useState('Goa');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Get weather information
  const handleCheckWeather = async () => {
    if (!city.trim()) {
      setError('Please enter a destination name.');
      return;
    }

    setLoading(true);
    setError('');
    setWeather(null);

    try {
      // Step 1: Find destination coordinates
      const geoResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );

      if (!geoResponse.ok) {
        throw new Error('Unable to find the destination.');
      }

      const geoData = await geoResponse.json();

      if (!geoData.results || geoData.results.length === 0) {
        throw new Error('Destination not found. Please try another city.');
      }

      const location = geoData.results[0];

      // Step 2: Get weather forecast
      const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=7`
      );

      if (!weatherResponse.ok) {
        throw new Error('Unable to fetch weather information.');
      }

      const weatherData = await weatherResponse.json();

      setWeather({
        ...weatherData,
        locationName: location.name,
        country: location.country
      });

    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Convert weather codes into descriptions
  const getWeatherDescription = (code) => {
    if (code === 0) return 'Clear Sky';
    if ([1, 2, 3].includes(code)) return 'Partly Cloudy';
    if ([45, 48].includes(code)) return 'Foggy';
    if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
    if ([61, 63, 65, 66, 67].includes(code)) return 'Rainy';
    if ([71, 73, 75, 77].includes(code)) return 'Snowy';
    if ([80, 81, 82].includes(code)) return 'Rain Showers';
    if ([85, 86].includes(code)) return 'Snow Showers';
    if ([95, 96, 99].includes(code)) return 'Thunderstorm';

    return 'Weather information unavailable';
  };

  return (
    <div className="weather-container">

      <h2>Weather Forecast</h2>

      <p>
        Check current weather and a 7-day forecast
        for your travel destination.
      </p>

      <div className="weather-search">
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Enter destination"
        />

        <button
          type="button"
          onClick={handleCheckWeather}
          disabled={loading}
        >
          {loading ? 'Checking...' : 'Check Weather'}
        </button>
      </div>

      {error && (
        <p className="weather-error">
          {error}
        </p>
      )}

      {weather && (
        <div className="weather-results">

          <h3>
            {weather.locationName}, {weather.country}
          </h3>

          <div className="current-weather-card">

            <h2>
              {weather.current.temperature_2m}°C
            </h2>

            <h3>
              {getWeatherDescription(
                weather.current.weather_code
              )}
            </h3>

            <p>
              Feels Like: {weather.current.apparent_temperature}°C
            </p>

            <p>
              Humidity: {weather.current.relative_humidity_2m}%
            </p>

            <p>
              Wind Speed: {weather.current.wind_speed_10m} km/h
            </p>

            <p>
              Rain: {weather.current.rain} mm
            </p>

          </div>

          <h3>7-Day Weather Forecast</h3>

          <div className="weather-forecast-list">

            {weather.daily.time.map((date, index) => (
              <div className="forecast-card" key={date}>

                <h4>
                  {new Date(date + 'T00:00:00').toLocaleDateString(
                    'en-IN',
                    {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short'
                    }
                  )}
                </h4>

                <p>
                  {getWeatherDescription(
                    weather.daily.weather_code[index]
                  )}
                </p>

                <p>
                  Max: {weather.daily.temperature_2m_max[index]}°C
                </p>

                <p>
                  Min: {weather.daily.temperature_2m_min[index]}°C
                </p>

                <p>
                  Rain Chance: {
                    weather.daily.precipitation_probability_max[index] ?? 'N/A'
                  }%
                </p>

              </div>
            ))}

          </div>

        </div>
      )}

    </div>
  );
}

export default Weather;