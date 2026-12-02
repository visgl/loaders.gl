// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import '@loaders.gl/core/polyfills';
import {createLoaderWorker} from '@loaders.gl/core/loader-utils';
import {GLBLoaderWithParser} from '../glb-loader';

createLoaderWorker(GLBLoaderWithParser);
