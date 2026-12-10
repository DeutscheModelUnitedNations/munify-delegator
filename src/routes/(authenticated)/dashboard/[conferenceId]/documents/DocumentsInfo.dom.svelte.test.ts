import { afterEach, describe, expect, test } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { m } from '#lib/paraglide/messages';
import DocumentsInfo from './DocumentsInfo.svelte';

describe('DocumentsInfo', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	function show(minor: boolean) {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(DocumentsInfo, {
			target,
			props: {
				overview: [],
				deadline: null,
				timezone: 'Europe/Berlin',
				minor,
				onContinue: () => {}
			}
		});
		flushSync();
	}

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
	});

	test.each([false, true])('tells everyone the guided flow is the new way (minor: %s)', (minor) => {
		show(minor);
		const note = target.querySelector('[data-testid="documents-new-flow"]');
		expect(note?.getAttribute('role')).toBe('note');
		expect(note?.textContent).toContain(m.documentsInfoNewFlowLabel());
		expect(note?.textContent).toContain(m.documentsInfoNewFlow());
	});

	test('shows the hint before the rest of the step', () => {
		show(false);
		expect(target.firstElementChild?.firstElementChild?.getAttribute('data-testid')).toBe(
			'documents-new-flow'
		);
	});
});
