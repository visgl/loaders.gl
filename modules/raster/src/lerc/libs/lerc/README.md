# Vendored LERC browser decoder

The WebAssembly binary and the decoder glue are paired artifacts from
[lerc 4.2.0](https://www.npmjs.com/package/lerc/v/4.2.0). The browser glue is
derived from `LercDecode.es.js` by removing the Node environment check and its
two initialization branches. The browser and worker initialization, WebAssembly
ABI, and decoding code are retained. The original Apache-2.0 license and notices
apply to both artifacts.

To update the decoder, update the WASM and JS together and verify that the
published raster parser bundles for the browser without Node shims. Node
continues to resolve the optional `lerc` peer for its local WASM loading.
