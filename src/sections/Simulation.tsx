import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../LanguageContext';
import type { Scenario } from '../scenarios';
import { maxSeries, pointSeries, temperatureAt } from '../sim/queries';
import type { SimParams } from '../sim/types';
import { ControlPanel, type Coordinates } from '../ui/ControlPanel';
import { GraphOverlay, type Graph } from '../ui/GraphOverlay';
import type { Position } from '../ui/Scene';
import { SceneView } from '../ui/SceneView';
import { Thermometer } from '../ui/Thermometer';
import { TimeBar } from '../ui/TimeBar';

/** Seconds a full playthrough takes, whatever the simulated time span. */
const PLAYBACK_SECONDS = 8;

function toPosition(coordinates: Coordinates): Position {
  // Empty or half-typed fields count as 0.
  const read = (text: string) => Number(text) || 0;
  return { x: read(coordinates.x), y: read(coordinates.y), z: read(coordinates.z) };
}

/** One simulated body: 3D view, control panel, time bar, thermometer and graph overlay. */
export default function Simulation({ scenario }: { scenario: Scenario }) {
  const { t } = useLanguage();
  const [sim, setSim] = useState(() => scenario.solve(scenario.defaults));
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slice, setSlice] = useState(scenario.slice);
  const [coordinates, setCoordinates] = useState<Coordinates>({ x: '0', y: '0', z: '0' });
  /** Point being inspected; its temperature follows the time bar. */
  const [point, setPoint] = useState<Position>();
  const [graph, setGraph] = useState<Graph>();
  const [graphOpen, setGraphOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const title = useRef<HTMLDivElement>(null);

  const { initialTemp, ambientTemp, finalTime } = sim.params;
  // Coldest and hottest temperatures the body can reach: the ends of the colour scale.
  const cold = Math.min(initialTemp, ambientTemp);
  const hot = Math.max(initialTemp, ambientTemp);
  const temperature = point
    ? Math.round(temperatureAt(sim, point.x, point.y, point.z, time) * 100) / 100
    : 0;

  // The playback loop below starts from wherever the time currently is.
  const latestTime = useRef(time);
  useEffect(() => {
    latestTime.current = time;
  }, [time]);

  useEffect(() => {
    if (!playing) return;
    let current = latestTime.current;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      current = Math.min(current + ((now - last) / 1000 / PLAYBACK_SECONDS) * finalTime, finalTime);
      last = now;
      setTime(current);
      if (current >= finalTime) setPlaying(false);
      else frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, finalTime]);

  // The heading makes way for the graph overlay; on arrival it waits for the section to fade in.
  const arrived = useRef(false);
  useEffect(() => {
    const tween = gsap.to(title.current, {
      autoAlpha: graphOpen ? 0 : 1,
      duration: 0.5,
      ease: 'expo.out',
      delay: arrived.current ? 0 : 0.5,
    });
    arrived.current = true;
    return () => {
      tween.kill();
    };
  }, [graphOpen]);

  function togglePlaying(next: boolean): void {
    if (next && time >= finalTime) setTime(0);
    setPlaying(next);
  }

  function scrub(next: number): void {
    setPlaying(false);
    setTime(next);
  }

  function applyParams(params: SimParams): string | undefined {
    try {
      setSim(scenario.solve(params));
    } catch (error) {
      if (error instanceof RangeError) return t('error.range');
      throw error;
    }
    setTime((current) => Math.min(current, params.finalTime));
    return undefined;
  }

  function pick(position: Position): void {
    setCoordinates({ x: String(position.x), y: String(position.y), z: String(position.z) });
    setPoint(position);
  }

  function showGraph(next: Graph): void {
    setGraph(next);
    setGraphOpen(true);
    // On small screens the graph would otherwise open behind the panel drawer.
    setDrawerOpen(false);
  }

  function showSeries(seriesTitle: string, data: number[]): void {
    const labels = sim.times.map((value) => String(Number(value.toPrecision(3))));
    showGraph({ kind: 'series', title: seriesTitle, labels, data });
  }

  function showPlane(): void {
    showGraph({
      kind: 'plane',
      title: t('graph.plane', {
        axis: slice.axis,
        coordinate: slice.coordinate,
        time: Number(time.toPrecision(3)),
      }),
      sim,
      slice,
      time,
      cold,
      hot,
    });
  }

  return (
    <div className="section-simulation">
      <div className="simulation-title" ref={title}>
        <span className="simulation-title-lead">{t(scenario.title[0])}</span>{' '}
        <span className="simulation-title-name">{t(scenario.title[1])}</span>
      </div>
      {/* On small screens the panel is a drawer opened with this button. */}
      <button
        className="panel-toggle"
        type="button"
        aria-label={t('panel.menu')}
        onClick={() => setDrawerOpen(!drawerOpen)}
      />
      <GraphOverlay graph={graph} open={graphOpen} onClose={() => setGraphOpen(false)} />
      <Thermometer temperature={temperature} shown={!graphOpen} />
      <ControlPanel
        bounds={sim.bounds}
        coordinates={coordinates}
        onCoordinatesChange={setCoordinates}
        onInspect={() => setPoint(toPosition(coordinates))}
        onPointGraph={
          point &&
          (() => {
            const { x, y, z } = toPosition(coordinates);
            showSeries(t('graph.point', { x, y, z }), pointSeries(sim, x, y, z));
          })
        }
        onMaxGraph={() => showSeries(t('graph.max'), maxSeries(sim))}
        slice={slice}
        onSliceChange={setSlice}
        onPlaneGraph={showPlane}
        params={sim.params}
        onParamsChange={applyParams}
        open={drawerOpen}
      />
      <SceneView
        model={scenario.model}
        sim={sim}
        time={time}
        slice={slice}
        point={point}
        onPick={pick}
      >
        <TimeBar
          time={time}
          finalTime={finalTime}
          playing={playing}
          cold={cold}
          hot={hot}
          onTimeChange={scrub}
          onPlayingChange={togglePlaying}
        />
      </SceneView>
    </div>
  );
}
