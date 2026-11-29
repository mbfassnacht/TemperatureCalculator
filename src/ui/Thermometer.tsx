import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef } from 'react';

/** Height in pixels of the mercury column at 100 ºC. */
const FULL_HEIGHT = 342;

interface ThermometerProps {
  /** Temperature to show, in ºC. */
  temperature: number;
  /** Slides the thermometer off screen when false. */
  shown: boolean;
}

export function Thermometer({ temperature, shown }: ThermometerProps) {
  const root = useRef<HTMLDivElement>(null);
  const mercury = useRef<HTMLDivElement>(null);

  // Start below the screen so the first appearance slides in.
  useLayoutEffect(() => {
    gsap.set(root.current, { y: 1000 });
  }, []);

  useEffect(() => {
    const tween = gsap.to(root.current, {
      y: shown ? 0 : 1000,
      autoAlpha: shown ? 1 : 0,
      duration: 1.5,
      ease: 'expo.out',
    });
    return () => {
      tween.kill();
    };
  }, [shown]);

  useEffect(() => {
    const level = Math.min(Math.max(temperature, 0), 100) / 100;
    // Short enough to keep up while time is playing, long enough to ease a jump.
    const tween = gsap.to(mercury.current, {
      height: FULL_HEIGHT * level,
      duration: 0.3,
      ease: 'none',
    });
    return () => {
      tween.kill();
    };
  }, [temperature]);

  return (
    <div className="ui-thermometer" ref={root}>
      <div className="mercury" ref={mercury} />
      <div className="degrees">{temperature}</div>
      <div className="messure">ºC</div>
    </div>
  );
}
