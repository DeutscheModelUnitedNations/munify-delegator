import { globSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

/**
 * The conference shell keys each page by its pathname (`PageBoundary`), so switching conferences
 * or pages mounts a new page and tears the old one down. A page reading its route params live
 * re-ran its queries for the next conference while it was being torn down, and its sections read
 * results that were not there ("conference.unlockPayments of undefined", #575). Such pages read
 * their params once, `untrack(() => params.conferenceId)`.
 *
 * Covered: the conference overview and the team pages outside the frames that keep their own
 * boundary (`team/assignment`, `team/guide`; see `boundaryKey` in `ConferenceShell.svelte`).
 */
const ROOT = 'src/routes/(authenticated)/dashboard/[conferenceId]';
const FRAMES = ['/team/assignment/', '/team/guide/'];

const PAGES = [
	`${ROOT}/+page.svelte`,
	// relative to `cwd`: the route's brackets and parentheses would read as glob syntax
	...globSync('**/+page.svelte', { cwd: `${ROOT}/team` })
		.map((path) => `${ROOT}/team/${path}`)
		.filter((path) => !FRAMES.some((frame) => path.includes(frame)))
].sort();

/** The name a page gives its route params (`let { params: routeParams } = $props()`) */
function routeParamsName(source: string) {
	const match = /let\s*\{([^}]*)\}\s*:\s*PageProps\s*=\s*\$props\(\)/.exec(source);
	if (!match) return undefined;
	const binding = /\bparams\b(?:\s*:\s*(\w+))?/.exec(match[1]);
	return binding ? (binding[1] ?? 'params') : undefined;
}

/** The reads of the route params that are not wrapped in `untrack(() => …)` */
function liveParamReads(source: string) {
	const name = routeParamsName(source);
	if (!name) return [];
	const once = new RegExp(`untrack\\(\\(\\)\\s*=>\\s*${name}\\.\\w+[^)]*\\)`, 'g');
	const read = new RegExp(`\\b${name}\\.\\w+`, 'g');
	return source.replace(once, '').match(read) ?? [];
}

describe('liveParamReads', () => {
	test('finds a live read', () => {
		const source = `let { params: routeParams }: PageProps = $props();
			const conferenceId = $derived(routeParams.conferenceId);`;
		expect(liveParamReads(source)).toEqual(['routeParams.conferenceId']);
	});

	test('accepts a read once', () => {
		const source = `let { params }: PageProps = $props();
			const conferenceId = untrack(() => params.conferenceId ?? '');`;
		expect(liveParamReads(source)).toEqual([]);
	});

	test('ignores search params that share the name', () => {
		const source = `let { params: routeParams }: PageProps = $props();
			const conferenceId = untrack(() => routeParams.conferenceId);
			const params = queryParameters({ tab: true });
			const tab = $derived(params.tab);`;
		expect(liveParamReads(source)).toEqual([]);
	});
});

describe('pages under the conference shell', () => {
	test('are found', () => {
		expect(PAGES.length).toBeGreaterThan(10);
	});

	test.each(PAGES)('read their route params once: %s', (path) => {
		expect(liveParamReads(readFileSync(path, 'utf8'))).toEqual([]);
	});
});
