import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ documentTemplatePubsub: {} }));

const { settingsSet } = await import('./documentTemplateService');

describe('settingsSet', () => {
	it('writes a given title and keeps a left out or null one', () => {
		expect(settingsSet({ title: 'Anmeldung' })).toEqual({ title: 'Anmeldung' });
		expect(settingsSet({ title: null })).toEqual({ title: undefined });
		expect(settingsSet({})).toEqual({ title: undefined });
	});
});
