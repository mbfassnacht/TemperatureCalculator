import {
  CategoryScale,
  Chart,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import gsap from 'gsap';
import { navigate, type Section } from '../router';
import type { Scenario } from '../scenarios';
import { maxSeries, planeSlice, pointSeries, temperatureAt } from '../sim/queries';
import type { Axis, SimParams, Simulation } from '../sim/types';
import { Canvas } from '../ui/Canvas';
import { ControlPanel, type Point } from '../ui/ControlPanel';
import { Thermometer } from '../ui/Thermometer';
import { html, query } from '../utils/dom';
import { temperatureColor } from '../utils/temperatureColor';

Chart.register(
  CategoryScale,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
);

/** One simulated body: 3D view, control panel, thermometer and graph overlay. */
export class SimulationSection implements Section {
  readonly el: HTMLElement;

  private sim: Simulation;
  private readonly canvas: Canvas;
  private readonly thermometer = new Thermometer();
  private readonly panel: ControlPanel;
  private readonly title: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly graphTitle: HTMLElement;
  private readonly chartCanvas: HTMLCanvasElement;
  private chart?: Chart;
  /** Last point whose temperature was requested, kept to refresh it when parameters change. */
  private point?: Point;

  constructor(scenario: Scenario) {
    this.sim = scenario.solve(scenario.defaults);

    this.el = html(`
      <div class="section-simulation">
        <div class="simulation-title">
          <span class="simulation-title-lead">${scenario.title[0]}</span>
          <span class="simulation-title-name">${scenario.title[1]}</span>
        </div>
        <div class="graph-overlay">
          <h1 class="graph-title"></h1>
          <button class="close-icon" type="button" aria-label="Cerrar"></button>
          <div class="graph-chart"><canvas></canvas></div>
        </div>
      </div>
    `);
    this.title = query(this.el, '.simulation-title');
    this.overlay = query(this.el, '.graph-overlay');
    this.graphTitle = query(this.el, '.graph-title');
    this.chartCanvas = query<HTMLCanvasElement>(this.el, '.graph-chart canvas');
    query(this.el, '.close-icon').addEventListener('click', () => this.hideGraph());

    this.canvas = new Canvas(scenario.model);
    this.panel = new ControlPanel({
      bounds: this.sim.bounds,
      params: scenario.defaults,
      onHome: () => navigate('/'),
      onPointTemperature: (point) => {
        this.showPointTemperature(point);
        this.panel.enableGraph();
      },
      onPointGraph: ({ x, y, z }) =>
        this.showGraph(
          `Temperaturas del punto (${x}, ${y}, ${z})`,
          this.timeLabels(),
          pointSeries(this.sim, x, y, z),
        ),
      onMaxGraph: () =>
        this.showGraph(
          'Evolución de la temperatura máxima',
          this.timeLabels(),
          maxSeries(this.sim),
        ),
      onPlaneGraph: (axis, coordinate, time) => this.showPlaneGraph(axis, coordinate, time),
      onParamsChange: (params) => this.recalculate(scenario, params),
    });
    this.el.append(this.thermometer.el, this.panel.el, this.canvas.el);
  }

  animateIn(): void {
    gsap.fromTo(
      this.el,
      { autoAlpha: 0 },
      {
        autoAlpha: 1,
        duration: 0.5,
        ease: 'expo.in',
        onComplete: () => {
          this.thermometer.animateIn();
          this.panel.animateIn();
          gsap.fromTo(
            this.title,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.6, ease: 'expo.out' },
          );
        },
      },
    );
  }

  animateOut(): Promise<void> {
    this.thermometer.animateOut();
    return new Promise((resolve) => {
      gsap.to(this.el, { autoAlpha: 0, duration: 0.5, ease: 'expo.out', onComplete: resolve });
    });
  }

  destroy(): void {
    gsap.killTweensOf([this.el, this.title, this.overlay, this.graphTitle]);
    this.chart?.destroy();
    this.thermometer.destroy();
    this.panel.destroy();
    this.canvas.destroy();
  }

  private recalculate(scenario: Scenario, params: SimParams): string | undefined {
    try {
      this.sim = scenario.solve(params);
    } catch (error) {
      if (error instanceof RangeError) return 'Valor fuera de rango para la simulación';
      throw error;
    }
    if (this.point) this.showPointTemperature(this.point);
    return undefined;
  }

  private showPointTemperature(point: Point): void {
    const { x, y, z, t } = point;
    const { initialTemp, ambientTemp } = this.sim.params;
    const temperature = Math.round(temperatureAt(this.sim, x, y, z, t) * 100) / 100;
    this.point = point;
    this.thermometer.setTemperature(temperature);
    this.canvas.setPoint(
      x,
      y,
      z,
      temperatureColor(
        temperature,
        Math.min(initialTemp, ambientTemp),
        Math.max(initialTemp, ambientTemp),
      ),
    );
  }

  private showPlaneGraph(axis: Axis, coordinate: number, time: number): void {
    const { labels, temperatures } = planeSlice(this.sim, axis, coordinate, time);
    this.showGraph(
      `Temperatura del plano '${axis} ${coordinate}' en el tiempo ${time}`,
      labels,
      temperatures,
    );
  }

  private timeLabels(): string[] {
    return this.sim.times.map((time) => String(Number(time.toPrecision(3))));
  }

  private showGraph(title: string, labels: string[], data: number[]): void {
    this.graphTitle.textContent = title;
    this.chart?.destroy();
    this.chart = new Chart(this.chartCanvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: title,
            data,
            fill: true,
            borderColor: '#b89b00',
            backgroundColor: 'rgba(229, 193, 0, 0.2)',
            pointBackgroundColor: '#b89b00',
            pointRadius: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { title: { display: true, text: 'ºC' } } },
      },
    });

    gsap.to(this.title, { autoAlpha: 0, duration: 0.4, ease: 'expo.out' });
    gsap.to(this.overlay, { autoAlpha: 1, duration: 0.4, ease: 'expo.out', delay: 0.2 });
    gsap.fromTo(
      this.graphTitle,
      { y: -200 },
      { y: 0, duration: 0.4, ease: 'expo.out', delay: 0.5 },
    );
    this.thermometer.animateOut();
  }

  private hideGraph(): void {
    gsap.to(this.graphTitle, { y: -200, duration: 0.5 });
    gsap.to(this.overlay, {
      autoAlpha: 0,
      duration: 0.5,
      delay: 0.2,
      onComplete: () => {
        gsap.to(this.title, { autoAlpha: 1, duration: 0.4, ease: 'expo.out' });
      },
    });
    this.thermometer.animateIn();
  }
}
