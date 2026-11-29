import { useEffect, useRef } from 'react';
import type { Slice } from '../scenarios';
import { rasterizePlane } from '../sim/queries';
import { PLANE_AXES, type Simulation } from '../sim/types';
import { temperatureRGB } from '../utils/temperatureColor';

/** Longest side of the sampled raster; it is scaled smoothly to the plot size. */
const RASTER_SIZE = 240;

/**
 * Draws the temperatures on a cut plane as a 2D heat map with labelled axes
 * and a colour legend, filling `canvas` at its displayed size.
 */
function drawHeatMap(
  canvas: HTMLCanvasElement,
  sim: Simulation,
  slice: Slice,
  time: number,
  cold: number,
  hot: number,
): void {
  const ratio = window.devicePixelRatio;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext('2d');
  if (!context || width === 0 || height === 0) return;
  context.scale(ratio, ratio);

  const [horizontal, vertical] = PLANE_AXES[slice.axis];
  const [hMin, hMax] = sim.bounds[horizontal];
  const [vMin, vMax] = sim.bounds[vertical];

  // Largest plot with the body's proportions that fits inside the margins.
  const margin = { top: 20, right: 90, bottom: 44, left: 50 };
  const availableWidth = width - margin.left - margin.right;
  const availableHeight = height - margin.top - margin.bottom;
  const scale = Math.min(availableWidth / (hMax - hMin), availableHeight / (vMax - vMin));
  const plotWidth = (hMax - hMin) * scale;
  const plotHeight = (vMax - vMin) * scale;
  const left = margin.left + (availableWidth - plotWidth) / 2;
  const top = margin.top + (availableHeight - plotHeight) / 2;

  const rasterScale = RASTER_SIZE / Math.max(plotWidth, plotHeight);
  const columns = Math.max(1, Math.round(plotWidth * rasterScale));
  const rows = Math.max(1, Math.round(plotHeight * rasterScale));
  const raster = rasterizePlane(sim, slice.axis, slice.coordinate, time, columns, rows);

  const image = new ImageData(columns, rows);
  raster.forEach((temperature, i) => {
    if (Number.isNaN(temperature)) return; // outside the body: left transparent
    const [red, green, blue] = temperatureRGB(temperature, cold, hot);
    image.data.set([red * 255, green * 255, blue * 255, 255], i * 4);
  });
  const buffer = document.createElement('canvas');
  buffer.width = columns;
  buffer.height = rows;
  buffer.getContext('2d')?.putImageData(image, 0, 0);
  context.drawImage(buffer, left, top, plotWidth, plotHeight);

  context.strokeStyle = '#666';
  context.strokeRect(left, top, plotWidth, plotHeight);

  context.fillStyle = '#333';
  context.font = '14px sans-serif';
  context.textBaseline = 'top';
  context.textAlign = 'left';
  context.fillText(String(hMin), left, top + plotHeight + 6);
  context.textAlign = 'right';
  context.fillText(String(hMax), left + plotWidth, top + plotHeight + 6);
  context.textAlign = 'center';
  context.fillText(horizontal, left + plotWidth / 2, top + plotHeight + 6);
  context.textBaseline = 'middle';
  context.textAlign = 'right';
  context.fillText(String(vMax), left - 8, top + 7);
  context.fillText(String(vMin), left - 8, top + plotHeight - 7);
  context.fillText(vertical, left - 8, top + plotHeight / 2);

  // Legend: a vertical strip of the colour scale, hot at the top.
  const legendLeft = width - margin.right + 30;
  const legendHeight = Math.min(availableHeight, 220);
  const legendTop = margin.top + (availableHeight - legendHeight) / 2;
  for (let y = 0; y < legendHeight; y++) {
    const temperature = hot - (y / (legendHeight - 1)) * (hot - cold);
    const [red, green, blue] = temperatureRGB(temperature, cold, hot);
    context.fillStyle = `rgb(${red * 255} ${green * 255} ${blue * 255})`;
    context.fillRect(legendLeft, legendTop + y, 14, 1.5);
  }
  context.fillStyle = '#333';
  context.textAlign = 'left';
  context.fillText(`${hot}º`, legendLeft + 20, legendTop + 7);
  context.fillText(`${cold}º`, legendLeft + 20, legendTop + legendHeight - 7);
}

interface HeatMapProps {
  sim: Simulation;
  slice: Slice;
  time: number;
  cold: number;
  hot: number;
}

/** 2D heat map of a cut plane; redrawn whenever its box changes size. */
export function HeatMap({ sim, slice, time, cold, hot }: HeatMapProps) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current!;
    const observer = new ResizeObserver(() => drawHeatMap(element, sim, slice, time, cold, hot));
    observer.observe(element);
    return () => observer.disconnect();
  }, [sim, slice, time, cold, hot]);

  return <canvas className="heat-map" ref={canvas} />;
}
