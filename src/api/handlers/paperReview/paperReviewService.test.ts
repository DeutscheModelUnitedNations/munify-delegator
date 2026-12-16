import { describe, expect, test, vi } from 'vitest';

const findMany = vi.hoisted(() => vi.fn());
vi.mock('#api/db/db', async () => ({
	db: { query: { paperReview: { findMany } } },
	schema: await import('#api/db/schema/index')
}));
vi.mock('#api/handlers/paper/paperSubmissionNotice', () => ({ announcePaperChange: vi.fn() }));
vi.mock('#api/pubsub', () => ({}));

const {
	maskedReviewComments,
	noReviewArgsSchema,
	noReviewColumns,
	noReviewOfArgs,
	reviewAnonymityArgsSchema,
	reviewAnonymousNameSchema
} = await import('./paperReviewService');

describe('reviewAnonymousNameSchema', () => {
	test('trims the name', () => {
		expect(reviewAnonymousNameSchema.parse('  Vorsitz GV ')).toBe('Vorsitz GV');
	});

	test('refuses an empty or overlong name', () => {
		expect(reviewAnonymousNameSchema.safeParse('   ').success).toBe(false);
		expect(reviewAnonymousNameSchema.safeParse('x'.repeat(81)).success).toBe(false);
	});

	test('lets an absent name through, as a review without one sends', () => {
		expect(reviewAnonymousNameSchema.safeParse(undefined).success).toBe(true);
		expect(reviewAnonymousNameSchema.safeParse(null).success).toBe(true);
	});
});

describe('reviewAnonymityArgsSchema', () => {
	const parse = (args: Record<string, unknown>) =>
		reviewAnonymityArgsSchema.safeParse({ paperId: 'p1', ...args });

	test('takes a typed name with CUSTOM and keeps the other arguments', () => {
		const result = parse({ anonymousAs: 'CUSTOM', anonymousName: 'Vorsitz' });
		expect(result.success).toBe(true);
		expect(result.data).toMatchObject({ paperId: 'p1', anonymousName: 'Vorsitz' });
	});

	test('takes a team name or no anonymity without a typed name', () => {
		expect(parse({ anonymousAs: 'SECRETARIAT' }).success).toBe(true);
		expect(parse({}).success).toBe(true);
	});

	test('refuses CUSTOM without a name, and a name without CUSTOM', () => {
		expect(parse({ anonymousAs: 'CUSTOM' }).success).toBe(false);
		expect(parse({ anonymousAs: 'SECRETARIAT', anonymousName: 'Vorsitz' }).success).toBe(false);
		expect(parse({ anonymousName: 'Vorsitz' }).success).toBe(false);
	});
});

describe('maskedReviewComments', () => {
	const comments = (text: string) => ({
		type: 'doc',
		content: [{ type: 'paragraph', content: [{ type: 'text', text }] }]
	});
	const textOf = (document: unknown) => JSON.stringify(document);

	test("masks the reviewer's name and the name the review went out under", async () => {
		findMany.mockResolvedValueOnce([
			{
				id: 'r1',
				comments: comments('Gut gemacht! Grüße, Anna Lena Müller vom Team Bärenstark'),
				anonymousName: 'Team Bärenstark',
				reviewer: { givenName: 'Anna', familyName: 'Müller', preferredUsername: null }
			}
		]);
		const masked = await maskedReviewComments(['r1']);
		expect(textOf(masked.get('r1'))).toContain('Gut gemacht! Grüße, [redacted] vom [redacted]');
		expect(textOf(masked.get('r1'))).not.toMatch(/Anna|Lena|Müller|Bärenstark/);
	});

	test('masks nothing it cannot be sure of: no reviewer, no name, no document', async () => {
		findMany.mockResolvedValueOnce([
			{ id: 'gone', comments: comments('Anna'), anonymousName: null, reviewer: null },
			{
				id: 'nameless',
				comments: comments('Anna'),
				anonymousName: 'Anna',
				reviewer: { givenName: ' ', familyName: '', preferredUsername: null }
			},
			{
				id: 'broken',
				comments: 'Anna',
				anonymousName: null,
				reviewer: { givenName: 'Anna', familyName: 'Müller', preferredUsername: null }
			}
		]);
		const masked = await maskedReviewComments(['gone', 'nameless', 'broken']);
		expect(masked.get('gone')).toBeUndefined();
		expect(masked.get('nameless')).toBeUndefined();
		expect(masked.get('broken')).toBeUndefined();
	});
});

describe('noReviewArgsSchema', () => {
	const sending = noReviewArgsSchema({
		verdictKey: 'newStatus',
		commentKey: 'comments',
		complete: true
	});
	const drafting = noReviewArgsSchema({
		verdictKey: 'statusAfter',
		commentKey: 'comments',
		complete: false
	});
	const assistant = noReviewArgsSchema({
		verdictKey: 'statusAfter',
		commentKey: 'content',
		complete: true
	});
	const comments = {
		type: 'doc',
		content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bitte reicht es neu ein.' }] }]
	};
	const emptyComments = { type: 'doc', content: [{ type: 'paragraph' }] };
	const issuesOf = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
		result.error?.issues.map((issue) => issue.path.join('.')) ?? [];

	test('passes the ordinary verdicts without a reason, and the other arguments through', () => {
		const result = sending.safeParse({ newStatus: 'ACCEPTED', paperId: 'p1' });
		expect(result.success).toBe(true);
		expect(result.data).toEqual({ newStatus: 'ACCEPTED', paperId: 'p1' });
	});

	test('refuses a reason with an ordinary verdict', () => {
		expect(issuesOf(sending.safeParse({ newStatus: 'ACCEPTED', noReviewReason: 'OTHER' }))).toEqual(
			['noReviewReason']
		);
	});

	test('needs a reason to send a review without feedback, but not to save a draft of one', () => {
		expect(issuesOf(sending.safeParse({ newStatus: 'NOT_REVIEWED', comments }))).toEqual([
			'noReviewReason'
		]);
		expect(drafting.safeParse({ statusAfter: 'NOT_REVIEWED' }).success).toBe(true);
	});

	test('needs the paper that counts to send a duplicate, not to save a draft of one', () => {
		expect(
			issuesOf(
				sending.safeParse({ newStatus: 'NOT_REVIEWED', noReviewReason: 'DUPLICATE', comments })
			)
		).toEqual(['duplicateOfPaperId']);
		expect(
			drafting.safeParse({ statusAfter: 'NOT_REVIEWED', noReviewReason: 'DUPLICATE' }).success
		).toBe(true);
		expect(
			sending.safeParse({
				newStatus: 'NOT_REVIEWED',
				noReviewReason: 'DUPLICATE',
				duplicateOfPaperId: 'p2',
				comments
			}).success
		).toBe(true);
	});

	test('refuses a duplicate for another reason, for no reason and for an ordinary verdict', () => {
		expect(
			issuesOf(
				sending.safeParse({
					newStatus: 'NOT_REVIEWED',
					noReviewReason: 'WRONG_PAPER_TYPE',
					duplicateOfPaperId: 'p2',
					comments
				})
			)
		).toEqual(['duplicateOfPaperId']);
		expect(
			issuesOf(drafting.safeParse({ statusAfter: 'NOT_REVIEWED', duplicateOfPaperId: 'p2' }))
		).toEqual(['duplicateOfPaperId']);
		expect(
			issuesOf(drafting.safeParse({ statusAfter: 'ACCEPTED', duplicateOfPaperId: 'p2' }))
		).toEqual(['duplicateOfPaperId']);
		expect(
			sending.safeParse({ newStatus: 'NOT_REVIEWED', noReviewReason: 'NOT_REVIEWABLE', comments })
				.success
		).toBe(true);
	});

	test('needs a comment to send a review without feedback, not to save a draft of one', () => {
		expect(
			issuesOf(
				sending.safeParse({
					newStatus: 'NOT_REVIEWED',
					noReviewReason: 'OTHER',
					comments: emptyComments
				})
			)
		).toEqual(['comments']);
		expect(
			drafting.safeParse({
				statusAfter: 'NOT_REVIEWED',
				noReviewReason: 'OTHER',
				comments: emptyComments
			}).success
		).toBe(true);
		expect(sending.safeParse({ newStatus: 'ACCEPTED', comments: emptyComments }).success).toBe(
			true
		);
	});

	test("reads an assistant draft's Markdown as its comment", () => {
		expect(
			issuesOf(
				assistant.safeParse({
					statusAfter: 'NOT_REVIEWED',
					noReviewReason: 'OTHER',
					content: '   '
				})
			)
		).toEqual(['content']);
		// a document without its root, which the review display drops, is no comment either
		expect(
			issuesOf(
				sending.safeParse({
					newStatus: 'NOT_REVIEWED',
					noReviewReason: 'OTHER',
					comments: { content: [{ type: 'text', text: 'Grund' }] }
				})
			)
		).toEqual(['comments']);
		// Markdown that converts to nothing the review shows is no comment either
		expect(
			issuesOf(
				assistant.safeParse({
					statusAfter: 'NOT_REVIEWED',
					noReviewReason: 'OTHER',
					content: '---'
				})
			)
		).toEqual(['content']);
		expect(
			assistant.safeParse({
				statusAfter: 'NOT_REVIEWED',
				noReviewReason: 'OTHER',
				content: 'Bitte reicht es neu ein.'
			}).success
		).toBe(true);
	});
});

describe('noReviewOfArgs', () => {
	test('a reason with its duplicate', () => {
		expect(noReviewOfArgs({ noReviewReason: 'DUPLICATE', duplicateOfPaperId: 'p1' })).toEqual({
			reason: 'DUPLICATE',
			duplicateOfPaperId: 'p1'
		});
	});
	test('a reason without a duplicate', () => {
		expect(noReviewOfArgs({ noReviewReason: 'OTHER' })).toEqual({
			reason: 'OTHER',
			duplicateOfPaperId: null
		});
	});
	test('no reason, none: a stray duplicate is dropped', () => {
		expect(noReviewOfArgs({ noReviewReason: null, duplicateOfPaperId: 'p1' })).toBeNull();
		expect(noReviewOfArgs({})).toBeNull();
	});
});

describe('noReviewColumns', () => {
	test('a reason fills both columns', () => {
		expect(noReviewColumns({ reason: 'DUPLICATE', duplicateOfPaperId: 'p1' })).toEqual({
			noReviewReason: 'DUPLICATE',
			duplicateOfPaperId: 'p1'
		});
	});
	test('none leaves both null', () => {
		expect(noReviewColumns(null)).toEqual({ noReviewReason: null, duplicateOfPaperId: null });
	});
});
