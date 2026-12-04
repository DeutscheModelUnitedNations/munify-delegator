import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import PhoneReadyHint from './PhoneReadyHint.svelte';

const conferenceId = 'conference-1';
const hintKey = `phone-ready-hint-dismissed-${conferenceId}`;
const reminderKey = `phone-ready-reminder-dismissed-${conferenceId}`;

let component: ReturnType<typeof mount> | undefined;

function show(conferenceState: 'PREPARATION' | 'ACTIVE') {
	component = mount(PhoneReadyHint, {
		target: document.body,
		props: { conferenceId, conferenceState }
	});
	flushSync();
}

const dismissButton = () => document.body.querySelector('button');

beforeEach(() => {
	localStorage.clear();
});

afterEach(() => {
	if (component) unmount(component);
	component = undefined;
	document.body.innerHTML = '';
});

describe('PhoneReadyHint in the browser', () => {
	test('shows the preparation hint once mounted', () => {
		show('PREPARATION');
		expect(dismissButton()).not.toBeNull();
	});

	test('stays hidden where this browser dismissed it', () => {
		localStorage.setItem(hintKey, '1');
		show('PREPARATION');
		expect(document.body.textContent?.trim()).toBe('');
	});

	test('a dismissal hides it and is remembered', () => {
		show('PREPARATION');
		dismissButton()?.click();
		flushSync();
		expect(dismissButton()).toBeNull();
		expect(localStorage.getItem(hintKey)).toBe('1');
	});

	test('the reminder at the conference is dismissed on its own', () => {
		localStorage.setItem(hintKey, '1');
		show('ACTIVE');
		expect(dismissButton()).not.toBeNull();
	});

	test('a dismissed reminder stays hidden', () => {
		localStorage.setItem(reminderKey, '1');
		show('ACTIVE');
		expect(dismissButton()).toBeNull();
	});
});
