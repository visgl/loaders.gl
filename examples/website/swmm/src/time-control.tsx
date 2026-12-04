// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {useEffect} from 'react';

/** Time between two periods when the animation plays, in milliseconds. */
const PLAY_STEP_MILLISECONDS = 150;
/** Width of the rain chart in SVG units. */
const CHART_WIDTH = 300;
/** Height of the rain chart in SVG units. */
const CHART_HEIGHT = 48;

/** Properties of the time control. */
export type TimeControlProps = {
  /** Time of each reporting period, in milliseconds since 1970-01-01 UTC. */
  times: number[];
  /** Rainfall intensity of each period, in inches per hour. */
  rainfall: ArrayLike<number>;
  /** Period that is shown. */
  period: number;
  /** Period with the highest flooding rate. */
  peakPeriod: number;
  /** Whether the animation plays. */
  playing: boolean;
  /** Called with a new period. */
  onPeriodChange: (period: number) => void;
  /** Called when the animation starts or stops. */
  onPlayingChange: (playing: boolean) => void;
};

/** Formats the time since the start of the run as `h:mm`. */
function formatElapsedTime(times: number[], period: number): string {
  // The first period is one report step after the report start.
  const step = times.length > 1 ? times[1] - times[0] : 0;
  const elapsedMinutes = Math.round((times[period] - times[0] + step) / 60_000);
  const hours = Math.floor(elapsedMinutes / 60);
  const minutes = String(elapsedMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** A time slider with play and pause buttons and a rain bar chart. */
export function TimeControl({
  times,
  rainfall,
  period,
  peakPeriod,
  playing,
  onPeriodChange,
  onPlayingChange
}: TimeControlProps) {
  const lastPeriod = Math.max(times.length - 1, 0);

  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      if (period >= lastPeriod) {
        onPlayingChange(false);
      } else {
        onPeriodChange(period + 1);
      }
    }, PLAY_STEP_MILLISECONDS);
    return () => window.clearTimeout(timer);
  }, [playing, period, lastPeriod, onPeriodChange, onPlayingChange]);

  const maximumRainfall = Math.max(...Array.from(rainfall), 0.01);
  const barWidth = CHART_WIDTH / Math.max(rainfall.length, 1);

  return (
    <div className="swmm-time-control">
      <div className="swmm-time-row">
        <button
          type="button"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => {
            if (!playing && period >= lastPeriod) {
              onPeriodChange(0);
            }
            onPlayingChange(!playing);
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          onClick={() => {
            onPlayingChange(false);
            onPeriodChange(peakPeriod);
          }}
        >
          Peak flooding
        </button>
        <span className="swmm-time-label" data-testid="time-label">
          {formatElapsedTime(times, period)} h · period {period + 1} of {times.length}
        </span>
      </div>
      <svg
        className="swmm-rain-chart"
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Rainfall intensity per period"
      >
        {Array.from(rainfall, (value, index) => {
          const height = (value / maximumRainfall) * (CHART_HEIGHT - 2);
          return (
            <rect
              key={index}
              x={index * barWidth}
              y={CHART_HEIGHT - height}
              width={Math.max(barWidth - 0.5, 0.5)}
              height={height}
              className={index === period ? 'swmm-rain-bar current' : 'swmm-rain-bar'}
              onClick={() => onPeriodChange(index)}
            >
              <title>{`${value.toFixed(2)} in/hr`}</title>
            </rect>
          );
        })}
        <line
          x1={(period + 0.5) * barWidth}
          x2={(period + 0.5) * barWidth}
          y1={0}
          y2={CHART_HEIGHT}
          className="swmm-rain-cursor"
        />
      </svg>
      <div className="swmm-chart-caption">Rain, max {maximumRainfall.toFixed(2)} in/hr</div>
      <input
        type="range"
        aria-label="Reporting period"
        min={0}
        max={lastPeriod}
        step={1}
        value={period}
        onChange={event => onPeriodChange(Number(event.target.value))}
      />
    </div>
  );
}
