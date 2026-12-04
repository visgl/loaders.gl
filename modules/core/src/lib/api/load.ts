// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {
  LoaderArrayOptionsType,
  LoaderShapeType,
  LoaderOptionsWithShape,
  LoaderCallOptions,
  DataType,
  Loader,
  LoaderContext,
  LoaderOptions,
  LoaderOptionsType,
  LoaderReturnType,
  SourceLoader
} from '@loaders.gl/core/loader-utils';
import {
  isBlob,
  resolveAuthenticationOptions,
  resolveLoaderAuthenticationOptions
} from '@loaders.gl/core/loader-utils';
import {isLoaderObject} from '../loader-utils/normalize-loader';
import {getFetchFunction} from '../loader-utils/get-fetch-function';
import {
  applySearchParamsToUrl,
  normalizeOptions,
  getGlobalLoaderOptions
} from '../loader-utils/option-utils';

import {parse} from './parse';
import {selectLoader} from './select-loader';
import {getLoaderImplementation, isLoaderWithParser} from './load-loader';

type ParsedLoadResult<LoaderT, Options = never> = LoaderT extends SourceLoader
  ? never
  : LoaderReturnType<LoaderT, Options>;

/**
 * Parses `data` using a specified loader
 * Note: Load does duplicate a lot of parse.
 * it can also call fetchFile on string urls, which `parse` won't do.
 * @param data
 * @param loaders
 * @param options
 * @param context
 */

export async function load<LoaderT extends Loader>(
  url: string | DataType,
  loader: LoaderT,
  options?: undefined,
  context?: LoaderContext
): Promise<ParsedLoadResult<LoaderT>>;

export async function load<
  LoaderT extends Loader,
  const OptionsT extends LoaderOptions = LoaderOptionsWithShape<
    LoaderOptionsType<LoaderT>,
    LoaderShapeType<LoaderT>
  >
>(
  url: string | DataType,
  loader: LoaderT,
  options?: OptionsT & LoaderCallOptions<NoInfer<LoaderT>, NoInfer<OptionsT>>,
  context?: LoaderContext
): Promise<ParsedLoadResult<LoaderT, OptionsT>>;

export async function load<LoaderArrayT extends Loader[]>(
  url: string | DataType,
  loaders: LoaderArrayT,
  options?: undefined,
  context?: LoaderContext
): Promise<ParsedLoadResult<LoaderArrayT[number]>>;

export async function load<
  LoaderArrayT extends Loader[],
  const OptionsT extends LoaderOptions = LoaderArrayOptionsType<LoaderArrayT>
>(
  url: string | DataType,
  loaders: LoaderArrayT,
  options?: OptionsT,
  context?: LoaderContext
): Promise<ParsedLoadResult<LoaderArrayT[number], OptionsT>>;

/**
 * Loads data asynchronously by matching a pre-registered loader
 * @deprecated Loader registration is deprecated, use load(data, loaders, options) instead
 */
export async function load(
  url: string | DataType,
  loaders?: LoaderOptions,
  context?: LoaderContext
): Promise<unknown>;

// export async function load(url: string | DataType, loaders: LoaderOptions): Promise<any>;

// implementation signature
export async function load(
  url: string | DataType,
  loaders?: Loader[] | LoaderOptions,
  options?: LoaderOptions | LoaderContext,
  context?: LoaderContext
): Promise<unknown> {
  let resolvedLoaders: Loader | Loader[];
  let resolvedOptions: LoaderOptions | undefined;

  // Signature: load(url, options)
  if (!Array.isArray(loaders) && !isLoaderObject(loaders)) {
    resolvedLoaders = [];
    resolvedOptions = loaders as LoaderOptions;
    context = undefined; // context not supported in short signature
  } else {
    resolvedLoaders = loaders as Loader | Loader[];
    resolvedOptions = options as LoaderOptions;
  }

  resolvedOptions ||= getGlobalLoaderOptions();
  let fetchedResponse: Response | undefined;

  if (typeof url === 'string' || isBlob(url)) {
    const selectedLoader = await selectLoader(url, resolvedLoaders as Loader | Loader[], {
      ...resolvedOptions,
      core: {...resolvedOptions?.core, nothrow: true}
    });

    const canFetchBeforePreload = typeof url === 'string' && selectedLoader?.fetchBeforePreload;
    const loaderImplementation =
      selectedLoader && (typeof url === 'string' || selectedLoader.createDataSourceSync)
        ? getLoaderImplementation(
            selectedLoader,
            resolvedOptions,
            typeof url === 'string' ? url : undefined
          )
        : null;
    if (canFetchBeforePreload) {
      const loadOptions = resolvedOptions;
      const controller = new AbortController();
      const fetchOption = loadOptions.core?.fetch;
      const callerSignal =
        loadOptions.signal ||
        context?.signal ||
        (typeof fetchOption === 'object' ? fetchOption?.signal : undefined);
      const signal = callerSignal
        ? AbortSignal.any([callerSignal, controller.signal])
        : controller.signal;
      try {
        [, fetchedResponse] = await Promise.all([
          loaderImplementation,
          resolveLoaderAuthenticationOptions(selectedLoader, url, loadOptions).then(options => {
            signal.throwIfAborted();
            resolvedOptions = resolveAuthenticationOptions(options);
            const fetch = getFetchFunction({...resolvedOptions, signal}, context);
            return fetch(applySearchParamsToUrl(url, resolvedOptions));
          })
        ]);
      } catch (error) {
        controller.abort(error);
        throw error;
      }
    }
    const implementation = await loaderImplementation;
    if (
      selectedLoader &&
      implementation?.createDataSourceSync &&
      !isLoaderWithParser(implementation)
    ) {
      throw new Error(
        `${selectedLoader.id} creates sources. Use createDataSource() instead of load().`
      );
    }

    if (!fetchedResponse && selectedLoader && implementation && typeof url === 'string') {
      resolvedOptions = await resolveLoaderAuthenticationOptions(
        selectedLoader.getAuthentications ? selectedLoader : implementation,
        url,
        resolvedOptions || {}
      );
      const {parseUrl} = implementation;
      if (parseUrl) {
        const requestUrl = applySearchParamsToUrl(url, resolvedOptions);
        const options = normalizeOptions(resolvedOptions, selectedLoader, [selectedLoader], url);
        return parseUrl(requestUrl, options, context);
      }
    }
  }

  // Select fetch function
  if (resolvedOptions) resolvedOptions = resolveAuthenticationOptions(resolvedOptions);
  const fetch = getFetchFunction(resolvedOptions, context);

  // at this point, `url` could be already loaded binary data
  let data = url;
  // url is a string, fetch the url
  if (typeof url === 'string') {
    data = fetchedResponse ?? (await fetch(applySearchParamsToUrl(url, resolvedOptions)));
    // URL is Blob or File, fetchFile handles it (alt: we could generate ObjectURL here)
  }

  if (isBlob(url)) {
    // The fetch response object will contain blob.name
    // @ts-expect-error TODO - This may not work for overridden fetch functions
    data = await fetch(url);
  }

  if (typeof url === 'string') {
    if (!resolvedOptions?.core?.baseUrl) {
      resolvedOptions = {
        ...resolvedOptions,
        core: {
          ...resolvedOptions?.core,
          baseUrl: url
        }
      };
    }
  }

  // Data is loaded (at least we have a `Response` object) so time to hand over to `parse`
  // return await parse(data, loaders as Loader[], options);
  return Array.isArray(resolvedLoaders)
    ? await parse(data, resolvedLoaders, resolvedOptions, context) // loader array overload
    : await parse(data, resolvedLoaders, resolvedOptions, context); // single loader overload
}
