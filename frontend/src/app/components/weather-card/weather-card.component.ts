import { Component, input, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { WeatherData } from '../../models/weather.model';

@Component({
  selector: 'app-weather-card',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './weather-card.component.html',
  styleUrl: './weather-card.component.scss',
})
export class WeatherCardComponent {
  weather = input.required<WeatherData>();

  now = computed(() => {
    const offset = this.weather().utc_offset_seconds * 1000;
    return new Date(Date.now() + offset - new Date().getTimezoneOffset() * 60000);
  });

  feelsLikeText = computed(() => {
    const diff = this.weather().current.apparent_temperature - this.weather().current.temperature;
    if (Math.abs(diff) < 2) return 'Odczuwalna podobnie';
    return diff < 0 ? `Odczuwalna zimniej (${this.weather().current.apparent_temperature}°)` : `Odczuwalna cieplej (${this.weather().current.apparent_temperature}°)`;
  });
}
