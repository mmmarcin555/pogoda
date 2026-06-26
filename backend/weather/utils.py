import httpx
from django.core.cache import cache

WMO_CODES = {
    0: ('☀️', 'Clear sky'),
    1: ('🌤️', 'Mainly clear'),
    2: ('⛅', 'Partly cloudy'),
    3: ('☁️', 'Overcast'),
    45: ('🌫️', 'Fog'),
    48: ('🌫️', 'Icy fog'),
    51: ('🌦️', 'Light drizzle'),
    53: ('🌦️', 'Drizzle'),
    55: ('🌦️', 'Heavy drizzle'),
    61: ('🌧️', 'Light rain'),
    63: ('🌧️', 'Rain'),
    65: ('🌧️', 'Heavy rain'),
    66: ('🌨️', 'Freezing rain'),
    67: ('🌨️', 'Heavy freezing rain'),
    71: ('❄️', 'Light snow'),
    73: ('❄️', 'Snow'),
    75: ('❄️', 'Heavy snow'),
    77: ('🌨️', 'Snow grains'),
    80: ('🌧️', 'Light showers'),
    81: ('🌧️', 'Showers'),
    82: ('⛈️', 'Heavy showers'),
    85: ('❄️', 'Snow showers'),
    86: ('❄️', 'Heavy snow showers'),
    95: ('⛈️', 'Thunderstorm'),
    96: ('⛈️', 'Thunderstorm with hail'),
    99: ('⛈️', 'Heavy thunderstorm with hail'),
}

UV_LEVELS = [
    (2, 'Low', '#4caf50'),
    (5, 'Moderate', '#ffeb3b'),
    (7, 'High', '#ff9800'),
    (10, 'Very High', '#f44336'),
    (float('inf'), 'Extreme', '#9c27b0'),
]

WIND_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

NOMINATIM_HEADERS = {'User-Agent': 'WeatherApp/1.0 (educational project)'}
OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'
NOMINATIM_URL = 'https://nominatim.openstreetmap.org'


def wind_dir_label(degrees: float) -> str:
    return WIND_DIRS[round(degrees / 45) % 8]


def get_uv_info(uv: float) -> tuple[str, str]:
    for threshold, label, color in UV_LEVELS:
        if uv <= threshold:
            return label, color
    return 'Extreme', '#9c27b0'


def _build_weather_payload(data: dict, location: dict) -> dict:
    current = data['current']
    code = current.get('weather_code', 0)
    emoji, description = WMO_CODES.get(code, ('🌡️', 'Unknown'))
    wind_deg = current.get('wind_direction_10m', 0) or 0
    uv = current.get('uv_index', 0) or 0
    uv_label, uv_color = get_uv_info(uv)

    hourly = data['hourly']
    daily = data['daily']

    return {
        'location': location,
        'current': {
            'temperature': round(current.get('temperature_2m', 0) or 0, 1),
            'apparent_temperature': round(current.get('apparent_temperature', 0) or 0, 1),
            'humidity': current.get('relative_humidity_2m', 0) or 0,
            'weather_code': code,
            'emoji': emoji,
            'description': description,
            'wind_speed': round(current.get('wind_speed_10m', 0) or 0, 1),
            'wind_direction': wind_deg,
            'wind_direction_label': wind_dir_label(wind_deg),
            'precipitation': round(current.get('precipitation', 0) or 0, 1),
            'uv_index': round(uv, 1),
            'uv_label': uv_label,
            'uv_color': uv_color,
            'is_day': bool(current.get('is_day', 1)),
        },
        'hourly': {
            'times': hourly.get('time', [])[:24],
            'temperatures': [round(t or 0, 1) for t in hourly.get('temperature_2m', [])[:24]],
            'precipitation_probability': [p or 0 for p in hourly.get('precipitation_probability', [])[:24]],
        },
        'daily': {
            'sunrise': (daily.get('sunrise') or [''])[0],
            'sunset': (daily.get('sunset') or [''])[0],
            'uv_index_max': round((daily.get('uv_index_max') or [0])[0] or 0, 1),
        },
        'utc_offset_seconds': data.get('utc_offset_seconds', 0),
        'timezone': data.get('timezone', 'UTC'),
    }


def fetch_weather(lat: float, lon: float) -> dict:
    cache_key = f'weather_{round(lat, 2)}_{round(lon, 2)}'
    cached = cache.get(cache_key)
    if cached:
        return cached

    params = {
        'latitude': lat,
        'longitude': lon,
        'current': (
            'temperature_2m,relative_humidity_2m,apparent_temperature,'
            'weather_code,wind_speed_10m,wind_direction_10m,precipitation,uv_index,is_day'
        ),
        'hourly': 'temperature_2m,precipitation_probability',
        'daily': 'sunrise,sunset,uv_index_max',
        'timezone': 'auto',
        'forecast_days': 2,
    }

    with httpx.Client(timeout=10) as client:
        resp = client.get(OPEN_METEO_URL, params=params)
        resp.raise_for_status()
        data = resp.json()

    location = fetch_location_name(lat, lon)
    result = _build_weather_payload(data, location)
    cache.set(cache_key, result, 300)
    return result


def fetch_location_name(lat: float, lon: float) -> dict:
    cache_key = f'nominatim_rev_{round(lat, 3)}_{round(lon, 3)}'
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        with httpx.Client(timeout=10) as client:
            resp = client.get(
                f'{NOMINATIM_URL}/reverse',
                params={'lat': lat, 'lon': lon, 'format': 'json'},
                headers=NOMINATIM_HEADERS,
            )
            data = resp.json()
    except Exception:
        return {'name': 'Unknown', 'country': '', 'lat': lat, 'lon': lon}

    address = data.get('address', {})
    name = (
        address.get('city')
        or address.get('town')
        or address.get('village')
        or address.get('county')
        or 'Unknown'
    )
    result = {'name': name, 'country': address.get('country', ''), 'lat': lat, 'lon': lon}
    cache.set(cache_key, result, 86400)
    return result


def search_locations(query: str) -> list:
    cache_key = f'nominatim_search_{query.lower().strip()}'
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        with httpx.Client(timeout=10) as client:
            resp = client.get(
                f'{NOMINATIM_URL}/search',
                params={'q': query, 'format': 'json', 'limit': 5, 'addressdetails': 1},
                headers=NOMINATIM_HEADERS,
            )
            results = resp.json()
    except Exception:
        return []

    processed = []
    for r in results:
        address = r.get('address', {})
        name = (
            address.get('city')
            or address.get('town')
            or address.get('village')
            or r.get('display_name', '').split(',')[0]
        )
        processed.append({
            'name': name,
            'country': address.get('country', ''),
            'lat': float(r['lat']),
            'lon': float(r['lon']),
        })

    cache.set(cache_key, processed, 86400)
    return processed
