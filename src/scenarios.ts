import type { TranslationKey } from './i18n';
import { solveBar } from './sim/bar';
import { solveCylinder } from './sim/cylinder';
import type { Axis, SimParams, Simulation } from './sim/types';

export interface Slice {
  axis: Axis;
  coordinate: number;
}

export interface Scenario {
  route: string;
  model: 'bar' | 'cup';
  /** Two-part heading, e.g. "Taza de" + "CAFÉ". */
  title: readonly [lead: TranslationKey, name: TranslationKey];
  defaults: SimParams;
  /** Cut plane shown when the scenario opens. */
  slice: Slice;
  solve(params: SimParams): Simulation;
}

export const concreteBar: Scenario = {
  route: '/concrete',
  model: 'bar',
  title: ['bar.titleLead', 'bar.titleName'],
  defaults: { initialTemp: 100, ambientTemp: 25, diffusivity: 1, finalTime: 0.4 },
  slice: { axis: 'y', coordinate: 1 },
  solve: (params) => solveBar(params),
};

export const coffeeCup: Scenario = {
  route: '/coffee',
  model: 'cup',
  title: ['cup.titleLead', 'cup.titleName'],
  defaults: { initialTemp: 80, ambientTemp: 25, diffusivity: 1, finalTime: 0.4 },
  slice: { axis: 'x', coordinate: 0 },
  solve: (params) => solveCylinder(params),
};
