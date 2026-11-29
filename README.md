# Temperature Calculator

Interactive visualisation of how the temperature of a body evolves over time, built for a
numerical-analysis course (Universidad Católica — Máximo Belén, Manuel Alonso).

**[Live demo](https://mbfassnacht.de/TemperatureCalculator/)**

Two bodies are simulated, both starting hot and cooling in a 25 ºC environment:

- **Concrete bar** (10 × 2 × 5), starting at 100 ºC — 3D heat equation.
- **Coffee cup** (cylinder, radius 4, height 10), starting at 80 ºC — axisymmetric heat equation.

The 3D view shows the temperature inside the body: a dot on every interior grid node and a
movable cut plane, both coloured from blue (ambient) to red (initial temperature). You can:

- scrub or play through time with the bar at the bottom;
- click on the body, or type coordinates, to read the temperature at a point (the thermometer
  follows it through time) and plot it over time;
- move the cut plane along x, y or z and open it as a 2D heat map;
- plot the maximum temperature over time;
- change the initial temperature, ambient temperature, diffusivity and final time under
  **Parámetros** — the simulation is recomputed in the browser.

The interface is available in Spanish and English (button in the top-right corner) and adapts to
phone-sized screens, where the control panel becomes a drawer.

## How it works

The heat equation is discretised with explicit finite differences (FTCS) on a 0.5 grid, with every
boundary held at ambient temperature. The interface is a React app (`src/sections/`, `src/ui/`); the three.js scene is a plain class
(`src/ui/Scene.ts`) wrapped by a component. The solvers live in `src/sim/` and are TypeScript ports of
the original Scilab programs kept in `scilab_files/`. The time step is subdivided automatically so
the scheme stays stable (α·Δt/h² ≤ 1/6).

## Development

Requires [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev       # dev server with hot reload
npm test          # unit tests (Vitest)
npm run lint      # ESLint
npm run build     # type-check and build into dist/
npm run preview   # serve the production build locally
```

## Deployment

Pushing to `master` runs `.github/workflows/ci.yml`, which lints, tests, builds and publishes
`dist/` to GitHub Pages. In the repository settings, Pages must use **GitHub Actions** as its
source.

## Stack

[Vite](https://vite.dev) · TypeScript · [React](https://react.dev) · [three.js](https://threejs.org) ·
[Chart.js](https://www.chartjs.org) · [GSAP](https://gsap.com)
