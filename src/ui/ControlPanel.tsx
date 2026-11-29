import gsap from 'gsap';
import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { useLanguage } from '../LanguageContext';
import type { TranslationKey } from '../i18n';
import { HOME, navigate } from '../navigation';
import type { Slice } from '../scenarios';
import type { Axis, Bounds, SimParams } from '../sim/types';

const AXES: readonly Axis[] = ['x', 'y', 'z'];

const PARAM_LABELS: Record<keyof SimParams, TranslationKey> = {
  initialTemp: 'panel.initialTemp',
  ambientTemp: 'panel.ambientTemp',
  diffusivity: 'panel.diffusivity',
  finalTime: 'panel.finalTime',
};
const PARAM_KEYS = Object.keys(PARAM_LABELS) as (keyof SimParams)[];

/** Text of the coordinate fields, kept as typed so partial input like "-" survives. */
export type Coordinates = Record<Axis, string>;

interface ControlPanelProps {
  bounds: Bounds;
  coordinates: Coordinates;
  onCoordinatesChange(coordinates: Coordinates): void;
  /** Read the temperature at the typed coordinates. */
  onInspect(): void;
  /** Plot the typed point over time; undefined until a point has been inspected. */
  onPointGraph: (() => void) | undefined;
  onMaxGraph(): void;
  slice: Slice;
  onSliceChange(slice: Slice): void;
  onPlaneGraph(): void;
  params: SimParams;
  /** Applies new parameters, or returns an error message when they cannot be simulated. */
  onParamsChange(params: SimParams): string | undefined;
  /** Whether the drawer is open; only matters on small screens. */
  open: boolean;
}

export function ControlPanel(props: ControlPanelProps) {
  const { bounds, coordinates, slice, params } = props;
  const { t } = useLanguage();
  const form = useRef<HTMLFormElement>(null);
  const home = useRef<HTMLButtonElement>(null);
  // Parameter fields hold what was typed until it is applied on blur.
  const [drafts, setDrafts] = useState(
    () =>
      Object.fromEntries(PARAM_KEYS.map((key) => [key, String(params[key])])) as Record<
        keyof SimParams,
        string
      >,
  );

  useEffect(() => {
    const tweens = [
      gsap.fromTo(
        form.current,
        { x: -200, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 1.5, ease: 'expo.out', delay: 0.5 },
      ),
      // Clear the inline opacity afterwards so the CSS hover effect applies.
      gsap.fromTo(
        home.current,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 1.5, ease: 'expo.out', delay: 0.5, clearProps: 'opacity' },
      ),
    ];
    return () => tweens.forEach((tween) => tween.kill());
  }, []);

  function applyParams(event: FocusEvent<HTMLInputElement>): void {
    const next = { ...params };
    for (const key of PARAM_KEYS) next[key] = Number(drafts[key] === '' ? NaN : drafts[key]);
    if (PARAM_KEYS.every((key) => next[key] === params[key])) return;
    const input = event.currentTarget;
    input.setCustomValidity(props.onParamsChange(next) ?? '');
    input.reportValidity();
  }

  function changeAxis(axis: Axis): void {
    const [min, max] = bounds[axis];
    // A new axis starts on the plane through the middle of the body.
    props.onSliceChange({ axis, coordinate: (min + max) / 2 });
  }

  return (
    <div className={props.open ? 'ui-control-panel open' : 'ui-control-panel'}>
      <button
        className="home-button"
        type="button"
        aria-label={t('panel.home')}
        ref={home}
        onClick={() => navigate(HOME)}
      />
      <form
        className="point-form"
        noValidate
        ref={form}
        onSubmit={(event) => event.preventDefault()}
      >
        {AXES.map((axis) => (
          <label key={axis}>
            {t('panel.coordinate', {
              axis: axis.toUpperCase(),
              min: bounds[axis][0],
              max: bounds[axis][1],
            })}
            <input
              className={`${axis}-value`}
              type="number"
              step="any"
              value={coordinates[axis]}
              onChange={(event) =>
                props.onCoordinatesChange({ ...coordinates, [axis]: event.target.value })
              }
            />
          </label>
        ))}
        <p className="hint">{t('panel.hint')}</p>
        <button
          className="generic-button button-temperature"
          type="button"
          onClick={props.onInspect}
        >
          {t('panel.pointTemperature')}
        </button>
        <button
          className="generic-button button-graphic"
          type="button"
          disabled={!props.onPointGraph}
          onClick={props.onPointGraph}
        >
          {t('panel.pointGraph')}
        </button>
        <button
          className="generic-button button-graphic-max-temp"
          type="button"
          onClick={props.onMaxGraph}
        >
          {t('panel.maxGraph')}
        </button>
        <fieldset className="plane">
          <legend>{t('panel.plane')}</legend>
          <select
            className="plane-axis"
            aria-label={t('panel.plane')}
            value={slice.axis}
            onChange={(event) => changeAxis(event.target.value as Axis)}
          >
            {AXES.map((axis) => (
              <option key={axis} value={axis}>
                {axis}
              </option>
            ))}
          </select>
          <span> = </span>
          <output className="plane-value">{slice.coordinate}</output>
          <input
            className="plane-coordinate"
            type="range"
            step="0.1"
            aria-label={t('panel.plane')}
            min={bounds[slice.axis][0]}
            max={bounds[slice.axis][1]}
            value={slice.coordinate}
            onChange={(event) =>
              props.onSliceChange({ axis: slice.axis, coordinate: event.target.valueAsNumber })
            }
          />
        </fieldset>
        <button className="generic-button button-plane" type="button" onClick={props.onPlaneGraph}>
          {t('panel.planeGraph')}
        </button>
        <details className="parameters">
          <summary>{t('panel.parameters')}</summary>
          {PARAM_KEYS.map((key) => (
            <label key={key}>
              {t(PARAM_LABELS[key])}
              <input
                className={`param-${key}`}
                type="number"
                step="any"
                value={drafts[key]}
                onChange={(event) => {
                  event.target.setCustomValidity('');
                  setDrafts({ ...drafts, [key]: event.target.value });
                }}
                onBlur={applyParams}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                }}
              />
            </label>
          ))}
        </details>
      </form>
    </div>
  );
}
