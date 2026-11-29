import { useEffect, useRef, type ReactNode } from 'react';
import type { Slice } from '../scenarios';
import type { Simulation } from '../sim/types';
import { Scene, type Position } from './Scene';

interface SceneViewProps {
  model: 'bar' | 'cup';
  sim: Simulation;
  time: number;
  slice: Slice;
  point?: Position;
  onPick(position: Position): void;
  /** Controls laid over the view. */
  children?: ReactNode;
}

/** Hosts the three.js scene and keeps it in step with the props. */
export function SceneView({ model, sim, time, slice, point, onPick, children }: SceneViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene>(undefined);
  // The scene is built once; these let it start from, and call back into, the latest props.
  const latest = useRef({ sim, slice, onPick });
  useEffect(() => {
    latest.current = { sim, slice, onPick };
  });

  useEffect(() => {
    const created = new Scene({
      host: host.current!,
      model,
      sim: latest.current.sim,
      slice: latest.current.slice,
      onPick: (position) => latest.current.onPick(position),
    });
    scene.current = created;
    return () => {
      created.destroy();
      scene.current = undefined;
    };
  }, [model]);

  useEffect(() => scene.current?.setSimulation(sim), [sim]);
  useEffect(() => scene.current?.setTime(time), [time]);
  useEffect(() => scene.current?.setSlice(slice), [slice]);
  useEffect(() => {
    if (point) scene.current?.setPoint(point);
  }, [point]);

  return (
    <div className="ui-canvas-container" ref={host}>
      {children}
    </div>
  );
}
