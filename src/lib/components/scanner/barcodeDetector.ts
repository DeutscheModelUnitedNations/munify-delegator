import { BarcodeDetector, setZXingModuleOverrides } from 'barcode-detector';
import readerWasm from 'zxing-wasm/reader/zxing_reader.wasm?url';

/**
 * The code reader of the browser scanners: `barcode-detector`'s, whose WebAssembly would be fetched
 * from a CDN by default. It comes from the app instead, the file of the `zxing-wasm` it was built
 * against (both pinned alike, `package.json`). Import `BarcodeDetector` from here, never from the
 * package, in every module and worker that reads codes: each sets it up for its own context.
 */
setZXingModuleOverrides({
	locateFile: (path: string, prefix: string) =>
		path.endsWith('.wasm') ? readerWasm : prefix + path
});

export { BarcodeDetector };
export type { BarcodeFormat } from 'barcode-detector';
