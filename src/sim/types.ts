export interface SimParams {
  /** Temperature of the interior at t = 0. */
  initialTemp: number;
  /** Temperature held on every boundary, and reported outside the body. */
  ambientTemp: number;
  /** Thermal diffusivity α in the heat equation ∂T/∂t = α∇²T. */
  diffusivity: number;
  /** Time covered by the simulation. */
  finalTime: number;
}

export type Axis = 'x' | 'y' | 'z';

export type Bounds = Record<Axis, readonly [min: number, max: number]>;

/**
 * Axes drawn horizontally and vertically when looking at a plane of constant
 * x, y or z. Chosen so that height (y) is vertical whenever it is in the plane.
 */
export const PLANE_AXES: Record<Axis, readonly [horizontal: Axis, vertical: Axis]> = {
  x: ['z', 'y'],
  y: ['x', 'z'],
  z: ['x', 'y'],
};

export type CrossSection =
  | {
      kind: 'rect';
      horizontal: readonly [min: number, max: number];
      vertical: readonly [min: number, max: number];
    }
  /** A disc centred on the origin of the plane. */
  | { kind: 'disc'; radius: number };

export interface Simulation {
  readonly params: SimParams;
  /** Physical extent of the body. */
  readonly bounds: Bounds;
  /** Spatial grid step. */
  readonly step: number;
  /** Time of each stored frame, from 0 to `params.finalTime`. */
  readonly times: readonly number[];
  /** Whether a point lies inside the body (boundary included). */
  contains(x: number, y: number, z: number): boolean;
  /**
   * Extent of the body on the plane `axis = coordinate`, in that plane's own
   * axes (see `PLANE_AXES`). Undefined when the plane misses the body.
   */
  crossSection(axis: Axis, coordinate: number): CrossSection | undefined;
  /**
   * Temperature at a point for a stored frame, linearly interpolated between
   * grid nodes. Points outside the body are at ambient temperature.
   */
  sample(frame: number, x: number, y: number, z: number): number;
  /** Highest temperature anywhere in the body for a stored frame. */
  maxOfFrame(frame: number): number;
}

/** Number of time intervals stored (so `FRAME_COUNT + 1` frames). */
export const FRAME_COUNT = 40;

/** Default spatial grid step. */
export const GRID_STEP = 0.5;

/** Upper bound on solver steps per frame, so extreme parameters cannot freeze the page. */
export const MAX_SUBSTEPS = 2000;

/**
 * The explicit scheme is stable while α·Δt/h² ≤ 1/6 (three spatial terms).
 * Returns how many solver steps are needed per stored frame to respect that.
 */
export function substepsPerFrame(params: SimParams, h: number): number {
  const frameDt = params.finalTime / FRAME_COUNT;
  const delta = (params.diffusivity * frameDt) / (h * h);
  const substeps = Math.max(1, Math.ceil(delta * 6 - 1e-9));
  if (substeps > MAX_SUBSTEPS) {
    throw new RangeError('diffusivity × finalTime is too large to simulate');
  }
  return substeps;
}

export function validateParams(params: SimParams): void {
  for (const [name, value] of Object.entries(params)) {
    if (!Number.isFinite(value)) throw new RangeError(`${name} must be a finite number`);
  }
  if (params.diffusivity <= 0) throw new RangeError('diffusivity must be positive');
  if (params.finalTime <= 0) throw new RangeError('finalTime must be positive');
}

export function frameTimes(finalTime: number): number[] {
  return Array.from({ length: FRAME_COUNT + 1 }, (_, i) => (finalTime * i) / FRAME_COUNT);
}

/** Splits a grid coordinate into the lower node index and the fraction towards the next one. */
export function cell(coord: number, nodes: number): [index: number, frac: number] {
  const i = Math.min(Math.floor(coord), nodes - 2);
  return [i, coord - i];
}
