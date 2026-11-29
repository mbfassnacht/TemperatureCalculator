import { useLanguage } from '../LanguageContext';
import { TEMPERATURE_GRADIENT } from '../utils/temperatureColor';

interface TimeBarProps {
  time: number;
  finalTime: number;
  playing: boolean;
  /** Ends of the temperature colour scale shown in the legend. */
  cold: number;
  hot: number;
  onTimeChange(time: number): void;
  onPlayingChange(playing: boolean): void;
}

/** Time slider with play/pause, plus the legend for the temperature colours. */
export function TimeBar(props: TimeBarProps) {
  const { time, finalTime, playing, cold, hot, onTimeChange, onPlayingChange } = props;
  const { t } = useLanguage();
  return (
    <div className="ui-time-bar">
      <button
        className={playing ? 'play-button playing' : 'play-button'}
        type="button"
        aria-label={t(playing ? 'time.pause' : 'time.play')}
        onClick={() => onPlayingChange(!playing)}
      />
      <input
        className="time-slider"
        type="range"
        min="0"
        max="1"
        step="0.001"
        aria-label={t('time.slider')}
        value={time / finalTime}
        onChange={(event) => onTimeChange(event.target.valueAsNumber * finalTime)}
      />
      <output className="time-value">t = {Number(time.toPrecision(3))}</output>
      <div className="legend">
        <span className="legend-cold">{cold}º</span>
        <span className="legend-scale" style={{ background: TEMPERATURE_GRADIENT }} />
        <span className="legend-hot">{hot}º</span>
      </div>
    </div>
  );
}
