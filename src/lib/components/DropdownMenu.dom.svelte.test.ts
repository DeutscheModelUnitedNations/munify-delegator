import { afterEach, describe, expect, test } from 'vitest';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import DropdownMenu from './DropdownMenu.svelte';

describe('DropdownMenu', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	function show() {
		target = document.body.appendChild(document.createElement('div'));
		const children = createRawSnippet(() => ({
			render: () => '<li><button type="button" data-choice>Delete</button></li>'
		}));
		app = mount(DropdownMenu, { target, props: { label: 'More', children } });
		flushSync();
		const details = target.querySelector('details');
		if (!details) throw new Error('No menu');
		const open = () => {
			details.open = true;
			details.dispatchEvent(new Event('toggle'));
			flushSync();
		};
		return { details, open };
	}

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
	});

	test('renders its entries only while open', () => {
		const { open } = show();
		expect(target.querySelector('[data-choice]')).toBeNull();
		open();
		expect(target.querySelector('[data-choice]')).not.toBeNull();
	});

	test('closes on a choice', () => {
		const { details, open } = show();
		open();
		target.querySelector<HTMLButtonElement>('[data-choice]')?.click();
		flushSync();
		expect(details.open).toBe(false);
	});

	test('closes on a click elsewhere, not on one inside', () => {
		const { details, open } = show();
		open();
		target.querySelector('ul')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		flushSync();
		expect(details.open).toBe(true);
		document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		flushSync();
		expect(details.open).toBe(false);
	});

	test('closes on Escape, without the Escape reaching what is around it', () => {
		const { details, open } = show();
		open();
		let reached = false;
		target.addEventListener('keydown', () => (reached = true));
		details.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		flushSync();
		expect(details.open).toBe(false);
		expect(reached).toBe(false);
	});

	test('a disabled menu is a disabled button that cannot open', () => {
		target = document.body.appendChild(document.createElement('div'));
		const children = createRawSnippet(() => ({
			render: () => '<li><button type="button" data-choice>Delete</button></li>'
		}));
		app = mount(DropdownMenu, { target, props: { label: 'More', disabled: true, children } });
		flushSync();
		expect(target.querySelector('details')).toBeNull();
		const button = target.querySelector('button');
		expect(button?.disabled).toBe(true);
		expect(button?.getAttribute('aria-label')).toBe('More');
		button?.click();
		flushSync();
		expect(target.querySelector('[data-choice]')).toBeNull();
	});
});
