// @vitest-environment node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { ZXING_WASM_SHA256, ZXING_WASM_VERSION } from 'barcode-detector';
import { expect, test } from 'vitest';
import { ZXING_WASM_VERSION as installedVersion } from 'zxing-wasm/reader';

test("the app's code reader file is the one barcode-detector was built against", () => {
	// an update of barcode-detector alone would load a file its code does not fit
	const require = createRequire(import.meta.url);
	const wasm = readFileSync(require.resolve('zxing-wasm/reader/zxing_reader.wasm'));
	expect(installedVersion).toBe(ZXING_WASM_VERSION);
	expect(createHash('sha256').update(wasm).digest('hex')).toBe(ZXING_WASM_SHA256);
});
