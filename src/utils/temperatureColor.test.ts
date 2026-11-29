import { expect, it } from 'vitest';
import { temperatureColor, temperatureRGB } from './temperatureColor';

it('runs from blue when cold through green to red when hot', () => {
  expect(temperatureRGB(25, 25, 100)).toEqual([0, 0, 1]);
  expect(temperatureRGB(62.5, 25, 100)).toEqual([0, 1, 0]);
  expect(temperatureRGB(100, 25, 100)).toEqual([1, 0, 0]);
  expect(temperatureColor(81.25, 25, 100)).toBe('rgb(255 255 0)');
});

it('clamps out-of-range temperatures and tolerates an empty range', () => {
  expect(temperatureRGB(500, 25, 100)).toEqual([1, 0, 0]);
  expect(temperatureRGB(-10, 25, 100)).toEqual([0, 0, 1]);
  expect(temperatureRGB(25, 25, 25)).toEqual([0, 0, 1]);
});
