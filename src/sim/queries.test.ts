import { describe, expect, it } from 'vitest';
import { solveBar } from './bar';
import { solveCylinder } from './cylinder';
import { maxSeries, planeSlice, pointSeries, temperatureAt } from './queries';
import { FRAME_COUNT } from './types';

const bar = solveBar({ initialTemp: 100, ambientTemp: 25, diffusivity: 1, finalTime: 0.4 });
const cup = solveCylinder({ initialTemp: 80, ambientTemp: 25, diffusivity: 1, finalTime: 0.4 });

describe('temperatureAt', () => {
  it('matches the stored frame at frame times', () => {
    expect(temperatureAt(bar, 1, 1, 1, 0)).toBe(bar.sample(0, 1, 1, 1));
    expect(temperatureAt(bar, 1, 1, 1, 0.1)).toBeCloseTo(bar.sample(10, 1, 1, 1), 4);
    expect(temperatureAt(bar, 1, 1, 1, 0.4)).toBeCloseTo(bar.sample(FRAME_COUNT, 1, 1, 1), 4);
  });

  it('interpolates between frames', () => {
    const expected = (bar.sample(10, 1, 1, 1) + bar.sample(11, 1, 1, 1)) / 2;
    expect(temperatureAt(bar, 1, 1, 1, 0.105)).toBeCloseTo(expected, 4);
  });

  it('clamps times outside the simulated range', () => {
    expect(temperatureAt(bar, 1, 1, 1, -5)).toBe(bar.sample(0, 1, 1, 1));
    expect(temperatureAt(bar, 1, 1, 1, 99)).toBe(bar.sample(FRAME_COUNT, 1, 1, 1));
  });
});

describe('series', () => {
  it('returns one value per frame', () => {
    const series = pointSeries(bar, 5, 1, 2.5);
    expect(series).toHaveLength(FRAME_COUNT + 1);
    expect(series[0]).toBe(100);
    expect(series.at(-1)).toBeLessThan(100);
  });

  it('includes every frame in the maximum series', () => {
    const series = maxSeries(cup);
    expect(series).toHaveLength(FRAME_COUNT + 1);
    expect(series[0]).toBe(80);
    expect(series.at(-1)).toBe(cup.maxOfFrame(FRAME_COUNT));
  });
});

describe('planeSlice', () => {
  it('covers every grid point of the plane', () => {
    const slice = planeSlice(bar, 'x', 5, 0);
    expect(slice.temperatures).toHaveLength(5 * 11); // y nodes × z nodes
    expect(slice.labels[0]).toBe('(5, 0, 0)');
    expect(slice.labels.at(-1)).toBe('(5, 2, 5)');
    expect(Math.max(...slice.temperatures)).toBe(100);
    expect(Math.min(...slice.temperatures)).toBe(25);
  });

  it('works for the cylinder, with ambient outside the wall', () => {
    const slice = planeSlice(cup, 'y', 5, 0);
    expect(slice.temperatures).toHaveLength(17 * 17);
    expect(slice.temperatures[0]).toBe(25); // corner (-4, 5, -4) is outside
    expect(slice.temperatures[8 * 17 + 8]).toBe(80); // axis
  });

  it('is empty when the plane misses the body', () => {
    expect(planeSlice(bar, 'y', 3, 0).temperatures).toEqual([]);
  });
});
