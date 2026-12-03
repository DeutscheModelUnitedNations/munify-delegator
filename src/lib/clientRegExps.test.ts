import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Safari before 16.4 cannot parse a lookbehind (`(?<=…)`, `(?<!…)`): a regular expression
// literal with one fails the whole chunk it is in ("Invalid regular expression: invalid group
// specifier name"), and the page with it. Code that can reach the browser (`src/lib`, the
// routes) matches the character before instead and reads the rest from a group.
// Server-only code (`src/api`, `src/jobs`, `*.server.ts`, `+server.ts`) may use them.

const SRC_DIR = join(process.cwd(), 'src');
const BROWSER_DIRS = ['lib', 'routes'].map((dir) => join(SRC_DIR, dir));

function isServerOnly(name: string) {
	return name.endsWith('.server.ts') || name === '+server.ts';
}

function listFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			return entry.name === 'paraglide' || entry.name === 'rumbleClient' ? [] : listFiles(path);
		}
		if (!/\.(svelte|ts)$/.test(entry.name) || /\.test\.ts$/.test(entry.name)) return [];
		return isServerOnly(entry.name) ? [] : [path];
	});
}

const LOOKBEHIND = /\(\?<[=!]/g;

describe('regular expressions in browser code', () => {
	it('use no lookbehind', () => {
		const found = BROWSER_DIRS.flatMap(listFiles).flatMap((file) => {
			const source = readFileSync(file, 'utf8');
			return [...source.matchAll(LOOKBEHIND)].map(
				(match) => `${relative(SRC_DIR, file)}:${source.slice(0, match.index).split('\n').length}`
			);
		});
		expect(found, 'Safari < 16.4 cannot parse these lookbehinds').toEqual([]);
	});
});
