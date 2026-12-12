import { describe, expect, test, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
const pubsub = vi.hoisted(() => {
	const channel = () => ({ created: vi.fn(), updated: vi.fn(), removed: vi.fn() });
	return {
		paperPubsub: channel(),
		paperVersionPubsub: channel(),
		paperReviewPubsub: channel(),
		paperReviewDraftPubsub: channel()
	};
});
vi.mock('#api/pubsub', () => pubsub);
// Telling the committee is paperSubmissionNotice's, which reaches the mail and Slack
vi.mock('./paperSubmissionNotice', () => ({ announcePaperSubmission: () => undefined }));
import type * as schema from '#api/db/schema/index';
import {
	announcePaperRemoved,
	authorStatusSchema,
	editorDocumentSchema,
	groupPapersByCommittee,
	handsVersionIn,
	newPaperRows,
	pickNextPaper,
	newPaperStatusSchema,
	paperSubmissionChanges,
	reviewStatsFrom
} from './paperService';

const now = new Date('2026-02-01T12:00:00Z');
const earlier = new Date('2026-01-01T12:00:00Z');

const unreviewed = {
	status: 'DRAFT' as const,
	firstSubmittedAt: null,
	versions: [{ reviews: [] }]
};
const reviewed = {
	status: 'CHANGES_REQUESTED' as const,
	firstSubmittedAt: earlier,
	versions: [
		{ reviews: [] },
		{ reviews: [{ createdAt: earlier, statusAfter: 'CHANGES_REQUESTED' as const }] }
	]
};
/** Its last review sent it back without feedback. */
const sentBack = {
	...reviewed,
	status: 'NOT_REVIEWED' as const,
	versions: [
		...reviewed.versions,
		{ reviews: [{ createdAt: now, statusAfter: 'NOT_REVIEWED' as const }] }
	]
};

describe('paperSubmissionChanges', () => {
	test('marks the first submission', () => {
		expect(
			paperSubmissionChanges({ paper: unreviewed, requestedStatus: 'SUBMITTED', now })
		).toEqual({
			status: 'SUBMITTED',
			firstSubmittedAt: now
		});
	});

	test('does not mark a draft as submitted', () => {
		expect(paperSubmissionChanges({ paper: unreviewed, requestedStatus: 'DRAFT', now })).toEqual({
			status: 'DRAFT',
			firstSubmittedAt: undefined
		});
	});

	test('keeps the status when none is given, as a reviewer editing the text does', () => {
		expect(paperSubmissionChanges({ paper: unreviewed, requestedStatus: null, now })).toEqual({
			status: 'DRAFT',
			firstSubmittedAt: undefined
		});
		expect(
			paperSubmissionChanges({
				paper: { ...reviewed, status: 'ACCEPTED' },
				requestedStatus: undefined,
				now
			})
		).toEqual({ status: 'ACCEPTED', firstSubmittedAt: undefined });
	});

	test('stamps a paper that is out without its date, whatever left it so', () => {
		expect(
			paperSubmissionChanges({
				paper: { ...unreviewed, status: 'SUBMITTED' },
				requestedStatus: undefined,
				now
			})
		).toEqual({ status: 'SUBMITTED', firstSubmittedAt: now });
	});

	test('keeps the date of an earlier first submission', () => {
		expect(
			paperSubmissionChanges({
				paper: { ...unreviewed, firstSubmittedAt: earlier },
				requestedStatus: 'SUBMITTED',
				now
			})
		).toEqual({ status: 'SUBMITTED', firstSubmittedAt: undefined });
	});

	test('counts a resubmission of a reviewed paper as revised', () => {
		expect(
			paperSubmissionChanges({ paper: reviewed, requestedStatus: 'SUBMITTED', now }).status
		).toBe('REVISED');
		expect(
			paperSubmissionChanges({ paper: reviewed, requestedStatus: 'REVISED', now }).status
		).toBe('REVISED');
	});

	test('counts handing a paper in again after a review without feedback as a new submission', () => {
		expect(
			paperSubmissionChanges({ paper: sentBack, requestedStatus: 'SUBMITTED', now }).status
		).toBe('SUBMITTED');
		expect(
			paperSubmissionChanges({ paper: sentBack, requestedStatus: 'REVISED', now }).status
		).toBe('SUBMITTED');
		// saving the text keeps it sent back
		expect(
			paperSubmissionChanges({ paper: sentBack, requestedStatus: undefined, now }).status
		).toBe('NOT_REVIEWED');
	});

	test('stays a new submission after a draft save in between', () => {
		expect(
			paperSubmissionChanges({
				paper: { ...sentBack, status: 'DRAFT' },
				requestedStatus: 'SUBMITTED',
				now
			}).status
		).toBe('SUBMITTED');
	});

	test('counts a revision again once an ordinary review followed the one without feedback', () => {
		const reviewedAgain = {
			...sentBack,
			versions: [
				...sentBack.versions,
				{
					reviews: [
						{
							createdAt: new Date('2026-03-01T12:00:00Z'),
							statusAfter: 'CHANGES_REQUESTED' as const
						}
					]
				}
			]
		};
		expect(
			paperSubmissionChanges({ paper: reviewedAgain, requestedStatus: 'SUBMITTED', now }).status
		).toBe('REVISED');
	});

	test('never lets a client claim a revision of an unreviewed paper', () => {
		expect(
			paperSubmissionChanges({ paper: unreviewed, requestedStatus: 'REVISED', now }).status
		).toBe('SUBMITTED');
	});

	test('lets the author take a paper back to a draft', () => {
		expect(paperSubmissionChanges({ paper: reviewed, requestedStatus: 'DRAFT', now }).status).toBe(
			'DRAFT'
		);
	});
});

describe('authorStatusSchema', () => {
	test('refuses the verdicts, which only reviews hand out', () => {
		expect(authorStatusSchema.safeParse('ACCEPTED').success).toBe(false);
		expect(authorStatusSchema.safeParse('CHANGES_REQUESTED').success).toBe(false);
		expect(authorStatusSchema.safeParse('REVISED').success).toBe(true);
	});

	test('takes only a draft or a submission for a new paper', () => {
		expect(newPaperStatusSchema.safeParse('DRAFT').success).toBe(true);
		expect(newPaperStatusSchema.safeParse('SUBMITTED').success).toBe(true);
		expect(newPaperStatusSchema.safeParse('REVISED').success).toBe(false);
	});
});

describe('newPaperRows', () => {
	const base = {
		authorParticipantId: 'author',
		delegationId: 'del',
		type: 'POSITION_PAPER' as const
	};

	test('stamps a paper that goes straight out as submitted', () => {
		const rows = newPaperRows({
			args: { ...base, status: 'SUBMITTED', content: { text: 'x' } },
			now
		});
		expect(rows.paper).toEqual({
			authorParticipantId: 'author',
			delegationId: 'del',
			agendaItemId: undefined,
			type: 'POSITION_PAPER',
			status: 'SUBMITTED',
			firstSubmittedAt: now
		});
		expect(rows.version).toEqual({ content: { text: 'x' }, status: 'SUBMITTED', version: 1 });
	});

	test('leaves a draft unstamped, on the same status as its first version', () => {
		const rows = newPaperRows({
			args: { ...base, status: 'DRAFT', agendaItemId: null, content: {} },
			now
		});
		expect(rows.paper).toMatchObject({
			agendaItemId: undefined,
			status: 'DRAFT',
			firstSubmittedAt: undefined
		});
		expect(rows.version).toEqual({ content: {}, status: 'DRAFT', version: 1 });
		expect(
			newPaperRows({ args: { ...base, status: 'DRAFT', agendaItemId: 'a', content: {} }, now })
				.paper
		).toMatchObject({
			agendaItemId: 'a',
			status: 'DRAFT',
			firstSubmittedAt: undefined
		});
	});
});

describe('reviewStatsFrom', () => {
	const review = (reviewerId: string, paperId: string) => ({
		reviewerId,
		paperVersion: { paperId }
	});

	test('counts the papers someone reviewed first, and their reviews after someone else', () => {
		const reviews = [
			review('me', 'p1'),
			review('other', 'p2'),
			review('me', 'p2'),
			review('me', 'p1'),
			review('other', 'p3')
		];
		expect(reviewStatsFrom({ reviews, callerId: 'me' })).toEqual({
			firstReviews: 1,
			followUpReviews: 2,
			totalReviews: 3
		});
		expect(reviewStatsFrom({ reviews, callerId: 'other' })).toEqual({
			firstReviews: 2,
			followUpReviews: 0,
			totalReviews: 2
		});
	});

	test('has nothing for someone who never reviewed', () => {
		expect(reviewStatsFrom({ reviews: [review('other', 'p1')], callerId: 'me' })).toEqual({
			firstReviews: 0,
			followUpReviews: 0,
			totalReviews: 0
		});
	});
});

describe('groupPapersByCommittee', () => {
	const stamps = { createdAt: now, updatedAt: now };
	const committee = (id: string): typeof schema.committee.$inferSelect => ({
		id,
		...stamps,
		name: id,
		abbreviation: id,
		conferenceId: 'c',
		numOfSeatsPerDelegation: 1,
		resolutionHeadline: null,
		regionalBaseline: 'UN_MEMBERS',
		regionalBaselineTargets: []
	});
	const agendaItem = (id: string, of: typeof schema.committee.$inferSelect | null) => ({
		id,
		...stamps,
		title: id,
		teaserText: null,
		committeeId: of?.id ?? 'gone',
		reviewHelpStatus: 'UNSPECIFIED' as const,
		discussionPoints: [],
		committee: of
	});
	const paper = (id: string, item: ReturnType<typeof agendaItem> | null) => ({
		id,
		...stamps,
		authorParticipantId: 'author',
		delegationId: 'del',
		status: 'SUBMITTED' as const,
		agendaItemId: item?.id ?? null,
		type: 'POSITION_PAPER' as const,
		firstSubmittedAt: null,
		agendaItem: item
	});

	test('nests papers by committee, then agenda item, in the order they come', () => {
		const ga = committee('GA');
		const sc = committee('SC');
		const climate = agendaItem('climate', ga);
		const water = agendaItem('water', ga);
		const peace = agendaItem('peace', sc);
		const groups = groupPapersByCommittee([
			paper('p1', climate),
			paper('p2', peace),
			paper('p3', water),
			paper('p4', climate)
		]);
		expect(
			groups.map((group) => [
				group.committee.id,
				group.agendaItems.map((item) => [item.agendaItem.id, item.papers.map((p) => p.id)])
			])
		).toEqual([
			[
				'GA',
				[
					['climate', ['p1', 'p4']],
					['water', ['p3']]
				]
			],
			['SC', [['peace', ['p2']]]]
		]);
	});

	test('skips papers without an agenda item or whose agenda item has no committee', () => {
		expect(
			groupPapersByCommittee([paper('intro', null), paper('orphan', agendaItem('x', null))])
		).toEqual([]);
	});
});

describe('editorDocumentSchema', () => {
	const doc = { type: 'doc', content: [{ type: 'paragraph' }] };

	test('keeps a document sent as an object', () => {
		expect(editorDocumentSchema.parse(doc)).toEqual(doc);
	});

	test('parses a document sent as a JSON string, so it is never stored as one', () => {
		expect(editorDocumentSchema.parse(JSON.stringify(doc))).toEqual(doc);
	});

	test('refuses a string that is not JSON, and JSON that is no document', () => {
		expect(editorDocumentSchema.safeParse('{"type":').success).toBe(false);
		expect(editorDocumentSchema.safeParse('"text"').success).toBe(false);
		expect(editorDocumentSchema.safeParse(42).success).toBe(false);
	});
});

describe('handsVersionIn', () => {
	test('is a submission or resubmission by the author', () => {
		expect(handsVersionIn('SUBMITTED')).toBe(true);
		expect(handsVersionIn('REVISED')).toBe(true);
	});

	test('is no draft and no edit keeping the status', () => {
		expect(handsVersionIn('DRAFT')).toBe(false);
		expect(handsVersionIn(undefined)).toBe(false);
		expect(handsVersionIn(null)).toBe(false);
	});
});

describe('pickNextPaper', () => {
	// least recently touched first, as the query loads them
	const papers = [
		{ id: 'revised-old', status: 'REVISED' as const },
		{ id: 'submitted-old', status: 'SUBMITTED' as const },
		{ id: 'revised-drafted', status: 'REVISED' as const },
		{ id: 'submitted-drafted', status: 'SUBMITTED' as const }
	];

	test('takes a paper an assistant drafted the review for first, the oldest of them', () => {
		expect(
			pickNextPaper({
				papers,
				assistantDraftPaperIds: new Set(['submitted-drafted', 'revised-drafted'])
			})
		).toBe('revised-drafted');
	});

	test('without drafts, a never-reviewed submission before a revision', () => {
		expect(pickNextPaper({ papers, assistantDraftPaperIds: new Set() })).toBe('submitted-old');
	});

	test('falls back to the oldest revision, and to nothing', () => {
		expect(
			pickNextPaper({ papers: [papers[0], papers[2]], assistantDraftPaperIds: new Set() })
		).toBe('revised-old');
		expect(pickNextPaper({ papers: [], assistantDraftPaperIds: new Set() })).toBeUndefined();
	});
});

describe('announcePaperRemoved', () => {
	test('announces the paper and everything that went with it, review drafts included', () => {
		announcePaperRemoved();
		expect(pubsub.paperPubsub.removed).toHaveBeenCalled();
		expect(pubsub.paperVersionPubsub.removed).toHaveBeenCalled();
		expect(pubsub.paperReviewPubsub.removed).toHaveBeenCalled();
		// The drafts cascade with the paper; without this a reviewer's open draft stays on screen
		expect(pubsub.paperReviewDraftPubsub.removed).toHaveBeenCalled();
	});
});
