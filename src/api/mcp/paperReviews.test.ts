import { buildClientSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schema as introspection } from '#lib/api/rumbleClient/schema';
import { REDACTED } from './classification';
import { createAppLinks } from './appLinks';
import { PAPER_REVIEWS_QUERY, paperReviews, paperReviewsDataSchema } from './paperReviews';
import { checkedQuery } from './toolResults';

const document = (text: string) => ({
	type: 'doc',
	content: [
		{ type: 'paragraph', content: [{ type: 'text', text, marks: [{ type: 'bold' }] }] },
		{
			type: 'bulletList',
			content: [
				{
					type: 'listItem',
					content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Quellen ergänzen' }] }]
				}
			]
		}
	]
});

const data = paperReviewsDataSchema.parse({
	paper: {
		id: 'p1',
		type: 'POSITION_PAPER',
		status: 'REVISED',
		agendaItemId: 'a1',
		delegation: {
			id: 'd1',
			assignedRole: { kind: 'NATION', name: null, nation: { alpha3Code: 'KEN' } }
		},
		versions: [
			{
				version: 2,
				status: 'REVISED',
				createdAt: '2026-11-10T10:00:00.000Z',
				reviews: []
			},
			{
				version: 1,
				status: 'CHANGES_REQUESTED',
				createdAt: '2026-11-01T10:00:00.000Z',
				reviews: [
					{
						id: 'r2',
						createdAt: '2026-11-04T10:00:00.000Z',
						reviewerId: 'u-other',
						statusBefore: 'CHANGES_REQUESTED',
						statusAfter: 'CHANGES_REQUESTED',
						anonymousAs: null,
						maskedComments: REDACTED
					},
					{
						id: 'r1',
						createdAt: '2026-11-02T10:00:00.000Z',
						reviewerId: 'u-me',
						statusBefore: 'SUBMITTED',
						statusAfter: 'CHANGES_REQUESTED',
						anonymousAs: 'SECRETARIAT',
						maskedComments: document(`Grüße, ${REDACTED}`)
					}
				]
			}
		]
	}
});

describe('paperReviews', () => {
	const links = createAppLinks({ origin: 'https://delegator.example.org', conferenceId: 'c1' });
	const answer = paperReviews({ data, userId: 'u-me', links });

	it('answers the paper with its versions and reviews oldest first', () => {
		expect(answer?.paper).toMatchObject({
			paperId: 'p1',
			url: 'https://delegator.example.org/dashboard/c1/paperhub/p1',
			role: 'KEN',
			latestVersion: 2
		});
		expect(answer?.reviews).toBe(2);
		expect(answer?.versions.map((version) => version.version)).toEqual([1, 2]);
		expect(answer?.versions[0].reviews.map((review) => review.reviewId)).toEqual(['r1', 'r2']);
	});

	it('gives the masked text as Markdown and who wrote it relative to the caller', () => {
		expect(answer?.versions[0].reviews[0]).toMatchObject({
			byYou: true,
			publishedAs: 'SECRETARIAT',
			statusAfter: 'CHANGES_REQUESTED',
			text: `**Grüße, ${REDACTED.replace(/[[\]]/g, '\\$&')}**\n\n- Quellen ergänzen`,
			textWithheld: false
		});
	});

	it('withholds a text that could not be masked', () => {
		expect(answer?.versions[0].reviews[1]).toMatchObject({
			byYou: false,
			text: null,
			textWithheld: true
		});
	});

	it('answers nothing for a paper the caller cannot read', () => {
		expect(paperReviews({ data: { paper: null }, userId: 'u-me' })).toBeUndefined();
	});

	it('asks a query the API accepts', () => {
		expect(() =>
			checkedQuery({
				schema: buildClientSchema(introspection),
				query: PAPER_REVIEWS_QUERY,
				variables: { paperId: 'p1' }
			})
		).not.toThrow();
	});
});
