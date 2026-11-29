import gsap from 'gsap';
import type { Axis, Bounds, SimParams } from '../sim/types';
import { html, query } from '../utils/dom';

export interface Point {
  x: number;
  y: number;
  z: number;
  t: number;
}

export interface ControlPanelOptions {
  bounds: Bounds;
  params: SimParams;
  onHome(): void;
  onPointTemperature(point: Point): void;
  onPointGraph(point: Point): void;
  onMaxGraph(): void;
  onPlaneGraph(axis: Axis, coordinate: number, time: number): void;
  /** Returns an error message when the parameters cannot be simulated. */
  onParamsChange(params: SimParams): string | undefined;
}

const PLANE_FORMAT = /^([xyz])\s+(-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)$/i;

const PARAM_FIELDS: Record<keyof SimParams, string> = {
  initialTemp: '.initial-temp',
  ambientTemp: '.ambient-temp',
  diffusivity: '.diffusivity',
  finalTime: '.final-time',
};

export class ControlPanel {
  readonly el: HTMLElement;

  private readonly form: HTMLFormElement;
  private readonly home: HTMLElement;
  private readonly graphButton: HTMLButtonElement;
  private readonly planeInput: HTMLInputElement;
  private readonly timeRange: HTMLElement;
  private params: SimParams;

  constructor(private readonly options: ControlPanelOptions) {
    const { bounds, params } = options;
    this.params = params;
    const range = (axis: Axis) => `${bounds[axis][0]} a ${bounds[axis][1]}`;

    this.el = html(`
      <div class="ui-control-panel">
        <button class="home-button" type="button" aria-label="Inicio"></button>
        <form class="point-form" novalidate>
          <label>VALOR DE X (${range('x')})
            <input class="x-value" type="number" step="any" value="0" />
          </label>
          <label>VALOR DE Y (${range('y')})
            <input class="y-value" type="number" step="any" value="0" />
          </label>
          <label>VALOR DE Z (${range('z')})
            <input class="z-value" type="number" step="any" value="0" />
          </label>
          <label>TIEMPO (<span class="time-range"></span>)
            <input class="t-value" type="number" step="any" min="0" value="0" />
          </label>
          <button class="generic-button button-temperature" type="button">Temperatura del Punto</button>
          <button class="generic-button button-graphic" type="button" disabled>Graficar Punto</button>
          <button class="generic-button button-graphic-max-temp" type="button">Temperatura máxima</button>
          <label class="plane-label">PLANO
            <input class="plane-value" type="text" placeholder="x 5 0.2" />
          </label>
          <button class="generic-button button-plane" type="button">Temperatura del plano</button>
          <details class="parameters">
            <summary>PARÁMETROS</summary>
            <label>TEMP. INICIAL (ºC)
              <input class="initial-temp" type="number" step="any" />
            </label>
            <label>TEMP. AMBIENTE (ºC)
              <input class="ambient-temp" type="number" step="any" />
            </label>
            <label>DIFUSIVIDAD
              <input class="diffusivity" type="number" step="any" min="0" />
            </label>
            <label>TIEMPO FINAL
              <input class="final-time" type="number" step="any" min="0" />
            </label>
          </details>
        </form>
      </div>
    `);

    this.form = query<HTMLFormElement>(this.el, '.point-form');
    this.home = query(this.el, '.home-button');
    this.graphButton = query<HTMLButtonElement>(this.el, '.button-graphic');
    this.planeInput = query<HTMLInputElement>(this.el, '.plane-value');
    this.timeRange = query(this.el, '.time-range');

    this.showParams();
    this.addListeners();
  }

  animateIn(): void {
    gsap.fromTo(
      this.form,
      { x: -200, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: 1.5, ease: 'expo.out' },
    );
    // Clear the inline opacity afterwards so the CSS hover effect applies.
    gsap.fromTo(
      this.home,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 1.5, ease: 'expo.out', clearProps: 'opacity' },
    );
  }

  /** The point graph only makes sense once a point has been calculated. */
  enableGraph(): void {
    this.graphButton.disabled = false;
  }

  destroy(): void {
    gsap.killTweensOf([this.form, this.home]);
  }

  private addListeners(): void {
    const on = (selector: string, handler: () => void) =>
      query(this.el, selector).addEventListener('click', handler);

    this.form.addEventListener('submit', (event) => event.preventDefault());
    on('.home-button', () => this.options.onHome());
    on('.button-temperature', () => this.options.onPointTemperature(this.readPoint()));
    on('.button-graphic', () => this.options.onPointGraph(this.readPoint()));
    on('.button-graphic-max-temp', () => this.options.onMaxGraph());
    on('.button-plane', () => this.submitPlane());

    this.planeInput.addEventListener('input', () => this.planeInput.setCustomValidity(''));

    for (const selector of Object.values(PARAM_FIELDS)) {
      const input = query<HTMLInputElement>(this.el, selector);
      input.addEventListener('input', () => input.setCustomValidity(''));
      input.addEventListener('change', () => this.submitParams(input));
    }
  }

  private readPoint(): Point {
    const read = (selector: string) => {
      const value = query<HTMLInputElement>(this.el, selector).valueAsNumber;
      return Number.isNaN(value) ? 0 : value;
    };
    return {
      x: read('.x-value'),
      y: read('.y-value'),
      z: read('.z-value'),
      t: read('.t-value'),
    };
  }

  private submitPlane(): void {
    const match = PLANE_FORMAT.exec(this.planeInput.value.trim());
    let error = '';
    if (!match) {
      error =
        "El formato ingresado debe tener el nombre del plano (x, y, z), un espacio, la coordenada, un espacio y un valor de tiempo. Por ejemplo: 'x 5 0.2'";
    } else {
      const axis = match[1]!.toLowerCase() as Axis;
      const coordinate = Number(match[2]);
      const [min, max] = this.options.bounds[axis];
      if (coordinate < min || coordinate > max) {
        error = `La coordenada ${axis} debe estar entre ${min} y ${max}`;
      } else {
        this.options.onPlaneGraph(axis, coordinate, Number(match[3]));
      }
    }
    this.planeInput.setCustomValidity(error);
    this.planeInput.reportValidity();
  }

  private submitParams(changed: HTMLInputElement): void {
    const params = { ...this.params };
    for (const key of Object.keys(PARAM_FIELDS) as (keyof SimParams)[]) {
      params[key] = query<HTMLInputElement>(this.el, PARAM_FIELDS[key]).valueAsNumber;
    }
    const error = this.options.onParamsChange(params);
    changed.setCustomValidity(error ?? '');
    changed.reportValidity();
    if (error) return;
    this.params = params;
    this.showParams();
  }

  private showParams(): void {
    for (const key of Object.keys(PARAM_FIELDS) as (keyof SimParams)[]) {
      query<HTMLInputElement>(this.el, PARAM_FIELDS[key]).value = String(this.params[key]);
    }
    this.timeRange.textContent = `0 a ${this.params.finalTime}`;
  }
}
