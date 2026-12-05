import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ documentTemplatePubsub: {} }));

const { settingsSet } = await import('./documentTemplateService');

describe('settingsSet', () => {
	it('keeps left out and null fields, except the guardian text, which null clears', () => {
		expect(settingsSet({ title: null, guardianText: null })).toEqual({
			title: undefined,
			audience: undefined,
			condition: undefined,
			conditionFacts: undefined,
			needsGuardianSignature: undefined,
			guardianCount: undefined,
			guardianText: null
		});
		expect(settingsSet({ guardianText: 'Wir stimmen zu.' }).guardianText).toBe('Wir stimmen zu.');
		expect(settingsSet({}).guardianText).toBeUndefined();
	});

	it('writes the fact keys beside a condition, and clears both together', () => {
		expect(settingsSet({ condition: { minor: true } })).toMatchObject({
			condition: { minor: true },
			conditionFacts: ['DELEGATE:true', 'SINGLE:true', 'SUPERVISOR:true']
		});
		expect(settingsSet({ condition: null })).toMatchObject({
			condition: null,
			conditionFacts: null
		});
	});
});
