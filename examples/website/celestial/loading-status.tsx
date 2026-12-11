// SPDX-License-Identifier: MIT
import React from 'react';

/** A non-blocking loading announcement with a decorative spinner. */
export function LoadingStatus({children}: {children: React.ReactNode}) {
  return (
    <span className="celestial-loading" role="status">
      <span className="celestial-spinner" aria-hidden="true" />
      {children}
    </span>
  );
}
