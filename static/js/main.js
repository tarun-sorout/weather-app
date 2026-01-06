let tempChart = null;
let humidityChart = null;
let windChart = null;

async function getWeather() {
  const city = document.getElementById("cityInput").value.trim();
  if (!city) return alert("Enter city name");

  const res = await fetch("/api/weather", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ city })
  });

  const data = await res.json();
  if (data.error) return alert(data.error);

  renderWeather(data);
  renderTempChart(data.forecast);
  renderHumidityChart(data.forecast);
  renderWindChart(data.forecast);
  loadHistory();
}

// --- Weather Card ---
function renderWeather(data) {
  const result = document.getElementById("weatherResult");
  result.classList.remove("d-none");
  result.innerHTML = `
    <h4>${data.city}, ${data.country}</h4>
    <p><img src="http://openweathermap.org/img/wn/${data.current.icon}@2x.png"> ${data.current.weather}</p>
    <p>🌡 Temp: ${data.current.temp} °C</p>
    <p>💧 Humidity: ${data.current.humidity}%</p>
    <p>💨 Wind: ${data.current.wind_speed} m/s</p>
    <button class="btn btn-sm btn-warning mt-2" onclick="addFavorite('${data.city}')">⭐ Add to Favorites</button>
  `;
}

// --- Charts ---
function renderTempChart(data) {
  const ctx = document.getElementById("tempChart").getContext("2d");
  if (tempChart) tempChart.destroy();
  tempChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.map(d => d.day),
      datasets: [{
        label: "Temperature (°C)",
        data: data.map(d => d.temp),
        borderColor: "orange",
        backgroundColor: "rgba(255,165,0,0.3)",
        fill: true
      }]
    },
    options: { responsive: true }
  });
}

function renderHumidityChart(data) {
  const ctx = document.getElementById("humidityChart").getContext("2d");
  if (humidityChart) humidityChart.destroy();
  humidityChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.map(d => d.day),
      datasets: [{
        label: "Humidity (%)",
        data: data.map(d => d.humidity),
        backgroundColor: "skyblue"
      }]
    },
    options: { responsive: true }
  });
}

function renderWindChart(data) {
  const ctx = document.getElementById("windChart").getContext("2d");
  if (windChart) windChart.destroy();
  windChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.map(d => d.day),
      datasets: [{
        label: "Wind Speed (m/s)",
        data: data.map(d => d.wind),
        backgroundColor: "lightgreen"
      }]
    },
    options: { responsive: true }
  });
}

// --- Favorites ---
async function addFavorite(city) {
  const res = await fetch("/api/favorite", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ city })
  });
  const data = await res.json();
  alert(data.message);
  loadFavorites();
}

async function loadFavorites() {
  const res = await fetch("/api/favorites");
  const cities = await res.json();
  const list = document.getElementById("favoritesList");
  list.innerHTML = "";
  cities.forEach(c => {
    const li = document.createElement("li");
    li.className = "list-group-item d-flex justify-content-between align-items-center";
    li.innerHTML = `${c} <button class="btn btn-sm btn-primary" onclick="searchCity('${c}')">View</button>`;
    list.appendChild(li);
  });
}

// --- History ---
async function loadHistory() {
  const res = await fetch("/api/history");
  const cities = await res.json();
  const list = document.getElementById("historyList");
  list.innerHTML = "";
  cities.forEach(c => {
    const li = document.createElement("li");
    li.className = "list-group-item d-flex justify-content-between align-items-center";
    li.innerHTML = `${c} <button class="btn btn-sm btn-primary" onclick="searchCity('${c}')">View</button>`;
    list.appendChild(li);
  });
}

function searchCity(city) {
  document.getElementById("cityInput").value = city;
  getWeather();
}

// --- Navbar Home Reset ---
document.getElementById("homeLink").addEventListener("click", (e) => {
  e.preventDefault();
  document.getElementById("cityInput").value = "";
  document.getElementById("weatherResult").classList.add("d-none");

  if (tempChart) { tempChart.destroy(); tempChart = null; }
  if (humidityChart) { humidityChart.destroy(); humidityChart = null; }
  if (windChart) { windChart.destroy(); windChart = null; }
});

// --- Dark mode toggle ---
document.getElementById("toggleDark").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  document.getElementById("navbar").classList.toggle("dark");
  document.querySelectorAll(".card").forEach(c => c.classList.toggle("dark"));
});

// Load favorites + history on page load
window.onload = () => {
  loadFavorites();
  loadHistory();
};
