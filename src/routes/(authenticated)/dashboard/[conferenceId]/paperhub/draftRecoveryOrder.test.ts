import { globSync, readFileSync } from 'node:fs';
import { compile } from 'svelte/compiler';
import { describe, expect, test } from 'vitest';

/**
 * Pages offering to restore a draft (`createDraftAutosave` + `DraftRecoveryModal`) write the
 * recovered fields into their superform. With `experimental.async` the code after each top-level
 * `await` runs as its own step, and the template's parts render once the steps they read have run:
 * the recovery modal shows as soon as the draft exists. When the draft was created before the page's
 * context had loaded, "restore" could be clicked while the form was still missing and threw in
 * `applyDraft` (#772). The draft is created in the step that creates the form, or later.
 */
const ROOT = 'src/routes/(authenticated)/dashboard/[conferenceId]';

const PAGES = globSync('**/+page.svelte', { cwd: ROOT })
	.map((path) => `${ROOT}/${path}`)
	.filter((path) => /createDraftAutosave[<(]/.test(readFileSync(path, 'utf8')))
	.sort();

/** The index of the async step of the compiled component whose code contains `needle`. */
function stepOf({ code, needle }: { code: string; needle: string }) {
	const run = code.indexOf('$.run([');
	if (run === -1) return undefined;
	const steps = code
		.slice(run)
		.split(/\n\t\t(?=(?:async )?\(\) =>)/)
		.slice(1);
	const index = steps.findIndex((step) => step.includes(needle));
	return index === -1 ? undefined : index;
}

function compiled(path: string) {
	return compile(readFileSync(path, 'utf8'), {
		filename: path,
		generate: 'client',
		runes: true,
		experimental: { async: true }
	}).js.code;
}

describe('stepOf', () => {
	test('tells the steps apart', () => {
		const code = compiled(PAGES[0]);
		expect(stepOf({ code, needle: 'getCurrentUser()' })).toBe(0);
		expect(stepOf({ code, needle: 'not in there' })).toBeUndefined();
	});
});

describe('pages restoring a draft', () => {
	test('are found', () => {
		expect(PAGES.length).toBeGreaterThanOrEqual(2);
	});

	test.each(PAGES)('create the draft once their form exists: %s', (path) => {
		const code = compiled(path);
		const form = stepOf({ code, needle: 'superForm(' });
		const draft = stepOf({ code, needle: 'createDraftAutosave(' });
		expect(form).toBeDefined();
		expect(draft).toBeDefined();
		expect(draft).toBeGreaterThanOrEqual(form ?? Infinity);
	});
});
