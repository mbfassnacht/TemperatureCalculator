import gsap from 'gsap';
import { navigate, type Section } from '../router';
import { coffeeCup, concreteBar } from '../scenarios';
import { html, query } from '../utils/dom';

export class HomeSection implements Section {
  readonly el = html(`
    <div class="section-home">
      <div class="home-title">
        <span class="home-title-calculo">Cálculo</span>
        <span class="home-title-num">NUMÉRICO</span>
      </div>
      <div class="buttons-container">
        <button class="generic-button button-concrete-bar" type="button">Barra de Concreto</button>
        <button class="generic-button button-coffee-cup" type="button">Taza de café</button>
      </div>
      <div class="home-footer">
        <div class="credits">
          <span class="credits-name">Máximo Belén</span>
          <br />
          <span class="credits-name">Manuel Alonso</span>
        </div>
      </div>
    </div>
  `);

  private readonly parts = Array.from(this.el.children);

  constructor() {
    query(this.el, '.button-concrete-bar').addEventListener('click', () =>
      navigate(concreteBar.route),
    );
    query(this.el, '.button-coffee-cup').addEventListener('click', () => navigate(coffeeCup.route));
  }

  animateIn(): void {
    gsap.fromTo(this.parts, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'expo.in' });
  }

  animateOut(): Promise<void> {
    return new Promise((resolve) => {
      gsap.to(this.parts, { autoAlpha: 0, duration: 0.4, ease: 'expo.out', onComplete: resolve });
    });
  }

  destroy(): void {
    gsap.killTweensOf(this.parts);
  }
}
