import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { City } from '../../models/weather.model';

@Component({
  selector: 'app-city-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './city-list.component.html',
  styleUrl: './city-list.component.scss',
})
export class CityListComponent {
  cities = input.required<City[]>();
  citySelected = output<{ lat: number; lon: number }>();

  select(city: City): void {
    this.citySelected.emit({ lat: city.latitude, lon: city.longitude });
  }

  getCityTemp(city: City): string {
    const t = city.weather_cache?.current?.temperature;
    return t !== undefined ? `${t}°` : '—';
  }

  getCityEmoji(city: City): string {
    return city.weather_cache?.current?.emoji ?? '🌡️';
  }
}
