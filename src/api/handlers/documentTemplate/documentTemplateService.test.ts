import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ documentTemplatePubsub: {} }));

const { settingsSet } = await import('./documentTemplateService');

describe('settingsSet', () => {
	it('keeps left out and null fields, except the guardian text, which null clears', () => {
		expect(settingsSet({ title: null, guardianText: null, sortOrder: 2 })).toEqual({
			title: undefined,
			audience: undefined,
			needsGuardianSignature: undefined,
			guardianCount: undefined,
			guardianText: null,
			sortOrder: 2
		});
		expect(settingsSet({ guardianText: 'Wir stimmen zu.' }).guardianText).toBe('Wir stimmen zu.');
		expect(settingsSet({}).guardianText).toBeUndefined();
	});
});
