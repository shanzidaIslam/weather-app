"use strict";

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const STORAGE_KEY = "weather-app-v1";

// WMO weather codes -> [description, emoji]
const WEATHER_CODES = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"],
  48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Heavy drizzle", "🌧️"],
  61: ["Light rain", "🌦️"],
  63: ["Rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"],
  73: ["Snow", "❄️"],
  75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "❄️"],
  80: ["Rain showers", "🌦️"],
  81: ["Heavy showers", "🌧️"],
  82: ["Violent showers", "⛈️"],
  85: ["Snow showers", "🌨️"],
  86: ["Heavy snow showers", "🌨️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm with hail", "⛈️"],
  99: ["Severe thunderstorm", "⛈️"],
};

const $ = (id) => document.getElementById(id);
const els = {
  form: $("search-form"),
  city: $("city"),
  status: $("status"),
  current: $("current"),
  place: $("place"),
  icon: $("icon"),
  temp: $("temp"),
  desc: $("desc"),
  feels: $("feels"),
  humidity: $("humidity"),
  wind: $("wind"),
  forecastWrap: $("forecast-wrap"),
  forecast: $("forecast"),
  recentWrap: $("recent-wrap"),
  recent: $("recent"),
  unitBtn: $("unit-toggle"),
  locateBtn: $("locate"),
};

const state = { unit: "C", place: null, data: null };

// ---------- helpers ----------
function describe(code) {
  return WEATHER_CODES[code] || ["Unknown", "❓"];
}

function toUnit(celsius) {
  const v = state.unit === "C" ? celsius : (celsius * 9) / 5 + 32;
  return `${Math.round(v)}°${state.unit}`;
}

function setStatus(msg, isError = false) {
  els.status.textContent = msg;
  els.status.classList.toggle("error", isError);
}

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecent(name) {
  const list = [name, ...loadRecent().filter((n) => n !== name)].slice(0, 5);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  renderRecent();
}

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

// ---------- API ----------
async function geocode(city) {
  const url = `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const data = await fetchJSON(url);
  if (!data.results || !data.results.length) throw new Error(`City "${city}" not found`);
  const r = data.results[0];
  return {
    name: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
    latitude: r.latitude,
    longitude: r.longitude,
  };
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: 5,
  });
  return fetchJSON(`${WEATHER_URL}?${params}`);
}

// ---------- rendering ----------
function render() {
  if (!state.data) return;
  const c = state.data.current;
  const [text, emoji] = describe(c.weather_code);

  els.place.textContent = state.place;
  els.icon.textContent = emoji;
  els.temp.textContent = toUnit(c.temperature_2m);
  els.desc.textContent = text;
  els.feels.textContent = toUnit(c.apparent_temperature);
  els.humidity.textContent = `${c.relative_humidity_2m}%`;
  els.wind.textContent = `${Math.round(c.wind_speed_10m)} km/h`;
  els.current.hidden = false;

  const d = state.data.daily;
  els.forecast.innerHTML = "";
  d.time.forEach((date, i) => {
    const day = document.createElement("div");
    day.className = "day";

    const label = document.createElement("strong");
    label.textContent = new Date(date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" });

    const icon = document.createElement("span");
    icon.className = "d-icon";
    icon.textContent = describe(d.weather_code[i])[1];

    const range = document.createElement("span");
    range.className = "range";
    range.textContent = `${toUnit(d.temperature_2m_max[i])} / ${toUnit(d.temperature_2m_min[i])}`;

    day.append(label, icon, range);
    els.forecast.append(day);
  });
  els.forecastWrap.hidden = false;
}

function renderRecent() {
  const list = loadRecent();
  els.recent.innerHTML = "";
  els.recentWrap.hidden = list.length === 0;
  for (const name of list) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = name;
    chip.addEventListener("click", () => searchCity(name.split(",")[0]));
    els.recent.append(chip);
  }
}

// ---------- actions ----------
async function showWeather(place) {
  setStatus("Loading weather…");
  try {
    state.data = await getWeather(place.latitude, place.longitude);
    state.place = place.name;
    render();
    setStatus("");
  } catch (err) {
    setStatus(err.message || "Could not load weather", true);
  }
}

async function searchCity(city) {
  const name = city.trim();
  if (!name) return;
  setStatus("Searching…");
  try {
    const place = await geocode(name);
    await showWeather(place);
    saveRecent(place.name);
    els.city.value = "";
  } catch (err) {
    els.current.hidden = true;
    els.forecastWrap.hidden = true;
    const offline = err instanceof TypeError;
    setStatus(offline ? "Network error. Check your connection." : err.message, true);
  }
}

function useMyLocation() {
  if (!navigator.geolocation) return setStatus("Geolocation is not supported", true);
  setStatus("Getting your location…");
  navigator.geolocation.getCurrentPosition(
    (pos) => showWeather({ name: "Your location", latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
    () => setStatus("Location permission denied", true)
  );
}

function toggleUnit() {
  state.unit = state.unit === "C" ? "F" : "C";
  els.unitBtn.textContent = state.unit === "C" ? "Show °F" : "Show °C";
  render();
}

els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  searchCity(els.city.value);
});
els.unitBtn.addEventListener("click", toggleUnit);
els.locateBtn.addEventListener("click", useMyLocation);

renderRecent();
const last = loadRecent()[0];
searchCity(last ? last.split(",")[0] : "Dhaka");
