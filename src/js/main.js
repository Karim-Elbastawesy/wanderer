class APIService {
    constructor() {
        this.countriesCache = null;
    }

    async getCountries() {
        if (this.countriesCache) return this.countriesCache;
        try {
            const response = await fetch("https://date.nager.at/api/v3/AvailableCountries");
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            if (!Array.isArray(data) || data.length === 0) throw new Error('Invalid data format');
            this.countriesCache = data;
            return data;
        } catch (error) {
            console.error("Countries API error:", error);
            return [];
        }
    }

    async getCountryDetails(countryCode) {
        try {
            const response = await fetch(`https://restcountries.com/v3.1/alpha/${countryCode}`);
            if (!response.ok) throw new Error('Country not found');
            const data = await response.json();
            return data[0];
        } catch (error) {
            console.error("Country details error:", error);
            return null;
        }
    }

    async getCities(countryName) {
        try {
            const response = await fetch("https://countriesnow.space/api/v0.1/countries/cities", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ country: countryName })
            });
            const data = await response.json();
            if (data.error || !data.data) return [];
            return data.data;
        } catch (error) {
            console.error("Cities API error:", error);
            return [];
        }
    }

    async getHolidays(countryCode, year) {
        try {
            const response = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`);
            if (!response.ok) return [];
            return await response.json();
        } catch (error) {
            console.error("Holidays API error:", error);
            return [];
        }
    }

    async getLongWeekends(countryCode, year) {
        try {
            const response = await fetch(`https://date.nager.at/api/v3/LongWeekend/${year}/${countryCode}`);
            if (!response.ok) return [];
            return await response.json();
        } catch (error) {
            console.error("Long weekends API error:", error);
            return [];
        }
    }

    async getEvents(city) {
        const categories = ['Music', 'Sports', 'Arts', 'Food', 'Business', 'Theatre', 'Comedy', 'Festival'];
        const venues = ['Grand Hall', 'City Stadium', 'National Museum', 'Convention Center', 'Central Park', 'Opera House', 'Arena', 'Downtown Square'];
        const images = [
            "https://images.unsplash.com/photo-1514525253440-b393452e8d26?w=400",
            "https://images.unsplash.com/photo-1552674605-46955594212e?w=400",
            "https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=400",
            "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400",
            "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=400",
            "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=400"
        ];

        const events = [];
        const today = new Date();

        for (let i = 1; i <= 8; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + (i * 5) + Math.floor(Math.random() * 10));

            const cat = categories[Math.floor(Math.random() * categories.length)];

            events.push({
                id: `evt-${i}-${city}-${Date.now()}`,
                name: `${cat} Festival in ${city}`,
                localName: `${city} ${cat} Experience`,
                date: date.toISOString().split('T')[0],
                venue: venues[Math.floor(Math.random() * venues.length)],
                category: cat,
                img: images[Math.floor(Math.random() * images.length)],
                price: Math.floor(Math.random() * 100) + 20
            });
        }
        return events;
    }

    async getCoordinates(city) {
        try {
            const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
            if (!response.ok) return null;
            const data = await response.json();
            if (data.results && data.results.length > 0) {
                return { lat: data.results[0].latitude, lng: data.results[0].longitude };
            }
            return null;
        } catch (error) {
            console.error("Geocoding error:", error);
            return null;
        }
    }

    async getWeather(lat, lng) {
        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max&current_weather=true&timezone=auto`;
            const response = await fetch(url);
            if (!response.ok) return null;
            return await response.json();
        } catch (error) {
            console.error("Weather API error:", error);
            return null;
        }
    }

    async getExchangeRate(base, target, amount) {
        try {
            const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${base}`);
            if (!response.ok) return null;
            const data = await response.json();
            const rate = data.rates[target];
            if (!rate) return null;
            return {
                rate: rate.toFixed(4),
                result: (amount * rate).toFixed(2)
            };
        } catch (error) {
            console.error("Exchange rate error:", error);
            return null;
        }
    }
}

class StorageManager {
    static getPlans() {
        try {
            const plans = localStorage.getItem("wanderlust_plans");
            return plans ? JSON.parse(plans) : [];
        } catch (error) {
            console.error("LocalStorage read error:", error);
            return [];
        }
    }

    static savePlan(plan) {
        try {
            const plans = this.getPlans();
            const exists = plans.some(p => p.id === plan.id && p.type === plan.type);
            if (!exists) {
                plans.push(plan);
                localStorage.setItem("wanderlust_plans", JSON.stringify(plans));
                return true;
            }
            return false;
        } catch (error) {
            console.error("LocalStorage write error:", error);
            return false;
        }
    }

    static removePlan(id) {
        try {
            const plans = this.getPlans();
            const updatedPlans = plans.filter(plan => plan.id !== id);
            localStorage.setItem("wanderlust_plans", JSON.stringify(updatedPlans));
        } catch (error) {
            console.error("LocalStorage delete error:", error);
        }
    }

    static clearAll() {
        try {
            localStorage.removeItem("wanderlust_plans");
        } catch (error) {
            console.error("LocalStorage clear error:", error);
        }
    }
}

class UIManager {
    constructor() {
        this.citySelect = document.getElementById('global-city');
        this.dashboardStats = {
            holidays: document.getElementById('stat-holidays'),
            events: document.getElementById('stat-events'),
            saved: document.getElementById('stat-saved'),
            countries: document.getElementById('stat-countries')
        };
        this.plansContainer = document.getElementById('plans-content');
        this.countryGrid = document.querySelector('.dashboard-country-grid');
    }

    renderCountryDropdown(countries) {
        const optionsContainer = document.getElementById('country-options');
        if (!optionsContainer) return;

        optionsContainer.innerHTML = '';

        if (!countries || countries.length === 0) {
            optionsContainer.innerHTML = '<div class="custom-select-option no-results">No countries available</div>';
            return;
        }

        const safeCountries = countries.filter(c => c && c.name && c.countryCode);

        if (safeCountries.length === 0) {
            optionsContainer.innerHTML = '<div class="custom-select-option no-results">No valid countries found</div>';
            return;
        }

        safeCountries.sort((a, b) => a.name.localeCompare(b.name));

        const fragment = document.createDocumentFragment();

        safeCountries.forEach(country => {
            const option = document.createElement('div');
            option.className = 'custom-select-option';
            option.dataset.value = country.countryCode;
            option.dataset.name = country.name;
            option.dataset.flag = `https://flagcdn.com/w40/${country.countryCode.toLowerCase()}.png`;

            const flagImg = document.createElement('img');
            flagImg.src = option.dataset.flag;
            flagImg.className = 'flag-img';
            flagImg.alt = country.countryCode;
            flagImg.style.width = '24px';
            flagImg.style.height = '18px';
            flagImg.onerror = function() { this.style.display = 'none'; };

            const nameSpan = document.createElement('span');
            nameSpan.className = 'country-name';
            nameSpan.textContent = country.name;

            const codeSpan = document.createElement('span');
            codeSpan.className = 'country-code';
            codeSpan.textContent = country.countryCode;

            option.appendChild(flagImg);
            option.appendChild(nameSpan);
            option.appendChild(codeSpan);

            fragment.appendChild(option);
        });

        optionsContainer.appendChild(fragment);

        if (this.dashboardStats.countries) {
            this.dashboardStats.countries.textContent = safeCountries.length + "+";
        }
    }

    populateCitySelect(cities) {
        this.citySelect.innerHTML = '<option value="">Select City</option>';
        if (!cities || cities.length === 0) {
            this.citySelect.innerHTML = '<option value="">No cities available</option>';
            return;
        }

        const fragment = document.createDocumentFragment();
        cities.forEach(city => {
            const option = document.createElement('option');
            option.value = city;
            option.textContent = city;
            fragment.appendChild(option);
        });
        this.citySelect.appendChild(fragment);
    }

    updateCountryTrigger(name, flagUrl) {
        const textEl = document.getElementById('selected-country-text');
        const flagEl = document.getElementById('selected-flag');
        const hiddenInput = document.getElementById('global-country');

        if (textEl) textEl.textContent = name;
        if (flagEl) flagEl.innerHTML = `<img src="${flagUrl}" alt="Flag">`;
        if (hiddenInput) hiddenInput.value = name;

        const headerBadges = document.querySelectorAll('.view-header-selection');
        headerBadges.forEach(badge => {
            badge.style.display = 'flex';
            badge.innerHTML = `
                <div class="current-selection-badge">
                    <img src="${flagUrl}" class="selection-flag">
                    <span>${name}</span>
                </div>
            `;
        });

        const lwFlag = document.getElementById('lw-country-flag');
        const lwName = document.getElementById('lw-country-name');
        const lwYear = document.getElementById('lw-year');
        const lwBadge = document.getElementById('lw-country-badge');

        if (lwFlag && lwName && lwBadge) {
            lwFlag.src = flagUrl;
            lwName.textContent = name;
            lwYear.textContent = ` | ${document.getElementById('global-year')?.value || '2026'}`;
            lwBadge.style.display = 'flex';
        }

        const sunFlag = document.getElementById('sun-country-flag');
        const sunCity = document.getElementById('sun-city-name');
        const sunYear = document.getElementById('sun-year');
        const sunBadge = document.getElementById('sun-country-badge');

        if (sunFlag && sunCity && sunBadge) {
            sunFlag.src = flagUrl;
            sunCity.textContent = document.getElementById('selected-city-name')?.textContent || name;
            sunYear.textContent = ` • ${document.getElementById('global-year')?.value || '2026'}`;
            sunBadge.style.display = 'flex';
        }
    }

    updateSelectedDestination(city) {
        const cityEl = document.getElementById('selected-city-name');
        if (cityEl) cityEl.textContent = city ? `, ${city}` : '';
    }

    updateDashboardInfo(countryData) {
        if (!countryData) return;

        const placeholder = document.getElementById('country-info-placeholder');
        const content = document.getElementById('country-info-content');
        const destSection = document.getElementById('selected-destination');

        if (placeholder) placeholder.classList.add('hidden');
        if (content) content.classList.remove('hidden');
        if (destSection) destSection.classList.remove('hidden');

        const elements = {
            selectedName: document.getElementById('selected-country-name'),
            selectedFlag: document.getElementById('selected-country-flag'),
            titleName: document.querySelector('.dashboard-country-title h3'),
            titleFlag: document.querySelector('.dashboard-country-flag'),
            officialName: document.querySelector('.official-name'),
            region: document.querySelector('.region')
        };

        if (elements.selectedName) elements.selectedName.textContent = countryData.name.common;
        if (elements.selectedFlag) elements.selectedFlag.src = countryData.flags.png;
        if (elements.titleName) elements.titleName.textContent = countryData.name.common;
        if (elements.titleFlag) elements.titleFlag.src = countryData.flags.png;
        if (elements.officialName) elements.officialName.textContent = countryData.name.official;
        if (elements.region) {
            elements.region.innerHTML = `<i class="fa-solid fa-location-dot"></i> ${countryData.region} • ${countryData.subregion || ''}`;
        }

        const currency = countryData.currencies 
            ? `${Object.values(countryData.currencies)[0].name} (${Object.keys(countryData.currencies)[0]})` 
            : '—';
        const languages = countryData.languages 
            ? Object.values(countryData.languages).join(', ') 
            : '—';
        const borders = countryData.borders?.length 
            ? countryData.borders.join(', ') 
            : 'None';
        const calling = countryData.idd 
            ? `${countryData.idd.root}${countryData.idd.suffixes?.[0] || ''}` 
            : '—';
        const driving = countryData.car?.side 
            ? countryData.car.side.charAt(0).toUpperCase() + countryData.car.side.slice(1) 
            : '—';
        const weekStart = countryData.startOfWeek 
            ? countryData.startOfWeek.charAt(0).toUpperCase() + countryData.startOfWeek.slice(1) 
            : '—';

        document.getElementById('detail-capital').textContent = countryData.capital?.[0] || '—';
        document.getElementById('detail-population').textContent = countryData.population?.toLocaleString() || '—';
        document.getElementById('detail-area').textContent = countryData.area 
            ? `${countryData.area.toLocaleString()} km²` 
            : '—';
        document.getElementById('detail-continent').textContent = countryData.continents?.[0] || '—';
        document.getElementById('detail-currency').textContent = currency;
        document.getElementById('detail-languages').textContent = languages;
        document.getElementById('detail-borders').textContent = borders;
        document.getElementById('detail-calling').textContent = calling;
        document.getElementById('detail-driving').textContent = driving;
        document.getElementById('detail-weekstart').textContent = weekStart;

        const mapsLink = document.getElementById('google-maps-link');
        if (mapsLink && countryData.name?.common) {
            const countryName = encodeURIComponent(countryData.name.common);
            mapsLink.href = `https://www.google.com/maps/search/?api=1&query=${countryName}`;
            mapsLink.style.display = 'inline-flex';
        } else if (mapsLink) {
            mapsLink.style.display = 'none';
        }

        this.startClock(countryData.timezones ? countryData.timezones[0] : 'UTC');
    }

    startClock(timezone) {
        const timeDisplay = document.getElementById('country-local-time');
        const zoneDisplay = document.querySelector('.local-time-zone');

        if (window.countryClockInterval) clearInterval(window.countryClockInterval);

        if (zoneDisplay) zoneDisplay.textContent = timezone;

        function updateTime() {
            const now = new Date();
            let utcOffset = 0;

            if (timezone !== 'UTC') {
                const offsetString = timezone.replace('UTC', '');
                if (offsetString) {
                    const sign = offsetString.includes('-') ? -1 : 1;
                    const parts = offsetString.replace('+', '').replace('-', '').split(':');
                    const hours = parseInt(parts[0]) || 0;
                    const minutes = parts[1] ? parseInt(parts[1]) : 0;
                    utcOffset = sign * (hours * 60 + minutes);
                }
            }

            const localTime = new Date(now.getTime() + (utcOffset * 60000) + (now.getTimezoneOffset() * 60000));
            if (timeDisplay) timeDisplay.textContent = localTime.toLocaleTimeString('en-US');
        }

        updateTime();
        window.countryClockInterval = setInterval(updateTime, 1000);
    }

    renderHolidays(holidays) {
        const container = document.getElementById('holidays-content');
        if (!container) return;

        container.innerHTML = '';

        if (!holidays || holidays.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-calendar-xmark"></i></div>
                    <h3>No Holidays Found</h3>
                    <p>Select a different country or year to find public holidays.</p>
                </div>`;
            if (this.dashboardStats.holidays) this.dashboardStats.holidays.textContent = "0";
            return;
        }

        const fragment = document.createDocumentFragment();

        holidays.forEach(holiday => {
            const date = new Date(holiday.date);
            const cardDiv = document.createElement('div');
            cardDiv.className = 'holiday-card';
            cardDiv.innerHTML = `
                <div class="holiday-card-header">
                    <div class="holiday-date-box">
                        <span class="day">${date.getDate()}</span>
                        <span class="month">${date.toLocaleString('default', { month: 'short' })}</span>
                    </div>
                    <button class="holiday-action-btn save-btn" 
                        data-type="holiday" 
                        data-id="${holiday.date}-${holiday.name.replace(/\s/g, '-')}"
                        data-title="${holiday.name}"
                        data-date="${holiday.date}">
                        <i class="fa-regular fa-heart"></i>
                    </button>
                </div>
                <h3>${holiday.name}</h3>
                <p class="holiday-name">${holiday.localName || ''}</p>
                <div class="holiday-card-footer">
                    <span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ${date.toLocaleDateString('en-US', { weekday: 'long' })}</span>
                    <span class="holiday-type-badge">Public</span>
                </div>
            `;
            fragment.appendChild(cardDiv);
        });

        container.appendChild(fragment);

        if (this.dashboardStats.holidays) {
            this.dashboardStats.holidays.textContent = holidays.length;
        }
    }

    renderEvents(events) {
        const container = document.getElementById('events-content');
        if (!container) return;

        container.innerHTML = '';

        if (!app.state.city) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-ticket"></i></div>
                    <h3>Discover Events</h3>
                    <p>Select a city to find concerts, sports, festivals, theatre and more.</p>
                    <button class="btn btn-primary" onclick="document.getElementById('global-city').focus();">
                        <i class="fa-solid fa-city"></i> Choose City
                    </button>
                </div>`;
            if (this.dashboardStats.events) this.dashboardStats.events.textContent = "0";
            return;
        }

        if (!events || events.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-ticket-slash"></i></div>
                    <h3>No Events Found</h3>
                    <p>No upcoming events available for ${app.state.city} right now.</p>
                    <p>Try another city or check back later.</p>
                </div>`;
            if (this.dashboardStats.events) this.dashboardStats.events.textContent = "0";
            return;
        }

        const fragment = document.createDocumentFragment();

        events.forEach(event => {
            const cardDiv = document.createElement('div');
            cardDiv.className = 'event-card';
            cardDiv.innerHTML = `
                <div class="event-card-image">
                    <img src="${event.img}" alt="${event.name}" loading="lazy">
                    <span class="event-card-category">${event.category}</span>
                    <button class="event-card-save save-btn"
                        data-type="event"
                        data-id="${event.id}"
                        data-title="${event.name}"
                        data-date="${event.date}"
                        data-location="${event.venue}">
                        <i class="fa-regular fa-heart"></i>
                    </button>
                </div>
                <div class="event-card-body">
                    <h3>${event.name}</h3>
                    <div class="event-card-info">
                        <div><i class="fa-regular fa-calendar"></i> ${event.date}</div>
                        <div><i class="fa-solid fa-location-dot"></i> ${event.venue}</div>
                    </div>
                    <div class="event-card-footer">
                        <div class="event-price">$${event.price} <span>/ ticket</span></div>
                        <button class="btn-buy-ticket">Get Tickets</button>
                    </div>
                </div>
            `;
            fragment.appendChild(cardDiv);
        });

        container.appendChild(fragment);

        if (this.dashboardStats.events) {
            this.dashboardStats.events.textContent = events.length;
        }
    }

    getWeatherIcon(code) {
        const iconMap = {
            0: 'fa-sun', 1: 'fa-cloud-sun', 2: 'fa-cloud-sun', 3: 'fa-cloud',
            45: 'fa-smog', 48: 'fa-smog',
            51: 'fa-cloud-rain', 53: 'fa-cloud-rain', 55: 'fa-cloud-showers-heavy',
            61: 'fa-cloud-rain', 63: 'fa-cloud-rain', 65: 'fa-cloud-showers-heavy',
            71: 'fa-snowflake', 73: 'fa-snowflake', 75: 'fa-snowflake',
            80: 'fa-cloud-showers-heavy', 81: 'fa-cloud-showers-heavy', 82: 'fa-cloud-showers-heavy',
            95: 'fa-bolt', 96: 'fa-bolt', 99: 'fa-bolt'
        };
        return iconMap[code] || 'fa-cloud';
    }

    renderWeather(weatherData, city) {
        const container = document.getElementById('weather-content');
        if (!container) return;

        container.innerHTML = '';

        if (!app.state.city) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-cloud-sun"></i></div>
                    <h3>Weather Forecast</h3>
                    <p>Select a city to view current conditions and 7-day forecast.</p>
                    <button class="btn btn-primary" onclick="document.getElementById('global-city').focus();">
                        <i class="fa-solid fa-city"></i> Pick a City
                    </button>
                </div>`;
            return;
        }

        if (!weatherData || !weatherData.current_weather) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-cloud-question"></i></div>
                    <h3>Weather Unavailable</h3>
                    <p>Could not load weather data for ${city} right now.</p>
                    <p>Please try again or select another city.</p>
                </div>`;
            return;
        }

        const current = weatherData.current_weather;
        const daily = weatherData.daily;
        const iconClass = this.getWeatherIcon(current.weathercode);

        let forecastHTML = '<div class="forecast-list">';
        for (let i = 0; i < 7; i++) {
            const date = new Date(daily.time[i]);
            const dayName = i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
            const dayIcon = this.getWeatherIcon(daily.weathercode[i]);

            forecastHTML += `
                <div class="forecast-day ${i === 0 ? 'today' : ''}">
                    <div class="forecast-day-name">
                        <span class="day-label">${dayName}</span>
                        <span class="day-date">${date.getDate()}/${date.getMonth()+1}</span>
                    </div>
                    <i class="fa-solid ${dayIcon} forecast-icon"></i>
                    <div class="forecast-temps">
                        <span class="temp-max">${Math.round(daily.temperature_2m_max[i])}°</span>
                        <span class="temp-min">${Math.round(daily.temperature_2m_min[i])}°</span>
                    </div>
                    <div class="forecast-precip">
                        <i class="fa-solid fa-droplet"></i> ${daily.precipitation_probability_max[i]}%
                    </div>
                </div>
            `;
        }
        forecastHTML += '</div>';

        container.innerHTML = `
            <div class="weather-hero-card weather-default">
                <div class="weather-hero-bg"></div>
                <div class="weather-hero-content">
                    <div class="weather-location">
                        <i class="fa-solid fa-location-dot"></i> ${city}
                    </div>
                    <div class="weather-hero-main">
                        <div class="weather-hero-left">
                            <i class="fa-solid ${iconClass} weather-hero-icon"></i>
                            <div class="weather-hero-temp">
                                <span class="temp-value">${Math.round(current.temperature)}</span>
                                <span class="temp-unit">°C</span>
                            </div>
                        </div>
                        <div class="weather-hero-right">
                            <div class="weather-condition">Current</div>
                            <div class="weather-high-low">
                                <span class="high"><i class="fa-solid fa-arrow-up"></i> ${Math.round(daily.temperature_2m_max[0])}°</span>
                                <span class="low"><i class="fa-solid fa-arrow-down"></i> ${Math.round(daily.temperature_2m_min[0])}°</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="weather-section">
                <div class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</div>
                ${forecastHTML}
            </div>

            <div class="weather-details-grid">
                <div class="weather-detail-card">
                    <div class="detail-icon uv"><i class="fa-solid fa-sun"></i></div>
                    <div class="detail-info">
                        <span class="detail-label">UV Index</span>
                        <span class="detail-value">${daily.uv_index_max[0]}</span>
                    </div>
                </div>
                <div class="weather-detail-card">
                    <div class="detail-icon wind"><i class="fa-solid fa-wind"></i></div>
                    <div class="detail-info">
                        <span class="detail-label">Wind</span>
                        <span class="detail-value">${current.windspeed} <small>km/h</small></span>
                    </div>
                </div>
            </div>
        `;
    }

    renderSunTimes(weatherData, city) {
        const container = document.getElementById('sun-times-content');
        if (!container) return;

        container.innerHTML = '';

        if (!app.state.city) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-sun"></i></div>
                    <h3>Sunrise & Sunset Times</h3>
                    <p>Select a city to view sunrise, sunset, daylight hours and twilight times.</p>
                    <button class="btn btn-primary" onclick="document.getElementById('global-city').focus();">
                        <i class="fa-solid fa-city"></i> Select City
                    </button>
                </div>`;
            return;
        }

        if (!weatherData || !weatherData.daily) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-sun-plant-wilt"></i></div>
                    <h3>Sun Times Unavailable</h3>
                    <p>Could not load sunrise/sunset data for ${city} at the moment.</p>
                    <p>Please try again or choose another city.</p>
                </div>`;
            return;
        }

        const todaySunrise = new Date(weatherData.daily.sunrise[0]);
        const todaySunset = new Date(weatherData.daily.sunset[0]);
        const sunriseStr = todaySunrise.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        const sunsetStr = todaySunset.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

        const dayLengthMs = todaySunset - todaySunrise;
        const dayLengthHours = Math.floor(dayLengthMs / (1000 * 60 * 60));
        const dayLengthMinutes = Math.floor((dayLengthMs % (1000 * 60 * 60)) / (1000 * 60));
        const dayLengthText = `${dayLengthHours}h ${dayLengthMinutes}m`;

        const totalDayMs = 24 * 60 * 60 * 1000;
        const daylightPercent = Math.round((dayLengthMs / totalDayMs) * 100);
        const darknessPercent = 100 - daylightPercent;

        const countryName = document.getElementById('selected-country-name')?.textContent || 'Selected Location';

        container.innerHTML = `
            <div class="sun-hero-card">
                <div class="sun-location">
                    <i class="fa-solid fa-location-dot"></i> ${city}, ${countryName}
                </div>
                <div class="sun-date">
                    ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                </div>

                <div class="sun-times-grid">
                    <div class="sun-time-item">
                        <i class="fa-solid fa-moon"></i>
                        <div class="time">Dawn</div>
                        <div class="label">Civil Twilight</div>
                    </div>
                    <div class="sun-time-item">
                        <i class="fa-solid fa-sun"></i>
                        <div class="time">${sunriseStr}</div>
                        <div class="label">Sunrise</div>
                    </div>
                    <div class="sun-time-item">
                        <i class="fa-solid fa-sun"></i>
                        <div class="time">Solar Noon</div>
                        <div class="label">Sun at Highest</div>
                    </div>
                    <div class="sun-time-item">
                        <i class="fa-solid fa-sun-haze"></i>
                        <div class="time">${sunsetStr}</div>
                        <div class="label">Sunset</div>
                    </div>
                    <div class="sun-time-item">
                        <i class="fa-solid fa-moon"></i>
                        <div class="time">Dusk</div>
                        <div class="label">Civil Twilight</div>
                    </div>
                    <div class="sun-time-item">
                        <i class="fa-solid fa-hourglass-half"></i>
                        <div class="time">${dayLengthText}</div>
                        <div class="label">Day Length</div>
                    </div>
                </div>

                <div class="daylight-distribution">
                    <div class="daylight-bar" style="width: ${daylightPercent}%"></div>
                </div>

                <div class="daylight-labels">
                    <span>Daylight: ${daylightPercent}% (${dayLengthText})</span>
                    <span>Darkness: ${darknessPercent}% (${24 - dayLengthHours}h ${60 - dayLengthMinutes}m)</span>
                </div>
            </div>
        `;
    }

    renderLongWeekends(weekends) {
        const container = document.getElementById('lw-content');
        if (!container) return;

        container.innerHTML = '';

        if (!weekends || weekends.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-umbrella-beach"></i></div>
                    <h3>No Long Weekends Found</h3>
                    <p>No holidays fall near weekends this year for extended breaks.</p>
                </div>`;
            return;
        }

        const fragment = document.createDocumentFragment();

        weekends.forEach((lw, index) => {
            const start = new Date(lw.startDate);
            const end = new Date(lw.endDate);
            const durationDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;

            const holidayName = lw.name || `Long Weekend #${index + 1}`;
            const title = holidayName.includes('undefined') ? `Long Weekend #${index + 1}` : holidayName;

            let daysHTML = '';
            let current = new Date(start);
            while (current <= end) {
                const dayNum = current.getDay();
                const isWeekend = dayNum === 0 || dayNum === 6;
                const dayLabel = current.toLocaleString('en-US', {weekday: 'short'}).toUpperCase().slice(0,3);
                daysHTML += `<div class="lw-day ${isWeekend ? 'weekend' : ''}">${dayLabel}</div>`;
                current.setDate(current.getDate() + 1);
            }

            const needsBridge = durationDays > 3 
                ? 'Requires taking a bridge day off' 
                : 'No extra days off needed!';

            const cardDiv = document.createElement('div');
            cardDiv.className = 'lw-card';
            cardDiv.innerHTML = `
                <div class="lw-card-header">
                    <div class="lw-badge"><i class="fa-solid fa-calendar-days"></i> ${durationDays} Days</div>
                    <button class="holiday-action-btn save-btn" 
                        data-type="longweekend" 
                        data-id="lw-${lw.startDate}-${lw.endDate}"
                        data-title="${title}"
                        data-date="${lw.startDate}">
                        <i class="fa-regular fa-heart"></i>
                    </button>
                </div>
                <h3>${title}</h3>
                <div class="lw-dates">
                    <i class="fa-regular fa-calendar"></i> ${lw.startDate} to ${lw.endDate}
                </div>
                <div class="lw-day-bar">${daysHTML}</div>
                <div class="lw-info-box ${durationDays > 3 ? 'warning' : 'success'}">
                    <i class="fa-solid fa-circle-info"></i> ${needsBridge}
                </div>
            `;
            fragment.appendChild(cardDiv);
        });

        container.appendChild(fragment);
    }

    renderMyPlans(plans) {
        if (!this.plansContainer) return;

        this.plansContainer.innerHTML = '';

        if (plans.length === 0) {
            this.plansContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
                    <h3>No Saved Plans Yet</h3>
                    <p>Start exploring and save holidays or events!</p>
                </div>`;
            const savedStat = document.getElementById('stat-saved');
            const badge = document.getElementById('plans-count');
            if (savedStat) savedStat.textContent = '0';
            if (badge) badge.classList.add('hidden');
            return;
        }

        const fragment = document.createDocumentFragment();

        plans.forEach(plan => {
            const cardDiv = document.createElement('div');
            cardDiv.className = 'plan-card';
            cardDiv.innerHTML = `
                <div class="plan-card-type ${plan.type}">${plan.type}</div>
                <div class="plan-card-content">
                    <h4>${plan.title}</h4>
                    <div class="plan-card-details">
                        <div><i class="fa-regular fa-calendar"></i> ${plan.date}</div>
                        <div><i class="fa-solid fa-location-dot"></i> ${plan.location}</div>
                    </div>
                    <div class="plan-card-actions">
                        <button class="btn-plan-remove" data-plan-id="${plan.id}">
                            <i class="fa-solid fa-trash"></i> Remove
                        </button>
                    </div>
                </div>
            `;
            fragment.appendChild(cardDiv);
        });

        this.plansContainer.appendChild(fragment);

        const count = plans.length;
        const savedStat = document.getElementById('stat-saved');
        const badge = document.getElementById('plans-count');

        if (savedStat) savedStat.textContent = count;
        if (badge) {
            badge.textContent = count;
            badge.classList.remove('hidden');
        }
    }

    showToast(message, type) {
        if (!type) type = 'success';
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                toast: true,
                position: 'bottom-end',
                icon: type,
                title: message,
                showConfirmButton: false,
                timer: 3000
            });
        } else {
            console.log(`Toast (${type}): ${message}`);
        }
    }

    renderCurrencyResult(from, to, amount, result, rate) {
        const container = document.getElementById('currency-result');
        if (!container) return;

        container.innerHTML = `
            <div class="conversion-display">
                <div class="conversion-from">
                    <span class="amount">${parseFloat(amount).toFixed(2)}</span>
                    <span class="currency-code">${from}</span>
                </div>
                <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
                <div class="conversion-to">
                    <span class="amount">${result}</span>
                    <span class="currency-code">${to}</span>
                </div>
            </div>
            <div class="exchange-rate-info">
                <p>1 ${from} = ${rate} ${to}</p>
            </div>
        `;
    }

    async renderPopularRates() {
        const container = document.getElementById('popular-currencies');
        if (!container) return;

        container.innerHTML = '';

        const base = 'USD';
        const popular = [
            { code: 'EUR', name: 'Euro' },
            { code: 'GBP', name: 'British Pound' },
            { code: 'EGP', name: 'Egyptian Pound' },
            { code: 'AED', name: 'UAE Dirham' }
        ];

        try {
            const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${base}`);
            if (!response.ok) throw new Error('Rates fetch failed');
            const data = await response.json();

            popular.forEach(currency => {
                const rate = data.rates[currency.code];
                if (rate) {
                    const item = document.createElement('div');
                    item.className = 'popular-currency-item';
                    item.innerHTML = `
                        <div class="currency-pair">${base} → ${currency.code}</div>
                        <div class="currency-rate">1 ${base} = ${rate.toFixed(4)} ${currency.code}</div>
                        <div class="currency-name">${currency.name}</div>
                    `;
                    container.appendChild(item);
                }
            });

            if (container.children.length === 0) {
                container.innerHTML = '<div class="empty-state">No popular rates available</div>';
            }
        } catch (error) {
            console.error("Popular rates error:", error);
            container.innerHTML = '<div class="empty-state">Failed to load rates</div>';
        }
    }
}

class WanderlustApp {
    constructor() {
        this.api = new APIService();
        this.ui = new UIManager();
        this.state = {
            countryCode: '',
            city: '',
            year: '2026',
            countryName: '',
            allCountries: []
        };

        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.setupRouting();
        this.refreshPlans();
        this.updateDateTime();
        this.updateLWDateTime();
        this.updateSunDateTime();

        const optionsContainer = document.getElementById('country-options');
        if (optionsContainer) {
            optionsContainer.innerHTML = '<div class="custom-select-option no-results">Loading countries...</div>';
        }

        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) loadingOverlay.classList.remove('hidden');

        try {
            const countries = await this.api.getCountries();
            if (countries && countries.length > 0) {
                this.state.allCountries = countries;
                this.ui.renderCountryDropdown(countries);
            } else {
                if (optionsContainer) {
                    optionsContainer.innerHTML = '<div class="custom-select-option no-results">Failed to load countries. Please refresh.</div>';
                }
            }
        } catch (error) {
            console.error('Error during init:', error);
            if (optionsContainer) {
                optionsContainer.innerHTML = '<div class="custom-select-option no-results">Error loading countries.</div>';
            }
        } finally {
            if (loadingOverlay) loadingOverlay.classList.add('hidden');
        }
    }

    updateDateTime() {
        const datetimeEl = document.getElementById('current-datetime');
        if (!datetimeEl) return;

        const updateClock = () => {
            const now = new Date();
            datetimeEl.textContent = now.toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        };

        updateClock();
        setInterval(updateClock, 60000);
    }

    updateLWDateTime() {
        const el = document.getElementById('lw-current-datetime');
        if (!el) return;
        const now = new Date();
        el.textContent = now.toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    updateSunDateTime() {
        const el = document.getElementById('sun-current-datetime');
        if (!el) return;
        const now = new Date();
        el.textContent = now.toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    setupEventListeners() {
        const self = this;

        const trigger = document.getElementById('country-trigger');
        const dropdown = document.querySelector('.custom-select-dropdown');
        const searchInput = document.getElementById('country-search');
        const optionsList = document.getElementById('country-options');

        if (trigger && dropdown) {
            trigger.addEventListener('click', function(e) {
                e.stopPropagation();
                trigger.classList.toggle('open');
                dropdown.classList.toggle('open');
                if (dropdown.classList.contains('open') && searchInput) searchInput.focus();
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', function(e) {
                const term = e.target.value.toLowerCase();
                const filtered = self.state.allCountries.filter(country => 
                    country.name?.toLowerCase().includes(term)
                );
                self.ui.renderCountryDropdown(filtered);
            });
        }

        if (optionsList) {
            optionsList.addEventListener('click', async function(e) {
                const option = e.target.closest('.custom-select-option');
                if (option && option.dataset.value) {
                    const code = option.dataset.value;
                    const name = option.dataset.name;
                    const flag = option.dataset.flag;

                    self.state.countryCode = code;
                    self.state.countryName = name;

                    self.ui.updateCountryTrigger(name, flag);

                    if (trigger) trigger.classList.remove('open');
                    if (dropdown) dropdown.classList.remove('open');

                    const loadingOverlay = document.getElementById('loading-overlay');
                    if (loadingOverlay) loadingOverlay.classList.remove('hidden');

                    const cities = await self.api.getCities(name);
                    self.ui.populateCitySelect(cities);

                    if (loadingOverlay) loadingOverlay.classList.add('hidden');
                }
            });
        }

        document.addEventListener('click', function(e) {
            if (trigger && dropdown && !trigger.contains(e.target) && !dropdown.contains(e.target)) {
                trigger.classList.remove('open');
                dropdown.classList.remove('open');
            }
        });

        const searchBtn = document.getElementById('global-search-btn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => self.handleSearch());
        }

        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const sidebar = document.getElementById('sidebar');
        const sidebarOverlay = document.getElementById('sidebar-overlay');

        if (mobileMenuBtn && sidebar && sidebarOverlay) {
            mobileMenuBtn.addEventListener('click', () => {
                sidebar.classList.toggle('open');
                sidebarOverlay.classList.toggle('active');
            });

            sidebarOverlay.addEventListener('click', () => {
                sidebar.classList.remove('open');
                sidebarOverlay.classList.remove('active');
            });
        }

        document.querySelectorAll('.nav-item').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const viewName = link.getAttribute('data-view');
                self.navigateTo(viewName);

                if (window.innerWidth < 1024 && sidebar && sidebarOverlay) {
                    sidebar.classList.remove('open');
                    sidebarOverlay.classList.remove('active');
                }
            });
        });

        const convertBtn = document.getElementById('convert-btn');
        if (convertBtn) {
            convertBtn.addEventListener('click', () => self.handleCurrencyConvert());
        }

        const swapBtn = document.getElementById('swap-currencies-btn');
        if (swapBtn) {
            swapBtn.addEventListener('click', () => {
                const fromSelect = document.getElementById('currency-from');
                const toSelect = document.getElementById('currency-to');
                if (fromSelect && toSelect) {
                    const temp = fromSelect.value;
                    fromSelect.value = toSelect.value;
                    toSelect.value = temp;
                }
            });
        }

        const clearPlansBtn = document.getElementById('clear-all-plans-btn');
        if (clearPlansBtn) {
            clearPlansBtn.addEventListener('click', () => {
                StorageManager.clearAll();
                self.refreshPlans();
                self.ui.showToast('All plans cleared', 'info');
            });
        }

        const planFilterBtns = document.querySelectorAll('.plan-filter');
        planFilterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                planFilterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const filter = btn.dataset.filter;
                self.filterPlans(filter);
            });
        });

        document.addEventListener('click', function(e) {
            const saveBtn = e.target.closest('.save-btn');
            if (saveBtn) {
                self.saveItem(saveBtn);
                return;
            }

            const removeBtn = e.target.closest('.btn-plan-remove');
            if (removeBtn) {
                const planId = removeBtn.dataset.planId;
                if (planId) self.deletePlan(planId);
            }
        });

        const clearSelectionBtn = document.getElementById('clear-selection-btn');
        if (clearSelectionBtn) {
            clearSelectionBtn.addEventListener('click', () => self.resetSelection());
        }
    }

    resetSelection() {
        this.state.countryCode = '';
        this.state.countryName = '';
        this.state.city = '';

        const textEl = document.getElementById('selected-country-text');
        const flagEl = document.getElementById('selected-flag');
        const hiddenInput = document.getElementById('global-country');
        const citySelect = document.getElementById('global-city');
        const placeholder = document.getElementById('country-info-placeholder');
        const content = document.getElementById('country-info-content');
        const destSection = document.getElementById('selected-destination');
        const cityNameEl = document.getElementById('selected-city-name');

        if (textEl) textEl.textContent = 'Select Country';
        if (flagEl) flagEl.innerHTML = '';
        if (hiddenInput) hiddenInput.value = '';
        if (citySelect) citySelect.innerHTML = '<option value="">Select City</option>';
        if (placeholder) placeholder.classList.remove('hidden');
        if (content) content.classList.add('hidden');
        if (destSection) destSection.classList.add('hidden');
        if (cityNameEl) cityNameEl.textContent = '';

        this.ui.dashboardStats.holidays.textContent = '0';
        this.ui.dashboardStats.events.textContent = '0';

        const containers = ['holidays-content', 'events-content', 'weather-content', 'lw-content', 'sun-times-content'];
        containers.forEach(id => {
            const cont = document.getElementById(id);
            if (cont) cont.innerHTML = '';
        });

        const lwBadge = document.getElementById('lw-country-badge');
        if (lwBadge) lwBadge.style.display = 'none';

        const sunBadge = document.getElementById('sun-country-badge');
        if (sunBadge) sunBadge.style.display = 'none';

        this.ui.showToast('Selection cleared', 'info');
    }

    setupRouting() {
        const self = this;
        window.addEventListener('popstate', function(e) {
            if (e.state && e.state.view) self.switchView(e.state.view);
        });
    }

    navigateTo(viewName) {
        const url = `/${viewName}`;
        window.history.pushState({ view: viewName }, '', url);
        this.switchView(viewName);
    }

    switchView(viewName) {
        document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));

        const targetView = document.getElementById(`${viewName}-view`);
        if (targetView) targetView.classList.add('active');

        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

        const activeLink = document.querySelector(`.nav-item[data-view="${viewName}"]`);
        if (activeLink) activeLink.classList.add('active');

        const pageTitles = {
            'dashboard': 'Dashboard',
            'holidays': 'Public Holidays',
            'events': 'Events',
            'weather': 'Weather Forecast',
            'long-weekends': 'Long Weekends',
            'sun-times': 'Sun Times',
            'currency': 'Currency Converter',
            'my-plans': 'My Saved Plans'
        };

        const pageSubtitles = {
            'dashboard': 'Welcome back! Ready to plan your next adventure?',
            'holidays': 'Explore public holidays around the world',
            'events': 'Find concerts, sports, and entertainment',
            'weather': 'Check 7-day weather forecasts for cities around the world',
            'long-weekends': 'Find perfect long weekend opportunities',
            'sun-times': 'Check sunrise and sunset times worldwide',
            'currency': 'Convert currencies with live exchange rates',
            'my-plans': 'All your saved travel plans in one place'
        };

        const pageTitle = document.getElementById('page-title');
        const pageSubtitle = document.getElementById('page-subtitle');

        if (pageTitle) pageTitle.textContent = pageTitles[viewName] || 'Wanderlust';
        if (pageSubtitle) pageSubtitle.textContent = pageSubtitles[viewName] || '';

        if (viewName === 'currency') {
            this.ui.renderPopularRates();
        }

        if (viewName === 'long-weekends') {
            this.updateLWDateTime();
        }

        if (viewName === 'sun-times') {
            this.updateSunDateTime();
        }

        if (viewName === 'events') {
            if (this.state.city) {
                this.loadEvents();
            }
        }

        if (viewName === 'weather') {
            if (this.state.city) {
                this.loadWeatherAndSun();
            }
        }
    }

    async handleSearch() {
        const citySelect = document.getElementById('global-city');
        const yearSelect = document.getElementById('global-year');

        if (citySelect) this.state.city = citySelect.value;
        if (yearSelect) this.state.year = yearSelect.value;

        if (!this.state.countryCode) {
            this.ui.showToast('Please select a country', 'error');
            return;
        }

        this.ui.updateSelectedDestination(this.state.city);

        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) loadingOverlay.classList.remove('hidden');

        try {
            let countryData = await this.api.getCountryDetails(this.state.countryCode);

            if (!countryData) {
                countryData = this.state.allCountries.find(c => c.cca2 === this.state.countryCode);
            }

            if (countryData) {
                this.ui.updateDashboardInfo(countryData);
                const bordersEl = document.getElementById('detail-borders');
                if (bordersEl && countryData.borders?.length) {
                    const borders = countryData.borders;
                    bordersEl.innerHTML = '';
                    borders.forEach((code, i) => {
                        const span = document.createElement('span');
                        span.textContent = code;
                        span.style.cursor = 'pointer';
                        span.style.color = 'var(--primary-600)';
                        span.style.textDecoration = 'underline';
                        span.addEventListener('click', async () => {
                            this.state.countryCode = code;
                            this.state.city = '';
                            const countryInfo = await this.api.getCountryDetails(code);
                            if (countryInfo) {
                                this.ui.updateDashboardInfo(countryInfo);
                                this.ui.updateCountryTrigger(countryInfo.name.common, `https://flagcdn.com/w40/${code.toLowerCase()}.png`);
                                this.state.countryName = countryInfo.name.common;
                                await this.handleSearch();
                            }
                        });
                        bordersEl.appendChild(span);
                        if (i < borders.length - 1) bordersEl.appendChild(document.createTextNode(', '));
                    });
                }
            }

            await this.loadHolidays();
            await this.loadEvents();

            if (this.state.city) {
                await this.loadWeatherAndSun();
            }

            this.ui.showToast('Destination updated!', 'success');
        } catch (error) {
            console.error("Search error:", error);
            this.ui.showToast('Error updating destination', 'error');
        } finally {
            if (loadingOverlay) loadingOverlay.classList.add('hidden');
        }
    }

    async loadHolidays() {
        if (!this.state.countryCode) return;

        try {
            const holidays = await this.api.getHolidays(this.state.countryCode, this.state.year);
            this.ui.renderHolidays(holidays);

            const longWeekends = await this.api.getLongWeekends(this.state.countryCode, this.state.year);
            this.ui.renderLongWeekends(longWeekends);
        } catch (error) {
            console.error("Error loading holidays:", error);
        }
    }

    async loadEvents() {
        if (!this.state.city) return;

        try {
            const events = await this.api.getEvents(this.state.city);
            this.ui.renderEvents(events);
        } catch (error) {
            console.error("Error loading events:", error);
        }
    }

    async loadWeatherAndSun() {
        if (!this.state.city) return;

        try {
            const coords = await this.api.getCoordinates(this.state.city);
            if (coords) {
                const weatherData = await this.api.getWeather(coords.lat, coords.lng);
                if (weatherData) {
                    this.ui.renderWeather(weatherData, this.state.city);
                    this.ui.renderSunTimes(weatherData, this.state.city);
                }
            }
        } catch (error) {
            console.error("Error loading weather:", error);
        }
    }

    saveItem(btn) {
        const plan = {
            id: btn.dataset.id,
            type: btn.dataset.type,
            title: btn.dataset.title,
            date: btn.dataset.date,
            location: btn.dataset.location || this.state.countryName
        };

        const success = StorageManager.savePlan(plan);
        if (success) {
            this.ui.showToast('Added to My Plans');
            this.refreshPlans();

            btn.innerHTML = '<i class="fa-solid fa-heart"></i>';
            btn.classList.add('saved');
        } else {
            this.ui.showToast('Already in your plans', 'info');
        }
    }

    deletePlan(id) {
        StorageManager.removePlan(id);
        this.refreshPlans();
        this.ui.showToast('Plan removed');
    }

    refreshPlans() {
        const plans = StorageManager.getPlans();
        this.ui.renderMyPlans(plans);
        this.updatePlanCounts(plans);
    }

    filterPlans(filter) {
        const allPlans = StorageManager.getPlans();
        if (filter === 'all') {
            this.ui.renderMyPlans(allPlans);
        } else {
            const filtered = allPlans.filter(p => p.type === filter);
            this.ui.renderMyPlans(filtered);
        }
    }

    updatePlanCounts(plans) {
        const counts = {
            all: document.getElementById('filter-all-count'),
            holiday: document.getElementById('filter-holiday-count'),
            event: document.getElementById('filter-event-count'),
            lw: document.getElementById('filter-lw-count')
        };

        if (counts.all) counts.all.textContent = plans.length;
        if (counts.holiday) counts.holiday.textContent = plans.filter(p => p.type === 'holiday').length;
        if (counts.event) counts.event.textContent = plans.filter(p => p.type === 'event').length;
        if (counts.lw) counts.lw.textContent = plans.filter(p => p.type === 'longweekend').length;
    }

    async handleCurrencyConvert() {
        const amountInput = document.getElementById('currency-amount');
        const fromSelect = document.getElementById('currency-from');
        const toSelect = document.getElementById('currency-to');

        if (!amountInput || !fromSelect || !toSelect) return;

        const amount = amountInput.value;
        const from = fromSelect.value;
        const to = toSelect.value;

        if (!amount || amount <= 0) {
            this.ui.showToast('Please enter a valid amount', 'error');
            return;
        }

        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) loadingOverlay.classList.remove('hidden');

        try {
            const data = await this.api.getExchangeRate(from, to, amount);
            if (data) {
                this.ui.renderCurrencyResult(from, to, amount, data.result, data.rate);
            } else {
                this.ui.showToast('Unable to fetch exchange rate', 'error');
            }
        } catch (error) {
            console.error("Currency conversion error:", error);
            this.ui.showToast('Error converting currency', 'error');
        } finally {
            if (loadingOverlay) loadingOverlay.classList.add('hidden');
        }
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        window.app = new WanderlustApp();
    });
} else {
    window.app = new WanderlustApp();
}