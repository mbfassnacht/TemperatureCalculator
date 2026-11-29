import {
  FRAME_COUNT,
  PLANE_AXES,
  GRID_STEP,
  cell,
  frameTimes,
  substepsPerFrame,
  validateParams,
  type SimParams,
  type Simulation,
} from './types';

export interface BarSize {
  x: number;
  y: number;
  z: number;
}

export const BAR_SIZE: BarSize = { x: 10, y: 2, z: 5 };

/**
 * Cooling of a rectangular bar: explicit finite differences (FTCS) for the 3D
 * heat equation, with every face held at ambient temperature.
 *
 * Ported from scilab_files/concreteBar.sci.
 */
export function solveBar(
  params: SimParams,
  size: BarSize = BAR_SIZE,
  h: number = GRID_STEP,
): Simulation {
  validateParams(params);
  const { initialTemp, ambientTemp, diffusivity, finalTime } = params;

  const nx = Math.round(size.x / h) + 1;
  const ny = Math.round(size.y / h) + 1;
  const nz = Math.round(size.z / h) + 1;
  const strideY = nz;
  const strideX = ny * nz;
  const index = (i: number, j: number, k: number) => i * strideX + j * strideY + k;

  const substeps = substepsPerFrame(params, h);
  const delta = (diffusivity * finalTime) / (FRAME_COUNT * substeps * h * h);

  let current = new Float64Array(nx * ny * nz).fill(ambientTemp);
  for (let i = 1; i < nx - 1; i++)
    for (let j = 1; j < ny - 1; j++)
      for (let k = 1; k < nz - 1; k++) current[index(i, j, k)] = initialTemp;
  let next = current.slice();

  const frames = [Float32Array.from(current)];
  for (let frame = 1; frame <= FRAME_COUNT; frame++) {
    for (let s = 0; s < substeps; s++) {
      for (let i = 1; i < nx - 1; i++)
        for (let j = 1; j < ny - 1; j++)
          for (let k = 1; k < nz - 1; k++) {
            const n = index(i, j, k);
            const centre = current[n]!;
            const neighbours =
              current[n - 1]! +
              current[n + 1]! +
              current[n - strideY]! +
              current[n + strideY]! +
              current[n - strideX]! +
              current[n + strideX]!;
            next[n] = centre + delta * (neighbours - 6 * centre);
          }
      [current, next] = [next, current];
    }
    frames.push(Float32Array.from(current));
  }

  const contains = (x: number, y: number, z: number) =>
    x >= 0 && x <= size.x && y >= 0 && y <= size.y && z >= 0 && z <= size.z;

  return {
    params,
    bounds: { x: [0, size.x], y: [0, size.y], z: [0, size.z] },
    step: h,
    times: frameTimes(finalTime),
    contains,
    crossSection(axis, coordinate) {
      if (coordinate < 0 || coordinate > size[axis]) return undefined;
      const [horizontal, vertical] = PLANE_AXES[axis];
      return { kind: 'rect', horizontal: [0, size[horizontal]], vertical: [0, size[vertical]] };
    },
    sample(frame, x, y, z) {
      if (!contains(x, y, z)) return ambientTemp;
      const data = frames[frame]!;
      const [i, fx] = cell(x / h, nx);
      const [j, fy] = cell(y / h, ny);
      const [k, fz] = cell(z / h, nz);
      let value = 0;
      for (let di = 0; di < 2; di++)
        for (let dj = 0; dj < 2; dj++)
          for (let dk = 0; dk < 2; dk++) {
            const weight = (di ? fx : 1 - fx) * (dj ? fy : 1 - fy) * (dk ? fz : 1 - fz);
            if (weight !== 0) value += weight * data[index(i + di, j + dj, k + dk)]!;
          }
      return value;
    },
    maxOfFrame(frame) {
      return frames[frame]!.reduce((max, value) => Math.max(max, value), -Infinity);
    },
  };
}
