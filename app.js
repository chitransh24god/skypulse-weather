// SkyPulse — Static Voice & Weather Assistant (GitHub Pages Ready)

const state = {
  unit: 'metric', // 'metric' | 'imperial'
  weather: null,
  lastTtsScript: '',
  isSpeaking: false,
};

// ── DOM Elements ──────────────────────────────────────────────────────────────
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const micBtn = document.getElementById('micBtn');
const geoBtn = document.getElementById('geoBtn');
const autoSpeakToggle = document.getElementById('autoSpeakToggle');
const btnMetric = document.getElementById('btnMetric');
const btnImperial = document.getElementById('btnImperial');

const voiceToast = document.getElementById('voiceToast');
const voiceToastText = document.getElementById('voiceToastText');

const welcomeState = document.getElementById('welcomeState');
const loadingState = document.getElementById('loadingState');
const loadingText = document.getElementById('loadingText');
const errorState = document.getElementById('errorState');
const errorText = document.getElementById('errorText');
const dashboard = document.getElementById('weatherDashboard');

const speakBtn = document.getElementById('speakBtn');
const speakBtnIcon = document.getElementById('speakBtnIcon');
const speakBtnText = document.getElementById('speakBtnText');
const assistantQuote = document.getElementById('assistantQuote');

const chatLog = document.getElementById('chatLog');
const chatInput = document.getElementById('chatInput');
const chatMicBtn = document.getElementById('chatMicBtn');
const chatSendBtn = document.getElementById('chatSendBtn');

// ── WMO Weather Code Mapping ──────────────────────────────────────────────────
const WMO_MAP = {
  0:  { desc: 'Clear Sky',           iconDay: '☀️', iconNight: '🌙', theme: 'clear' },
  1:  { desc: 'Mainly Clear',        iconDay: '🌤', iconNight: '🌙', theme: 'clear' },
  2:  { desc: 'Partly Cloudy',       iconDay: '⛅', iconNight: '☁️', theme: 'cloudy' },
  3:  { desc: 'Overcast',            iconDay: '☁️', iconNight: '☁️', theme: 'cloudy' },
  45: { desc: 'Foggy',               iconDay: '🌫', iconNight: '🌫', theme: 'fog' },
  48: { desc: 'Depositing Rime Fog', iconDay: '🌫', iconNight: '🌫', theme: 'fog' },
  51: { desc: 'Light Drizzle',       iconDay: '🌦', iconNight: '🌧', theme: 'rain' },
  53: { desc: 'Moderate Drizzle',    iconDay: '🌦', iconNight: '🌧', theme: 'rain' },
  55: { desc: 'Dense Drizzle',       iconDay: '🌧', iconNight: '🌧', theme: 'rain' },
  61: { desc: 'Slight Rain',         iconDay: '🌦', iconNight: '🌧', theme: 'rain' },
  63: { desc: 'Moderate Rain',       iconDay: '🌧', iconNight: '🌧', theme: 'rain' },
  65: { desc: 'Heavy Rain',          iconDay: '🌧', iconNight: '🌧', theme: 'rain' },
  71: { desc: 'Slight Snow',         iconDay: '🌨', iconNight: '🌨', theme: 'snow' },
  73: { desc: 'Moderate Snow',       iconDay: '❄️', iconNight: '❄️', theme: 'snow' },
  75: { desc: 'Heavy Snow',          iconDay: '❄️', iconNight: '❄️', theme: 'snow' },
  77: { desc: 'Snow Grains',         iconDay: '❄️', iconNight: '❄️', theme: 'snow' },
  80: { desc: 'Rain Showers',        iconDay: '🌦', iconNight: '🌧', theme: 'rain' },
  81: { desc: 'Moderate Showers',    iconDay: '🌧', iconNight: '🌧', theme: 'rain' },
  82: { desc: 'Violent Showers',     iconDay: '⛈', iconNight: '⛈', theme: 'thunder' },
  85: { desc: 'Snow Showers',        iconDay: '🌨', iconNight: '🌨', theme: 'snow' },
  86: { desc: 'Heavy Snow Showers',  iconDay: '❄️', iconNight: '❄️', theme: 'snow' },
  95: { desc: 'Thunderstorm',        iconDay: '⛈', iconNight: '⛈', theme: 'thunder' },
  96: { desc: 'Thunderstorm & Hail', iconDay: '⛈', iconNight: '⛈', theme: 'thunder' },
  99: { desc: 'Severe Thunderstorm', iconDay: '⛈', iconNight: '⛈', theme: 'thunder' },
};

function getWmoInfo(code, isDay = 1) {
  const info = WMO_MAP[code] || { desc: 'Cloudy', iconDay: '🌡', iconNight: '🌡', theme: 'cloudy' };
  return {
    desc: info.desc,
    icon: isDay ? info.iconDay : info.iconNight,
    theme: info.theme,
  };
}

// ── Natural Language City Extraction ──────────────────────────────────────────
function extractCityFromQuery(raw) {
  let q = raw.trim();
  // Strip common voice/text phrases like "what's the weather in Tokyo", "temperature of Paris"
  const patterns = [
    /(?:weather|temperature|forecast|climate|temp)\s+(?:in|for|of|at)\s+(.+)/i,
    /(?:how(?:'s| is) the weather in)\s+(.+)/i,
    /(?:tell me (?:the )?(?:weather|temperature) (?:in|of|for))\s+(.+)/i,
    /(?:check weather in)\s+(.+)/i,
  ];
  for (const re of patterns) {
    const m = q.match(re);
    if (m && m[1]) {
      q = m[1];
      break;
    }
  }
  return q.replace(/[?.!,]+$/g, '').trim();
}

// ── Dynamic Weather Background & Particles ────────────────────────────────────
function applyWeatherTheme(theme, isDay) {
  const body = document.body;
  body.className = '';

  if (theme === 'clear') {
    body.classList.add(isDay ? 'weather-clear-day' : 'weather-clear-night');
  } else if (theme === 'rain') {
    body.classList.add('weather-rain');
  } else if (theme === 'thunder') {
    body.classList.add('weather-thunder');
  } else if (theme === 'snow') {
    body.classList.add('weather-snow');
  } else if (theme === 'fog') {
    body.classList.add('weather-fog');
  } else {
    body.classList.add('weather-cloudy');
  }

  renderParticles(theme);
}

function renderParticles(theme) {
  const container = document.getElementById('weatherParticles');
  container.innerHTML = '';

  if (theme === 'rain' || theme === 'thunder') {
    for (let i = 0; i < 45; i++) {
      const drop = document.createElement('div');
      drop.className = 'rain-drop';
      drop.style.left = `${Math.random() * 100}%`;
      drop.style.animationDuration = `${0.55 + Math.random() * 0.45}s`;
      drop.style.animationDelay = `${Math.random() * 1.5}s`;
      container.appendChild(drop);
    }
  } else if (theme === 'snow') {
    for (let i = 0; i < 35; i++) {
      const flake = document.createElement('div');
      flake.className = 'snow-flake';
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.animationDuration = `${3 + Math.random() * 4}s`;
      flake.style.animationDelay = `${Math.random() * 3}s`;
      flake.style.opacity = `${0.4 + Math.random() * 0.6}`;
      container.appendChild(flake);
    }
  }
}

// ── Fetch Weather (Open-Meteo, Free & CORS-enabled) ───────────────────────────
async function searchCity(rawInput) {
  const city = extractCityFromQuery(rawInput);
  if (!city) return;

  showState('loading', `Fetching live weather for "${city}"…`);

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      showState('error', `Could not find "${city}". Try another city name.`);
      return;
    }

    const loc = geoData.results[0];
    await fetchWeatherByCoords(loc.latitude, loc.longitude, loc.name, loc.country || loc.country_code || '');
  } catch (err) {
    showState('error', `Network error: ${err.message}`);
  }
}

async function fetchWeatherByCoords(lat, lon, cityName, countryName) {
  const isMetric = state.unit === 'metric';
  const tempUnit = isMetric ? 'celsius' : 'fahrenheit';
  const windUnit = isMetric ? 'kmh' : 'mph';

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,cloud_cover,surface_pressure,wind_speed_10m` +
    `&hourly=temperature_2m,weather_code,precipitation_probability` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max` +
    `&temperature_unit=${tempUnit}&wind_speed_unit=${windUnit}&timezone=auto&forecast_days=6`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=european_aqi`;

  const [wRes, aRes] = await Promise.all([fetch(weatherUrl), fetch(aqiUrl).catch(() => null)]);
  if (!wRes.ok) throw new Error('Weather service unavailable.');
  const w = await wRes.json();
  const aqiData = aRes && aRes.ok ? await aRes.json() : null;

  const cur = w.current;
  const sym = isMetric ? '°C' : '°F';
  const spd = isMetric ? 'km/h' : 'mph';
  const wmo = getWmoInfo(cur.weather_code, cur.is_day);

  const aqiVal = aqiData?.current?.european_aqi ?? null;

  state.weather = {
    city: cityName || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    country: countryName,
    lat,
    lon,
    temp: Math.round(cur.temperature_2m),
    feelsLike: Math.round(cur.apparent_temperature),
    humidity: cur.relative_humidity_2m,
    windSpeed: Math.round(cur.wind_speed_10m),
    pressure: Math.round(cur.surface_pressure),
    clouds: cur.cloud_cover,
    isDay: cur.is_day,
    code: cur.weather_code,
    desc: wmo.desc,
    icon: wmo.icon,
    theme: wmo.theme,
    sym,
    spd,
    tempMax: Math.round(w.daily.temperature_2m_max[0]),
    tempMin: Math.round(w.daily.temperature_2m_min[0]),
    sunrise: w.daily.sunrise[0].split('T')[1],
    sunset: w.daily.sunset[0].split('T')[1],
    aqi: aqiVal,
    hourly: w.hourly.time.slice(0, 12).map((t, i) => ({
      time: t.split('T')[1],
      temp: Math.round(w.hourly.temperature_2m[i]),
      icon: getWmoInfo(w.hourly.weather_code[i], 1).icon,
      pop: w.hourly.precipitation_probability[i] || 0,
    })),
    daily: w.daily.time.slice(0, 5).map((d, i) => ({
      day: new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' }),
      max: Math.round(w.daily.temperature_2m_max[i]),
      min: Math.round(w.daily.temperature_2m_min[i]),
      pop: w.daily.precipitation_probability_max[i] || 0,
      ...getWmoInfo(w.daily.weather_code[i], 1),
    })),
  };

  renderDashboard();
}

// ── Render Dashboard ──────────────────────────────────────────────────────────
function renderDashboard() {
  const d = state.weather;
  if (!d) return;

  applyWeatherTheme(d.theme, d.isDay);

  document.getElementById('heroCity').textContent = d.country ? `${d.city}, ${d.country}` : d.city;
  document.getElementById('heroCoords').textContent = `${d.lat.toFixed(2)}°, ${d.lon.toFixed(2)}°`;
  document.getElementById('heroDesc').textContent = d.desc;
  document.getElementById('heroHiLo').textContent = `H: ${d.tempMax}${d.sym} · L: ${d.tempMin}${d.sym}`;
  document.getElementById('heroEmoji').textContent = d.icon;
  document.getElementById('heroTemp').textContent = `${d.temp}${d.sym}`;
  document.getElementById('heroFeels').textContent = `Feels like ${d.feelsLike}${d.sym} · 💧 ${d.humidity}%`;

  document.getElementById('mHumidity').textContent = `${d.humidity}%`;
  document.getElementById('mWind').textContent = `${d.windSpeed} ${d.spd}`;
  document.getElementById('mPressure').textContent = `${d.pressure} hPa`;
  document.getElementById('mClouds').textContent = `${d.clouds}%`;
  document.getElementById('mSunrise').textContent = d.sunrise;
  document.getElementById('mSunset').textContent = d.sunset;

  // AQI
  const aqiCard = document.getElementById('aqiCard');
  if (d.aqi !== null) {
    aqiCard.classList.remove('hidden');
    const { label, color, pct } = getAqiInfo(d.aqi);
    const aqiLabelEl = document.getElementById('aqiLabel');
    aqiLabelEl.textContent = `${label} (${d.aqi})`;
    aqiLabelEl.style.color = color;
    const bar = document.getElementById('aqiBar');
    bar.style.width = `${pct}%`;
    bar.style.background = color;
  } else {
    aqiCard.classList.add('hidden');
  }

  // Hourly
  const hourlyRow = document.getElementById('hourlyRow');
  hourlyRow.innerHTML = d.hourly
    .map(
      (h) => `
      <div class="h-card">
        <div class="h-time">${h.time}</div>
        <div class="h-icon">${h.icon}</div>
        <div class="h-temp">${h.temp}${d.sym}</div>
        ${h.pop ? `<div class="h-pop">💧 ${h.pop}%</div>` : ''}
      </div>`
    )
    .join('');

  // 5-Day Forecast
  const forecastList = document.getElementById('forecastList');
  forecastList.innerHTML = d.daily
    .map(
      (f) => `
      <div class="fc-row">
        <div class="fc-day">${f.day}</div>
        <div class="fc-icon">${f.icon}</div>
        <div class="fc-desc">${f.desc}</div>
        <div class="fc-pop">${f.pop ? `💧 ${f.pop}%` : ''}</div>
        <div class="fc-temp">${f.max}${d.sym} <span class="fc-lo">/ ${f.min}${d.sym}</span></div>
      </div>`
    )
    .join('');

  // Audio Assistant Script
  const script = buildAssistantScript(d);
  state.lastTtsScript = script;
  assistantQuote.textContent = `"${script}"`;

  showState('dashboard');

  if (autoSpeakToggle.checked) {
    speakText(script);
  }
}

function getAqiInfo(aqi) {
  if (aqi <= 20) return { label: 'Good', color: '#4ade80', pct: 20 };
  if (aqi <= 40) return { label: 'Fair', color: '#38bdf8', pct: 40 };
  if (aqi <= 60) return { label: 'Moderate', color: '#facc15', pct: 60 };
  if (aqi <= 80) return { label: 'Poor', color: '#fb923c', pct: 80 };
  return { label: 'Very Poor', color: '#f87171', pct: 100 };
}

// ── Audio Assistant (Web Speech API TTS) ──────────────────────────────────────
function buildAssistantScript(d) {
  const unitWord = state.unit === 'metric' ? 'degrees Celsius' : 'degrees Fahrenheit';
  let advice = 'Conditions look pleasant for heading out.';

  if (d.theme === 'rain' || d.theme === 'thunder') {
    advice = 'Don’t forget to carry an umbrella if you are going outside.';
  } else if (d.theme === 'snow') {
    advice = 'Bundle up warmly, as it is snowy outside.';
  } else if ((state.unit === 'metric' && d.temp >= 34) || (state.unit === 'imperial' && d.temp >= 93)) {
    advice = 'It is quite hot today. Stay hydrated and wear light clothing.';
  } else if ((state.unit === 'metric' && d.temp <= 8) || (state.unit === 'imperial' && d.temp <= 46)) {
    advice = 'It is chilly outside, so wear a warm jacket.';
  }

  return (
    `Here is the weather in ${d.city}. ` +
    `Currently it is ${d.temp} ${unitWord}, feeling like ${d.feelsLike}, with ${d.desc.toLowerCase()}. ` +
    `Today's high is ${d.tempMax} and the low is ${d.tempMin}. ` +
    advice
  );
}

function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = 'en-US';
  utt.rate = 0.96;
  utt.pitch = 1.02;

  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find((v) => v.lang.startsWith('en') && /natural|neural|google|premium/i.test(v.name));
  if (preferred) utt.voice = preferred;

  utt.onstart = () => {
    state.isSpeaking = true;
    speakBtn.classList.add('speaking');
    speakBtnIcon.textContent = '⏹';
    speakBtnText.textContent = 'Stop Assistant';
  };
  utt.onend = utt.onerror = () => {
    state.isSpeaking = false;
    speakBtn.classList.remove('speaking');
    speakBtnIcon.textContent = '🔊';
    speakBtnText.textContent = 'Hear Weather Assistant';
  };

  window.speechSynthesis.speak(utt);
}

speakBtn.addEventListener('click', () => {
  if (state.isSpeaking) {
    window.speechSynthesis.cancel();
  } else if (state.lastTtsScript) {
    speakText(state.lastTtsScript);
  }
});

// ── Voice Recognition (Search & Assistant) ────────────────────────────────────
function startVoiceRecognition(targetBtn, onResultCallback) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert('Voice recognition requires Chrome, Edge, or Safari.');
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  targetBtn.classList.add('listening');
  voiceToastText.textContent = 'Listening… speak now';
  voiceToast.classList.add('show');

  recognition.onresult = (e) => {
    const transcript = Array.from(e.results)
      .map((r) => r[0].transcript)
      .join('');
    if (e.results[e.results.length - 1].isFinal) {
      voiceToastText.textContent = `Heard: "${transcript}"`;
      setTimeout(() => voiceToast.classList.remove('show'), 1200);
      onResultCallback(transcript);
    }
  };

  recognition.onerror = (e) => {
    voiceToastText.textContent = `Voice error: ${e.error}`;
    setTimeout(() => voiceToast.classList.remove('show'), 2500);
    targetBtn.classList.remove('listening');
  };

  recognition.onend = () => {
    targetBtn.classList.remove('listening');
  };

  recognition.start();
}

micBtn.addEventListener('click', () => {
  startVoiceRecognition(micBtn, (transcript) => {
    cityInput.value = transcript;
    searchCity(transcript);
  });
});

chatMicBtn.addEventListener('click', () => {
  startVoiceRecognition(chatMicBtn, (transcript) => {
    chatInput.value = transcript;
    handleChatQuestion(transcript);
  });
});

// ── Assistant Q&A (Voice or Text) ─────────────────────────────────────────────
function handleChatQuestion(rawQ) {
  const q = rawQ.trim();
  if (!q) return;
  chatInput.value = '';

  appendChatMsg(q, 'user');

  // Check if user is asking for another city's weather
  if (/(?:weather|temperature|forecast|temp)\s+(?:in|for|of|at)\s+/i.test(q)) {
    const city = extractCityFromQuery(q);
    appendChatMsg(`Checking the weather in ${city}…`, 'bot');
    cityInput.value = city;
    searchCity(city);
    return;
  }

  const d = state.weather;
  if (!d) {
    const msg = 'Please search for a city first so I can answer questions about its weather.';
    appendChatMsg(msg, 'bot');
    speakText(msg);
    return;
  }

  let answer = '';
  if (/umbrella|rain|wet/i.test(q)) {
    const pop = d.daily[0]?.pop || 0;
    answer =
      d.theme === 'rain' || d.theme === 'thunder' || pop > 40
        ? `Yes, you should carry an umbrella in ${d.city}. There is a ${pop}% chance of rain today.`
        : `No umbrella needed right now in ${d.city} — rain probability is low (${pop}%).`;
  } else if (/wear|clothes|jacket|cold|hot/i.test(q)) {
    if ((state.unit === 'metric' && d.temp < 12) || (state.unit === 'imperial' && d.temp < 54)) {
      answer = `It's ${d.temp}${d.sym} in ${d.city}. Wear a warm jacket or layered clothing.`;
    } else if ((state.unit === 'metric' && d.temp > 28) || (state.unit === 'imperial' && d.temp > 82)) {
      answer = `It's warm at ${d.temp}${d.sym}. Light, breathable clothing and sunglasses are recommended.`;
    } else {
      answer = `It's a comfortable ${d.temp}${d.sym} in ${d.city}. A light layer or casual outfit will be great.`;
    }
  } else if (/air|aqi|pollution|breathe/i.test(q)) {
    answer =
      d.aqi !== null
        ? `The European Air Quality Index in ${d.city} is ${d.aqi} (${getAqiInfo(d.aqi).label}).`
        : `Air quality data is not available for ${d.city} right now.`;
  } else if (/wind|breeze/i.test(q)) {
    answer = `Wind speed in ${d.city} is ${d.windSpeed} ${d.spd}.`;
  } else {
    answer = `In ${d.city}, it is currently ${d.temp}${d.sym} (feels like ${d.feelsLike}${d.sym}) with ${d.desc.toLowerCase()} and ${d.humidity}% humidity.`;
  }

  appendChatMsg(answer, 'bot');
  speakText(answer);
}

function appendChatMsg(text, sender) {
  const div = document.createElement('div');
  div.className = `chat-msg ${sender}`;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
}

chatSendBtn.addEventListener('click', () => handleChatQuestion(chatInput.value));
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleChatQuestion(chatInput.value);
});

// ── Geolocation & Controls ────────────────────────────────────────────────────
geoBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }
  showState('loading', 'Detecting your location…');
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        await fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude, 'Your Location', '');
      } catch (err) {
        showState('error', err.message);
      }
    },
    () => showState('error', 'Location access denied.')
  );
});

searchBtn.addEventListener('click', () => searchCity(cityInput.value));
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchCity(cityInput.value);
});

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    cityInput.value = chip.dataset.city;
    searchCity(chip.dataset.city);
  });
});

function setUnit(unit) {
  state.unit = unit;
  btnMetric.classList.toggle('active', unit === 'metric');
  btnImperial.classList.toggle('active', unit === 'imperial');
  if (state.weather) {
    fetchWeatherByCoords(state.weather.lat, state.weather.lon, state.weather.city, state.weather.country);
  }
}

btnMetric.addEventListener('click', () => setUnit('metric'));
btnImperial.addEventListener('click', () => setUnit('imperial'));

function showState(which, message = '') {
  welcomeState.classList.toggle('hidden', which !== 'welcome');
  loadingState.classList.toggle('hidden', which !== 'loading');
  errorState.classList.toggle('hidden', which !== 'error');
  dashboard.classList.toggle('hidden', which !== 'dashboard');

  if (which === 'loading') loadingText.textContent = message;
  if (which === 'error') errorText.textContent = message;
}
