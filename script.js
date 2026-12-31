
let unit = "C";
let currentWeatherData = null;

// HTML elements
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const searchMessage = document.getElementById("search-message");


// Celsius to Fahrenheit
function toFahrenheit(celsius) {
    return Math.round((celsius * 9 / 5) + 32);
}


// Format temperature according to selected unit
function formatTemperature(celsius) {
    if (unit === "F") {
        return toFahrenheit(celsius);
    }

    return Math.round(celsius);
}


// Weather code to condition
function getWeatherCondition(code) {

    if (code === 0) return "Clear Sky";
    if (code === 1) return "Mainly Clear";
    if (code === 2) return "Partly Cloudy";
    if (code === 3) return "Overcast";

    if (code === 45 || code === 48) return "Foggy";

    if (code >= 51 && code <= 57) return "Drizzle";

    if (code >= 61 && code <= 67) return "Rain";

    if (code >= 71 && code <= 77) return "Snow";

    if (code >= 80 && code <= 82) return "Rain Showers";

    if (code >= 85 && code <= 86) return "Snow Showers";

    if (code >= 95) return "Thunderstorm";

    return "Unknown Weather";
}


// Weather code to emoji
function getWeatherEmoji(code) {

    if (code === 0) return "☀️";

    if (code === 1 || code === 2) return "🌤️";

    if (code === 3) return "☁️";

    if (code === 45 || code === 48) return "🌫️";

    if (code >= 51 && code <= 57) return "🌦️";

    if (code >= 61 && code <= 67) return "🌧️";

    if (code >= 71 && code <= 77) return "❄️";

    if (code >= 80 && code <= 82) return "🌧️";

    if (code >= 85 && code <= 86) return "🌨️";

    if (code >= 95) return "⛈️";

    return "🌡️";
}


// API 1: Get city coordinates
async function getCoordinates(city) {

    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("City search failed.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        return null;
    }

    return data.results[0];
}


// API 2: Get live weather
async function getWeather(lat, lon) {

    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Weather information could not be loaded.");
    }

    return await response.json();
}


// Convert API data into dashboard format
function formatWeatherData(city, weatherData) {

    const current = weatherData.current;
    const daily = weatherData.daily;

    return {

        current: {
            city: city.name,
            country: city.country || "",

            temperature: current.temperature_2m,

            condition: current.weather_code,

            humidity: current.relative_humidity_2m,

            windSpeed: current.wind_speed_10m,

            feelsLike: current.apparent_temperature
        },

        daily: daily.time.map((date, index) => {

            return {
                date: date,

                condition: daily.weather_code[index],

                maxTemp: daily.temperature_2m_max[index],

                minTemp: daily.temperature_2m_min[index]
            };

        })

    };
}


// Display current weather
function renderCurrent(data) {

    const current = data.current;

    document.getElementById("city-name").textContent =
        `${current.city}, ${current.country}`;

    document.getElementById("temperature").textContent =
        formatTemperature(current.temperature);

    document.getElementById("unit-symbol").textContent =
        `°${unit}`;

    document.getElementById("weather-condition").textContent =
        getWeatherCondition(current.condition);

    document.getElementById("main-weather-icon").textContent =
        getWeatherEmoji(current.condition);

    document.getElementById("humidity").textContent =
        `${current.humidity}%`;

    document.getElementById("wind-speed").textContent =
        `${current.windSpeed} km/h`;

    document.getElementById("feels-like").textContent =
        `${formatTemperature(current.feelsLike)}°${unit}`;
}


// Display 7-day forecast
function renderForecast(days) {

    const forecastContainer =
        document.getElementById("forecast-container");

    forecastContainer.innerHTML = "";

    days.forEach(day => {

        const date = new Date(`${day.date}T12:00:00`);

        const dayName = date.toLocaleDateString("en-IN", {
            weekday: "short"
        });

        const card = document.createElement("article");

        card.className = "forecast-card";

        card.innerHTML = `
            <h3>${dayName}</h3>

            <div class="forecast-icon">
                ${getWeatherEmoji(day.condition)}
            </div>

            <p>${getWeatherCondition(day.condition)}</p>

            <p>
                <strong>
                    ${formatTemperature(day.maxTemp)}°${unit}
                </strong>
                /
                ${formatTemperature(day.minTemp)}°${unit}
            </p>
        `;

        forecastContainer.appendChild(card);

    });

}


// Render complete dashboard
function renderDashboard(data) {

    currentWeatherData = data;

    renderCurrent(data);

    renderForecast(data.daily);

}


// Search and fetch weather
async function searchWeather(city) {

    searchBtn.disabled = true;

    searchMessage.textContent = "Loading weather...";

    try {

        // First API call
        const location = await getCoordinates(city);

        if (!location) {

            searchMessage.textContent =
                "City not found! Please enter a valid city name.";

            return;
        }

        // Second API call
        const weatherData = await getWeather(
            location.latitude,
            location.longitude
        );

        console.log("Weather API Data:", weatherData);

        // Format API data
        const formattedData = formatWeatherData(
            location,
            weatherData
        );

        // Update dashboard
        renderDashboard(formattedData);

        searchMessage.textContent =
            "Weather updated successfully!";

    } catch (error) {

        console.error("Error:", error);

        searchMessage.textContent =
            "Unable to load weather. Please check your internet connection and try again.";

    } finally {

        searchBtn.disabled = false;

    }

}


// Search form
searchForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const city = cityInput.value.trim();

    if (city === "") {

        searchMessage.textContent =
            "Please enter a city name!";

        return;
    }

    searchWeather(city);

    cityInput.value = "";

});


// Celsius button
document.getElementById("celsius-btn")
    .addEventListener("click", function() {

        unit = "C";

        this.classList.add("active");

        document.getElementById("fahrenheit-btn")
            .classList.remove("active");

        if (currentWeatherData) {
            renderDashboard(currentWeatherData);
        }

    });


// Fahrenheit button
document.getElementById("fahrenheit-btn")
    .addEventListener("click", function() {

        unit = "F";

        this.classList.add("active");

        document.getElementById("celsius-btn")
            .classList.remove("active");

        if (currentWeatherData) {
            renderDashboard(currentWeatherData);
        }

    });


// Load Bengaluru weather when website opens
searchWeather("Bengaluru");
