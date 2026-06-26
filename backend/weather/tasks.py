from celery import shared_task
from django.core.cache import cache

from .models import City
from .utils import fetch_weather


@shared_task
def refresh_cities_weather():
    cities = City.objects.all()
    for city in cities:
        try:
            cache_key = f'weather_{round(city.latitude, 2)}_{round(city.longitude, 2)}'
            cache.delete(cache_key)
            data = fetch_weather(city.latitude, city.longitude)
            city.weather_cache = data
            city.save(update_fields=['weather_cache', 'updated_at'])
        except Exception:
            pass
