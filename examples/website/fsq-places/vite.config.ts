import {resolve} from 'node:path';
import {defineParquetExampleConfig} from '../shared/parquet-vite-config.ts';

export default defineParquetExampleConfig(resolve(import.meta.dirname, '../../..'));
