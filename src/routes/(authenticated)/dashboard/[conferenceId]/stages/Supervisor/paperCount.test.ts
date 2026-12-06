import { describe, expect, test } from 'vitest';
import { paperCountOf } from './paperCount';

describe('paperCountOf', () => {
	const papers = [
		{ authorParticipantId: 'sven' },
		{ authorParticipantId: 'paula' },
		{ authorParticipantId: 'sven' }
	];

	test("counts the papers whose author is the member's participant row", () => {
		expect(paperCountOf({ papers, conferenceParticipantId: 'sven' })).toBe(2);
		expect(paperCountOf({ papers, conferenceParticipantId: 'paula' })).toBe(1);
	});

	test('a member without papers has none', () => {
		expect(paperCountOf({ papers, conferenceParticipantId: 'mia' })).toBe(0);
		expect(paperCountOf({ papers: [], conferenceParticipantId: 'sven' })).toBe(0);
	});
});
