import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {} }));
import { reviewedPapersOf, type PaperWithReviews } from './reviewedByMe';

const at = (day: number) => new Date(Date.UTC(2026, 10, day));

type Version = PaperWithReviews['versions'][number];
type Review = Version['reviews'][number];

/** Numbered by its day unless given: in most cases a later version is a newer one. */
const version = (createdAt: Date, extra: Partial<Version> = {}): Version => ({
	version: createdAt.getUTCDate(),
	createdAt,
	status: 'SUBMITTED',
	editedByTeam: false,
	reviews: [],
	...extra
});

const review = (reviewerId: string, createdAt: Date, extra: Partial<Review> = {}): Review => ({
	reviewerId,
	createdAt,
	statusAfter: 'CHANGES_REQUESTED',
	...extra
});

const me = 'me';

describe('reviewedPapersOf', () => {
	it('leaves out papers the reviewer never reviewed', () => {
		const papers = [{ id: 'p', versions: [version(at(1), { reviews: [review('other', at(2))] })] }];
		expect(reviewedPapersOf({ papers, reviewerId: me })).toEqual([]);
	});

	it('names the verdict of the own last review, and no wait without a newer version', () => {
		const papers = [
			{
				id: 'p',
				versions: [
					version(at(1), {
						reviews: [review(me, at(2)), review(me, at(3), { statusAfter: 'ACCEPTED' })]
					})
				]
			}
		];
		expect(reviewedPapersOf({ papers, reviewerId: me })).toEqual([
			{ paperId: 'p', myLastVerdict: 'ACCEPTED', myLastReviewedAt: at(3), waitingSince: null }
		]);
	});

	it('waits for a follow-up once the authors hand in a revision after the own review', () => {
		const papers = [
			{
				id: 'p',
				versions: [
					version(at(1), { reviews: [review(me, at(2))] }),
					version(at(4), { status: 'REVISED' })
				]
			}
		];
		expect(reviewedPapersOf({ papers, reviewerId: me })[0]?.waitingSince).toEqual(at(4));
	});

	it('does not wait for a version the team saved or the authors only saved', () => {
		const papers = [
			{
				id: 'p',
				versions: [
					version(at(1), { reviews: [review(me, at(2))] }),
					version(at(3), { status: 'CHANGES_REQUESTED' }),
					version(at(4), { status: 'REVISED', editedByTeam: true })
				]
			}
		];
		expect(reviewedPapersOf({ papers, reviewerId: me })[0]?.waitingSince).toBeNull();
	});

	it('keeps waiting when a review sent later was written on the older version', () => {
		const papers = [
			{
				id: 'p',
				versions: [
					version(at(1), { reviews: [review(me, at(2)), review('other', at(5))] }),
					version(at(4), { status: 'REVISED' })
				]
			}
		];
		expect(reviewedPapersOf({ papers, reviewerId: me })[0]?.waitingSince).toEqual(at(4));
	});

	it('keeps waiting when the own review sent later was written on the older version', () => {
		const papers = [
			{
				id: 'p',
				versions: [
					version(at(1), { reviews: [review(me, at(2)), review(me, at(5))] }),
					version(at(4), { status: 'REVISED' })
				]
			}
		];
		expect(reviewedPapersOf({ papers, reviewerId: me })[0]).toMatchObject({
			myLastReviewedAt: at(5),
			waitingSince: at(4)
		});
	});

	it('orders versions by number, not by the time their transaction began', () => {
		const papers = [
			{
				id: 'p',
				versions: [
					version(at(3), { version: 1, reviews: [review(me, at(4))] }),
					version(at(2), { version: 2, status: 'REVISED' })
				]
			}
		];
		expect(reviewedPapersOf({ papers, reviewerId: me })[0]?.waitingSince).toEqual(at(2));
	});

	it('stops waiting once anybody reviewed the new version', () => {
		const papers = [
			{
				id: 'p',
				versions: [
					version(at(1), { reviews: [review(me, at(2))] }),
					version(at(4), { status: 'REVISED', reviews: [review('other', at(5))] })
				]
			}
		];
		expect(reviewedPapersOf({ papers, reviewerId: me })[0]?.waitingSince).toBeNull();
	});

	it('waits again for a revision handed in after somebody else reviewed', () => {
		const papers = [
			{
				id: 'p',
				versions: [
					version(at(1), { reviews: [review(me, at(2))] }),
					version(at(4), { status: 'REVISED', reviews: [review('other', at(5))] }),
					version(at(6), { status: 'REVISED' })
				]
			}
		];
		expect(reviewedPapersOf({ papers, reviewerId: me })[0]?.waitingSince).toEqual(at(6));
	});

	it('lists waiting papers first, longest waiting on top, then the most recently reviewed', () => {
		const waiting = (id: string, day: number) => ({
			id,
			versions: [
				version(at(1), { reviews: [review(me, at(2))] }),
				version(at(day), { status: 'REVISED' as const })
			]
		});
		const done = (id: string, day: number) => ({
			id,
			versions: [version(at(1), { reviews: [review(me, at(day))] })]
		});
		const papers = [done('old', 3), waiting('late', 9), done('new', 7), waiting('early', 5)];
		expect(reviewedPapersOf({ papers, reviewerId: me }).map((paper) => paper.paperId)).toEqual([
			'early',
			'late',
			'new',
			'old'
		]);
	});
});
