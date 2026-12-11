import { describe, expect, test, vi } from 'vitest';

vi.mock('#lib/paraglide/runtime', () => ({ getLocale: () => 'de' }));
vi.mock('#lib/paraglide/messages', () => ({
	m: {
		seoConferenceDescription: (p: Record<string, string>) =>
			`${p.title}|${p.start}|${p.end}|${p.location}|${p.deadline}`,
		seoConferenceLocation: ({ location }: { location: string }) => ` in ${location}`
	}
}));

const { conferenceDescription, isIndexableConference } = await import('./conferenceSeo');

const conference = {
	title: 'MUN-SH 2027',
	longTitle: null,
	location: 'Kiel',
	startConference: new Date('2027-03-25T23:30:00Z'),
	endConference: new Date('2027-03-28T12:00:00Z'),
	applicationDeadline: new Date('2027-01-15T12:00:00Z'),
	state: 'PARTICIPANT_REGISTRATION'
};

describe('conferenceDescription', () => {
	test('names dates in German time, the place and the deadline', () => {
		expect(conferenceDescription(conference)).toBe(
			'MUN-SH 2027|26. März 2027|28. März 2027| in Kiel|15. Januar 2027'
		);
	});

	test('leaves the place out when unknown and prefers the long title', () => {
		expect(
			conferenceDescription({ ...conference, location: null, longTitle: 'Model UN SH' })
		).toMatch(/^Model UN SH\|.*\|\|/);
	});
});

describe('isIndexableConference', () => {
	test.each([
		['PRE', false],
		['PARTICIPANT_REGISTRATION', true],
		['PREPARATION', true],
		['ACTIVE', false],
		['POST', false]
	])('a conference in %s is indexed: %s', (state, expected) => {
		expect(isIndexableConference({ state })).toBe(expected);
	});
});
