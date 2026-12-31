import { describe, expect, test } from 'vitest';
import { createLetterBodies } from './letterBodies.svelte';

const texts = [
	{ kind: 'INVITATION', locale: 'de', template: 'Vorlage {place}', generated: 'Erzeugt' },
	{ kind: 'INVITATION', locale: 'en', template: null, generated: 'Generated' },
	{ kind: 'EXEMPTION_REQUEST', locale: 'de', template: null, generated: 'Befreiung' }
] as const;
const de = { kind: 'INVITATION', locale: 'de' } as const;
const en = { kind: 'INVITATION', locale: 'en' } as const;
const exemption = { kind: 'EXEMPTION_REQUEST', locale: 'de' } as const;

describe('createLetterBodies', () => {
	test('starts from the template, else the generated text, per kind, and sends neither', () => {
		const bodies = createLetterBodies(texts);
		expect(bodies.text(de)).toBe('Vorlage {place}');
		expect(bodies.text(en)).toBe('Generated');
		expect(bodies.text(exemption)).toBe('Befreiung');
		expect(bodies.bodyFor(de)).toBeUndefined();
		expect(bodies.bodyFor(exemption)).toBeUndefined();
	});

	test('sends a text only once edited, per kind and language', () => {
		const bodies = createLetterBodies(texts);
		bodies.write({ ...en, text: 'Only this letter' });
		expect(bodies.edited(en)).toBe(true);
		expect(bodies.bodyFor(en)).toBe('Only this letter');
		expect(bodies.bodyFor(de)).toBeUndefined();
		expect(bodies.bodyFor(exemption)).toBeUndefined();
		bodies.write({ ...en, text: 'Generated' });
		expect(bodies.bodyFor(en)).toBeUndefined();
	});

	test('the generated text over a template is an edit; a stored template is the new start', () => {
		const bodies = createLetterBodies(texts);
		bodies.useGenerated(de);
		expect(bodies.bodyFor(de)).toBe('Erzeugt');
		bodies.templateStored({ ...de, body: null });
		expect(bodies.template(de)).toBeNull();
		expect(bodies.text(de)).toBe('Erzeugt');
		bodies.write({ ...de, text: 'Neu' });
		bodies.templateStored({ ...de, body: 'Neu' });
		expect(bodies.edited(de)).toBe(false);
		expect(bodies.template(de)).toBe('Neu');
	});
});
