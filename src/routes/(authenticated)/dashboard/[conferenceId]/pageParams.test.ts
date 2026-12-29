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

/** Every page and layout below the conference, the frames that keep their own boundary included */
const ALL = globSync('**/+{page,layout}*.svelte', { cwd: ROOT })
	.map((path) => `${ROOT}/${path}`)
	.sort();

/** The name a page or layout gives its route params */
const anyParamsName = (source: string) =>
	/let\s*\{[^}]*\bparams\b(?:\s*:\s*(\w+))?[^}]*\}\s*:\s*(?:Page|Layout)Props/.exec(source);

/**
 * The reads of the route params anywhere but in a `$derived` or `untrack` of their own. Every
 * navigation, one that only changes the query included, hands a page a fresh `params`. An awaited
 * query reading it directly was created anew by it; while the change behind the navigation was
 * still pending, Svelte then switched between the old and the new live results without end and the
 * tab froze (the paper hub's tabs, sveltejs/svelte#19265). A `$derived` string stays the same.
 */
function directParamReads(source: string) {
	const match = anyParamsName(source);
	if (!match) return [];
	const name = match[1] ?? 'params';
	const own = new RegExp(
		`\\$derived\\(${name}\\.\\w+\\)|untrack\\(\\(\\)\\s*=>\\s*${name}\\.\\w+[^)]*\\)`,
		'g'
	);
	const code = source.replace(/^\s*\/\/.*$/gm, '').replace(own, '');
	// `routeParams.conferenceId` as well as `const { conferenceId } = routeParams`
	const reads = new RegExp(`\\b${name}\\.\\w+Id\\b|\\}\\s*=\\s*${name}\\b`, 'g');
	return code.match(reads) ?? [];
}

describe('directParamReads', () => {
	const props = 'let { params: routeParams }: PageProps = $props();';

	test('finds a query reading the params itself', () => {
		const source = `${props} const x = $derived(await fetchX(routeParams.conferenceId));`;
		expect(directParamReads(source)).toEqual(['routeParams.conferenceId']);
	});

	test('finds the params taken apart', () => {
		expect(directParamReads(`${props} const { conferenceId } = routeParams;`)).toHaveLength(1);
	});

	test('accepts a primitive derived and a read once', () => {
		const source = `${props}
			const conferenceId = $derived(routeParams.conferenceId);
			const paperId = untrack(() => routeParams.paperId);
			const x = $derived(await fetchX(conferenceId));`;
		expect(directParamReads(source)).toEqual([]);
	});
});

describe('all pages and layouts of a conference', () => {
	test('include the paper hub', () => {
		expect(ALL).toContain(`${ROOT}/paperhub/+page.svelte`);
	});

	test.each(ALL)('read their route params through a string of their own: %s', (path) => {
		expect(directParamReads(readFileSync(path, 'utf8'))).toEqual([]);
	});
});
