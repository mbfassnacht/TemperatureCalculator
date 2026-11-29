import { expect, it } from 'vitest';
import { temperatureColor } from './temperatureColor';

it('runs from blue when cold to red when hot', () => {
  expect(temperatureColor(25, 25, 100)).toBe('hsl(240, 100%, 50%)');
  expect(temperatureColor(62.5, 25, 100)).toBe('hsl(120, 100%, 50%)');
  expect(temperatureColor(100, 25, 100)).toBe('hsl(0, 100%, 50%)');
});

it('clamps out-of-range temperatures and tolerates an empty range', () => {
  expect(temperatureColor(500, 25, 100)).toBe('hsl(0, 100%, 50%)');
  expect(temperatureColor(-10, 25, 100)).toBe('hsl(240, 100%, 50%)');
  expect(temperatureColor(25, 25, 25)).toBe('hsl(240, 100%, 50%)');
});
