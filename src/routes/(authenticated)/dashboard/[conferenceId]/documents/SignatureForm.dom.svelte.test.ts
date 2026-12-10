import { afterEach, describe, expect, test, vi } from 'vitest';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import SignatureForm from './SignatureForm.svelte';

vi.mock('#lib/api/rumbleClient/client', () => ({
	client: { mutate: { signDocument: vi.fn(async () => ({ signedAt: new Date() })) } }
}));

const back = createRawSnippet(() => ({ render: () => '<button type="button">Back</button>' }));

describe('SignatureForm', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	/** Signs without drawing, so only the answers decide. */
	function show(openAnswers: number, signLabel = 'Verbindlich unterschreiben') {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(SignatureForm, {
			target,
			props: {
				documentId: 'document',
				versionId: 'version',
				title: 'Contract',
				answers: {},
				printedName: 'Ada Lovelace',
				openAnswers,
				recorded: true,
				signLabel,
				back
			}
		});
		flushSync();
		target.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click();
		flushSync();
		return target.querySelector<HTMLButtonElement>('button[type="submit"]');
	}

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
	});

	test('stays off while answers are open, and says how many', () => {
		const button = show(2);
		expect(button?.disabled).toBe(true);
		const hint = target.querySelector('[role="status"]');
		expect(hint?.textContent).toContain('2');
		expect(button?.getAttribute('aria-describedby')).toBe(hint?.id);
	});

	test('signs once every answer fits', () => {
		const button = show(0);
		expect(button?.disabled).toBe(false);
		expect(button?.hasAttribute('aria-describedby')).toBe(false);
	});

	test("shows the conference's label on the button", () => {
		const button = show(0, 'Zahlungspflichtig anmelden');
		expect(button?.textContent?.trim()).toBe('Zahlungspflichtig anmelden');
	});
});
