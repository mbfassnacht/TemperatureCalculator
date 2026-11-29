# Temperature Calculator

Interactive visualisation of how the temperature of a body evolves over time, built for a
numerical-analysis course (Universidad Católica — Máximo Belén, Manuel Alonso).

Two bodies are simulated, both starting hot and cooling in a 25 ºC environment:

- **Concrete bar** (10 × 2 × 5), starting at 100 ºC — 3D heat equation.
- **Coffee cup** (cylinder, radius 4, height 10), starting at 80 ºC — axisymmetric heat equation.

For each one you can query the temperature at a point and time, plot a point over time, plot the
maximum temperature over time, and plot a plane at a given time (`x 5 0.2` = plane x = 5 at
t = 0.2). The initial temperature, ambient temperature, diffusivity and final time can be changed
under **Parámetros**; the simulation is recomputed in the browser.

## How it works

The heat equation is discretised with explicit finite differences (FTCS) on a 0.5 grid, with every
boundary held at ambient temperature. The solvers live in `src/sim/` and are TypeScript ports of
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

[Vite](https://vite.dev) · TypeScript · [three.js](https://threejs.org) ·
[Chart.js](https://www.chartjs.org) · [GSAP](https://gsap.com)
