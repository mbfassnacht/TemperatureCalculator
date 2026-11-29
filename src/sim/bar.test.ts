import { describe, expect, it } from 'vitest';
import { solveBar } from './bar';
import { FRAME_COUNT, substepsPerFrame, type SimParams } from './types';

// α·Δt/h² = 1 · 0.01 / 0.25 = 0.04 with the default grid, one solver step per frame.
const params: SimParams = { initialTemp: 100, ambientTemp: 25, diffusivity: 1, finalTime: 0.4 };

describe('solveBar', () => {
  const sim = solveBar(params);

  it('stores one frame per time from 0 to the final time', () => {
    expect(sim.times).toHaveLength(FRAME_COUNT + 1);
    expect(sim.times[0]).toBe(0);
    expect(sim.times.at(-1)).toBeCloseTo(0.4);
  });

  it('starts hot inside and at ambient on the faces', () => {
    expect(sim.sample(0, 5, 1, 2.5)).toBe(100);
    expect(sim.sample(0, 0, 1, 2.5)).toBe(25);
    expect(sim.sample(0, 5, 2, 2.5)).toBe(25);
    expect(sim.sample(0, 5, 1, 5)).toBe(25);
  });

  it('applies the explicit scheme on the first step', () => {
    // All six neighbours still hot: unchanged.
    expect(sim.sample(1, 5, 1, 2.5)).toBeCloseTo(100, 5);
    // One neighbour on a face: 100 - 0.04 · 75.
    expect(sim.sample(1, 0.5, 1, 2.5)).toBeCloseTo(97, 5);
    // Three neighbours on faces: 100 - 3 · 0.04 · 75.
    expect(sim.sample(1, 0.5, 0.5, 0.5)).toBeCloseTo(91, 5);
  });

  it('keeps the faces at ambient and the interior within the initial range', () => {
    for (let frame = 0; frame <= FRAME_COUNT; frame++) {
      expect(sim.sample(frame, 10, 1, 2.5)).toBe(25);
      expect(sim.maxOfFrame(frame)).toBeLessThanOrEqual(100);
      expect(sim.sample(frame, 5, 1, 2.5)).toBeGreaterThanOrEqual(25);
    }
  });

  it('cools monotonically', () => {
    for (let frame = 1; frame <= FRAME_COUNT; frame++) {
      expect(sim.maxOfFrame(frame)).toBeLessThanOrEqual(sim.maxOfFrame(frame - 1));
    }
    expect(sim.maxOfFrame(FRAME_COUNT)).toBeLessThan(100);
  });

  it('is symmetric about the centre of the bar', () => {
    expect(sim.sample(20, 2, 0.5, 1)).toBeCloseTo(sim.sample(20, 8, 1.5, 4), 4);
  });

  it('interpolates between grid nodes', () => {
    const a = sim.sample(10, 1, 1, 2.5);
    const b = sim.sample(10, 1.5, 1, 2.5);
    expect(sim.sample(10, 1.25, 1, 2.5)).toBeCloseTo((a + b) / 2, 4);
  });

  it('reports ambient temperature outside the bar', () => {
    expect(sim.sample(0, -1, 1, 2.5)).toBe(25);
    expect(sim.sample(0, 5, 3, 2.5)).toBe(25);
  });

  it('takes extra solver steps to stay stable at high diffusivity', () => {
    const fast = { ...params, diffusivity: 50 };
    expect(substepsPerFrame(params, 0.5)).toBe(1);
    expect(substepsPerFrame(fast, 0.5)).toBe(12);
    const hot = solveBar(fast);
    for (let frame = 0; frame <= FRAME_COUNT; frame++) {
      expect(hot.maxOfFrame(frame)).toBeLessThanOrEqual(100);
      expect(hot.maxOfFrame(frame)).toBeGreaterThanOrEqual(25);
    }
    expect(hot.maxOfFrame(FRAME_COUNT)).toBeCloseTo(25, 3);
  });

  it('also handles a body colder than its surroundings', () => {
    const cold = solveBar({ ...params, initialTemp: 0, ambientTemp: 30 });
    expect(cold.sample(0, 5, 1, 2.5)).toBe(0);
    expect(cold.sample(FRAME_COUNT, 5, 1, 2.5)).toBeGreaterThan(0);
    expect(cold.maxOfFrame(FRAME_COUNT)).toBe(30);
  });

  it('rejects invalid parameters', () => {
    expect(() => solveBar({ ...params, diffusivity: 0 })).toThrow(RangeError);
    expect(() => solveBar({ ...params, finalTime: -1 })).toThrow(RangeError);
    expect(() => solveBar({ ...params, initialTemp: NaN })).toThrow(RangeError);
    expect(() => solveBar({ ...params, diffusivity: 1e9 })).toThrow(RangeError);
  });
});
