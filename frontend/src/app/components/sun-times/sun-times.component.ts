import { Component, input, computed } from '@angular/core';
import { WeatherData } from '../../models/weather.model';

@Component({
  selector: 'app-sun-times',
  standalone: true,
  templateUrl: './sun-times.component.html',
  styleUrl: './sun-times.component.scss',
})
export class SunTimesComponent {
  weather = input.required<WeatherData>();

  sunrise = computed(() => this.formatTime(this.weather().daily.sunrise));
  sunset = computed(() => this.formatTime(this.weather().daily.sunset));

  dayLength = computed(() => {
    const rise = new Date(this.weather().daily.sunrise).getTime();
    const set = new Date(this.weather().daily.sunset).getTime();
    const diff = Math.abs(set - rise) / 60000;
    const h = Math.floor(diff / 60);
    const m = Math.round(diff % 60);
    return `${h}h ${m}m`;
  });

  sunProgress = computed(() => {
    const now = Date.now();
    const rise = new Date(this.weather().daily.sunrise).getTime();
    const set = new Date(this.weather().daily.sunset).getTime();
    if (now <= rise) return 0;
    if (now >= set) return 100;
    return Math.round(((now - rise) / (set - rise)) * 100);
  });

  private formatTime(iso: string): string {
    if (!iso) return '--:--';
    return new Date(iso).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  }
}
