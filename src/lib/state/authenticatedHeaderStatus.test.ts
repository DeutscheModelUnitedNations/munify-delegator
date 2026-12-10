import { describe, expect, test } from 'vitest';
import {
	headerState,
	releaseOpenNavCallback,
	setHeaderStatus
} from './authenticatedHeaderStatus.svelte.js';

describe('releaseOpenNavCallback', () => {
	test('a navigation going away takes the menu button along', () => {
		const open = () => {};
		setHeaderStatus({ openNavCallback: open });
		releaseOpenNavCallback(open);
		expect(headerState.openNavCallback).toBeUndefined();
	});

	test('the navigation that took its place keeps the button', () => {
		const old = () => {};
		const replacement = () => {};
		setHeaderStatus({ openNavCallback: old });
		setHeaderStatus({ openNavCallback: replacement });
		releaseOpenNavCallback(old);
		expect(headerState.openNavCallback).toBe(replacement);
	});
});
