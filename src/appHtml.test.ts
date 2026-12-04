import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

/**
 * Safari on iOS turns text that looks like a phone number, date, address or email into links of
 * its own before Svelte hydrates the server's markup; hydration then meets nodes it did not render
 * and fails with `hydration_mismatch` (#576). The page shell has to switch that off.
 */
describe('src/app.html', () => {
	const html = readFileSync('src/app.html', 'utf8');

	function formatDetection() {
		const tag = html.match(/<meta\s+name="format-detection"\s+content="([^"]*)"/);
		return new Map(
			(tag?.[1] ?? '')
				.split(',')
				.map((part) => part.split('=').map((piece) => piece.trim()))
				.filter((pair): pair is [string, string] => pair.length === 2)
		);
	}

	test.each(['telephone', 'date', 'address', 'email'])(
		'keeps Safari from linking %s on its own',
		(kind) => {
			expect(formatDetection().get(kind)).toBe('no');
		}
	);
});
