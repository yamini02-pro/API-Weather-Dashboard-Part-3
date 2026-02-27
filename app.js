// OpenWeatherMap API Key - Replace with your own API key
// Get free API key at: https://openweathermap.org/api
const API_KEY = 'YOUR_API_KEY_HERE';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast';

/**
 * WeatherApp Constructor Function
 * Uses Prototypal Inheritance for clean OOP structure
 */
function WeatherApp() {
    // DOM Elements - stored as instance properties
    this.cityInput = document.getElementById('cityInput');
    this.searchBtn = document.getElementById('searchBtn');
    this.weatherInfo = document.getElementById('weatherInfo');
    this.errorMessage = document.getElementById('errorMessage');
    this.loading = document.getElementById('loading');
    this.forecastSection = document.getElementById('forecastSection');
    this.forecastContainer = document.getElementById('forecastContainer');

    // Weather Display Elements
    this.cityName = document.getElementById('cityName');
    this.weatherDescription = document.getElementById('weatherDescription');
    this.temp = document.getElementById('temp');
    this.humidity = document.getElementById('humidity');
    this.windSpeed = document.getElementById('windSpeed');
    this.feelsLike = document.getElementById('feelsLike');
    this.weatherIcon = document.getElementById('weatherIcon');

    // API Configuration
    this.apiKey = API_KEY;
    this.baseUrl = BASE_URL;
    this.forecastUrl = FORECAST_URL;
}

// ==================== Prototype Methods ====================

/**
 * Initialize the application - set up event listeners
 */
WeatherApp.prototype.init = function () {
    // Bind event listeners using .bind(this) to maintain context
    this.searchBtn.addEventListener('click', this.handleSearch.bind(this));
    this.cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            this.handleSearch();
        }
    });

    // Show welcome message
    this.showWelcome();
};

/**
 * Handle search functionality
 */
WeatherApp.prototype.handleSearch = function () {
    const city = this.cityInput.value.trim();

    if (!city) {
        this.showError('Please enter a city name.');
        return;
    }

    // Show loading state
    this.showLoading();

    // Fetch weather data using Promise.all for both current and forecast
    this.getWeather(city);
};

/**
 * Fetch current weather and forecast data simultaneously
 * Uses Promise.all() for concurrent API calls
 */
WeatherApp.prototype.getWeather = async function (city) {
    try {
        // Create both API calls simultaneously
        const weatherPromise = fetch(
            `${this.baseUrl}?q=${encodeURIComponent(city)}&appid=${this.apiKey}&units=metric`
        );

        const forecastPromise = fetch(
            `${this.forecastUrl}?q=${encodeURIComponent(city)}&appid=${this.apiKey}&units=metric`
        );

        // Wait for both API calls to complete
        const [weatherResponse, forecastResponse] = await Promise.all([weatherPromise, forecastPromise]);

        // Check for errors in current weather
        if (!weatherResponse.ok) {
            if (weatherResponse.status === 404) {
                throw new Error('City not found. Please check the spelling and try again.');
            } else if (weatherResponse.status === 401) {
                throw new Error('Invalid API key. Please update your API key in app.js');
            } else {
                throw new Error('Failed to fetch weather data. Please try again later.');
            }
        }

        // Check for errors in forecast
        if (!forecastResponse.ok) {
            throw new Error('Failed to fetch forecast data.');
        }

        // Parse both responses
        const weatherData = await weatherResponse.json();
        const forecastData = await forecastResponse.json();

        // Process and display data
        this.displayWeather(weatherData);

        // Process forecast data to get 5 days
        const processedForecast = this.processForecastData(forecastData.list);
        this.displayForecast(processedForecast);

    } catch (error) {
        this.showError(error.message);
    }
};

/**
 * Fetch forecast data separately (used if needed independently)
 */
WeatherApp.prototype.getForecast = async function (city) {
    const url = `${this.forecastUrl}?q=${encodeURIComponent(city)}&appid=${this.apiKey}&units=metric`;
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error('Failed to fetch forecast data.');
    }

    const data = await response.json();
    return data.list;
};

/**
 * Process forecast data to get one forecast per day (at noon)
 * API returns 40 data points (every 3 hours) - we filter to 5 days
 */
WeatherApp.prototype.processForecastData = function (forecastList) {
    // Filter to get one forecast per day at noon (12:00:00)
    const dailyForecasts = [];
    const seenDates = new Set();

    for (const forecast of forecastList) {
        const dateTime = forecast.dt_txt;
        const date = dateTime.split(' ')[0]; // Get just the date part

        // If we haven't seen this date yet and it's around noon
        if (!seenDates.has(date) && dateTime.includes('12:00:00')) {
            seenDates.add(date);
            dailyForecasts.push(forecast);
        }

        // Safety: If we don't find noon data, take the first available for each day
        if (dailyForecasts.length < 5 && !seenDates.has(date)) {
            seenDates.add(date);
            dailyForecasts.push(forecast);
        }
    }

    // Return only the first 5 days
    return dailyForecasts.slice(0, 5);
};

/**
 * Display current weather information
 */
WeatherApp.prototype.displayWeather = function (data) {
    // Hide loading
    this.hideLoading();
    this.hideError();

    // Update weather data
    this.cityName.textContent = `${data.name}, ${data.sys.country}`;
    this.weatherDescription.textContent = data.weather[0].description;
    this.temp.textContent = Math.round(data.main.temp);
    this.humidity.textContent = `${data.main.humidity}%`;
    this.windSpeed.textContent = `${data.wind.speed} m/s`;
    this.feelsLike.textContent = `${Math.round(data.main.feels_like)}°C`;

    // Update weather icon
    const iconCode = data.weather[0].icon;
    this.weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
    this.weatherIcon.alt = data.weather[0].main;

    // Show weather info
    this.weatherInfo.classList.add('active');
};

/**
 * Display 5-day forecast cards
 */
WeatherApp.prototype.displayForecast = function (forecastData) {
    // Clear previous forecast
    this.forecastContainer.innerHTML = '';

    // Create forecast cards
    forecastData.forEach(forecast => {
        const date = new Date(forecast.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const iconCode = forecast.weather[0].icon;
        const temp = Math.round(forecast.main.temp);
        const description = forecast.weather[0].description;

        // Create forecast card HTML
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-day">${dayName}</div>
            <div class="forecast-icon">
                <img src="https://openweathermap.org/img/wn/${iconCode}.png" alt="${description}">
            </div>
            <div class="forecast-temp">${temp}°C</div>
            <div class="forecast-desc">${description}</div>
        `;

        this.forecastContainer.appendChild(card);
    });

    // Show forecast section
    this.forecastSection.classList.add('active');
};

/**
 * Show loading spinner
 */
WeatherApp.prototype.showLoading = function () {
    this.weatherInfo.classList.remove('active');
    this.forecastSection.classList.remove('active');
    this.errorMessage.classList.remove('active');
    this.loading.classList.add('active');
};

/**
 * Hide loading spinner
 */
WeatherApp.prototype.hideLoading = function () {
    this.loading.classList.remove('active');
};

/**
 * Show error message
 */
WeatherApp.prototype.showError = function (message) {
    this.hideLoading();
    this.weatherInfo.classList.remove('active');
    this.forecastSection.classList.remove('active');
    this.errorMessage.querySelector('p').textContent = message;
    this.errorMessage.classList.add('active');
};

/**
 * Hide error message
 */
WeatherApp.prototype.hideError = function () {
    this.errorMessage.classList.remove('active');
};

/**
 * Show welcome message (initial state)
 */
WeatherApp.prototype.showWelcome = function () {
    this.weatherInfo.classList.remove('active');
    this.forecastSection.classList.remove('active');
    this.errorMessage.classList.remove('active');
    this.loading.classList.remove('active');
};

// ==================== Initialize Application ====================

// Create single instance of WeatherApp when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const app = new WeatherApp();
    app.init();

    // For debugging - you can access the app in console
    window.weatherApp = app;
});
