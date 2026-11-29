/** Maps a temperature to a CSS colour running from blue (`cold`) to red (`hot`). */
export function temperatureColor(temperature: number, cold: number, hot: number): string {
  const span = hot - cold;
  const fraction = span === 0 ? 0 : Math.min(Math.max((temperature - cold) / span, 0), 1);
  return `hsl(${Math.round(240 * (1 - fraction))}, 100%, 50%)`;
}
