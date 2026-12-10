import { beforeEach, describe, expect, it } from 'vitest';
import { overwriteGetLocale } from '#lib/paraglide/runtime';
import {
	asksBeforeWriting,
	draftsByPaper,
	hoursAgo,
	inProgressLines,
	overtakenByReview
} from './reviewsInProgress';

beforeEach(() => overwriteGetLocale(() => 'de'));

const now = new Date('2026-12-10T12:30:00.000Z');

describe('hoursAgo', () => {
	it('says "within the last hour", then hours, then days', () => {
		expect(hoursAgo({ time: '2026-12-10T12:00:00.000Z', now })).toBe('in der letzten Stunde');
		expect(hoursAgo({ time: '2026-12-10T09:00:00.000Z', now })).toBe('vor 3 Stunden');
		expect(hoursAgo({ time: new Date('2026-12-08T09:00:00.000Z'), now })).toBe('vor 2 Tagen');
	});
});

describe('inProgressLines', () => {
	it('names the reviewer and says since when, without saying how the draft was written', () => {
		const [line] = inProgressLines({
			drafts: [
				{
					reviewerGivenName: 'anna',
					reviewerFamilyName: 'muster',
					startedAt: '2026-12-10T09:00:00.000Z',
					lastChangedAt: '2026-12-10T12:00:00.000Z'
				}
			],
			now
		});
		expect(line).toBe(
			'Anna Muster arbeitet an einem Review (begonnen vor 3 Stunden, zuletzt geändert in der letzten Stunde)'
		);
		expect(line).not.toMatch(/KI|Assistent|AI|MCP/);
	});
});

describe('draftsByPaper', () => {
	it('groups the drafts per paper', () => {
		const grouped = draftsByPaper([
			{ paperId: 'a', reviewerId: '1' },
			{ paperId: 'b', reviewerId: '2' },
			{ paperId: 'a', reviewerId: '3' }
		]);
		expect(grouped.get('a')?.map((d) => d.reviewerId)).toEqual(['1', '3']);
		expect(grouped.has('c')).toBe(false);
	});
});

describe('asksBeforeWriting', () => {
	it('asks before a first draft of a paper somebody else works on', () => {
		expect(asksBeforeWriting({ othersWorking: 1, hasOwnDraft: false, startedAnyway: false })).toBe(
			true
		);
	});

	it('does not ask with a draft of one’s own, once chosen, or where nobody else works', () => {
		expect(asksBeforeWriting({ othersWorking: 1, hasOwnDraft: true, startedAnyway: false })).toBe(
			false
		);
		expect(asksBeforeWriting({ othersWorking: 1, hasOwnDraft: false, startedAnyway: true })).toBe(
			false
		);
		expect(asksBeforeWriting({ othersWorking: 0, hasOwnDraft: false, startedAnyway: false })).toBe(
			false
		);
	});
});

describe('overtakenByReview', () => {
	const draftStartedAt = '2026-12-10T09:00:00.000Z';

	it('tells of a review sent after the draft was begun', () => {
		expect(
			overtakenByReview({ draftStartedAt, reviewTimes: [new Date('2026-12-10T10:00:00.000Z')] })
		).toBe(true);
	});

	it('ignores earlier reviews, and without a draft', () => {
		expect(overtakenByReview({ draftStartedAt, reviewTimes: ['2026-12-09T10:00:00.000Z'] })).toBe(
			false
		);
		expect(
			overtakenByReview({ draftStartedAt: undefined, reviewTimes: ['2026-12-11T10:00:00.000Z'] })
		).toBe(false);
	});
});
