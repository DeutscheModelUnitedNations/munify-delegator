import { afterEach, describe, expect, test } from 'vitest';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import Wrapper from './Wrapper.svelte';

describe('editor toolbar Wrapper', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	const children = createRawSnippet(() => ({ render: () => '<li>Bold</li>' }));

	function show(sticky?: boolean) {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(Wrapper, { target, props: { children, sticky } });
		flushSync();
		const toolbar = target.querySelector('ul');
		if (!toolbar) throw new Error('No toolbar');
		return toolbar;
	}

	afterEach(() => {
		if (app) unmount(app);
		target.remove();
	});

	// #641: long reviews scrolled the toolbar out of view
	test('sticks below the app header when asked', () => {
		const toolbar = show(true);
		expect(toolbar.classList).toContain('sticky');
		expect(toolbar.classList).toContain('top-[var(--header-height,0px)]');
		expect(toolbar.classList).toContain('z-20');
		expect(toolbar.classList).toContain('bg-base-100');
		expect(toolbar.textContent).toBe('Bold');
	});

	test('scrolls with the page by default', () => {
		const toolbar = show();
		expect(toolbar.classList).not.toContain('sticky');
	});
});
