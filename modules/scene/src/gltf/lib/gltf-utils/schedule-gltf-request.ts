// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  waitForPromiseWithSignal,
  type LoaderContext,
  type Scheduler
} from '@loaders.gl/core/loader-utils';

/** Internal context for external reads. Nested parsers do not serialize the scheduler as an option. */
export type GLTFRequestContext = LoaderContext & {requestScheduler?: Scheduler};

/** Hold a slot for one transfer, through consumption of its body. */
export async function scheduleGLTFRequest<T>(
  scheduler: Scheduler | undefined,
  url: string,
  signal: AbortSignal | undefined,
  read: () => Promise<T>
): Promise<T> {
  signal?.throwIfAborted();
  if (!scheduler || /^(?:data|blob):/i.test(url)) return await read();

  return await waitForPromiseWithSignal(scheduler.scheduleTask(read, signal), signal);
}
