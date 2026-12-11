import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';

/** Resolve the incubating source directly when previewing this example from the checkout. */
export default defineConfig({
  resolve: {
    alias: {
      '@loaders.gl/scientific/hips': fileURLToPath(
        new URL('../../../modules/scientific/src/hips/index.ts', import.meta.url)
      )
    }
  }
});
