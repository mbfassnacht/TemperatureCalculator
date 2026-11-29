import {
  CategoryScale,
  Chart,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { useEffect, useRef } from 'react';

Chart.register(
  CategoryScale,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
);

interface LineChartProps {
  title: string;
  labels: string[];
  data: number[];
  xLabel: string;
  yLabel: string;
}

export function LineChart({ title, labels, data, xLabel, yLabel }: LineChartProps) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const chart = new Chart(canvas.current!, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: title,
            data,
            fill: true,
            borderColor: '#b89b00',
            backgroundColor: 'rgba(229, 193, 0, 0.2)',
            pointBackgroundColor: '#b89b00',
            pointRadius: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { title: { display: true, text: xLabel } },
          y: { title: { display: true, text: yLabel } },
        },
      },
    });
    return () => chart.destroy();
  }, [title, labels, data, xLabel, yLabel]);

  return (
    <div className="chart-holder">
      <canvas ref={canvas} />
    </div>
  );
}
