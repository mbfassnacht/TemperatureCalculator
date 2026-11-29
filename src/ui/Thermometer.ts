import gsap from 'gsap';
import { html, query } from '../utils/dom';

/** Height in pixels of the mercury column at 100 ºC. */
const FULL_HEIGHT = 342;

export class Thermometer {
  readonly el = html(`
    <div class="ui-thermometer">
      <div class="mercury"></div>
      <div class="degrees">0</div>
      <div class="messure">ºC</div>
    </div>
  `);

  private readonly mercury = query(this.el, '.mercury');
  private readonly degrees = query(this.el, '.degrees');

  animateIn(): void {
    gsap.fromTo(
      this.el,
      { y: 1000, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 1.5, ease: 'expo.out', overwrite: true },
    );
  }

  animateOut(): void {
    gsap.to(this.el, { y: 1000, autoAlpha: 0, duration: 1.5, ease: 'expo.out', overwrite: true });
  }

  setTemperature(temperature: number): void {
    const level = Math.min(Math.max(temperature, 0), 100) / 100;
    gsap.to(this.mercury, { height: FULL_HEIGHT * level, duration: 1, ease: 'none' });
    this.degrees.textContent = String(temperature);
  }

  destroy(): void {
    gsap.killTweensOf([this.el, this.mercury]);
  }
}
