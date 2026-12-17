import { describe, expect, test } from 'vitest';
import { asksForConferences, matchConferences, MAX_CONFERENCE_MATCHES } from './conferenceResults';

const conference = (id: string, title: string, start: string, state = 'PREPARATION' as const) => ({
	id,
	title,
	state,
	startConference: new Date(start)
});

const conferences = [
	conference('sh', 'MUN-SH 2027', '2027-03-01'),
	conference('bw', 'MUN-BW 2027', '2027-05-01'),
	{ ...conference('old', 'MUN-SH 2025', '2025-03-01'), state: 'POST' as const },
	{ ...conference('older', 'MUN-SH 2024', '2024-03-01'), state: 'POST' as const },
	{ ...conference('now', 'DMUN Berlin', '2026-12-10'), state: 'ACTIVE' as const }
];

const ids = (search: string, currentId = 'none') =>
	matchConferences({ conferences, currentId, search }).map((c) => c.id);

describe('matchConferences', () => {
	test('finds conferences by name, anywhere in the title, from two letters on', () => {
		expect(ids('b')).toEqual([]);
		expect(ids('berlin')).toEqual(['now']);
		expect(ids('MUN-BW')[0]).toBe('bw');
		expect(ids('sh 2025')[0]).toBe('old');
	});

	test('never offers the conference that is open', () => {
		expect(ids('berlin', 'now')).toEqual([]);
		expect(ids('konferenz', 'sh')).not.toContain('sh');
	});

	test('lists every other conference for a word like "Konferenz", coming ones first', () => {
		expect(ids('Konferenz', 'bw')).toEqual(['now', 'sh', 'old', 'older']);
		expect(ids('switch')).toHaveLength(conferences.length);
	});

	test('keeps a list of matches short', () => {
		const many = Array.from({ length: 20 }, (_, i) =>
			conference(`c${i}`, `MUN ${i}`, '2027-01-01')
		);
		expect(matchConferences({ conferences: many, currentId: 'none', search: 'MUN' })).toHaveLength(
			MAX_CONFERENCE_MATCHES
		);
	});
});

describe('asksForConferences', () => {
	test('takes the words and their starts from four letters on', () => {
		expect(asksForConferences('konf')).toBe(true);
		expect(asksForConferences('conference')).toBe(true);
		expect(asksForConferences('con')).toBe(false);
		expect(asksForConferences('conrad')).toBe(false);
	});
});
