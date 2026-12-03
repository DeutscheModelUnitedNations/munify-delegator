import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { prepareZXingModule } from 'zxing-wasm/reader';

/**
 * Unit tests read codes with `zxing-wasm/reader`, whose WebAssembly is fetched from a CDN unless
 * told otherwise: offline, or where the network blocks the CDN, every such test failed. They get
 * the installed file instead, as the server's scan reader does (`scanReader.worker.ts`).
 */
const require = createRequire(import.meta.url);

prepareZXingModule({
	overrides: {
		wasmBinary: new Uint8Array(readFileSync(require.resolve('zxing-wasm/reader/zxing_reader.wasm')))
			.buffer
	}
});
