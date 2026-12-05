import { describe, expect, it } from 'vitest';
import { migratedAnswers } from './conversion';
import { ID, mediaDocument } from './testContent';

const facts = { minor: false, participation: 'SINGLE' } as const;

describe('migratedAnswers', () => {
	it('answers the fields that carry a meaning from what was agreed', () => {
		const answers = migratedAnswers({
			content: mediaDocument(),
			facts,
			agreed: (meaning) => meaning === 'mediaPhoto' || meaning === 'mediaSocial'
		});
		expect(answers[ID.photo]).toBe(true);
		expect(answers[ID.press]).toBe(false);
		expect(answers[ID.channel]).toEqual([ID.optSocial]);
	});

	it('drops answers to fields hidden by an earlier no', () => {
		const answers = migratedAnswers({ content: mediaDocument(), facts, agreed: () => false });
		expect(answers[ID.photo]).toBe(false);
		expect(answers[ID.press]).toBeUndefined();
	});
});
