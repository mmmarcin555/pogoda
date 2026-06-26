import { Component, input, computed } from '@angular/core';
import { WeatherData } from '../../models/weather.model';

@Component({
  selector: 'app-uv-index',
  standalone: true,
  templateUrl: './uv-index.component.html',
  styleUrl: './uv-index.component.scss',
})
export class UvIndexComponent {
  weather = input.required<WeatherData>();

  uvPercent = computed(() => Math.min((this.weather().current.uv_index / 12) * 100, 100));

  advice = computed(() => {
    const label = this.weather().current.uv_label;
    const map: Record<string, string> = {
      'Low': 'Bez ochrony',
      'Moderate': 'SPF 30+',
      'High': 'SPF 50+, czapka',
      'Very High': 'Unikaj słońca 10-16',
      'Extreme': 'Pozostań w środku',
    };
    return map[label] ?? '';
  });
}
