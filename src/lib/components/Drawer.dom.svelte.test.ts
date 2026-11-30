import { afterEach, describe, expect, test } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Probe from './DrawerProbe.svelte';

describe('Drawer', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
		document.body.classList.remove('overflow-hidden');
	});

	test('locks the page while open', () => {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(Probe, { target, props: { open: true } });
		flushSync();
		expect(target.querySelector('[data-content]')).not.toBeNull();
		expect(document.body.classList.contains('overflow-hidden')).toBe(true);
	});

	test('releases the lock when it goes without close(): browser back, the parent unmounting it', () => {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(Probe, { target, props: { open: true } });
		flushSync();
		unmount(app);
		app = undefined;
		flushSync();
		expect(document.body.classList.contains('overflow-hidden')).toBe(false);
	});
});
