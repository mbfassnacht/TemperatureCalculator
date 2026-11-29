import { describe, expect, it } from 'vitest';
import { solveBar } from './bar';
import { solveCylinder } from './cylinder';
import { maxSeries, pointSeries, rasterizePlane, temperatureAt } from './queries';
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

describe('rasterizePlane', () => {
  it('samples the plane with the vertical axis pointing up', () => {
    // Plane x = 5 of the bar: z horizontal (0..5), y vertical (0..2).
    const raster = rasterizePlane(bar, 'x', 5, 0, 10, 4);
    expect(raster).toHaveLength(40);
    expect(raster[1 * 10 + 5]).toBe(100); // (z 2.75, y 1.25): interior
    expect(Array.from(raster).every((value) => value >= 25 && value <= 100)).toBe(true);
    // Top-left sample is (z 0.25, y 1.75), half a cell from two cold faces.
    expect(raster[0]).toBeCloseTo(bar.sample(0, 5, 1.75, 0.25), 5);
  });

  it('marks samples outside the body as NaN', () => {
    const raster = rasterizePlane(cup, 'y', 5, 0, 16, 16);
    expect(raster[0]).toBeNaN(); // corner of the bounding square
    expect(raster[8 * 16 + 8]).toBe(80); // near the axis
  });
});

describe('crossSection', () => {
  it('is the full face for the bar', () => {
    expect(bar.crossSection('y', 1)).toEqual({
      kind: 'rect',
      horizontal: [0, 10],
      vertical: [0, 5],
    });
    expect(bar.crossSection('y', 3)).toBeUndefined();
  });

  it('is a disc or a chord-wide rectangle for the cylinder', () => {
    expect(cup.crossSection('y', 5)).toEqual({ kind: 'disc', radius: 4 });
    expect(cup.crossSection('x', 0)).toEqual({
      kind: 'rect',
      horizontal: [-4, 4],
      vertical: [0, 10],
    });
    const offCentre = cup.crossSection('z', 2);
    expect(offCentre?.kind === 'rect' && offCentre.horizontal[1]).toBeCloseTo(Math.sqrt(12));
    expect(cup.crossSection('x', 4.5)).toBeUndefined();
  });
});
