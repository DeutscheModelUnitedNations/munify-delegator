import { LIST_LIMITS } from '#lib/api/listLimits';
import {
	client,
	type AssignmentReviewWhereInputArgument,
	type DelegationWhereInputArgument,
	type SingleParticipantWhereInputArgument
} from '#lib/api/rumbleClient/client';
import { conferenceCapacity } from '#lib/assignment/capacity';
import { liveSnapshot } from '#lib/api/liveSnapshot';
import formatNames from '#lib/helpers/formatNames';
import type { BoardReviewRow } from './boardState';
import type { SearchMatches } from './searchMatches';
import { containing } from '#lib/api/queryHelpers';
import { matchingUserIds } from '#lib/api/matchingUsers';

/*
 * The assignment tabs never read a whole conference: it can hold tens of thousands of
 * applications. They read the draft, the applications that hold a role or that the draft touches
 * (bounded by the seats and the size of the draft), and the pools of applications without a role
 * one page at a time, as their lists scroll.
 */

/** How many applications one page of a pool reads. */
export const POOL_PAGE = 250;

const inConference = (conferenceId: string) => ({ conferenceId: { eq: conferenceId } });

/** The same for single participants, which reach their conference through their participant row. */
const singlesInConference = (conferenceId: string) => ({
	conference: { id: { eq: conferenceId } }
});

/** What the board shows of a delegation. */
const delegationCard = {
	id: true,
	applied: true,
	assignedRoleId: true,
	members: {
		__args: { limit: LIST_LIMITS.delegationMembers },
		id: true,
		isHeadDelegate: true,
		// with the conferences the person took part in, which the card adds up
		user: { givenName: true, familyName: true, conferenceParticipationsCount: true },
		// the person's own school, which the seats per school count; the delegation keeps none
		school: { id: true, name: true }
	},
	appliedForRoles: {
		__args: { limit: LIST_LIMITS.appliedForRoles },
		rank: true,
		roleId: true,
		role: { abbreviation: true, nation: { alpha3Code: true } }
	}
} as const;

/** What the board shows of a single participant. */
const singleCard = {
	id: true,
	applied: true,
	school: { id: true, name: true },
	assignedRoleId: true,
	user: { givenName: true, familyName: true, conferenceParticipationsCount: true },
	appliedForRoles: { __args: { limit: LIST_LIMITS.appliedForRoles }, id: true, name: true }
} as const;

const reviewFields = {
	delegationId: true,
	singleParticipantId: true,
	evaluation: true,
	flagged: true,
	disqualified: true,
	required: true,
	prioritizedRoleId: true,
	note: true
} as const;

/** The delegations matching `where`, live. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- only its result type is used
function fetchBoardDelegations(where: DelegationWhereInputArgument) {
	return client.subscribe.delegations({
		__args: { where, limit: LIST_LIMITS.seatedDelegations },
		...delegationCard
	});
}

/** The single participants matching `where`, live. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- only its result type is used
function fetchBoardSingleParticipants(where: SingleParticipantWhereInputArgument) {
	return client.subscribe.singleParticipants({ __args: { where }, ...singleCard });
}

/** A card's fields with the application's review, for rows read along with something else. */
const delegationCardWithReview = { ...delegationCard, assignmentReview: reviewFields } as const;
const singleCardWithReview = { ...singleCard, assignmentReview: reviewFields } as const;

/**
 * The draft of a conference, live: its units and the custom roles it plans, each with the
 * application it comes from and that application's review. One query, so a move on the board
 * arrives as one update: nothing has to be asked for afterwards, which would keep the page's
 * update pending (and a second move in that window left the board half updated).
 */
export async function fetchAssignmentDraft(conferenceId: string) {
	const [units, draftSingleRoles] = await Promise.all([
		client.subscribe.assignmentUnits({
			__args: { where: inConference(conferenceId), limit: LIST_LIMITS.seatedDelegations },
			id: true,
			sourceDelegationId: true,
			sourceSingleParticipantId: true,
			roleId: true,
			members: { __args: { limit: LIST_LIMITS.delegationMembers }, delegationMemberId: true },
			sourceDelegation: delegationCardWithReview,
			sourceSingleParticipant: singleCardWithReview
		}),
		client.subscribe.assignmentSingleRoles({
			__args: { where: { singleParticipant: singlesInConference(conferenceId) } },
			singleParticipantId: true,
			roleId: true,
			singleParticipant: singleCardWithReview
		})
	]);
	return { units, draftSingleRoles };
}

type AssignmentDraft = Awaited<ReturnType<typeof fetchAssignmentDraft>>;

/**
 * The applied delegations and single participants that hold a role, live, with their reviews.
 * Together with the applications the draft brings along (`seatedFrom`), that is everything the
 * roles, their seat counts and the plan of applying the draft depend on. It does not depend on
 * the draft, so a move on the board asks for nothing new.
 */
export async function fetchSeatedApplications(conferenceId: string) {
	const seated = { applied: { eq: true }, assignedRoleId: { isNotNull: true } };
	const [delegations, singleParticipants] = await Promise.all([
		client.subscribe.delegations({
			__args: {
				where: { ...inConference(conferenceId), ...seated },
				limit: LIST_LIMITS.seatedDelegations
			},
			...delegationCardWithReview
		}),
		client.subscribe.singleParticipants({
			__args: { where: { ...singlesInConference(conferenceId), ...seated } },
			...singleCardWithReview
		})
	]);
	return { delegations, singleParticipants };
}

type SeatedApplications = Awaited<ReturnType<typeof fetchSeatedApplications>>;

type WithReview<T> = T & { assignmentReview?: BoardReviewRow | null };

/**
 * The applications that hold a role or that the draft touches, as plain rows, and their reviews
 * collected: the seated ones and the ones the draft's units and single roles bring along. Applications
 * no longer applied are left out; one listed twice counts once.
 */
export function seatedFrom(input: {
	delegations: readonly WithReview<BoardDelegation>[];
	singleParticipants: readonly WithReview<BoardSingleParticipant>[];
	units: readonly {
		sourceDelegation?: WithReview<BoardDelegation> | null;
		sourceSingleParticipant?: WithReview<BoardSingleParticipant> | null;
	}[];
	draftSingleRoles: readonly { singleParticipant?: WithReview<BoardSingleParticipant> | null }[];
}) {
	const delegations = new Map<string, BoardDelegation>();
	const singleParticipants = new Map<string, BoardSingleParticipant>();
	const reviews: BoardReviewRow[] = [];
	const add = <T extends { id: string; applied: boolean }>({
		into,
		row
	}: {
		into: Map<string, T>;
		row: WithReview<T> | null | undefined;
	}) => {
		if (!row?.applied || into.has(row.id)) return;
		// Kept with its review attached: the extra field is harmless to everything reading the row.
		into.set(row.id, row);
		if (row.assignmentReview) reviews.push(row.assignmentReview);
	};
	for (const row of input.delegations) add({ into: delegations, row });
	for (const unit of input.units) add({ into: delegations, row: unit.sourceDelegation });
	for (const row of input.singleParticipants) add({ into: singleParticipants, row });
	for (const unit of input.units)
		add({ into: singleParticipants, row: unit.sourceSingleParticipant });
	for (const role of input.draftSingleRoles)
		add({ into: singleParticipants, row: role.singleParticipant });
	return {
		delegations: [...delegations.values()],
		singleParticipants: [...singleParticipants.values()],
		reviews
	};
}

/**
 * Plain copies of the draft and the seated applications, joined (`seatedFrom`): what the
 * assignment tabs work over. Create one per component and call it in a `$derived`; each live
 * result is read once, and an unchanged one keeps its copy (see `liveSnapshot`).
 */
export function seatedSnapshot() {
	const snapshot = {
		units: liveSnapshot<AssignmentDraft['units'][number]>(),
		draftSingleRoles: liveSnapshot<AssignmentDraft['draftSingleRoles'][number]>(),
		delegations: liveSnapshot<SeatedApplications['delegations'][number]>(),
		singles: liveSnapshot<SeatedApplications['singleParticipants'][number]>()
	};
	return (draft: AssignmentDraft, seated: SeatedApplications) => {
		const units = snapshot.units(draft.units);
		const draftSingleRoles = snapshot.draftSingleRoles(draft.draftSingleRoles);
		return {
			units,
			draftSingleRoles,
			...seatedFrom({
				delegations: snapshot.delegations(seated.delegations),
				singleParticipants: snapshot.singles(seated.singleParticipants),
				units,
				draftSingleRoles
			})
		};
	};
}

/**
 * What a search on the board looks for: the people it names (members and supervisors), the term in
 * a person's school, and the applications whose codename or id contains it. The search over the
 * whole board leaves the texts alone (a country named in a motivation would light up half of it);
 * the pool's own search looks in the texts and the team's note too, as the sighting's does
 * (`texts`).
 */
interface PoolSearch {
	term: string;
	userIds: string[];
	ids: string[];
	texts: boolean;
}

type ResolvedTerm = Omit<PoolSearch, 'texts'>;

/** The people and codenames a term matches, asked for once per term rather than once per page. */
const resolvedSearches = new Map<string, Promise<ResolvedTerm>>();

function resolveTerm({
	conferenceId,
	search
}: {
	conferenceId: string;
	search: string;
}): Promise<ResolvedTerm> | undefined {
	const term = search.trim();
	if (!term) return undefined;
	const key = `${conferenceId}|${term}`;
	let resolved = resolvedSearches.get(key);
	if (!resolved) {
		resolved = Promise.all([
			matchingUserIds(term),
			client.query.sightingNameMatches({ __args: { conferenceId, search: term }, id: true })
		]).then(([userIds, names]) => ({
			term,
			userIds: userIds ?? [],
			ids: names.map((match) => match.id)
		}));
		resolved.catch(() => resolvedSearches.delete(key));
		resolvedSearches.set(key, resolved);
	}
	return resolved;
}

/**
 * The searches narrowing a pool down, worked out: the board's (`search`) and the pool's own
 * (`poolSearch`, with the texts). Empty terms narrow nothing.
 */
async function resolveSearches({
	conferenceId,
	search,
	poolSearch = ''
}: {
	conferenceId: string;
	search: string;
	poolSearch?: string;
}): Promise<PoolSearch[]> {
	const [board, pool] = await Promise.all([
		resolveTerm({ conferenceId, search }),
		resolveTerm({ conferenceId, search: poolSearch })
	]);
	return [
		...(board ? [{ ...board, texts: false }] : []),
		...(pool ? [{ ...pool, texts: true }] : [])
	];
}

/** What a searched application's texts are matched on, whichever kind it is. */
const searchedTexts = (search: PoolSearch) => {
	if (!search.texts) return [];
	const like = containing(search.term);
	return [{ motivation: like }, { experience: like }, { assignmentReview: { note: like } }];
};

const searchedDelegations = (search: PoolSearch): DelegationWhereInputArgument => {
	const people = { user: { id: { in: search.userIds } } };
	return {
		OR: [
			{ id: { in: search.ids } },
			...searchedTexts(search),
			{ members: { school: { name: containing(search.term) } } },
			{ members: people },
			{ members: { supervisors: people } }
		]
	};
};

const searchedSingles = (search: PoolSearch): SingleParticipantWhereInputArgument => {
	const people = { user: { id: { in: search.userIds } } };
	return {
		OR: [
			{ id: { in: search.ids } },
			...searchedTexts(search),
			{ school: { name: containing(search.term) } },
			people,
			{ supervisors: people }
		]
	};
};

/** Which pool of delegations the board shows. */
export interface DelegationPoolFilter {
	size: number;
	showDisqualified: boolean;
	/** Only the delegations the board's search finds; empty for all of them */
	search: string;
	/** Only the delegations the pool's own search finds too; empty for all of them */
	poolSearch: string;
}

/**
 * The delegations of a pool, as the backend filters them: applied, without a live role, of the
 * group size shown (any, without one) and, unless shown, not excluded by the team.
 */
function delegationPoolWhere({
	conferenceId,
	filter
}: {
	conferenceId: string;
	filter: { size?: number; showDisqualified: boolean; searches: readonly PoolSearch[] };
}): DelegationWhereInputArgument {
	return {
		...(filter.searches.length ? { AND: filter.searches.map(searchedDelegations) } : {}),
		...inConference(conferenceId),
		applied: { eq: true },
		assignedRoleId: { isNull: true },
		...(filter.size === undefined ? {} : { memberCount: { eq: filter.size } }),
		...(filter.showDisqualified
			? {}
			: { NOT: { assignmentReview: { disqualified: { eq: true } } } })
	};
}

/** A pool's filter with its searches worked out. */
type ResolvedPoolFilter = Omit<DelegationPoolFilter, 'search' | 'poolSearch'> & {
	searches: PoolSearch[];
};

/**
 * The tiers of a pool's order that are read through the reviews (the only way to order by the
 * rating): pinned applications first, those rated best first, then the rated ones. Whatever is in
 * none of them follows by id (`outsideReviewTiers`).
 */
const REVIEW_TIERS: { where: AssignmentReviewWhereInputArgument; byRating: boolean }[] = [
	{ where: { required: { eq: true }, evaluation: { isNotNull: true } }, byRating: true },
	{ where: { required: { eq: true }, evaluation: { isNull: true } }, byRating: false },
	{ where: { required: { eq: false }, evaluation: { isNotNull: true } }, byRating: true }
];

/** The applications in none of `REVIEW_TIERS`: neither pinned nor rated. */
const outsideReviewTiers = {
	NOT: {
		assignmentReview: { OR: [{ evaluation: { isNotNull: true } }, { required: { eq: true } }] }
	}
};

type PoolEntry<T> = { row: T; review: BoardReviewRow | null };

/** One part of a pool's order; every tier but the last says how many it holds. */
interface PoolTier<T> {
	count?: () => Promise<number>;
	rows: (paging: { limit: number; offset: number }) => Promise<PoolEntry<T>[]>;
}

/**
 * The tiers of `REVIEW_TIERS` for the applications `scope` selects; `read` asks for one page of a
 * tier's reviews (`where`), by rating when `byRating`, with their applications.
 */
function reviewTiersOf<T>({
	conferenceId,
	scope,
	read
}: {
	conferenceId: string;
	scope: AssignmentReviewWhereInputArgument;
	read: (
		where: AssignmentReviewWhereInputArgument,
		byRating: boolean,
		paging: { limit: number; offset: number }
	) => Promise<PoolEntry<T>[]>;
}): PoolTier<T>[] {
	return REVIEW_TIERS.map(({ where: tier, byRating }) => {
		const where = { ...inConference(conferenceId), ...tier, ...scope };
		return {
			count: async () => Number(await client.query.assignmentReviewsCount({ __args: { where } })),
			rows: (paging) => read(where, byRating, paging)
		};
	});
}

/**
 * One page of a pool, ordered by the backend tier after tier (pinned, rated, the rest; see
 * `REVIEW_TIERS`), so every row on a page is one the board shows. Read once and copied out of the
 * query results, so a page is never asked for or read again. Not live, which the board does not
 * need: whatever the draft or applying changes about these applications reaches it through
 * `fetchSeatedApplications`, which is.
 */
async function tieredPage<T>({
	page,
	tiers
}: {
	page: number;
	tiers: PoolTier<T>[];
}): Promise<PoolPage<T>> {
	const counts = await Promise.all(tiers.map((tier) => tier.count?.() ?? Infinity));
	let skip = page * POOL_PAGE;
	const entries: PoolEntry<T>[] = [];
	for (const [index, tier] of tiers.entries()) {
		if (entries.length >= POOL_PAGE) break;
		if (skip >= counts[index]) {
			skip -= counts[index];
			continue;
		}
		entries.push(...(await tier.rows({ limit: POOL_PAGE - entries.length, offset: skip })));
		skip = 0;
	}
	return {
		rows: entries.map(({ row }) => row),
		reviews: entries.flatMap(({ review }) => (review ? [review] : []))
	};
}

/** One page of a pool of delegations, pinned and best rated first (see `tieredPage`). */
export async function fetchDelegationPoolPage({
	conferenceId,
	filter: { search, poolSearch, ...rest },
	page
}: {
	conferenceId: string;
	filter: DelegationPoolFilter;
	page: number;
}): Promise<PoolPage<BoardDelegation>> {
	const filter: ResolvedPoolFilter = {
		...rest,
		searches: await resolveSearches({ conferenceId, search, poolSearch })
	};
	const pool = delegationPoolWhere({ conferenceId, filter });
	const reviewTiers = reviewTiersOf({
		conferenceId,
		scope: { delegation: pool },
		read: async (where, byRating, paging) => {
			const reviewed = await client.query.assignmentReviews({
				__args: {
					where,
					orderBy: byRating ? { evaluation: 'desc', delegationId: 'asc' } : { delegationId: 'asc' },
					...paging,
					limit: Math.min(paging.limit, POOL_PAGE)
				},
				...reviewFields,
				delegation: delegationCard
			});
			return [...reviewed].flatMap(({ delegation, ...review }) =>
				delegation ? [{ row: delegation, review }] : []
			);
		}
	});
	return tieredPage({
		page,
		tiers: [
			...reviewTiers,
			{
				rows: async (paging) => {
					const rest = await client.query.delegations({
						__args: {
							where: { AND: [pool, outsideReviewTiers] },
							orderBy: { id: 'asc' },
							...paging,
							limit: Math.min(paging.limit, POOL_PAGE)
						},
						...delegationCard,
						assignmentReview: reviewFields
					});
					return [...rest].map(({ assignmentReview, ...row }) => ({
						row,
						review: assignmentReview
					}));
				}
			}
		]
	});
}

/** More delegations than a conference has. */
const MAX_POOL_DELEGATIONS = 5000;

/**
 * How many delegations the pool holds per group size, counted from the sizes alone, so the size
 * tabs know every size there is without the rest of the delegations being read. It does not depend on
 * the draft (`poolCountsBesidesDraft` takes the touched delegations out), so a move on the board
 * asks for nothing new.
 */
export async function fetchDelegationPoolSizes({
	conferenceId,
	showDisqualified,
	searchTerm = '',
	poolSearch = ''
}: {
	conferenceId: string;
	showDisqualified: boolean;
	/** The board's search */
	searchTerm?: string;
	/** The pool's own search */
	poolSearch?: string;
}) {
	const searches = await resolveSearches({ conferenceId, search: searchTerm, poolSearch });
	const where = delegationPoolWhere({ conferenceId, filter: { showDisqualified, searches } });
	// not sorted by size on the server: rumble refuses to sort by a column some rows may hide
	const delegations = await client.query.delegations({
		__args: { where, limit: MAX_POOL_DELEGATIONS },
		memberCount: true
	});
	const counts = new Map<number, number>();
	for (const { memberCount } of delegations)
		counts.set(memberCount, (counts.get(memberCount) ?? 0) + 1);
	const largest = Math.max(0, ...counts.keys());
	return new Map(
		Array.from({ length: largest }, (_, index) => [index + 1, counts.get(index + 1) ?? 0] as const)
	);
}

/** The single participants of the pool: applied, without a custom role. */
const singlePoolWhere = ({
	conferenceId,
	searches
}: {
	conferenceId: string;
	searches: readonly PoolSearch[];
}): SingleParticipantWhereInputArgument => ({
	...(searches.length ? { AND: searches.map(searchedSingles) } : {}),
	...singlesInConference(conferenceId),
	applied: { eq: true },
	assignedRoleId: { isNull: true }
});

/**
 * Which of the given applications (those holding a role or touched by the draft, a bounded set)
 * the board's search finds. The pool is searched by the backend page by page; these are what the
 * roles hold, which the board filters by the search too.
 */
export async function fetchSearchMatches({
	conferenceId,
	term,
	delegationIds,
	singleParticipantIds
}: {
	conferenceId: string;
	term: string;
	delegationIds: readonly string[];
	singleParticipantIds: readonly string[];
}): Promise<SearchMatches> {
	const [search] = await resolveSearches({ conferenceId, search: term });
	if (!search) return { delegationIds: new Set(), singleParticipantIds: new Set() };
	const [delegations, singles] = await Promise.all([
		delegationIds.length === 0
			? []
			: client.query.delegations({
					__args: {
						where: {
							AND: [searchedDelegations(search)],
							...inConference(conferenceId),
							id: { in: [...delegationIds] }
						}
					},
					id: true
				}),
		singleParticipantIds.length === 0
			? []
			: client.query.singleParticipants({
					__args: {
						where: {
							AND: [searchedSingles(search)],
							...singlesInConference(conferenceId),
							id: { in: [...singleParticipantIds] }
						}
					},
					id: true
				})
	]);
	return {
		delegationIds: new Set([...delegations].map((row) => row.id)),
		singleParticipantIds: new Set([...singles].map((row) => row.id))
	};
}

/** One page of the single participants without a role, pinned and best rated first (see `tieredPage`). */
export async function fetchSinglePoolPage({
	conferenceId,
	search,
	poolSearch,
	page
}: {
	conferenceId: string;
	/** The board's search */
	search: string;
	/** The pool's own search, which looks in the texts too */
	poolSearch: string;
	page: number;
}): Promise<PoolPage<BoardSingleParticipant>> {
	const pool = singlePoolWhere({
		conferenceId,
		searches: await resolveSearches({ conferenceId, search, poolSearch })
	});
	const reviewTiers = reviewTiersOf({
		conferenceId,
		scope: { singleParticipant: pool },
		read: async (where, byRating, paging) => {
			const reviewed = await client.query.assignmentReviews({
				__args: {
					where,
					orderBy: byRating
						? { evaluation: 'desc', singleParticipantId: 'asc' }
						: { singleParticipantId: 'asc' },
					...paging,
					limit: Math.min(paging.limit, POOL_PAGE)
				},
				...reviewFields,
				singleParticipant: singleCard
			});
			return [...reviewed].flatMap(({ singleParticipant, ...review }) =>
				singleParticipant ? [{ row: singleParticipant, review }] : []
			);
		}
	});
	return tieredPage({
		page,
		tiers: [
			...reviewTiers,
			{
				rows: async (paging) => {
					const rest = await client.query.singleParticipants({
						__args: {
							where: { AND: [pool, outsideReviewTiers] },
							orderBy: { id: 'asc' },
							...paging,
							limit: Math.min(paging.limit, POOL_PAGE)
						},
						...singleCard,
						assignmentReview: reviewFields
					});
					return [...rest].map(({ assignmentReview, ...row }) => ({
						row,
						review: assignmentReview
					}));
				}
			}
		]
	});
}

export type PoolPage<T> = { rows: T[]; reviews: BoardReviewRow[] };

export type BoardDelegation = Awaited<ReturnType<typeof fetchBoardDelegations>>[number];
export type BoardSingleParticipant = Awaited<
	ReturnType<typeof fetchBoardSingleParticipants>
>[number];

/** The nations, non-state actors and custom roles of a conference, with their seats. */
export async function fetchAssignmentRoles(conferenceId: string) {
	const ofKind = (kind: 'NON_STATE_ACTOR' | 'CUSTOM') => ({
		where: { conferenceId: { eq: conferenceId }, kind: { eq: kind } }
	});
	const [committees, nonStateActors, customRoles] = await Promise.all([
		client.subscribe.committees({
			__args: { where: inConference(conferenceId), limit: LIST_LIMITS.committees },
			abbreviation: true,
			numOfSeatsPerDelegation: true,
			roles: {
				__args: { limit: LIST_LIMITS.committeeRoles },
				id: true,
				nation: { alpha2Code: true, alpha3Code: true }
			}
		}),
		client.subscribe.conferenceRoles({
			__args: ofKind('NON_STATE_ACTOR'),
			id: true,
			name: true,
			abbreviation: true,
			icon: true,
			seatAmount: true
		}),
		client.subscribe.conferenceRoles({
			__args: ofKind('CUSTOM'),
			id: true,
			name: true,
			icon: true,
			seatAmount: true
		})
	]);
	return { committees, nonStateActors, customRoles };
}

const ruleSchool = { id: true, name: true, isForeignSchool: true } as const;

/**
 * What the school rules are checked against (`schoolRules.ts`): the conference's limits and roles
 * (for its seats), the applications marked required or excluded, with their people's schools, live; and the groups
 * decided together, which the backend works out and which are not live (a new supervision shows
 * once the page asks again).
 */
export async function fetchSchoolRules(conferenceId: string) {
	const [limits, roles, groups, reviews] = await Promise.all([
		client.subscribe.conference({
			__args: { id: conferenceId },
			maxCollectiveGroupSize: true,
			maxGuaranteedSeatsPerForeignSchool: true,
			maxForeignGuaranteedSeatsPercent: true
		}),
		fetchAssignmentRoles(conferenceId),
		client.query.collectiveGroups({
			__args: { conferenceId },
			key: true,
			supervisorId: true,
			school: ruleSchool,
			members: { delegationMemberId: true, delegationId: true },
			singleParticipantIds: true,
			size: true
		}),
		client.subscribe.assignmentReviews({
			__args: {
				where: {
					conferenceId: { eq: conferenceId },
					OR: [{ required: { eq: true } }, { disqualified: { eq: true } }]
				}
			},
			delegationId: true,
			singleParticipantId: true,
			required: true,
			disqualified: true,
			delegation: {
				members: { __args: { limit: LIST_LIMITS.delegationMembers }, school: ruleSchool }
			},
			singleParticipant: { school: ruleSchool }
		})
	]);
	return { limits, roles, groups, reviews };
}

type SchoolRules = Awaited<ReturnType<typeof fetchSchoolRules>>;

/**
 * Plain copies of what the school rules are checked against, with the limits (`null` switches a
 * rule off). Create one per component and call it in a `$derived` (see `seatedSnapshot`).
 */
export function schoolRulesSnapshot() {
	const reviews = liveSnapshot<SchoolRules['reviews'][number]>();
	return (rules: SchoolRules) => ({
		groups: rules.groups,
		reviews: reviews(rules.reviews),
		groupLimit: rules.limits.maxCollectiveGroupSize ?? null,
		guaranteeLimit: rules.limits.maxGuaranteedSeatsPerForeignSchool ?? null,
		sharePercent: rules.limits.maxForeignGuaranteedSeatsPercent ?? null,
		capacity: conferenceCapacity(rules.roles)
	});
}

/** The names of the supervisors of the groups a page shows, live, by supervisor id. */
export async function fetchSupervisorNames(supervisorIds: readonly string[]) {
	if (supervisorIds.length === 0) return new Map<string, string>();
	const supervisors = await client.subscribe.conferenceSupervisors({
		__args: { where: { id: { in: [...supervisorIds] } } },
		id: true,
		user: { givenName: true, familyName: true }
	});
	return new Map(
		supervisors.map((supervisor) => [
			supervisor.id,
			formatNames({ givenName: supervisor.user.givenName, familyName: supervisor.user.familyName })
		])
	);
}
