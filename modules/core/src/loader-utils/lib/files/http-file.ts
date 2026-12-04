// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import {waitForPromiseWithSignal} from '../request-utils/abort-utils';

import type {ReadableFile, Stat} from './file';
import type {
  HttpFileConsistency,
  HttpFileFetch,
  HttpFileIdentity,
  HttpFileOptions,
  HttpFileTelemetry
} from './http-file-types';
import {
  createIdentityError,
  createFetchOptions,
  isEmptyOpeningResponse,
  readContentRange,
  getResponseIdentity,
  resolveIdentity,
  getRangeError,
  getIdentityError,
  createIdentity,
  validateKnownByteLength,
  cancelResponse,
  normalizeHeaderValue,
  getTimestamp,
  isAbortError,
  createCombinedAbortContext,
  type HttpFileIdentityHints,
  type ParsedContentRange
} from './http-file-helpers';

export type {
  HttpFileConsistency,
  HttpFileFetch,
  HttpFileIdentity,
  HttpFileOptions,
  HttpFileTelemetry
} from './http-file-types';

/** Result of one validated HTTP range request. */
type HttpFileRangeResult = {
  /** Bytes returned by the validated response. */
  arrayBuffer: ArrayBuffer;
  /** Identity observed or confirmed by the response. */
  identity: HttpFileIdentity;
};

/**
 * A reusable, validator-aware, byte-range-addressable HTTP file.
 * Pins the object identity (total byte length and any available ETag or Last-Modified
 * validators) and checks later range responses against it to detect object changes.
 */
export class HttpFile implements ReadableFile {
  /** URL used as the ReadableFile handle. */
  readonly handle: string;
  /** Remote object URL. */
  readonly url: string;

  /** Fetch implementation used for range requests. */
  private readonly fetchFunction: HttpFileFetch;
  /** Persistent fetch options copied from the caller. */
  private readonly fetchOptions?: RequestInit;
  /** Validator enforcement mode. */
  private readonly consistency: HttpFileConsistency;
  /** Caller-supplied identity information. */
  private readonly identityHints: HttpFileIdentityHints;
  /** Failure objects already included in telemetry. */
  private readonly countedFailures = new WeakSet<object>();
  /** Observer for cumulative transport counters, including asynchronous cancellation. */
  private readonly onTelemetry?: (telemetry: HttpFileTelemetry, error?: unknown) => void;
  /** Mutable counters backing immutable telemetry snapshots. */
  private readonly telemetry = {
    requestedBytes: 0,
    downloadedBytes: 0,
    requestCount: 0,
    networkTimeMs: 0,
    abortCount: 0,
    errorCount: 0
  };

  /** Pinned remote object identity. */
  private identity: HttpFileIdentity | null;
  /** Shared opening probe, while identity discovery is in progress. */
  private openPromise: Promise<HttpFileIdentity> | null = null;
  /** Caller signal for a pending discovery that is also a data read. */
  private openingReadSignal?: AbortSignal;
  /** Whether the file has stopped accepting operations. */
  private closed = false;

  /** Creates a lazy HTTP file. Use {@link HttpFile.open} when identity must be pinned immediately. */
  constructor(url: string, options: HttpFileOptions = {}) {
    validateKnownByteLength(options.byteLength);
    this.handle = url;
    this.url = url;
    this.onTelemetry = options.onTelemetry;
    this.fetchFunction = options.fetch || ((input, init) => globalThis.fetch(input, init));
    this.fetchOptions = options.fetchOptions
      ? {...options.fetchOptions, headers: new Headers(options.fetchOptions.headers)}
      : undefined;
    this.consistency = options.consistency || 'best-effort';
    this.identityHints = {
      byteLength: options.byteLength,
      etag: normalizeHeaderValue(options.etag),
      lastModified: normalizeHeaderValue(options.lastModified)
    };
    this.identity = this.getInitialIdentity();
  }

  /** Opens a file and pins its byte length and available validators. */
  static async open(
    url: string,
    options: HttpFileOptions = {},
    signal?: AbortSignal
  ): Promise<HttpFile> {
    const file = new HttpFile(url, options);
    await file.open(signal);
    return file;
  }

  /** Pins this file's byte length and available validators. */
  async open(signal?: AbortSignal): Promise<this> {
    this.assertOpen();
    if (signal?.aborted) {
      const error = createAbortError();
      this.trackFailure(error);
      throw error;
    }
    await this.getIdentity(signal);
    return this;
  }

  /** Pinned file length, or zero before a lazy file has opened. */
  get size(): number {
    return this.identity?.byteLength ?? this.identityHints.byteLength ?? 0;
  }

  /** Pinned file length as a bigint, or zero before a lazy file has opened. */
  get bigsize(): bigint {
    return BigInt(this.size);
  }

  /** Returns the pinned identity, or null before a lazy file has opened. */
  getIdentitySnapshot(): HttpFileIdentity | null {
    return this.identity;
  }

  /** Returns an immutable point-in-time copy of this file's transport counters. */
  getTelemetry(): HttpFileTelemetry {
    return Object.freeze({...this.telemetry});
  }

  /** Prevents new operations. Active fetches remain controlled by their read signals. */
  async close(): Promise<void> {
    this.closed = true;
  }

  /** Returns pinned file information without issuing a HEAD request. */
  async stat(): Promise<Stat> {
    this.assertOpen();
    const identity = await this.getIdentity();
    return {
      size: identity.byteLength,
      bigsize: BigInt(identity.byteLength),
      isDirectory: false
    };
  }

  /** Reads exactly one byte range, with optional cancellation. */
  async read(
    offset: number | bigint = 0,
    length: number = 0,
    signal?: AbortSignal
  ): Promise<ArrayBuffer> {
    this.assertOpen();
    if (signal?.aborted) {
      const error = createAbortError();
      this.trackFailure(error);
      throw error;
    }

    const numericOffset = normalizeOffset(offset);
    if (!this.identity && !this.openPromise && length > 0) {
      validateRange(
        numericOffset,
        length,
        this.identityHints.byteLength ?? Number.MAX_SAFE_INTEGER
      );
      return this.readOpeningRange(numericOffset, length, signal);
    }
    const identity = await this.getIdentity(signal);
    validateRange(numericOffset, length, identity.byteLength);
    if (length === 0) {
      return new ArrayBuffer(0);
    }

    try {
      return (await this.requestRange(numericOffset, length, signal, identity)).arrayBuffer;
    } catch (error) {
      this.trackFailure(error);
      throw error;
    }
  }

  /** Reads up to length bytes from the end of the object, pinning identity if needed. */
  async readSuffix(length: number, signal?: AbortSignal): Promise<ArrayBuffer> {
    this.assertOpen();
    signal?.throwIfAborted();
    validateRange(0, length, Number.MAX_SAFE_INTEGER);
    if (length === 0) return new ArrayBuffer(0);
    if (!this.identity && !this.openPromise) {
      return this.readOpeningRange(undefined, length, signal);
    }
    const identity = await this.getIdentity(signal);
    const count = Math.min(length, identity.byteLength);
    return this.read(identity.byteLength - count, count, signal);
  }

  /** Learns identity from the first requested range and shares discovery with other readers. */
  private async readOpeningRange(
    offset: number | undefined,
    length: number,
    signal?: AbortSignal
  ): Promise<ArrayBuffer> {
    const response = this.requestRange(offset, length, signal, null);
    this.setOpeningPromise(
      response.then(result => {
        this.identity = result.identity;
        return result.identity;
      }),
      signal
    );
    const {arrayBuffer, identity} = await response;
    if (offset !== undefined) {
      validateRange(offset, length, identity.byteLength);
    }
    return arrayBuffer;
  }

  /** Reads a range and returns a Response for legacy ReadableFile consumers. */
  async fetchRange(
    offset: number | bigint,
    length: number,
    signal?: AbortSignal
  ): Promise<Response> {
    const numericOffset = normalizeOffset(offset);
    const arrayBuffer = await this.read(numericOffset, length, signal);
    const headers = createIdentityHeaders(this.identity, numericOffset, length);
    return new Response(arrayBuffer, {status: 206, headers});
  }

  /** Returns the shared lazy identity promise, retrying after a failed probe. */
  private getIdentity(signal?: AbortSignal): Promise<HttpFileIdentity> {
    if (this.identity) {
      return Promise.resolve(this.identity);
    }
    if (!this.openPromise) {
      // The shared probe must not be owned by the first caller's cancellation signal.
      // Each caller can independently stop waiting while the probe populates the cache.
      this.setOpeningPromise(this.probeIdentity());
    }
    const openingReadSignal = this.openingReadSignal;
    return waitForPromiseWithSignal(this.openPromise!, signal).catch(error => {
      if (openingReadSignal?.aborted && !signal?.aborted) {
        this.assertOpen();
        return this.getIdentity(signal);
      }
      this.trackFailure(error);
      throw error;
    });
  }

  /** Shares pending discovery without leaving an unobserved failure. */
  private setOpeningPromise(promise: Promise<HttpFileIdentity>, readSignal?: AbortSignal): void {
    const shared = promise.catch(error => {
      if (this.openPromise === shared) {
        this.openPromise = null;
        this.openingReadSignal = undefined;
      }
      throw error;
    });
    this.openPromise = shared;
    this.openingReadSignal = readSignal;
    void shared.catch(() => {});
  }

  /** Uses a one-byte GET range to discover object length and validators. */
  private async probeIdentity(): Promise<HttpFileIdentity> {
    try {
      const result = await this.requestRange(0, 1, undefined, null);
      this.identity = result.identity;
      return result.identity;
    } catch (error) {
      this.trackFailure(error);
      throw error;
    }
  }

  /** Returns an identity that is complete enough to avoid an opening request. */
  private getInitialIdentity(): HttpFileIdentity | null {
    const {byteLength, etag, lastModified} = this.identityHints;
    if (byteLength !== undefined && (etag !== undefined || lastModified !== undefined)) {
      return createIdentity(byteLength, etag, lastModified);
    }
    if (byteLength === 0 && this.consistency === 'best-effort') {
      return createIdentity(0);
    }
    return null;
  }

  /** Counts each failure object once even when it passes through several async layers. */
  private trackFailure(error: unknown): void {
    if (typeof error === 'object' && error !== null) {
      if (this.countedFailures.has(error)) {
        return;
      }
      this.countedFailures.add(error);
    }
    if (isAbortError(error)) {
      this.telemetry.abortCount++;
    } else {
      this.telemetry.errorCount++;
    }
    this.onTelemetry?.(this.getTelemetry(), error);
  }

  /** Performs and validates one exact HTTP range request. */
  private async requestRange(
    offset: number | undefined,
    length: number,
    signal: AbortSignal | undefined,
    expectedIdentity: HttpFileIdentity | null
  ): Promise<HttpFileRangeResult> {
    const requestStartTime = getTimestamp();
    const abortContext = createCombinedAbortContext(signal, this.fetchOptions?.signal);
    this.telemetry.requestCount++;
    this.telemetry.requestedBytes += length;

    try {
      const response = await this.fetchFunction(
        this.url,
        createFetchOptions(this.fetchOptions, offset, length, abortContext.signal)
      );
      if (isEmptyOpeningResponse(response, offset, length, expectedIdentity)) {
        return await this.readEmptyOpeningResponse(response);
      }
      if (response.status !== 206) {
        await cancelResponse(response);
        throw Object.assign(
          new Error(`HTTP byte-range request expected 206, received ${response.status}`),
          {status: response.status}
        );
      }

      // CORS can hide Content-Range from JS even when the server honored Range.
      // Only an absent header uses inference; malformed visible headers still fail.
      // The 206 status and exact body length are checked independently below/above.
      const contentRange =
        offset !== undefined && !response.headers.has('Content-Range')
          ? await this.inferContentRange(
              response,
              offset,
              length,
              expectedIdentity,
              abortContext.signal
            )
          : await readContentRange(response);
      const returnedLength =
        offset === undefined ? Math.min(length, contentRange.byteLength) : length;
      const returnedOffset = offset ?? contentRange.byteLength - returnedLength;
      const responseIdentity = getResponseIdentity(response, contentRange.byteLength);
      const identityError = getIdentityError(
        expectedIdentity,
        responseIdentity,
        this.identityHints,
        this.consistency
      );
      const responseError =
        identityError ?? getRangeError(contentRange, returnedOffset, returnedLength);
      if (responseError) {
        await cancelResponse(response);
        throw responseError;
      }

      const arrayBuffer = await response.arrayBuffer();
      this.telemetry.downloadedBytes += arrayBuffer.byteLength;
      if (arrayBuffer.byteLength !== returnedLength) {
        throw new Error(
          `HTTP byte-range response contained ${arrayBuffer.byteLength} bytes; expected ${returnedLength}`
        );
      }

      return {
        arrayBuffer,
        identity: resolveIdentity(expectedIdentity, responseIdentity, this.identityHints)
      };
    } catch (error) {
      if (expectedIdentity === null || !isAbortError(error)) {
        this.trackFailure(error);
      }
      throw error;
    } finally {
      abortContext.removeAbortListeners();
      this.telemetry.networkTimeMs += getTimestamp() - requestStartTime;
      this.onTelemetry?.(this.getTelemetry());
    }
  }

  /** Infers bounds for a CORS-filtered 206; the caller still validates the body length. */
  private async inferContentRange(
    response: Response,
    offset: number,
    length: number,
    expectedIdentity: HttpFileIdentity | null,
    signal: AbortSignal
  ): Promise<ParsedContentRange> {
    try {
      if (
        this.consistency === 'strict' &&
        this.identityHints.lastModified &&
        !this.identityHints.etag
      ) {
        throw createIdentityError(
          'Last-Modified alone requires a visible Content-Range to check object length'
        );
      }
      let byteLength = expectedIdentity?.byteLength ?? this.identityHints.byteLength;
      if (byteLength === undefined) {
        const headers = new Headers(this.fetchOptions?.headers);
        headers.delete('Range');
        this.telemetry.requestCount++;
        const metadata = await this.fetchFunction(this.url, {
          ...this.fetchOptions,
          method: 'HEAD',
          body: undefined,
          headers,
          signal
        });
        await cancelResponse(metadata);
        const value = metadata.headers.get('Content-Length');
        byteLength = value && /^\d+$/.test(value) ? Number(value) : NaN;
        if (
          metadata.status !== 200 ||
          !Number.isSafeInteger(byteLength) ||
          byteLength < offset + length
        ) {
          throw new Error(
            'HTTP byte-range response is missing Content-Range and HEAD did not provide a valid file length'
          );
        }
        const identityError = getIdentityError(
          getResponseIdentity(metadata, byteLength),
          getResponseIdentity(response, byteLength),
          this.identityHints,
          this.consistency
        );
        if (identityError) throw identityError;
      }
      return {offset, endOffset: offset + length - 1, byteLength};
    } catch (error) {
      await cancelResponse(response);
      throw error;
    }
  }

  /** Validates and consumes the special empty-object identity response. */
  private async readEmptyOpeningResponse(response: Response): Promise<HttpFileRangeResult> {
    const responseIdentity = getResponseIdentity(response, 0);
    const identityError = getIdentityError(
      null,
      responseIdentity,
      this.identityHints,
      this.consistency
    );
    await cancelResponse(response);
    if (identityError) {
      throw identityError;
    }
    return {
      arrayBuffer: new ArrayBuffer(0),
      identity: resolveIdentity(null, responseIdentity, this.identityHints)
    };
  }
  /** Throws when the file has been closed. */
  private assertOpen(): void {
    if (this.closed) {
      throw new Error('HttpFile is closed');
    }
  }
}

/** Creates the identity headers returned by the compatibility fetchRange method. */
function createIdentityHeaders(
  identity: HttpFileIdentity | null,
  offset: number,
  length: number
): Headers {
  const headers = new Headers();
  if (length > 0 && identity) {
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${identity.byteLength}`);
  }
  if (identity?.etag) {
    headers.set('ETag', identity.etag);
  }
  if (identity?.lastModified) {
    headers.set('Last-Modified', identity.lastModified);
  }
  return headers;
}

/** Converts and validates a number or bigint offset. */
function normalizeOffset(offset: number | bigint): number {
  const numericOffset = Number(offset);
  if (!Number.isSafeInteger(numericOffset) || numericOffset < 0) {
    throw new Error('HTTP byte-range offset must be a non-negative safe integer');
  }
  return numericOffset;
}

/** Validates a requested byte range against the pinned object length. */
function validateRange(offset: number, length: number, byteLength: number): void {
  if (!Number.isSafeInteger(length) || length < 0) {
    throw new Error('HTTP byte-range length must be a non-negative safe integer');
  }
  if (offset + length > byteLength) {
    throw new Error('HTTP byte range extends beyond the end of the file');
  }
}

/** Creates a conventional abort error without requiring DOMException in every host. */
function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('Request aborted', 'AbortError');
  }
  const error = new Error('Request aborted');
  error.name = 'AbortError';
  return error;
}
