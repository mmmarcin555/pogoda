import {
  Component, OnInit, OnDestroy, signal, inject, effect,
  viewChild, ElementRef, computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as THREE from 'three';

import { WeatherService } from './services/weather.service';
import { GeolocationService } from './services/geolocation.service';
import { WeatherCardComponent } from './components/weather-card/weather-card.component';
import { TemperatureChartComponent } from './components/temperature-chart/temperature-chart.component';
import { WindInfoComponent } from './components/wind-info/wind-info.component';
import { UvIndexComponent } from './components/uv-index/uv-index.component';
import { SunTimesComponent } from './components/sun-times/sun-times.component';
import { CityListComponent } from './components/city-list/city-list.component';
import { WeatherScene, getWeatherScene } from './models/weather.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    WeatherCardComponent, TemperatureChartComponent,
    WindInfoComponent, UvIndexComponent, SunTimesComponent, CityListComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit, OnDestroy {
  weatherService = inject(WeatherService);
  private geo = inject(GeolocationService);

  darkMode = signal(true);
  searchQuery = signal('');
  showSearch = signal(false);

  private canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('threeCanvas');

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private particles: THREE.Points | null = null;
  private animFrameId: number | null = null;
  private currentScene: WeatherScene = 'clear-day';

  weather = computed(() => this.weatherService.weather());
  loading = computed(() => this.weatherService.loading());
  error = computed(() => this.weatherService.error());
  cities = computed(() => this.weatherService.cities());
  searchResults = computed(() => this.weatherService.searchResults());

  constructor() {
    effect(() => {
      const el = this.canvasRef();
      if (el) this.initThree(el.nativeElement);
    });

    effect(() => {
      const w = this.weather();
      if (w) {
        const scene = getWeatherScene(w.current.weather_code, w.current.is_day);
        this.updateParticles(scene);
      }
    });

    effect(() => {
      if (this.darkMode()) {
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.add('light');
      }
    });
  }

  ngOnInit(): void {
    this.geo.locate();
  }

  toggleDark(): void {
    this.darkMode.update(v => !v);
  }

  onSearch(): void {
    const q = this.searchQuery().trim();
    if (q.length >= 2) {
      this.weatherService.search(q);
      this.showSearch.set(true);
    }
  }

  selectResult(lat: number, lon: number): void {
    this.weatherService.loadWeather(lat, lon);
    this.showSearch.set(false);
    this.searchQuery.set('');
  }

  onCitySelected(ev: { lat: number; lon: number }): void {
    this.weatherService.loadWeather(ev.lat, ev.lon);
  }

  private initThree(canvas: HTMLCanvasElement): void {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.z = 60;

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.buildParticles('clear-day');
    this.animate();

    window.addEventListener('resize', this.onResize);
  }

  private buildParticles(weatherScene: WeatherScene): void {
    if (this.particles) {
      this.scene!.remove(this.particles);
      this.particles.geometry.dispose();
      (this.particles.material as THREE.Material).dispose();
    }

    const count = 1200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 80;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
      vel[i * 3] = (Math.random() - 0.5) * 0.02;
      vel[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
      vel[i * 3 + 2] = 0;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('velocity', new THREE.BufferAttribute(vel, 3));

    const config = this.getSceneConfig(weatherScene);
    const mat = new THREE.PointsMaterial({
      color: config.color,
      size: config.size,
      transparent: true,
      opacity: config.opacity,
      sizeAttenuation: true,
    });

    this.particles = new THREE.Points(geo, mat);
    this.scene!.add(this.particles);
    this.currentScene = weatherScene;
  }

  private getSceneConfig(s: WeatherScene): { color: number; size: number; opacity: number } {
    const configs: Record<WeatherScene, { color: number; size: number; opacity: number }> = {
      'clear-day': { color: 0xfbbf24, size: 0.4, opacity: 0.7 },
      'clear-night': { color: 0xe0f2fe, size: 0.3, opacity: 0.9 },
      'rain': { color: 0x60a5fa, size: 0.25, opacity: 0.6 },
      'snow': { color: 0xf0f9ff, size: 0.5, opacity: 0.85 },
      'storm': { color: 0x94a3b8, size: 0.35, opacity: 0.5 },
      'cloudy': { color: 0xcbd5e1, size: 0.35, opacity: 0.4 },
      'fog': { color: 0xe2e8f0, size: 0.6, opacity: 0.3 },
    };
    return configs[s];
  }

  private updateParticles(weatherScene: WeatherScene): void {
    if (weatherScene !== this.currentScene) {
      this.buildParticles(weatherScene);
    }
  }

  private animate = (): void => {
    this.animFrameId = requestAnimationFrame(this.animate);
    if (!this.particles || !this.renderer || !this.scene || !this.camera) return;

    const pos = this.particles.geometry.attributes['position'];
    const vel = this.particles.geometry.attributes['velocity'];

    const isRain = this.currentScene === 'rain' || this.currentScene === 'storm';
    const isSnow = this.currentScene === 'snow';
    const isFloat = this.currentScene === 'clear-day' || this.currentScene === 'clear-night';

    for (let i = 0; i < pos.count; i++) {
      if (isRain) {
        pos.setY(i, pos.getY(i) - 0.4);
        pos.setX(i, pos.getX(i) + (this.currentScene === 'storm' ? 0.1 : 0.02));
        if (pos.getY(i) < -40) pos.setY(i, 40);
      } else if (isSnow) {
        pos.setY(i, pos.getY(i) - 0.06);
        pos.setX(i, pos.getX(i) + Math.sin(Date.now() * 0.001 + i) * 0.03);
        if (pos.getY(i) < -40) pos.setY(i, 40);
      } else if (isFloat) {
        pos.setX(i, pos.getX(i) + vel.getX(i));
        pos.setY(i, pos.getY(i) + vel.getY(i) + 0.01);
        if (pos.getY(i) > 40) pos.setY(i, -40);
        if (Math.abs(pos.getX(i)) > 60) vel.setX(i, -vel.getX(i));
      } else {
        pos.setX(i, pos.getX(i) + vel.getX(i));
        pos.setY(i, pos.getY(i) + vel.getY(i));
        if (Math.abs(pos.getY(i)) > 40) vel.setY(i, -vel.getY(i));
        if (Math.abs(pos.getX(i)) > 60) vel.setX(i, -vel.getX(i));
      }
    }

    pos.needsUpdate = true;
    this.particles.rotation.z += 0.0002;
    this.renderer.render(this.scene, this.camera);
  };

  private onResize = (): void => {
    if (!this.renderer || !this.camera) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  ngOnDestroy(): void {
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.onResize);
    this.renderer?.dispose();
  }
}
