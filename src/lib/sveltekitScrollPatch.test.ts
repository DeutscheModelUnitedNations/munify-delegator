import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

/**
 * SvelteKit's client records each history entry's scroll position in `history_info`. On a
 * history entry it holds no record for (a popstate onto an entry whose record was never stored or
 * was pruned, sessionStorage Safari could not read), `capture_scroll` wrote into `undefined` and
 * threw on every tab switch (`visibilitychange` → `persist_state`; #675, #677).
 * `patches/@sveltejs%2Fkit@3.2.0.patch` guards it. This runs the installed function, so a Kit
 * upgrade that drops the patch without fixing it upstream fails here.
 */
function installedCaptureScroll({
	historyInfo,
	scroll
}: {
	historyInfo: Record<number, { scroll?: { x: number; y: number }; resetIndex?: number }>;
	scroll: { x: number; y: number };
}) {
	const source = readFileSync(
		join(process.cwd(), 'node_modules/@sveltejs/kit/src/runtime/client/client.js'),
		'utf8'
	);
	const definition = source.match(/^function capture_scroll\(index\) \{\n[\s\S]*?^\}/m)?.[0];
	if (!definition) throw new Error('capture_scroll is gone from SvelteKit: revisit the patch');
	const context: Record<string, unknown> = {
		history_info: historyInfo,
		scroll_state: () => scroll
	};
	runInNewContext(`${definition}\ncaptureScroll = capture_scroll;`, context);
	const { captureScroll } = context;
	if (typeof captureScroll !== 'function') throw new Error('capture_scroll did not evaluate');
	return (index: number): unknown => Reflect.apply(captureScroll, undefined, [index]);
}

describe("SvelteKit's capture_scroll", () => {
	it('records the scroll position of an entry it holds no record for, instead of throwing', () => {
		const historyInfo = {};
		const captureScroll = installedCaptureScroll({ historyInfo, scroll: { x: 0, y: 120 } });

		expect(() => captureScroll(1764600000000)).not.toThrow();
		expect(historyInfo).toEqual({ 1764600000000: { scroll: { x: 0, y: 120 } } });
	});

	it('keeps what a known entry records besides its scroll position', () => {
		const historyInfo = { 7: { resetIndex: 3, scroll: { x: 0, y: 0 } } };
		const captureScroll = installedCaptureScroll({ historyInfo, scroll: { x: 5, y: 40 } });

		captureScroll(7);

		expect(historyInfo).toEqual({ 7: { resetIndex: 3, scroll: { x: 5, y: 40 } } });
	});
});
