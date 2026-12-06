import { afterEach, describe, expect, test } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { DocumentField } from '#lib/documents/schema';
import { m } from '#lib/paraglide/messages';
import FieldPanel from './FieldPanel.svelte';
import { storableField } from './fieldDraft';

// The panel as the editor drives it: what it writes comes back, a microtask later, as the editor
// reads it (`selectedField`); what it does not write never reaches the editor.

const FIELD_ID = '10000000-0000-4000-8000-000000000001';

function render(initial: DocumentField) {
	const written: DocumentField[] = [];
	let latest: DocumentField | undefined;
	let queued = false;
	const props = $state({
		field: initial,
		fieldsBefore: [] as DocumentField[],
		onChange: (next: DocumentField) => {
			written.push(next);
			const stored = storableField(next);
			if (!stored) throw new Error('The panel wrote a field the editor cannot hold');
			// like the editor store: one notice a microtask after its writes, with the latest state
			latest = stored;
			if (!queued) {
				queued = true;
				queueMicrotask(() => {
					queued = false;
					if (latest) props.field = latest;
				});
			}
		},
		onClose: () => {}
	});
	const target = document.body.appendChild(document.createElement('div'));
	const app = mount(FieldPanel, { target, props });
	flushSync();
	const settle = async () => {
		await Promise.resolve();
		flushSync();
	};
	const type = async (element: HTMLInputElement | HTMLTextAreaElement, value: string) => {
		element.value = value;
		element.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();
	};
	const click = async (element: HTMLElement) => {
		element.click();
		await settle();
	};
	cleanups.push(() => {
		unmount(app);
		target.remove();
	});
	return { target, props, written, type, click };
}

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

const textField: DocumentField = {
	fieldId: FIELD_ID,
	fieldType: 'text',
	label: 'Name',
	required: false,
	multiline: false,
	maxLength: 200
};

const byLabel = <T extends HTMLElement>(target: HTMLElement, text: string) => {
	const label = [...target.querySelectorAll('label')].find((l) => l.textContent?.includes(text));
	const control = label?.querySelector<T>('input, textarea, select');
	if (!control) throw new Error(`No control labelled ${text}`);
	return control;
};

describe('the field panel', () => {
	test('an emptied label stays in the panel, marked, and the next one is applied', async () => {
		const { target, props, written, type } = render(textField);
		const label = byLabel<HTMLTextAreaElement>(target, m.documentFieldLabel());

		await type(label, '');
		expect(written).toHaveLength(0);
		expect(label.value).toBe('');
		expect(label.getAttribute('aria-invalid')).toBe('true');
		expect(target.querySelector('[role="status"]')).not.toBeNull();

		await type(label, 'Vorname ');
		expect(props.field.label).toBe('Vorname');
		expect(label.value).toBe('Vorname ');
		expect(label.hasAttribute('aria-invalid')).toBe(false);
	});

	test('required switches on and off', async () => {
		const { target, props, click } = render(textField);
		const required = byLabel<HTMLInputElement>(target, m.documentFieldRequired());
		await click(required);
		expect(props.field.required).toBe(true);
		await click(required);
		expect(props.field.required).toBe(false);
		expect(required.checked).toBe(false);
	});

	test('the maximum length can be emptied and retyped', async () => {
		const { target, props, written, type } = render(textField);
		const max = byLabel<HTMLInputElement>(target, m.documentFieldMaxLength());
		await type(max, '');
		expect(max.value).toBe('');
		expect(written).toHaveLength(0);
		await type(max, '50');
		expect(props.field).toMatchObject({ maxLength: 50 });
	});

	test('quick changes build on each other, not on the field from before', async () => {
		const { target, props, type, click } = render(textField);
		const label = byLabel<HTMLTextAreaElement>(target, m.documentFieldLabel());
		label.value = 'Vorname';
		label.dispatchEvent(new Event('input', { bubbles: true }));
		await click(byLabel<HTMLInputElement>(target, m.documentFieldRequired()));
		expect(props.field).toMatchObject({ label: 'Vorname', required: true });
		await type(label, 'Vorname');
		expect(props.field.required).toBe(true);
	});

	test('an emptied option is marked and not applied', async () => {
		const { target, written, type } = render({
			fieldId: FIELD_ID,
			fieldType: 'choice',
			label: 'Wahl',
			required: false,
			multiple: false,
			options: [
				{ optionId: '20000000-0000-4000-8000-000000000001', label: 'A' },
				{ optionId: '20000000-0000-4000-8000-000000000002', label: 'B' }
			]
		});
		const option = target.querySelectorAll<HTMLInputElement>(
			`input[aria-label="${m.documentFieldOptionLabel()}"]`
		)[1];
		if (!option) throw new Error('No second option');
		await type(option, '');
		expect(written).toHaveLength(0);
		expect(option.getAttribute('aria-invalid')).toBe('true');
	});

	test('a participation rule stays while nothing is ticked', async () => {
		const { target, props, click } = render({
			...textField,
			condition: { participation: ['DELEGATE'] }
		});
		// the participation kinds are buttons pressed or not
		const boxes = () => target.querySelectorAll<HTMLButtonElement>('fieldset button[aria-pressed]');
		const ticked = [...boxes()].find((box) => box.getAttribute('aria-pressed') === 'true');
		if (!ticked) throw new Error('No ticked participation');
		await click(ticked);
		expect(props.field.condition).toBeUndefined();
		expect(boxes().length).toBeGreaterThan(0);
	});
});
