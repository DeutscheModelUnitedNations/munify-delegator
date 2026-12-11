import { describe, expect, it } from 'vitest';
import { paperQuestionInboxes } from './paperQuestionInboxes';

const inboxes = [
	{ inbox: 'TRUSTED_PERSON' as const, committeeId: null },
	{ inbox: 'PARTICIPANT_CARE' as const, committeeId: null },
	{ inbox: 'CONSULTANT' as const, committeeId: 'ga' },
	{ inbox: 'CHAIR' as const, committeeId: 'sc' },
	{ inbox: 'CHAIR' as const, committeeId: 'ga' },
	{ inbox: 'ROLE_SUPPORT' as const, committeeId: null }
];

describe('paperQuestionInboxes', () => {
	it("offers the paper committee's chairs and consultants, then participant care", () => {
		expect(paperQuestionInboxes({ inboxes, committeeId: 'ga' })).toEqual([
			{ inbox: 'CHAIR', committeeId: 'ga' },
			{ inbox: 'CONSULTANT', committeeId: 'ga' },
			{ inbox: 'PARTICIPANT_CARE', committeeId: null }
		]);
	});

	it('leaves out other committees, trusted persons and role support', () => {
		const picked = paperQuestionInboxes({ inboxes, committeeId: 'sc' });
		expect(picked.map((option) => option.inbox)).toEqual(['CHAIR', 'PARTICIPANT_CARE']);
		expect(picked[0].committeeId).toBe('sc');
	});

	it('offers only participant care for a paper without an agenda item', () => {
		expect(paperQuestionInboxes({ inboxes, committeeId: null })).toEqual([
			{ inbox: 'PARTICIPANT_CARE', committeeId: null }
		]);
	});

	it('offers nothing when no inbox reaches the author', () => {
		expect(paperQuestionInboxes({ inboxes: [], committeeId: 'ga' })).toEqual([]);
	});
});
