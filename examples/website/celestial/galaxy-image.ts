// SPDX-License-Identifier: MIT
import {useMemo} from 'react';
import {BitmapLayer} from '@deck.gl/layers';
import type {OrbitViewState} from '@deck.gl/core';
import {getEquatorialPosition, type SkyObject} from './catalog';
import {useDssBackground} from './dss-background';

type Frame = NonNullable<ReturnType<typeof useDssBackground>['frame']>;

/** Soften the outer rim of a survey field without altering the cached source. */
function featherField(frame?: Frame) {
  if (!frame) return null;
  const canvas = frame.image.cloneNode(false) as HTMLCanvasElement;
  const context = canvas.getContext('2d')!;
  context.drawImage(frame.image, 0, 0);
  const radius = canvas.width / 2;
  const mask = context.createRadialGradient(radius, radius, 0, radius, radius, radius);
  mask.addColorStop(0.62, 'white');
  mask.addColorStop(1, 'transparent');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = mask;
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Project a north-up DSS field onto the corresponding tangent plane in the atlas. */
function useFieldLayer(id: string, frame: Frame | undefined, distance: number, opacity: number) {
  const image = useMemo(() => featherField(frame), [frame]);
  if (!frame || !image) return undefined;
  const half = distance * Math.tan((frame.field * Math.PI) / 360);
  const center = getEquatorialPosition(frame.longitude, frame.latitude, distance);
  const west = getEquatorialPosition(frame.longitude - 90, 0, half);
  const north = getEquatorialPosition(frame.longitude, frame.latitude + 90, half);
  /** Convert a corner to heliocentric XYZ coordinates. */
  function corner(x: number, y: number): [number, number, number] {
    return center.map((value, index) => value + x * west[index] + y * north[index]) as [
      number,
      number,
      number
    ];
  }
  return new BitmapLayer({
    id,
    image,
    coordinateSystem: 'cartesian',
    bounds: [corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1)],
    opacity,
    parameters: {depthWriteEnabled: false}
  });
}

/** Keep full-galaxy coverage while a finer, camera-centered DSS field loads. */
export function useGalaxyImage(
  galaxy: SkyObject | undefined,
  enabled: boolean,
  view: OrbitViewState,
  resolved: number,
  viewportSize: number
) {
  const distance = galaxy?.distance || 1;
  const diameter = (galaxy?.diameterKpc || 1) * 1000;
  const field = Math.min(30, (2 * Math.atan((0.72 * diameter) / distance) * 180) / Math.PI);
  const active = Boolean(enabled && galaxy);
  const survey = useDssBackground(
    active,
    galaxy?.rightAscension ?? 0,
    galaxy?.declination ?? 0,
    field,
    1
  );
  const [x, y, z] = view.target;
  const longitude = (Math.atan2(y, x) * 180) / Math.PI;
  const latitude = (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI;
  const width = Math.max(1, viewportSize) / 2 ** view.zoom;
  const level = Math.floor(Math.log2(diameter / width));
  const refine = active && level >= 1;
  const detailField = Math.max(
    0.004,
    (2 * Math.atan(diameter / 2 ** level / distance) * 180) / Math.PI
  );
  const detail = useDssBackground(refine, longitude, latitude, detailField, 1);
  const blend = Math.min(1, resolved / 18000) * Math.min(1, Math.max(0, (view.zoom + 3) / 4));
  const opacity = 1 - 0.94 * blend;
  const layer = useFieldLayer(
    'galaxy-survey',
    active && survey.current ? survey.frame : undefined,
    distance,
    opacity
  );
  const detailLayer = useFieldLayer(
    'galaxy-detail',
    refine && detail.current ? detail.frame : undefined,
    distance,
    opacity
  );
  return {layer, detailLayer, status: survey.status || (refine ? detail.status : '')};
}
