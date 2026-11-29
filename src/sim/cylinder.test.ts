import { describe, expect, it } from 'vitest';
import { solveCylinder } from './cylinder';
import { FRAME_COUNT, type SimParams } from './types';

const params: SimParams = { initialTemp: 80, ambientTemp: 25, diffusivity: 1, finalTime: 0.4 };

describe('solveCylinder', () => {
  const sim = solveCylinder(params);

  it('starts hot inside and at ambient on the wall, base and top', () => {
    expect(sim.sample(0, 0, 5, 0)).toBe(80);
    expect(sim.sample(0, 4, 5, 0)).toBe(25);
    expect(sim.sample(0, 0, 0, 0)).toBe(25);
    expect(sim.sample(0, 0, 10, 0)).toBe(25);
  });

  it('applies the explicit scheme on the first step', () => {
    // On the axis, away from the ends: every neighbour still hot.
    expect(sim.sample(1, 0, 5, 0)).toBeCloseTo(80, 5);
    // Next to the wall (i = 7): 80 - 0.04 · (1 + 1/14) · 55.
    expect(sim.sample(1, 3.5, 5, 0)).toBeCloseTo(80 - 0.04 * (15 / 14) * 55, 4);
    // On the axis next to the base: 80 - 0.04 · 55.
    expect(sim.sample(1, 0, 0.5, 0)).toBeCloseTo(77.8, 4);
  });

  it('is symmetric around the axis', () => {
    const reference = sim.sample(20, 3, 4, 0);
    expect(sim.sample(20, 0, 4, 3)).toBeCloseTo(reference, 5);
    expect(sim.sample(20, -3, 4, 0)).toBeCloseTo(reference, 5);
    expect(sim.sample(20, 3 * Math.SQRT1_2, 4, -3 * Math.SQRT1_2)).toBeCloseTo(reference, 5);
  });

  it('is hottest on the axis and cools monotonically', () => {
    expect(sim.sample(FRAME_COUNT, 0, 5, 0)).toBeGreaterThan(sim.sample(FRAME_COUNT, 2, 5, 0));
    for (let frame = 1; frame <= FRAME_COUNT; frame++) {
      expect(sim.maxOfFrame(frame)).toBeLessThanOrEqual(sim.maxOfFrame(frame - 1));
      expect(sim.maxOfFrame(frame)).toBeGreaterThanOrEqual(25);
    }
  });

  it('reports ambient temperature outside the cylinder', () => {
    expect(sim.sample(5, 3, 5, 3)).toBe(25); // r ≈ 4.24
    expect(sim.sample(5, 0, 11, 0)).toBe(25);
  });
});
