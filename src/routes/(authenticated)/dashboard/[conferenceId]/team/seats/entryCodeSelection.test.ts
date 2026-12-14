import { globSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

/**
 * `Delegation.entryCode` is non-null and masked for every reader who may not hand out the join
 * code. Selected in one of the seats page's lists, a caller it is masked for (the page left open
 * while its tab now acts as an impersonated participant) failed the whole list with "Cannot return
 * null for non-nullable field Delegation.entryCode" (#847). Only `DelegationEntryCode.svelte`, which
 * the members menu mounts when it opens, may select it.
 */
const ROOT = 'src/routes/(authenticated)/dashboard/[conferenceId]/team/seats';
const ALLOWED = ['DelegationEntryCode.svelte'];

/** Whether a component's source selects the join code in a query */
function selectsEntryCode(source: string) {
	return /\bentryCode\s*:\s*true\b/.test(source);
}

describe('selectsEntryCode', () => {
	test('finds the selection', () => {
		expect(selectsEntryCode('id: true,\n\t\t\t\tentryCode: true,\n')).toBe(true);
	});

	test('ignores reads of the field', () => {
		expect(selectsEntryCode('<span>{delegation.entryCode}</span>')).toBe(false);
	});
});

test('the seats lists never select the join code', () => {
	// relative to `cwd`: the route's brackets and parentheses would read as glob syntax
	const offenders = globSync('**/*.svelte', { cwd: ROOT })
		.filter((path) => !ALLOWED.includes(path))
		.filter((path) => selectsEntryCode(readFileSync(`${ROOT}/${path}`, 'utf8')));
	expect(offenders).toEqual([]);
});
