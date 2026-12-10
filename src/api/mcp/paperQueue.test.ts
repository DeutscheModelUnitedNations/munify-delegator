import { buildClientSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schema as introspection } from '#lib/api/rumbleClient/schema';
import { createAppLinks } from './appLinks';
import { PAPER_QUEUE_QUERY, paperQueue, paperQueueDataSchema } from './paperQueue';
import { checkedQuery } from './toolResults';

function paper({
	id,
	status = 'SUBMITTED',
	type = 'POSITION_PAPER',
	role = 'KEN',
	versions = [{ version: 1, createdAt: '2026-11-01T10:00:00.000Z', reviews: [] }]
}: {
	id: string;
	status?: string;
	type?: string;
	role?: string;
	versions?: {
		version: number;
		createdAt: string;
		reviews: { id: string; createdAt: string; statusAfter: string | null }[];
	}[];
}) {
	return {
		id,
		type,
		status,
		firstSubmittedAt: versions[0]?.createdAt ?? null,
		delegation: {
			id: `d-${id}`,
			assignedRole: { kind: 'NATION', name: null, nation: { alpha3Code: role } }
		},
		versions
	};
}

const committee = { id: 'sr', abbreviation: 'SR' };
const agendaItem = { id: 'a1', title: 'Klima', reviewHelpStatus: 'UNSPECIFIED' };

const data = paperQueueDataSchema.parse({
	findPapersGroupedByCommittee: [
		{
			committee,
			agendaItems: [
				{
					agendaItem,
					papers: [
						paper({
							id: 'late',
							versions: [{ version: 1, createdAt: '2026-11-05T10:00:00.000Z', reviews: [] }]
						}),
						paper({ id: 'early', role: 'DEU' }),
						paper({
							id: 'revised',
							status: 'REVISED',
							role: 'FRA',
							versions: [
								{
									version: 1,
									createdAt: '2026-10-01T10:00:00.000Z',
									reviews: [
										{
											id: 'r1',
											createdAt: '2026-10-02T10:00:00.000Z',
											statusAfter: 'CHANGES_REQUESTED'
										}
									]
								},
								{ version: 2, createdAt: '2026-11-03T10:00:00.000Z', reviews: [] }
							]
						}),
						paper({ id: 'accepted', status: 'ACCEPTED' })
					]
				}
			]
		}
	],
	findIntroductionPapers: [
		paper({
			id: 'intro',
			type: 'INTRODUCTION_PAPER',
			versions: [{ version: 1, createdAt: '2026-11-04T10:00:00.000Z', reviews: [] }]
		})
	],
	myPaperReviewDrafts: [
		{ paperId: 'early', updatedAt: new Date('2026-11-06T10:00:00.000Z'), lastEditedVia: 'MCP' }
	],
	reviewDraftsInProgress: [
		{
			paperId: 'late',
			startedAt: '2026-11-06T09:00:00.000Z',
			lastChangedAt: '2026-11-06T11:00:00.000Z'
		}
	]
});

const ids = (result: ReturnType<typeof paperQueue>) => result.papers.map((row) => row.paperId);

describe('paperQueue', () => {
	it('lists the papers waiting for a review, the longest waiting first', () => {
		const result = paperQueue({ data, filter: {}, offset: 0, limit: 10 });
		expect(ids(result)).toEqual(['early', 'revised', 'intro', 'late']);
		expect(result.summary).toEqual({
			papers: 5,
			byStatus: { SUBMITTED: 3, REVISED: 1, ACCEPTED: 1 },
			waitingByCommittee: { SR: 3, 'introduction papers': 1 },
			myDrafts: 1,
			inProgressByOthers: 1
		});
	});

	it('answers where a paper belongs, its version, reviews and the caller’s draft', () => {
		const links = createAppLinks({ origin: 'https://delegator.example.org', conferenceId: 'c1' });
		const [early, revised] = paperQueue({ data, filter: {}, offset: 0, limit: 2, links }).papers;
		expect(early).toMatchObject({
			paperId: 'early',
			url: 'https://delegator.example.org/dashboard/c1/paperhub/early',
			committee,
			agendaItem,
			role: 'DEU',
			version: 1,
			firstReview: true,
			lastReview: null,
			myDraft: { updatedAt: '2026-11-06T10:00:00.000Z', lastEditedVia: 'MCP' },
			othersWorkingOnIt: []
		});
		expect(revised).toMatchObject({
			version: 2,
			waitingSince: '2026-11-03T10:00:00.000Z',
			reviews: 1,
			firstReview: false,
			lastReview: {
				version: 1,
				reviewedAt: '2026-10-02T10:00:00.000Z',
				statusAfter: 'CHANGES_REQUESTED'
			},
			myDraft: null
		});
	});

	it('filters by committee, type, status, role and own drafts', () => {
		const queue = (filter: Parameters<typeof paperQueue>[0]['filter']) =>
			ids(paperQueue({ data, filter, offset: 0, limit: 10 }));
		expect(queue({ committeeId: 'sr' })).toEqual(['early', 'revised', 'late']);
		expect(queue({ type: 'INTRODUCTION_PAPER' })).toEqual(['intro']);
		expect(queue({ status: ['ACCEPTED'] })).toEqual(['accepted']);
		expect(queue({ role: 'fra' })).toEqual(['revised']);
		expect(queue({ withoutMyDraft: true })).toEqual(['revised', 'intro', 'late']);
		expect(queue({ withoutOthersDrafts: true })).toEqual(['early', 'revised', 'intro']);
		expect(queue({ agendaItemId: 'other' })).toEqual([]);
	});

	it('takes a review without a verdict', () => {
		const withoutVerdict = paperQueueDataSchema.parse({
			findPapersGroupedByCommittee: [],
			findIntroductionPapers: [
				paper({
					id: 'old',
					versions: [
						{
							version: 1,
							createdAt: '2026-10-01T10:00:00.000Z',
							reviews: [{ id: 'r', createdAt: '2026-10-02T10:00:00.000Z', statusAfter: null }]
						}
					]
				})
			],
			myPaperReviewDrafts: [],
			reviewDraftsInProgress: []
		});
		const [old] = paperQueue({ data: withoutVerdict, filter: {}, offset: 0, limit: 1 }).papers;
		expect(old.lastReview).toMatchObject({ version: 1, statusAfter: null });
	});

	it('tells who else is working on a paper only by when, naming nobody', () => {
		const late = paperQueue({ data, filter: {}, offset: 0, limit: 10 }).papers.find(
			(row) => row.paperId === 'late'
		);
		expect(late?.othersWorkingOnIt).toEqual([
			{ startedAt: '2026-11-06T09:00:00.000Z', lastChangedAt: '2026-11-06T11:00:00.000Z' }
		]);
	});

	it('pages the list', () => {
		const result = paperQueue({ data, filter: {}, offset: 1, limit: 2 });
		expect(result.matching).toBe(4);
		expect(ids(result)).toEqual(['revised', 'intro']);
	});

	it('asks a query the API accepts', () => {
		expect(() =>
			checkedQuery({
				schema: buildClientSchema(introspection),
				query: PAPER_QUEUE_QUERY,
				variables: { conferenceId: 'c1' }
			})
		).not.toThrow();
	});
});
