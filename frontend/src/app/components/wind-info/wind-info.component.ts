import { Component, input, computed } from '@angular/core';
import { NgStyle } from '@angular/common';
import { WeatherData } from '../../models/weather.model';

@Component({
  selector: 'app-wind-info',
  standalone: true,
  imports: [NgStyle],
  templateUrl: './wind-info.component.html',
  styleUrl: './wind-info.component.scss',
})
export class WindInfoComponent {
  weather = input.required<WeatherData>();

  arrowStyle = computed(() => ({
    transform: `rotate(${this.weather().current.wind_direction}deg)`,
  }));

  windStrength = computed(() => {
    const s = this.weather().current.wind_speed;
    if (s < 5) return 'Cisza';
    if (s < 15) return 'Lekki';
    if (s < 30) return 'Umiarkowany';
    if (s < 50) return 'Silny';
    return 'Bardzo silny';
  });
}
