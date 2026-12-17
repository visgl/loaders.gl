// SPDX-License-Identifier: MIT
import type {ReactNode} from 'react';

/** Partition progress for the current camera selection, including cache hits. */
export type LoadProgress = {
  /** Successfully completed reads. Partial batches and errors do not count. */
  completed: number;
  /** Unique partitions requested for this view. */
  total: number;
};

/** Show a determinate bar once the survey index supplies a request count. */
export function LoadingStatus({
  children,
  progress,
  unit = 'tiles'
}: {
  children: ReactNode;
  progress?: LoadProgress;
  unit?: 'sectors' | 'tiles';
}) {
  if (!progress?.total) {
    return (
      <span className="celestial-loading" role="status">
        <span className="celestial-spinner" aria-hidden="true" />
        {children}
      </span>
    );
  }
  const {completed, total} = progress;
  const label = completed + ' of ' + total + ' ' + unit + ' loaded';
  return (
    <div className="celestial-loading celestial-progress">
      <span>{children}</span>
      <span>
        {completed} / {total} {unit}
      </span>
      <progress aria-label="Gaia streaming" aria-valuetext={label} value={completed} max={total} />
    </div>
  );
}
