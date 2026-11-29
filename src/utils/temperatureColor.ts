export type RGB = [red: number, green: number, blue: number];

/**
 * Maps a temperature to a colour running blue → cyan → green → yellow → red
 * from `cold` to `hot`. Components are sRGB in 0..1.
 */
export function temperatureRGB(temperature: number, cold: number, hot: number): RGB {
  const span = hot - cold;
  const fraction = span === 0 ? 0 : Math.min(Math.max((temperature - cold) / span, 0), 1);
  // Position along the four colour segments of the scale.
  const position = fraction * 4;
  if (position < 1) return [0, position, 1];
  if (position < 2) return [0, 1, 2 - position];
  if (position < 3) return [position - 2, 1, 0];
  return [1, 4 - position, 0];
}

/** The same scale as a CSS colour. */
export function temperatureColor(temperature: number, cold: number, hot: number): string {
  const [red, green, blue] = temperatureRGB(temperature, cold, hot).map((c) => Math.round(c * 255));
  return `rgb(${red} ${green} ${blue})`;
}

/** CSS gradient matching the scale, cold on the left. */
export const TEMPERATURE_GRADIENT =
  'linear-gradient(to right, rgb(0 0 255), rgb(0 255 255), rgb(0 255 0), rgb(255 255 0), rgb(255 0 0))';
