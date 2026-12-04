// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {HttpFileConsistency, HttpFileIdentity} from './http-file-types';

/** Object identity supplied before opening. */
export type HttpFileIdentityHints = {
  /** Expected object length, when supplied by the caller. */
  byteLength?: number;
  /** Expected ETag, when supplied by the caller. */
  etag?: string;
  /** Expected Last-Modified value, when supplied by the caller. */
  lastModified?: string;
};

/** Bounds and total size of a partial response. */
export type ParsedContentRange = {
  /** First returned byte. */
  offset: number;
  /** Last returned byte. */
  endOffset: number;
  /** Authoritative object length. */
  byteLength: number;
};

/** Creates fetch options while preserving caller headers and forcing an exact GET range. */
export function createFetchOptions(
  fetchOptions: RequestInit | undefined,
  offset: number | undefined,
  length: number,
  signal?: AbortSignal
): RequestInit {
  const headers = new Headers(fetchOptions?.headers);
  headers.set(
    'Range',
    offset === undefined ? `bytes=-${length}` : `bytes=${offset}-${offset + length - 1}`
  );
  return {
    ...fetchOptions,
    method: 'GET',
    body: undefined,
    headers,
    signal
  };
}

/** Returns whether a response is the valid empty-object form of an opening probe or suffix request. */
export function isEmptyOpeningResponse(
  response: Response,
  offset: number | undefined,
  length: number,
  expectedIdentity: HttpFileIdentity | null
): boolean {
  return (
    response.status === 416 &&
    expectedIdentity === null &&
    (offset === undefined || (offset === 0 && length === 1)) &&
    /^bytes \*\/0$/i.test(response.headers.get('Content-Range') || '')
  );
}

/** Parses Content-Range and cancels the body when the header is invalid. */
export async function readContentRange(response: Response): Promise<ParsedContentRange> {
  try {
    return parseContentRange(response.headers.get('Content-Range'));
  } catch (error) {
    await cancelResponse(response);
    throw error;
  }
}

/** Parses an exact byte Content-Range response header. */
function parseContentRange(contentRange: string | null): ParsedContentRange {
  const match = contentRange?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
  if (!match) {
    throw new Error('HTTP byte-range response has an invalid Content-Range header');
  }
  return {
    offset: Number(match[1]),
    endOffset: Number(match[2]),
    byteLength: Number(match[3])
  };
}

/** Reads a normalized object identity from response headers. */
export function getResponseIdentity(response: Response, byteLength: number): HttpFileIdentity {
  return createIdentity(
    byteLength,
    normalizeHeaderValue(response.headers.get('ETag')),
    normalizeHeaderValue(response.headers.get('Last-Modified'))
  );
}

/** Resolves the pinned identity from an expected identity, response, and caller hints. */
export function resolveIdentity(
  expectedIdentity: HttpFileIdentity | null,
  responseIdentity: HttpFileIdentity,
  identityHints: HttpFileIdentityHints
): HttpFileIdentity {
  return (
    expectedIdentity ||
    createIdentity(
      responseIdentity.byteLength,
      responseIdentity.etag ?? identityHints.etag,
      responseIdentity.lastModified ?? identityHints.lastModified
    )
  );
}

/** Returns an error when a response does not cover the requested range. */
export function getRangeError(
  contentRange: ParsedContentRange,
  offset: number,
  length: number
): Error | null {
  if (
    !Number.isSafeInteger(contentRange.offset) ||
    !Number.isSafeInteger(contentRange.endOffset) ||
    !Number.isSafeInteger(contentRange.byteLength) ||
    contentRange.offset < 0 ||
    contentRange.endOffset < contentRange.offset ||
    contentRange.endOffset >= contentRange.byteLength
  ) {
    return new Error('HTTP byte-range response has invalid range bounds');
  }
  if (contentRange.offset !== offset || contentRange.endOffset !== offset + length - 1) {
    return new Error('HTTP byte-range response does not match the requested range');
  }
  return null;
}

/** Returns an error when response identity is inconsistent with the open file. */
export function getIdentityError(
  expectedIdentity: HttpFileIdentity | null,
  responseIdentity: HttpFileIdentity,
  identityHints: HttpFileIdentityHints,
  consistency: HttpFileConsistency
): Error | null {
  const expectedByteLength = expectedIdentity?.byteLength ?? identityHints.byteLength;
  if (expectedByteLength !== undefined && responseIdentity.byteLength !== expectedByteLength) {
    return createIdentityError('HTTP file length changed while the file was open');
  }

  const expectedEtag = expectedIdentity?.etag ?? identityHints.etag;
  const expectedLastModified = expectedIdentity?.lastModified ?? identityHints.lastModified;
  if (expectedEtag) {
    if (responseIdentity.etag) {
      return expectedEtag === responseIdentity.etag
        ? null
        : createIdentityError('HTTP file ETag changed while the file was open');
    }
    if (consistency === 'strict') {
      return createIdentityError('HTTP byte-range response is missing the pinned ETag');
    }
    if (
      expectedLastModified &&
      responseIdentity.lastModified &&
      expectedLastModified !== responseIdentity.lastModified
    ) {
      return createIdentityError('HTTP file Last-Modified value changed while the file was open');
    }
    return null;
  }
  if (expectedLastModified) {
    if (responseIdentity.lastModified && expectedLastModified !== responseIdentity.lastModified) {
      return createIdentityError('HTTP file Last-Modified value changed while the file was open');
    }
    if (consistency === 'strict' && !responseIdentity.lastModified) {
      return createIdentityError(
        'HTTP byte-range response is missing the pinned Last-Modified value'
      );
    }
    return null;
  }
  if (consistency === 'strict' && !responseIdentity.etag && !responseIdentity.lastModified) {
    return createIdentityError(
      'HTTP byte-range response does not provide an ETag or Last-Modified validator'
    );
  }
  return null;
}

/** Creates a recognizable identity failure while retaining the underlying HTTP diagnostic. */
export function createIdentityError(message: string): Error {
  return Object.assign(new Error(message), {code: 'HTTP_FILE_IDENTITY'});
}

/** Creates a frozen normalized identity. */
export function createIdentity(
  byteLength: number,
  etag?: string,
  lastModified?: string
): HttpFileIdentity {
  return Object.freeze({byteLength, etag, lastModified});
}

/** Validates a caller-provided object length. */
export function validateKnownByteLength(byteLength?: number): void {
  if (byteLength !== undefined && (!Number.isSafeInteger(byteLength) || byteLength < 0)) {
    throw new Error('HttpFile byteLength must be a non-negative safe integer');
  }
}

/** Cancels a response body without obscuring the validation error. */
export async function cancelResponse(response: Response): Promise<void> {
  await response.body?.cancel().catch(() => {});
}

/** Normalizes empty response-header values to undefined. */
export function normalizeHeaderValue(value: string | null | undefined): string | undefined {
  return value || undefined;
}

/** Returns a high-resolution timestamp when available. */
export function getTimestamp(): number {
  return globalThis.performance?.now() ?? Date.now();
}

/** Returns whether an arbitrary failure represents cancellation. */
export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof Error && error.name === 'AbortError') ||
    (error instanceof Error && /aborted/i.test(error.message))
  );
}

/** Creates one fetch signal that follows both a per-read and persistent source signal. */
export function createCombinedAbortContext(...signals: (AbortSignal | null | undefined)[]): {
  signal: AbortSignal;
  removeAbortListeners: () => void;
} {
  const abortController = new AbortController();
  const uniqueSignals = [
    ...new Set(signals.filter((signal): signal is AbortSignal => Boolean(signal)))
  ];
  const abortListener = () => abortController.abort();
  for (const signal of uniqueSignals) {
    if (signal.aborted) {
      abortController.abort();
    } else {
      signal.addEventListener('abort', abortListener, {once: true});
    }
  }
  return {
    signal: abortController.signal,
    removeAbortListeners: () => {
      for (const signal of uniqueSignals) {
        signal.removeEventListener('abort', abortListener);
      }
    }
  };
}
