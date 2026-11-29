export interface Section {
  readonly el: HTMLElement;
  animateIn(): void;
  animateOut(): Promise<void>;
  destroy(): void;
}

export type Routes = Record<string, () => Section | Promise<Section>>;

const HOME = '/';

export function navigate(path: string): void {
  location.hash = `#${path}`;
}

/** Minimal hash router: swaps the section in `container` whenever the hash changes. */
export function startRouter(container: HTMLElement, routes: Routes): void {
  let current: Section | undefined;
  let transition = 0;

  async function show(): Promise<void> {
    const create = routes[location.hash.slice(1) || HOME];
    if (!create) {
      location.replace(`#${HOME}`);
      return;
    }

    const id = ++transition;
    const previous = current;
    current = undefined;
    if (previous) {
      await previous.animateOut();
      previous.destroy();
      previous.el.remove();
    }
    const section = await create();
    // A newer navigation started while this one was animating or loading.
    if (id !== transition) {
      section.destroy();
      return;
    }
    current = section;
    container.append(section.el);
    section.animateIn();
  }

  window.addEventListener('hashchange', () => void show());
  void show();
}
