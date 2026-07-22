const ASSET_PATH = "./assets/images/";

const state = {
  location: {
    name: "Berlin",
    country: "Germany",
    latitude: 52.52,
    longitude: 13.405,
    timezone: "Europe/Berlin",
  },
  weather: createFallbackWeather(),
  units: {
    temperature: "c",
    wind: "kmh",
    precipitation: "mm",
  },
  selectedDay: 0,
  suggestions: [],
  highlightedSuggestion: -1,
  searchTimer: null,
  searchController: null,
  requestId: 0,
};

const elements = {
  form: document.getElementById("search-form"),
  input: document.getElementById("location-search"),
  suggestions: document.getElementById("search-suggestions"),
  searchButton: document.getElementById("search-button"),
  searchStatus: document.getElementById("search-status"),
  locationName: document.getElementById("location-name"),
  locationDate: document.getElementById("location-date"),
  currentIcon: document.getElementById("current-icon"),
  currentDescription: document.getElementById("current-description"),
  currentTemperature: document.getElementById("current-temperature"),
  feelsLike: document.getElementById("feels-like"),
  humidity: document.getElementById("humidity"),
  windSpeed: document.getElementById("wind-speed"),
  precipitation: document.getElementById("precipitation"),
  dailyForecast: document.getElementById("daily-forecast"),
  hourlyDaySelect: document.getElementById("hourly-day-select"),
  hourlyList: document.getElementById("hourly-list"),
};

function createFallbackWeather() {
  const dates = [
    "2025-08-05",
    "2025-08-06",
    "2025-08-07",
    "2025-08-08",
    "2025-08-09",
    "2025-08-10",
    "2025-08-11",
  ];
  const weatherCodes = [80, 61, 0, 2, 95, 71, 45];
  const highs = [20, 21, 24, 25, 21, 25, 24];
  const lows = [14, 15, 14, 13, 15, 16, 15];
  const hourlyTime = [];
  const hourlyTemperature = [];
  const hourlyCode = [];
  const hourlyProbability = [];
  const hourlyPrecipitation = [];

  dates.forEach((date, dayIndex) => {
    for (let hour = 0; hour < 24; hour += 1) {
      const temperature = Math.round(
        lows[dayIndex] + ((highs[dayIndex] - lows[dayIndex]) * Math.max(0, Math.sin(((hour - 6) / 15) * Math.PI)))
      );
      hourlyTime.push(`${date}T${String(hour).padStart(2, "0")}:00`);
      hourlyTemperature.push(temperature);
      hourlyCode.push(dayIndex === 0 ? [61, 61, 2, 2, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 61, 61, 61][hour] : weatherCodes[dayIndex]);
      hourlyProbability.push(dayIndex === 0 ? [70, 68, 62, 58, 44, 34, 30, 30, 26, 22, 20, 18, 15, 12, 10, 10, 12, 14, 20, 28, 35, 44, 55, 65][hour] : dayIndex === 2 ? 5 : 35);
      hourlyPrecipitation.push(dayIndex === 0 && hour < 4 ? 0.2 : 0);
    }
  });

  return {
    current: {
      time: "2025-08-05T15:00",
      temperature_2m: 20,
      relative_humidity_2m: 46,
      apparent_temperature: 18,
      precipitation: 0,
      wind_speed_10m: 14,
      weather_code: 0,
    },
    daily: {
      time: dates,
      weather_code: weatherCodes,
      temperature_2m_max: highs,
      temperature_2m_min: lows,
    },
    hourly: {
      time: hourlyTime,
      temperature_2m: hourlyTemperature,
      weather_code: hourlyCode,
      precipitation_probability: hourlyProbability,
      precipitation: hourlyPrecipitation,
    },
  };
}

function weatherIcon(code) {
  if (code === 0) return `${ASSET_PATH}icon-sunny.webp`;
  if (code === 1 || code === 2) return `${ASSET_PATH}icon-partly-cloudy.webp`;
  if (code === 3) return `${ASSET_PATH}icon-overcast.webp`;
  if (code === 45 || code === 48) return `${ASSET_PATH}icon-fog.webp`;
  if (code >= 51 && code <= 57) return `${ASSET_PATH}icon-drizzle.webp`;
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return `${ASSET_PATH}icon-rain.webp`;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return `${ASSET_PATH}icon-snow.webp`;
  if (code >= 95) return `${ASSET_PATH}icon-storm.webp`;
  return `${ASSET_PATH}icon-overcast.webp`;
}

function weatherLabel(code) {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Foggy";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code >= 95) return "Thunderstorm";
  return "Mixed conditions";
}

function convertTemperature(value) {
  return state.units.temperature === "f" ? (value * 9) / 5 + 32 : value;
}

function convertWind(value) {
  return state.units.wind === "mph" ? value * 0.621371 : value;
}

function convertPrecipitation(value) {
  return state.units.precipitation === "in" ? value * 0.0393701 : value;
}

function rounded(value) {
  return Math.round(Number(value));
}

function temperatureText(value) {
  return `${rounded(convertTemperature(value))}°`;
}

function windText(value) {
  const unit = state.units.wind === "mph" ? "mph" : "km/h";
  return `${rounded(convertWind(value))} ${unit}`;
}

function precipitationText(value) {
  const converted = convertPrecipitation(value);
  const amount = state.units.precipitation === "in" ? converted.toFixed(converted > 0 && converted < 1 ? 2 : 1) : rounded(converted);
  return `${amount} ${state.units.precipitation}`;
}

function dateOnly(value) {
  return String(value).slice(0, 10);
}

function formatDate(value) {
  const date = new Date(`${dateOnly(value)}T12:00:00`);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function shortDay(value) {
  const date = new Date(`${dateOnly(value)}T12:00:00`);
  return new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date);
}

function hourLabel(value) {
  const hour = Number(String(value).slice(11, 13));
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour} ${suffix}`;
}

function locationLabel(location) {
  const place = location.name || "Unknown place";
  return location.country && location.country.toLowerCase() !== place.toLowerCase() ? `${place}, ${location.country}` : place;
}

function setSearchStatus(message = "", isError = false) {
  elements.searchStatus.textContent = message;
  elements.searchStatus.classList.toggle("is-error", isError);
}

function setLoading(isLoading) {
  elements.searchButton.classList.toggle("is-loading", isLoading);
  elements.searchButton.disabled = isLoading;
  elements.input.disabled = isLoading;
}

function renderCurrent() {
  const { current } = state.weather;
  const description = weatherLabel(current.weather_code);
  elements.locationName.textContent = locationLabel(state.location);
  elements.locationDate.textContent = formatDate(current.time);
  elements.currentIcon.src = weatherIcon(current.weather_code);
  elements.currentIcon.alt = description;
  elements.currentDescription.textContent = description;
  elements.currentTemperature.textContent = rounded(convertTemperature(current.temperature_2m));
  elements.feelsLike.textContent = temperatureText(current.apparent_temperature);
  elements.humidity.textContent = `${rounded(current.relative_humidity_2m)}%`;
  elements.windSpeed.textContent = windText(current.wind_speed_10m);
  elements.precipitation.textContent = precipitationText(current.precipitation);
}

function renderDaily() {
  const { daily } = state.weather;
  elements.dailyForecast.innerHTML = daily.time
    .map((date, index) => {
      const selected = index === state.selectedDay;
      const code = daily.weather_code[index];
      return `
        <button class="day-card${selected ? " is-selected" : ""}" type="button" data-day-index="${index}" aria-pressed="${selected}">
          <span class="day-label">${shortDay(date)}</span>
          <img src="${weatherIcon(code)}" alt="${weatherLabel(code)}" />
          <span class="day-temperatures"><span>${temperatureText(daily.temperature_2m_max[index])}</span><span>${temperatureText(daily.temperature_2m_min[index])}</span></span>
        </button>
      `;
    })
    .join("");

  elements.dailyForecast.querySelectorAll(".day-card").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedDay = Number(button.dataset.dayIndex);
      renderDaily();
      renderHourly();
      elements.hourlyDaySelect.value = String(state.selectedDay);
    });
  });
}

function renderHourlySelect() {
  elements.hourlyDaySelect.innerHTML = state.weather.daily.time
    .map((date, index) => `<option value="${index}">${shortDay(date)}</option>`)
    .join("");
  elements.hourlyDaySelect.value = String(state.selectedDay);
}

function renderHourly() {
  const { hourly } = state.weather;
  const selectedDate = dateOnly(state.weather.daily.time[state.selectedDay]);
  const indices = hourly.time
    .map((time, index) => ({ time, index }))
    .filter((item) => dateOnly(item.time) === selectedDate)
    .map((item) => item.index)
    .slice(15, 23);

  const visibleIndices = indices.length ? indices : hourly.time.map((_, index) => index).slice(15, 23);
  elements.hourlyList.innerHTML = visibleIndices
    .map((index) => {
      const code = hourly.weather_code[index];
      return `
        <div class="hourly-row">
          <img src="${weatherIcon(code)}" alt="" />
          <span class="hourly-time">${hourLabel(hourly.time[index])}</span>
          <span class="hourly-temperature">${temperatureText(hourly.temperature_2m[index])}</span>
        </div>
      `;
    })
    .join("");
}

function renderWeather() {
  renderCurrent();
  renderDaily();
  renderHourlySelect();
  renderHourly();
}

function normalizeWeather(weather) {
  return {
    current: weather.current,
    daily: weather.daily,
    hourly: weather.hourly,
  };
}

async function fetchWeather(location) {
  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,weather_code",
    hourly: "temperature_2m,weather_code,precipitation_probability,precipitation",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "7",
    timezone: "auto",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error("Weather service unavailable");
  return normalizeWeather(await response.json());
}

async function fetchLocations(query, signal) {
  const params = new URLSearchParams({ name: query, count: "6", language: "en", format: "json" });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { signal });
  if (!response.ok) throw new Error("Search service unavailable");
  const data = await response.json();
  return data.results || [];
}

function showSuggestions(results) {
  state.suggestions = results;
  state.highlightedSuggestion = -1;
  elements.suggestions.innerHTML = results.length
    ? results
        .map(
          (result, index) => `
            <button type="button" class="suggestion" role="option" data-suggestion-index="${index}" aria-selected="false">
              <span class="suggestion-place">${escapeHtml(result.name)}</span>
              <span class="suggestion-country">${escapeHtml([result.admin1, result.country].filter(Boolean).join(", "))}</span>
            </button>
          `
        )
        .join("")
    : `<p class="suggestion-empty">No places found</p>`;
  setSuggestionsVisible(true);
}

function setSuggestionsVisible(visible) {
  elements.suggestions.hidden = !visible;
  elements.input.setAttribute("aria-expanded", String(visible));
}

function highlightSuggestion(index) {
  const buttons = [...elements.suggestions.querySelectorAll(".suggestion")];
  if (!buttons.length) return;
  state.highlightedSuggestion = (index + buttons.length) % buttons.length;
  buttons.forEach((button, buttonIndex) => {
    const isHighlighted = buttonIndex === state.highlightedSuggestion;
    button.classList.toggle("is-highlighted", isHighlighted);
    button.setAttribute("aria-selected", String(isHighlighted));
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function searchLocations(query) {
  if (state.searchController) state.searchController.abort();
  state.searchController = new AbortController();
  setSearchStatus("Searching cities and countries…");
  try {
    const results = await fetchLocations(query, state.searchController.signal);
    showSuggestions(results);
    if (!results.length) setSearchStatus("Try another city or country.");
    else setSearchStatus("Select a place to load its forecast.");
  } catch (error) {
    if (error.name !== "AbortError") {
      setSuggestionsVisible(false);
      setSearchStatus("Live search is unavailable. Try again in a moment.", true);
    }
  }
}

async function resolveLocation(query) {
  const results = await fetchLocations(query, new AbortController().signal);
  return results[0];
}

async function loadLocation(location) {
  const requestId = ++state.requestId;
  setSuggestionsVisible(false);
  setLoading(true);
  setSearchStatus(`Loading weather for ${location.name}…`);
  try {
    const weather = await fetchWeather(location);
    if (requestId !== state.requestId) return;
    state.location = location;
    state.weather = weather;
    state.selectedDay = 0;
    renderWeather();
    elements.input.value = locationLabel(location);
    setSearchStatus(`Updated just now · ${locationLabel(location)}`);
  } catch (error) {
    if (requestId === state.requestId) {
      setSearchStatus("We couldn’t load that forecast. Showing the last available weather.", true);
    }
  } finally {
    if (requestId === state.requestId) setLoading(false);
  }
}

function selectSuggestion(index) {
  const location = state.suggestions[index];
  if (!location) return;
  loadLocation(location);
}

function syncUnitButtons(type, value) {
  document.querySelectorAll(`[data-unit-type="${type}"]`).forEach((button) => {
    const active = button.dataset.unit === value;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = elements.input.value.trim();
  if (!query) {
    setSearchStatus("Enter a city or country to search.", true);
    elements.input.focus();
    return;
  }

  const highlighted = state.suggestions[state.highlightedSuggestion];
  if (highlighted) {
    loadLocation(highlighted);
    return;
  }

  setLoading(true);
  setSuggestionsVisible(false);
  setSearchStatus(`Searching for ${query}…`);
  try {
    const location = await resolveLocation(query);
    if (!location) {
      setSearchStatus("No matching places found. Try a larger city.", true);
      return;
    }
    await loadLocation(location);
  } catch {
    setSearchStatus("Search is unavailable. Check your connection and try again.", true);
  } finally {
    setLoading(false);
  }
});

elements.input.addEventListener("input", () => {
  const query = elements.input.value.trim();
  state.suggestions = [];
  if (state.searchTimer) window.clearTimeout(state.searchTimer);
  if (query.length < 2) {
    setSuggestionsVisible(false);
    setSearchStatus("");
    return;
  }
  state.searchTimer = window.setTimeout(() => searchLocations(query), 350);
});

elements.input.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    highlightSuggestion(state.highlightedSuggestion + 1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    highlightSuggestion(state.highlightedSuggestion - 1);
  } else if (event.key === "Enter" && state.highlightedSuggestion >= 0) {
    event.preventDefault();
    selectSuggestion(state.highlightedSuggestion);
  } else if (event.key === "Escape") {
    setSuggestionsVisible(false);
  }
});

elements.suggestions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-suggestion-index]");
  if (button) selectSuggestion(Number(button.dataset.suggestionIndex));
});

elements.hourlyDaySelect.addEventListener("change", () => {
  state.selectedDay = Number(elements.hourlyDaySelect.value);
  renderDaily();
  renderHourly();
});

document.querySelectorAll(".unit-option").forEach((button) => {
  button.addEventListener("click", () => {
    const type = button.dataset.unitType;
    state.units[type] = button.dataset.unit;
    syncUnitButtons(type, state.units[type]);
    renderWeather();
  });
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".search-field")) setSuggestionsVisible(false);
});

renderWeather();
window.setTimeout(() => {
  loadLocation(state.location);
}, 180);
