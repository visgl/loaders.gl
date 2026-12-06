// SPDX-License-Identifier: MIT
import React, {useEffect, useState} from 'react';
import {HiPSImageSource, type HiPSImageMetadata} from '@loaders.gl/scientific/hips';
import {LoadingStatus} from './loading-status';
import {renderSkyImage} from './sky-image';
import type {SkyObject} from './catalog';

const SURVEY = new HiPSImageSource('https://alasky.cds.unistra.fr/DSS/DSSColor');

/** Inspect the native optical survey tile containing the selected sky coordinates. */
export function Survey({object}: {object: SkyObject}) {
  const [metadata, setMetadata] = useState<HiPSImageMetadata>();
  const [order, setOrder] = useState(5);
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    SURVEY.getMetadata(controller.signal)
      .then((value) => {
        if (value.frame !== 'equatorial' && value.frame !== 'icrs')
          throw Error('Expected an equatorial survey');
        if (!controller.signal.aborted) {
          setOrder((previous) => Math.max(value.minOrder, Math.min(value.maxOrder, previous)));
          setMetadata(value);
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(String(reason));
      });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    setImage('');
    if (!metadata) return;
    setError('');
    const controller = new AbortController();
    let imageURL = '';
    renderSkyImage(SURVEY, metadata, object, order, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        if (!blob) throw Error('No survey coverage for this tile');
        imageURL = URL.createObjectURL(blob);
        setImage(imageURL);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(String(reason));
      });
    return () => {
      controller.abort();
      if (imageURL) URL.revokeObjectURL(imageURL);
    };
  }, [metadata, order, object, attempt]);
  return (
    <section className="celestial-survey">
      <strong>Optical sky image</strong>
      <div className="celestial-image">
        {image ? (
          <img
            alt={`DSS color field centered on ${object.name}`}
            src={image}
            onError={() => {
              setImage('');
              setError('Image decoding failed');
            }}
          />
        ) : error ? (
          <span role="status">
            {error} <button onClick={() => setAttempt((value) => value + 1)}>Retry</button>
          </span>
        ) : (
          <LoadingStatus>Loading DSS imagery…</LoadingStatus>
        )}
      </div>
      {metadata && (
        <label>
          Tile order {order}
          <input
            aria-label="Survey tile order"
            type="range"
            min={metadata.minOrder}
            max={metadata.maxOrder}
            value={order}
            onChange={(event) => setOrder(Number(event.target.value))}
          />
        </label>
      )}
      <small>
        Centered on object · north up ·{' '}
        <a href="https://alasky.cds.unistra.fr/DSS/DSSColor/properties">DSS / STScI / NASA / CDS</a>
      </small>
    </section>
  );
}
