from django.core.management.base import BaseCommand
from weather.models import City

CITIES = [
    ('Warsaw', 'Poland', 52.2297, 21.0122),
    ('Kraków', 'Poland', 50.0647, 19.9450),
    ('Gdańsk', 'Poland', 54.3520, 18.6466),
    ('Wrocław', 'Poland', 51.1079, 17.0385),
    ('Poznań', 'Poland', 52.4064, 16.9252),
    ('London', 'United Kingdom', 51.5074, -0.1278),
    ('Paris', 'France', 48.8566, 2.3522),
    ('Berlin', 'Germany', 52.5200, 13.4050),
    ('Madrid', 'Spain', 40.4168, -3.7038),
    ('Rome', 'Italy', 41.9028, 12.4964),
    ('Amsterdam', 'Netherlands', 52.3676, 4.9041),
    ('Vienna', 'Austria', 48.2082, 16.3738),
    ('Prague', 'Czech Republic', 50.0755, 14.4378),
    ('Budapest', 'Hungary', 47.4979, 19.0402),
    ('Kyiv', 'Ukraine', 50.4501, 30.5234),
]


class Command(BaseCommand):
    help = 'Seed popular cities'

    def handle(self, *args, **options):
        created = 0
        for name, country, lat, lon in CITIES:
            _, was_created = City.objects.get_or_create(
                name=name,
                country=country,
                defaults={'latitude': lat, 'longitude': lon},
            )
            if was_created:
                created += 1

        self.stdout.write(self.style.SUCCESS(f'Seeded {created} new cities'))
