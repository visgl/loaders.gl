// SPDX-License-Identifier: MIT
import {useEffect, useRef, useState} from 'react';
import type {Viewport} from '@deck.gl/core';
import {formatDistance, type SkyObject} from './catalog';
import {Survey} from './survey';
import {Portrait} from './portrait';
/** Pin the interactive tooltip to the projected catalog position and keep its controls on-screen. */
export function ObjectTooltip({
  selection,
  closeUp,
  viewport,

  onClose
}: {
  closeUp: boolean;
  selection: SkyObject;
  viewport: Viewport;

  onClose: () => void;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const element = cardRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [x, y] = viewport.project(selection.position);
  const onScreen = x >= 0 && x <= viewport.width && y >= 0 && y <= viewport.height;
  const width = Math.min(210, viewport.width - 12);
  const left = Math.max(
    6,
    Math.min(viewport.width - width - 6, x + 14 + width < viewport.width ? x + 14 : x - 14 - width)
  );
  const top = Math.max(6, Math.min(viewport.height - height - 6, y - 20));
  return (
    <section
      ref={cardRef}
      className="celestial-detail"
      aria-label="Selected object"
      role="dialog"
      style={{left, top, width, visibility: onScreen ? 'visible' : 'hidden'}}
    >
      <button className="celestial-close" aria-label="Close selection" onClick={onClose}>
        ×
      </button>
      <h3>{selection.name}</h3>
      {selection.name === 'LMC' && (
        <a href="?target=lmc" style={{color: '#92d6ff'}}>
          Explore DSS2 in Gaia Sky
        </a>
      )}
      <p>
        {selection.classification}
        <br />
        {formatDistance(selection.distance)} from the Sun
      </p>
      {selection.catalog !== 'galaxies' && (selection.catalog !== 'stars' || closeUp) && (
        <figure className="celestial-portrait">
          <Portrait object={selection} />
          <figcaption>
            Illustration {selection.massSolar ? '· ' + selection.massSolar.toFixed(1) + ' M☉' : ''}
          </figcaption>
        </figure>
      )}
      {selection.catalog === 'stars' && (
        <p>
          Apparent G {selection.apparentG?.toFixed(2)} mag
          <br />
          Absolute G {selection.absoluteG?.toFixed(2)} mag
          <br />
          BP−RP {selection.bpRp === undefined ? 'unavailable' : selection.bpRp.toFixed(2) + ' mag'}
        </p>
      )}
      <Survey key={selection.name} object={selection} />
    </section>
  );
}
