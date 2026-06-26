import { Injectable, signal, inject, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { WeatherData, City, SearchResult } from '../models/weather.model';
import { WebSocketService } from './websocket.service';

@Injectable({ providedIn: 'root' })
export class WeatherService implements OnDestroy {
  private http = inject(HttpClient);
  private ws = inject(WebSocketService);
  private sub: Subscription | null = null;
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  readonly weather = signal<WeatherData | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly cities = signal<City[]>([]);
  readonly searchResults = signal<SearchResult[]>([]);
  readonly wsConnected = signal(false);

  constructor() {
    this.ws.connected$.subscribe(v => this.wsConnected.set(v));

    this.sub = this.ws.messages$.subscribe(msg => {
      if (msg['type'] === 'weather') {
        const data = msg['data'] as WeatherData;
        this.weather.set(data);
        this.loading.set(false);
        this.error.set(null);
        if (this.fallbackTimer) {
          clearTimeout(this.fallbackTimer);
          this.fallbackTimer = null;
        }
      } else if (msg['type'] === 'search_results') {
        this.searchResults.set(msg['data'] as SearchResult[]);
      } else if (msg['type'] === 'error') {
        this.error.set(msg['message'] as string);
        this.loading.set(false);
      }
    });

    this.ws.connect();
    this.loadCities();
  }

  loadWeather(lat: number, lon: number): void {
    this.loading.set(true);
    this.error.set(null);

    const sent = this.ws.send({ type: 'subscribe', lat, lon });

    if (!sent) {
      this.loadWeatherHttp(lat, lon);
      return;
    }

    this.fallbackTimer = setTimeout(() => {
      if (this.loading()) {
        this.loadWeatherHttp(lat, lon);
      }
    }, 5000);
  }

  private loadWeatherHttp(lat: number, lon: number): void {
    this.http.get<WeatherData>(`/api/weather/?lat=${lat}&lon=${lon}`).subscribe({
      next: data => {
        this.weather.set(data);
        this.loading.set(false);
        this.error.set(null);
      },
      error: () => {
        this.error.set('Nie można załadować pogody. Sprawdź połączenie.');
        this.loading.set(false);
      },
    });
  }

  search(query: string): void {
    if (!this.ws.send({ type: 'search', query })) {
      this.http.get<SearchResult[]>(`/api/geocode/?q=${encodeURIComponent(query)}`).subscribe({
        next: results => this.searchResults.set(results),
      });
    }
  }

  loadCities(): void {
    this.http.get<City[]>('/api/cities/').subscribe({
      next: cities => this.cities.set(cities),
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.fallbackTimer) clearTimeout(this.fallbackTimer);
  }
}
