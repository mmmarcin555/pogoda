import { Component, input, effect, ElementRef, viewChild, OnDestroy } from '@angular/core';
import { Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip } from 'chart.js';
import { WeatherData } from '../../models/weather.model';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip);

@Component({
  selector: 'app-temperature-chart',
  standalone: true,
  templateUrl: './temperature-chart.component.html',
  styleUrl: './temperature-chart.component.scss',
})
export class TemperatureChartComponent implements OnDestroy {
  weather = input.required<WeatherData>();

  private canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');
  private chart: Chart | null = null;

  constructor() {
    effect(() => {
      const w = this.weather();
      const canvas = this.canvasRef();
      if (canvas) {
        this.renderChart(canvas.nativeElement, w);
      }
    });
  }

  private renderChart(canvas: HTMLCanvasElement, w: WeatherData): void {
    this.chart?.destroy();

    const labels = w.hourly.times.map(t => {
      const h = new Date(t).getHours();
      return `${String(h).padStart(2, '0')}:00`;
    });

    const isDark = !document.documentElement.classList.contains('light');
    const textColor = isDark ? 'rgba(255,255,255,0.7)' : 'rgba(30,41,59,0.7)';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';

    this.chart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Temperatura (°C)',
            data: w.hourly.temperatures,
            borderColor: '#60a5fa',
            backgroundColor: 'rgba(96, 165, 250, 0.15)',
            borderWidth: 2.5,
            pointRadius: 3,
            pointBackgroundColor: '#60a5fa',
            tension: 0.4,
            fill: true,
          },
          {
            label: 'Sz. opadów (%)',
            data: w.hourly.precipitation_probability,
            borderColor: '#34d399',
            backgroundColor: 'rgba(52, 211, 153, 0.1)',
            borderWidth: 2,
            pointRadius: 2,
            pointBackgroundColor: '#34d399',
            tension: 0.4,
            fill: true,
            yAxisID: 'y2',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          tooltip: {
            backgroundColor: isDark ? 'rgba(15,12,41,0.9)' : 'rgba(255,255,255,0.95)',
            titleColor: textColor,
            bodyColor: textColor,
            borderColor: gridColor,
            borderWidth: 1,
            padding: 10,
          },
          legend: { display: false },
        },
        scales: {
          x: {
            ticks: { color: textColor, maxTicksLimit: 8, font: { size: 11 } },
            grid: { color: gridColor },
            border: { display: false },
          },
          y: {
            ticks: {
              color: textColor,
              font: { size: 11 },
              callback: v => `${v}°`,
            },
            grid: { color: gridColor },
            border: { display: false },
          },
          y2: {
            position: 'right',
            ticks: {
              color: textColor,
              font: { size: 11 },
              callback: v => `${v}%`,
            },
            grid: { display: false },
            border: { display: false },
            min: 0,
            max: 100,
          },
        },
      },
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}
