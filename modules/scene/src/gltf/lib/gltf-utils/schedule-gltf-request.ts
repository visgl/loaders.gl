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

/** Hold a slot through body consumption and pass the scheduler's effective signal to the read. */
export async function scheduleGLTFRequest<T>(
  scheduler: Scheduler | undefined,
  url: string,
  signal: AbortSignal | undefined,
  read: (signal?: AbortSignal) => Promise<T>
): Promise<T> {
  signal?.throwIfAborted();
  if (!scheduler || /^(?:data|blob):/i.test(url)) return await read(signal);

  return await waitForPromiseWithSignal(scheduler.scheduleTask(read, signal), signal);
}
