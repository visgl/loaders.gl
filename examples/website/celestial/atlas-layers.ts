// SPDX-License-Identifier: MIT
import React from 'react';
import type {Layer} from '@deck.gl/core';
import type {AtlasState} from './use-atlas';
import {CATALOG_KEYS, type SkyObject} from './catalog';
import {getStarColor, getStarSize} from './photometry';
import {getModelName, getModelSize} from './models';
import {IconLayer, ScatterplotLayer} from '@deck.gl/layers';
import {StarLayer} from './star-layer';
import {coverageWeights} from './refinement';

/** Compose the photographic planes, catalog symbols, GPU stars and selection ring. */
export function useAtlasLayers(state: AtlasState) {
  const {atlas, brightness, catalogs, overview, exposure, cloud, liveGaia, survey, visible} = state;
  const {selection, setSelection, view, galaxy} = state.camera;
  const {detailStars} = state.stream;
  // In OrbitView each zoom step doubles projected separations. Shrink the light profiles
  // at the same rate on pullback so thousands of nearby stars cannot pile up into a glow.
  const starScale = exposure * Math.min(2.3, 2 ** (view.zoom - 2));
  const liveScale = cloud
    ? exposure * Math.min(1, 0.29 * 2 ** ((view.zoom + 2.6) / 2))
    : exposure * Math.min(0.9, 2 ** (view.zoom + 0.1));
  const overviewScale = exposure * Math.min(1.16, 2 ** (view.zoom + 2.5));
  const weights = React.useMemo(
    () => coverageWeights(detailStars, cloud ? 9 : 6),
    [detailStars, cloud]
  );
  const resolved = survey.layer || (cloud && detailStars.length) ? galaxy : undefined;
  const stellarStyle = {
    radiusUnits: 'pixels' as const,
    getFillColor: getStarColor,
    getRadius: (star: SkyObject) => getStarSize(star, brightness) / 2,
    updateTriggers: {getRadius: [brightness]},
    parameters: {
      depthWriteEnabled: false,
      blend: true,
      blendColorSrcFactor: 'src-alpha' as const,
      blendColorDstFactor: 'one' as const
    }
  };
  const layers: Layer[] = CATALOG_KEYS.map((key) => {
    const common = {
      id: key,
      data: catalogs[key] || [],
      visible: visible[key],
      coordinateSystem: 'cartesian' as const,
      billboard: true,
      pickable: true,
      getPosition: (object: SkyObject) => object.position,
      onClick: ({object}: {object?: SkyObject | null}) => {
        if (object) setSelection(object);
      }
    };
    if (key === 'stars')
      return new StarLayer({
        ...common,
        ...stellarStyle,
        visible: visible.stars && !cloud,
        radiusScale: starScale
      });
    return new IconLayer<SkyObject>({
      ...common,
      iconAtlas: atlas.image,
      iconMapping: atlas.mapping,
      getIcon: getModelName,
      getSize: (object) => (object === resolved ? 0 : getModelSize(object, view.zoom)),
      sizeUnits: 'pixels',
      updateTriggers: {getSize: [view.zoom, resolved]}
    });
  });
  layers.unshift(
    new StarLayer({
      ...stellarStyle,
      id: 'gaia-stream',
      data: detailStars,
      getFillColor: (star, {index}) => [...getStarColor(star), weights[index]],
      transitions: {
        getFillColor: {duration: 550, enter: (value: number[]) => [value[0], value[1], value[2], 0]}
      },
      visible: liveGaia,
      coordinateSystem: 'cartesian',
      billboard: true,
      pickable: true,
      getPosition: (star) => star.position,
      radiusScale: liveScale,
      opacity: cloud
        ? survey.layer
          ? Math.min(1, 2 ** (2.6 * (view.zoom - 0.5)))
          : 1
        : Math.min(1, 2 ** (2 * view.zoom - 1)),
      onClick: ({object}) => {
        if (object) setSelection(object);
      }
    }),
    new StarLayer({
      ...stellarStyle,
      id: 'gaia-overview',
      data: overview,
      visible: !cloud && visible.stars && overviewScale > 0.06,
      coordinateSystem: 'cartesian',
      billboard: true,
      pickable: true,
      getPosition: (star) => star.position,
      radiusScale: overviewScale,
      onClick: ({object}) => {
        if (object) setSelection(object);
      }
    })
  );
  if (survey.detailLayer) layers.unshift(survey.detailLayer);
  if (survey.layer) layers.unshift(survey.layer);
  /** Use the same light-profile scale for the star and its selection ring. */
  function selectionRadius(object: SkyObject) {
    if (object.catalog !== 'stars') return getModelSize(object, view.zoom) / 2 + 2;
    const scale =
      object.sample === 'overview'
        ? overviewScale
        : object.sample === 'stream'
          ? liveScale
          : starScale;
    return (scale * getStarSize(object, brightness)) / 2 + 2;
  }
  if (selection) {
    layers.push(
      new ScatterplotLayer<SkyObject>({
        id: 'selected-object',
        data: [selection],
        coordinateSystem: 'cartesian' as const,
        billboard: true,
        getPosition: (object) => object.position,
        radiusUnits: 'pixels',
        getRadius: selectionRadius(selection),
        filled: false,
        stroked: true,
        getLineColor: [255, 255, 255],
        lineWidthUnits: 'pixels',
        getLineWidth: 1
      })
    );
  }
  return layers;
}
