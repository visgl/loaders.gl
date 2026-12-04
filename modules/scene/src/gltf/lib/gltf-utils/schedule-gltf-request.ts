// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {LoaderContext, RequestScheduler} from '@loaders.gl/core/loader-utils';

/** Internal context for external reads. Nested parsers do not serialize the scheduler as an option. */
export type GLTFRequestContext = LoaderContext & {requestScheduler?: RequestScheduler};

/** Hold a slot for one transfer, through consumption of its body. */
export async function scheduleGLTFRequest<T>(
  scheduler: RequestScheduler | undefined,
  url: string,
  signal: AbortSignal | undefined,
  read: () => Promise<T>
): Promise<T> {
  signal?.throwIfAborted();
  if (!scheduler || /^(?:data|blob):/i.test(url)) return await read();

  // A grant belongs to one transfer. Sharing a URL handle across sources would share a grant,
  // even though those sources have distinct fetch implementations and caches.
  const grant = scheduler.scheduleRequest({url}, () => (signal?.aborted ? -1 : 0));
  let onAbort: (() => void) | undefined;
  const transfer = grant.then(async slot => {
    if (!slot) throw signal?.reason ?? new DOMException('Request cancelled', 'AbortError');
    try {
      signal?.throwIfAborted();
      return await read();
    } finally {
      slot.done();
    }
  });
  if (!signal) return await transfer;
  try {
    // Closing a source must settle a queued read even while all slots are occupied.
    const aborted = new Promise<never>((_, reject) => {
      onAbort = () => reject(signal.reason);
      signal.addEventListener('abort', onAbort, {once: true});
      if (signal.aborted) onAbort();
    });
    return await Promise.race([transfer, aborted]);
  } finally {
    if (onAbort) signal.removeEventListener('abort', onAbort);
  }
}
