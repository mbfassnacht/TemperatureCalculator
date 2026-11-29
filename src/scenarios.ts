import { solveBar } from './sim/bar';
import { solveCylinder } from './sim/cylinder';
import type { SimParams, Simulation } from './sim/types';

export interface Scenario {
  route: string;
  model: 'bar' | 'cup';
  /** Two-part heading, e.g. "Taza de" + "CAFÉ". */
  title: readonly [lead: string, name: string];
  defaults: SimParams;
  solve(params: SimParams): Simulation;
}

export const concreteBar: Scenario = {
  route: '/concrete',
  model: 'bar',
  title: ['Barra de', 'HORMIGÓN'],
  defaults: { initialTemp: 100, ambientTemp: 25, diffusivity: 1, finalTime: 0.4 },
  solve: (params) => solveBar(params),
};

export const coffeeCup: Scenario = {
  route: '/coffee',
  model: 'cup',
  title: ['Taza de', 'CAFÉ'],
  defaults: { initialTemp: 80, ambientTemp: 25, diffusivity: 1, finalTime: 0.4 },
  solve: (params) => solveCylinder(params),
};
