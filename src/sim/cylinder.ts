import {
  FRAME_COUNT,
  GRID_STEP,
  cell,
  frameTimes,
  substepsPerFrame,
  validateParams,
  type SimParams,
  type Simulation,
} from './types';

export interface CylinderSize {
  radius: number;
  height: number;
}

export const CUP_SIZE: CylinderSize = { radius: 4, height: 10 };

/**
 * Cooling of a cylinder standing on the y axis: explicit finite differences
 * for the axisymmetric heat equation
 *
 *   ∂T/∂t = α (∂²T/∂r² + (1/r) ∂T/∂r + ∂²T/∂y²)
 *
 * with the wall, base and top held at ambient temperature and a symmetry
 * condition on the axis.
 *
 * Based on scilab_files/coffeeCup.sci, which treated the axis as a cold
 * boundary; here it is handled as the symmetry line it physically is.
 */
export function solveCylinder(
  params: SimParams,
  size: CylinderSize = CUP_SIZE,
  h: number = GRID_STEP,
): Simulation {
  validateParams(params);
  const { initialTemp, ambientTemp, diffusivity, finalTime } = params;

  const nr = Math.round(size.radius / h) + 1;
  const ny = Math.round(size.height / h) + 1;
  const index = (i: number, j: number) => i * ny + j;

  const substeps = substepsPerFrame(params, h);
  const delta = (diffusivity * finalTime) / (FRAME_COUNT * substeps * h * h);

  let current = new Float64Array(nr * ny).fill(ambientTemp);
  for (let i = 0; i < nr - 1; i++)
    for (let j = 1; j < ny - 1; j++) current[index(i, j)] = initialTemp;
  let next = current.slice();

  const frames = [Float32Array.from(current)];
  for (let frame = 1; frame <= FRAME_COUNT; frame++) {
    for (let s = 0; s < substeps; s++) {
      for (let i = 0; i < nr - 1; i++)
        for (let j = 1; j < ny - 1; j++) {
          const n = index(i, j);
          const centre = current[n]!;
          const axial = current[n - 1]! + current[n + 1]! - 2 * centre;
          const outer = current[n + ny]!;
          // On the axis (1/r)∂T/∂r → ∂²T/∂r², and symmetry gives T(-h) = T(h).
          const radial =
            i === 0
              ? 4 * (outer - centre)
              : (1 + 1 / (2 * i)) * outer + (1 - 1 / (2 * i)) * current[n - ny]! - 2 * centre;
          next[n] = centre + delta * (radial + axial);
        }
      [current, next] = [next, current];
    }
    frames.push(Float32Array.from(current));
  }

  const contains = (x: number, y: number, z: number) =>
    Math.hypot(x, z) <= size.radius && y >= 0 && y <= size.height;

  return {
    params,
    bounds: {
      x: [-size.radius, size.radius],
      y: [0, size.height],
      z: [-size.radius, size.radius],
    },
    step: h,
    times: frameTimes(finalTime),
    contains,
    crossSection(axis, coordinate) {
      if (axis === 'y') {
        if (coordinate < 0 || coordinate > size.height) return undefined;
        return { kind: 'disc', radius: size.radius };
      }
      if (Math.abs(coordinate) > size.radius) return undefined;
      // A vertical cut through a cylinder is a rectangle as wide as the chord.
      const halfChord = Math.sqrt(size.radius ** 2 - coordinate ** 2);
      return { kind: 'rect', horizontal: [-halfChord, halfChord], vertical: [0, size.height] };
    },
    sample(frame, x, y, z) {
      if (!contains(x, y, z)) return ambientTemp;
      const r = Math.hypot(x, z);
      const data = frames[frame]!;
      const [i, fr] = cell(r / h, nr);
      const [j, fy] = cell(y / h, ny);
      return (
        (1 - fr) * (1 - fy) * data[index(i, j)]! +
        (1 - fr) * fy * data[index(i, j + 1)]! +
        fr * (1 - fy) * data[index(i + 1, j)]! +
        fr * fy * data[index(i + 1, j + 1)]!
      );
    },
    maxOfFrame(frame) {
      return frames[frame]!.reduce((max, value) => Math.max(max, value), -Infinity);
    },
  };
}
