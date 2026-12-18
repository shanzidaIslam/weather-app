# 🌤️ Weather App

A responsive weather app built with **vanilla HTML, CSS and JavaScript** that shows live conditions and a 5-day forecast for any city, using the free [Open-Meteo API](https://open-meteo.com/) (no API key required).

## Features

- Search any city worldwide (geocoding API)
- Current temperature, feels-like, humidity and wind speed
- 5-day forecast with weather icons
- Toggle between °C and °F
- "My location" button using the Geolocation API
- Recent searches saved with `localStorage`
- Loading, error and "city not found" states
- Responsive layout for mobile and desktop

## Tech stack

HTML5 · CSS3 (Grid/Flexbox) · JavaScript (ES6+, `async/await`, `fetch`) · Open-Meteo REST API · Web Storage API · Geolocation API

## Run locally

No install needed. Clone the repo and open `index.html` in a browser (an internet connection is required for the API).

```bash
git clone https://github.com/<your-username>/weather-app.git
cd weather-app
# then open index.html
```

## What I learned

- Consuming REST APIs with `fetch` and `async/await`
- Chaining dependent API calls (geocoding, then forecast)
- Handling loading and error states, including network failures
- Mapping API weather codes to user-friendly text and icons
- Using browser APIs (Geolocation, localStorage)

## Ideas for future improvements

- Hourly forecast chart
- Dark/light theme based on time of day
- Search suggestions as you type
- Convert to a React or Vue app

## License

MIT
