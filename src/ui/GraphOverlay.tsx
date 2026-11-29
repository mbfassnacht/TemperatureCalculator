import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { useLanguage } from '../LanguageContext';
import type { Slice } from '../scenarios';
import type { Simulation } from '../sim/types';
import { HeatMap } from './HeatMap';
import { LineChart } from './LineChart';

/** What the overlay shows: a quantity over time, or a cut plane at one instant. */
export type Graph =
  | { kind: 'series'; title: string; labels: string[]; data: number[] }
  | {
      kind: 'plane';
      title: string;
      sim: Simulation;
      slice: Slice;
      time: number;
      cold: number;
      hot: number;
    };

interface GraphOverlayProps {
  /** Kept while the overlay fades out, so its content does not vanish first. */
  graph?: Graph;
  open: boolean;
  onClose(): void;
}

/** Full-screen layer with a chart or heat map and its title. */
export function GraphOverlay({ graph, open, onClose }: GraphOverlayProps) {
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const tweens = [
      gsap.to(root.current, {
        autoAlpha: open ? 1 : 0,
        duration: open ? 0.4 : 0.5,
        ease: 'expo.out',
        delay: 0.2,
      }),
      gsap.fromTo(
        title.current,
        { y: open ? -200 : 0 },
        { y: open ? 0 : -200, duration: 0.4, ease: 'expo.out', delay: open ? 0.5 : 0 },
      ),
    ];
    return () => tweens.forEach((tween) => tween.kill());
  }, [open]);

  return (
    <div className="graph-overlay" ref={root}>
      <h1 className="graph-title" ref={title}>
        {graph?.title}
      </h1>
      <button
        className="close-icon"
        type="button"
        aria-label={t('graph.close')}
        onClick={onClose}
      />
      <div className="graph-chart">
        {graph?.kind === 'series' && (
          <LineChart
            title={graph.title}
            labels={graph.labels}
            data={graph.data}
            xLabel={t('graph.time')}
            yLabel="ºC"
          />
        )}
        {graph?.kind === 'plane' && (
          <HeatMap
            sim={graph.sim}
            slice={graph.slice}
            time={graph.time}
            cold={graph.cold}
            hot={graph.hot}
          />
        )}
      </div>
    </div>
  );
}
