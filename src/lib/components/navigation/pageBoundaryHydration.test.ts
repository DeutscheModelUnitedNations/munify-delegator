import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parse } from 'acorn';
import { compile } from 'svelte/compiler';

/**
 * A layout's top-level `await` makes the parts of its template that use anything declared after
 * it wait (`$.async`). While a full page load hydrates, such a part is hydrated only once the
 * awaited data is there - and a link clicked in the meantime has already switched SvelteKit to the
 * next page, so a `PageBoundary` waiting there hydrates the next page against the server's HTML
 * of the old one. That failed with "Cannot read properties of null (reading 'nodeType')" and the
 * error page (e2e/announcements: the urgent bar's "Lesen" clicked early). The boundary that renders
 * the pages must therefore depend on nothing awaited.
 */
const LAYOUTS = [
	'src/routes/(authenticated)/dashboard/+layout.svelte',
	'src/routes/(authenticated)/dashboard/[conferenceId]/ConferenceShell.svelte',
	'src/routes/(authenticated)/dashboard/[conferenceId]/paperhub/+layout.svelte',
	'src/routes/(authenticated)/dashboard/[conferenceId]/team/assignment/+layout.svelte'
];

type Record_ = Record<string, unknown>;

const isRecord = (value: unknown): value is Record_ => typeof value === 'object' && value !== null;

/** The callee of a call expression, if `node` is one */
const calleeOf = (node: Record_) =>
	node.type === 'CallExpression' && isRecord(node.callee) ? node.callee : undefined;

/** Whether a call is `$.async(…)`, the block the compiler wraps around parts that wait */
function isAsyncBlock(node: Record_) {
	const callee = calleeOf(node);
	return (
		callee?.type === 'MemberExpression' &&
		isRecord(callee.object) &&
		callee.object.name === '$' &&
		isRecord(callee.property) &&
		callee.property.name === 'async'
	);
}

function isPageBoundaryCall(node: Record_) {
	const callee = calleeOf(node);
	return callee?.type === 'Identifier' && callee.name === 'PageBoundary';
}

/** How many `PageBoundary(…)` calls the compiled code makes, and how many of them inside `$.async` */
function pageBoundaryCalls(code: string) {
	const counts = { total: 0, waiting: 0 };

	function visit(node: unknown, insideAsync: boolean) {
		if (Array.isArray(node)) {
			for (const child of node) visit(child, insideAsync);
			return;
		}
		if (!isRecord(node) || typeof node.type !== 'string') return;
		if (isPageBoundaryCall(node)) {
			counts.total += 1;
			if (insideAsync) counts.waiting += 1;
		}
		const nowInside = insideAsync || isAsyncBlock(node);
		for (const value of Object.values(node)) visit(value, nowInside);
	}

	visit(parse(code, { ecmaVersion: 'latest', sourceType: 'module' }), false);
	return counts;
}

function compiled(path: string) {
	return compile(readFileSync(path, 'utf8'), {
		filename: path,
		generate: 'client',
		experimental: { async: true }
	}).js.code;
}

describe('the boundary around the pages', () => {
	test('is found inside a waiting part', () => {
		const code = compiled(
			'src/routes/(authenticated)/dashboard/[conferenceId]/team/guide/+layout.svelte'
		);
		// the guide's pages read the sidebar draft its `await` seeds, so they wait on purpose
		expect(pageBoundaryCalls(code).waiting).toBeGreaterThan(0);
	});

	test.each(LAYOUTS)('waits for nothing in %s', (path) => {
		const calls = pageBoundaryCalls(compiled(path));
		expect(calls.total).toBeGreaterThan(0);
		expect(calls.waiting).toBe(0);
	});
});
