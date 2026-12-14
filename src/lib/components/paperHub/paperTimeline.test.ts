import { describe, expect, test } from 'vitest';
import {
	paperStatusWeeks,
	paperTimelineChart,
	paperTimelineTable,
	weekStart,
	type TimelineCommittee,
	type TimelinePaper
} from './paperTimeline';

// Mondays of three weeks in a row, and a Wednesday in the third.
const week1 = '2026-03-02T00:00:00.000Z';
const week2 = '2026-03-09T00:00:00.000Z';
const week3 = '2026-03-16T00:00:00.000Z';
const now = new Date('2026-03-18T12:00:00.000Z');

const at = (monday: string, days: number) =>
	new Date(new Date(monday).getTime() + days * 24 * 60 * 60 * 1000).toISOString();

function paper(versions: TimelinePaper['versions']): TimelinePaper {
	return { versions };
}

describe('weekStart', () => {
	test('is the Monday of the week, at midnight UTC', () => {
		expect(weekStart(new Date('2026-03-18T23:30:00.000Z')).toISOString()).toBe(week3);
		expect(weekStart(new Date('2026-03-22T10:00:00.000Z')).toISOString()).toBe(week3);
		expect(weekStart(new Date(week3)).toISOString()).toBe(week3);
	});
});

describe('paperStatusWeeks', () => {
	test('follows a paper from submission through review and revision', () => {
		const committees: TimelineCommittee[] = [
			{
				abbreviation: 'GA',
				papers: [
					paper([
						{
							createdAt: at(week1, 1),
							status: 'SUBMITTED',
							reviews: [{ createdAt: at(week2, 2), statusAfter: 'CHANGES_REQUESTED' }]
						},
						{
							createdAt: at(week3, 1),
							status: 'REVISED',
							reviews: []
						}
					])
				]
			}
		];
		const { weeks, cells } = paperStatusWeeks({ committees, now });
		expect(weeks.map((week) => week.toISOString())).toEqual([week1, week2, week3]);
		expect(cells).toEqual([
			{ committee: 0, week: 0, status: 'SUBMITTED', count: 1 },
			{ committee: 0, week: 1, status: 'CHANGES_REQUESTED', count: 1 },
			{ committee: 0, week: 2, status: 'REVISED', count: 1 }
		]);
	});

	test('dates a verdict to its review, though the review overwrote the version status', () => {
		// As stored: the review set the version's status to its verdict (`createPaperReview`).
		const committees: TimelineCommittee[] = [
			{
				abbreviation: 'GA',
				papers: [
					paper([
						{
							createdAt: at(week1, 0),
							status: 'ACCEPTED',
							reviews: [
								{ createdAt: at(week3, 0), statusBefore: 'SUBMITTED', statusAfter: 'ACCEPTED' }
							]
						}
					])
				]
			}
		];
		const { cells } = paperStatusWeeks({ committees, now });
		expect(cells.map((cell) => [cell.week, cell.status])).toEqual([
			[0, 'SUBMITTED'],
			[1, 'SUBMITTED'],
			[2, 'ACCEPTED']
		]);
	});

	test('without statusBefore, takes the hand-in status a submission gets, not the verdict', () => {
		const committees: TimelineCommittee[] = [
			{
				abbreviation: 'GA',
				papers: [
					paper([
						{
							createdAt: at(week1, 0),
							status: 'CHANGES_REQUESTED',
							reviews: [
								{ createdAt: at(week1, 2), statusBefore: null, statusAfter: 'CHANGES_REQUESTED' }
							]
						},
						{
							createdAt: at(week2, 0),
							status: 'ACCEPTED',
							reviews: [{ createdAt: at(week3, 0), statusBefore: null, statusAfter: 'ACCEPTED' }]
						}
					])
				]
			}
		];
		const { cells } = paperStatusWeeks({ committees, now });
		expect(cells.map((cell) => [cell.week, cell.status])).toEqual([
			[0, 'CHANGES_REQUESTED'],
			[1, 'REVISED'],
			[2, 'ACCEPTED']
		]);
	});

	test('counts a paper from its first version that is not a draft', () => {
		const committees: TimelineCommittee[] = [
			{
				abbreviation: 'SC',
				papers: [
					paper([
						{ createdAt: at(week1, 0), status: 'DRAFT', reviews: [] },
						{
							createdAt: at(week2, 3),
							status: 'SUBMITTED',
							reviews: [{ createdAt: at(week2, 4), statusAfter: 'ACCEPTED' }]
						}
					])
				]
			}
		];
		const { weeks, cells } = paperStatusWeeks({ committees, now });
		expect(weeks[0]?.toISOString()).toBe(week2);
		expect(cells).toEqual([
			{ committee: 0, week: 0, status: 'ACCEPTED', count: 1 },
			{ committee: 0, week: 1, status: 'ACCEPTED', count: 1 }
		]);
	});

	test('ignores reviews that changed no status and keeps only the last weeks', () => {
		const committees: TimelineCommittee[] = [
			{
				abbreviation: 'GA',
				papers: [
					paper([
						{
							createdAt: at(week1, 0),
							status: 'SUBMITTED',
							reviews: [{ createdAt: at(week2, 0), statusAfter: null }]
						}
					])
				]
			}
		];
		const { weeks, cells } = paperStatusWeeks({ committees, now, maxWeeks: 2 });
		expect(weeks.map((week) => week.toISOString())).toEqual([week2, week3]);
		expect(cells.map((cell) => cell.status)).toEqual(['SUBMITTED', 'SUBMITTED']);
	});

	test('leaves a paper out while it stands without a review', () => {
		const committees: TimelineCommittee[] = [
			{
				abbreviation: 'GA',
				papers: [
					paper([
						{
							createdAt: at(week1, 1),
							status: 'NOT_REVIEWED',
							reviews: [
								{
									createdAt: at(week2, 1),
									statusBefore: 'SUBMITTED',
									statusAfter: 'NOT_REVIEWED'
								}
							]
						}
					])
				]
			}
		];
		const { cells } = paperStatusWeeks({ committees, now });
		expect(cells).toEqual([{ committee: 0, week: 0, status: 'SUBMITTED', count: 1 }]);
	});

	test('has no weeks while nothing was handed in', () => {
		const committees: TimelineCommittee[] = [
			{
				abbreviation: 'GA',
				papers: [paper([{ createdAt: at(week1, 0), status: 'DRAFT', reviews: [] }])]
			}
		];
		expect(paperStatusWeeks({ committees, now })).toEqual({ weeks: [], cells: [] });
	});
});

describe('paperTimelineChart', () => {
	test('stacks one series per status and leaves out committees without papers', () => {
		const chart = paperTimelineChart({
			committees: [
				{ abbreviation: 'NSA', papers: [] },
				{
					abbreviation: 'GA',
					papers: [paper([{ createdAt: at(week3, 0), status: 'SUBMITTED', reviews: [] }])]
				}
			],
			now,
			labels: {
				week: (monday) => monday.toISOString().slice(0, 10),
				status: (status) => status,
				committees: 'Committees',
				weeks: 'Weeks',
				papers: 'Papers'
			},
			colors: { ACCEPTED: 'g', REVISED: 'b', SUBMITTED: 'y', CHANGES_REQUESTED: 'r' }
		});
		expect(chart.xLabels).toEqual(['GA']);
		expect(chart.yLabels).toEqual(['2026-03-16']);
		expect(chart.series.map((series) => [series.name, series.data])).toEqual([
			['ACCEPTED', []],
			['REVISED', []],
			['SUBMITTED', [{ x: 0, y: 0, value: 1 }]],
			['CHANGES_REQUESTED', []]
		]);
	});
});

describe('paperTimelineTable', () => {
	test('lists each committee per week, newest first, with the week total', () => {
		const rows = paperTimelineTable({
			committees: [
				{
					abbreviation: 'GA',
					papers: [
						paper([{ createdAt: at(week2, 0), status: 'SUBMITTED', reviews: [] }]),
						paper([{ createdAt: at(week3, 0), status: 'SUBMITTED', reviews: [] }])
					]
				},
				{
					abbreviation: 'SC',
					papers: [paper([{ createdAt: at(week3, 1), status: 'ACCEPTED', reviews: [] }])]
				},
				{ abbreviation: 'NSA', papers: [] }
			],
			now
		});
		// Counts in the order of TIMELINE_STATUSES: accepted, revised, submitted, changes requested.
		expect(rows.map((row) => row.week.toISOString())).toEqual([week3, week2]);
		expect(rows[0]?.committees).toEqual([
			{ abbreviation: 'GA', counts: [0, 0, 2, 0] },
			{ abbreviation: 'SC', counts: [1, 0, 0, 0] }
		]);
		expect(rows[0]?.total).toEqual([1, 0, 2, 0]);
		expect(rows[1]?.committees).toEqual([{ abbreviation: 'GA', counts: [0, 0, 1, 0] }]);
	});
});
