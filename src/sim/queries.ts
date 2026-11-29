import type { Axis, Simulation } from './types';

/** Temperature at a point and time, interpolating linearly between stored frames. */
export function temperatureAt(sim: Simulation, x: number, y: number, z: number, t: number): number {
  const last = sim.times.length - 1;
  const position = (Math.min(Math.max(t, 0), sim.params.finalTime) / sim.params.finalTime) * last;
  const frame = Math.min(Math.floor(position), last - 1);
  const frac = position - frame;
  const before = sim.sample(frame, x, y, z);
  if (frac === 0) return before;
  return before + frac * (sim.sample(frame + 1, x, y, z) - before);
}

/** Temperature of one point at every stored frame. */
export function pointSeries(sim: Simulation, x: number, y: number, z: number): number[] {
  return sim.times.map((_, frame) => sim.sample(frame, x, y, z));
}

/** Highest temperature in the body at every stored frame. */
export function maxSeries(sim: Simulation): number[] {
  return sim.times.map((_, frame) => sim.maxOfFrame(frame));
}

export interface PlaneSlice {
  labels: string[];
  temperatures: number[];
}

/**
 * Temperatures on the grid points of the plane `axis = coordinate` at time `t`.
 * Empty when the plane does not cut the body.
 */
export function planeSlice(sim: Simulation, axis: Axis, coordinate: number, t: number): PlaneSlice {
  const slice: PlaneSlice = { labels: [], temperatures: [] };
  const [min, max] = sim.bounds[axis];
  if (coordinate < min || coordinate > max) return slice;

  const [u, v] = (['x', 'y', 'z'] as const).filter((a) => a !== axis) as [Axis, Axis];
  const point = { x: 0, y: 0, z: 0 };
  point[axis] = coordinate;
  for (const a of gridValues(sim, u)) {
    for (const b of gridValues(sim, v)) {
      point[u] = a;
      point[v] = b;
      slice.labels.push(`(${point.x}, ${point.y}, ${point.z})`);
      slice.temperatures.push(temperatureAt(sim, point.x, point.y, point.z, t));
    }
  }
  return slice;
}

function gridValues(sim: Simulation, axis: Axis): number[] {
  const [min, max] = sim.bounds[axis];
  const count = Math.round((max - min) / sim.step);
  return Array.from({ length: count + 1 }, (_, i) => min + i * sim.step);
}
