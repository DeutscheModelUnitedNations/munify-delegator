// @vitest-environment node
// Rendered on the server, as SSR renders the conference dashboard: jsdom would compile for the browser.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { render } from 'svelte/server';
import PhoneReadyHint from './PhoneReadyHint.svelte';

const conferenceId = 'conference-1';

/** A storage in which the hint and the reminder were dismissed, or nothing was */
function storageWith(dismissed: boolean): Pick<Storage, 'getItem' | 'setItem'> {
	return { getItem: () => (dismissed ? '1' : null), setItem: () => {} };
}

const html = (conferenceState: 'PREPARATION' | 'ACTIVE') =>
	render(PhoneReadyHint, { props: { conferenceId, conferenceState } }).body.replace(
		/<!--.*?-->/g,
		''
	);

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('PhoneReadyHint on the server', () => {
	// The browser hydrates the server's markup with what it renders first; storage the server
	// cannot see must not make the two differ (#576)
	test.each(['PREPARATION', 'ACTIVE'] as const)(
		'renders the same in %s whether or not this browser dismissed it',
		(state) => {
			vi.stubGlobal('localStorage', storageWith(true));
			const dismissed = html(state);
			vi.stubGlobal('localStorage', storageWith(false));
			expect(html(state)).toBe(dismissed);
		}
	);
});
