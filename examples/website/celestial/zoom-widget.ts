// SPDX-License-Identifier: MIT
import {ZoomWidget} from '@deck.gl/widgets';
import '@deck.gl/widgets/stylesheet.css';

/** Place the standard deck.gl zoom controls across from the dockable panel. */
export function createZoomWidget(viewId: string) {
  return new ZoomWidget({viewId, placement: 'top-right', transitionDuration: 0});
}
