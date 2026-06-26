import { Injectable, inject } from '@angular/core';
import { WeatherService } from './weather.service';

const DEFAULT_LAT = 52.2297;
const DEFAULT_LON = 21.0122;

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  private weatherService = inject(WeatherService);

  locate(): void {
    if (!navigator.geolocation) {
      this.weatherService.loadWeather(DEFAULT_LAT, DEFAULT_LON);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => this.weatherService.loadWeather(pos.coords.latitude, pos.coords.longitude),
      () => this.weatherService.loadWeather(DEFAULT_LAT, DEFAULT_LON),
      { timeout: 6000, maximumAge: 60000 },
    );
  }
}
