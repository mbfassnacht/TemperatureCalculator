import { PLANE_AXES, type Axis, type Simulation } from './types';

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

/**
 * Temperatures on the plane `axis = coordinate` at time `t`, sampled on a
 * `columns` × `rows` raster covering the body's bounds. Rows run top to bottom
 * (highest vertical coordinate first); see `PLANE_AXES` for the orientation.
 * Samples outside the body are NaN.
 */
export function rasterizePlane(
  sim: Simulation,
  axis: Axis,
  coordinate: number,
  t: number,
  columns: number,
  rows: number,
): Float32Array {
  const [horizontal, vertical] = PLANE_AXES[axis];
  const [hMin, hMax] = sim.bounds[horizontal];
  const [vMin, vMax] = sim.bounds[vertical];
  const raster = new Float32Array(columns * rows);
  const point = { x: 0, y: 0, z: 0 };
  point[axis] = coordinate;
  for (let row = 0; row < rows; row++) {
    point[vertical] = vMax - ((row + 0.5) / rows) * (vMax - vMin);
    for (let column = 0; column < columns; column++) {
      point[horizontal] = hMin + ((column + 0.5) / columns) * (hMax - hMin);
      raster[row * columns + column] = sim.contains(point.x, point.y, point.z)
        ? temperatureAt(sim, point.x, point.y, point.z, t)
        : NaN;
    }
  }
  return raster;
}
