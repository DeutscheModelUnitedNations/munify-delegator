import {
	client,
	type AssignmentreviewWhereInputArgument,
	type DelegationWhereInputArgument,
	type SingleparticipantWhereInputArgument
} from '#lib/api/rumbleClient/client';
import { conferenceCapacity } from '#lib/assignment/capacity';
import { liveSnapshot } from '#lib/api/liveSnapshot';
import { confirmedLinkedAccounts } from '#lib/helpers/linkedNotes';
import formatNames from '#lib/helpers/formatNames';
import type { BoardReviewRow } from './boardState';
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

/** What the board shows of a person: name, earlier conferences and care notes. */
const boardPerson = {
	givenName: true,
	familyName: true,
	conferenceParticipationsCount: true,
	globalNotes: true,
	...confirmedLinkedAccounts
} as const;

/** What the board shows of a delegation. */
const delegationCard = {
	id: true,
	applied: true,
	assignedRoleId: true,
	members: {
		id: true,
		isHeadDelegate: true,
		// with the conferences the person took part in, which the card adds up, and the care notes
		// on them and their confirmed other accounts (empty outside the care team)
		user: boardPerson,
		// the person's own school, which the seats per school count; the delegation keeps none
		school: { id: true, name: true }
	},
	appliedForRoles: {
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
	user: boardPerson,
	appliedForRoles: { id: true, name: true }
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
	return client.liveQuery.delegations({ __args: { where }, ...delegationCard });
}

/** The single participants matching `where`, live. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- only its result type is used
function fetchBoardSingleParticipants(where: SingleparticipantWhereInputArgument) {
	return client.liveQuery.singleParticipants({ __args: { where }, ...singleCard });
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
		client.liveQuery.assignmentUnits({
			__args: { where: inConference(conferenceId) },
			id: true,
			sourceDelegationId: true,
			sourceSingleParticipantId: true,
			roleId: true,
			members: { delegationMemberId: true },
			sourceDelegation: delegationCardWithReview,
			sourceSingleParticipant: singleCardWithReview
		}),
		client.liveQuery.assignmentSingleRoles({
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
		client.liveQuery.delegations({
			__args: {
				where: { ...inConference(conferenceId), ...seated }
			},
			...delegationCardWithReview
		}),
		client.liveQuery.singleParticipants({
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
 * What a search of a pool looks for, as the sighting's search does: the term in a person's school, the
 * texts and the team's note, the people it names (members and supervisors) and the applications
 * whose codename or id contains it.
 */
interface PoolSearch {
	term: string;
	userIds: string[];
	ids: string[];
}

/** The people and codenames a term matches, asked for once per term rather than once per page. */
const resolvedSearches = new Map<string, Promise<PoolSearch>>();

function resolveSearch({
	conferenceId,
	search
}: {
	conferenceId: string;
	search: string;
}): Promise<PoolSearch> | undefined {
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

/** What a searched pool's applications have in common, whichever kind they are. */
const searchedTexts = (search: PoolSearch) => {
	const like = containing(search.term);
	return [
		{ motivation: like },
		{ experience: like },
		{ assignmentReview: { note: like } },
		{ id: { in: search.ids } }
	];
};

const searchedDelegations = (search: PoolSearch): DelegationWhereInputArgument => {
	const people = { user: { id: { in: search.userIds } } };
	return {
		OR: [
			...searchedTexts(search),
			{ members: { school: { name: containing(search.term) } } },
			{ members: people },
			{ members: { supervisors: people } }
		]
	};
};

const searchedSingles = (search: PoolSearch): SingleparticipantWhereInputArgument => {
	const people = { user: { id: { in: search.userIds } } };
	return {
		OR: [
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
	/** Only the delegations a search finds; empty for all of them */
	search: string;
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
	filter: { size?: number; showDisqualified: boolean; search?: PoolSearch };
}): DelegationWhereInputArgument {
	return {
		...(filter.search ? { AND: [searchedDelegations(filter.search)] } : {}),
		...inConference(conferenceId),
		applied: { eq: true },
		assignedRoleId: { isNull: true },
		...(filter.size === undefined ? {} : { memberCount: { eq: filter.size } }),
		...(filter.showDisqualified
			? {}
			: { NOT: { assignmentReview: { disqualified: { eq: true } } } })
	};
}

/** A pool's filter with its search worked out. */
type ResolvedPoolFilter = Omit<DelegationPoolFilter, 'search'> & { search?: PoolSearch };

/**
 * The tiers of a pool's order that are read through the reviews (the only way to order by the
 * rating): pinned applications first, those rated best first, then the rated ones. Whatever is in
 * none of them follows by id (`outsideReviewTiers`).
 */
const REVIEW_TIERS: { where: AssignmentreviewWhereInputArgument; byRating: boolean }[] = [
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
	scope: AssignmentreviewWhereInputArgument;
	read: (
		where: AssignmentreviewWhereInputArgument,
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
	filter: { search, ...rest },
	page
}: {
	conferenceId: string;
	filter: DelegationPoolFilter;
	page: number;
}): Promise<PoolPage<BoardDelegation>> {
	const filter: ResolvedPoolFilter = {
		...rest,
		search: await resolveSearch({ conferenceId, search })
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
					...paging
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
							...paging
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

/**
 * How many delegations the pool holds per group size, counted by the backend: the largest size
 * first, then one count per size (an index on the conference and the size serves both), so the
 * size tabs know every size there is without the delegations being read. It does not depend on
 * the draft (`poolCountsBesidesDraft` takes the touched delegations out), so a move on the board
 * asks for nothing new.
 */
export async function fetchDelegationPoolSizes({
	conferenceId,
	showDisqualified,
	searchTerm = ''
}: {
	conferenceId: string;
	showDisqualified: boolean;
	searchTerm?: string;
}) {
	const search = await resolveSearch({ conferenceId, search: searchTerm });
	const where = (size?: number) =>
		delegationPoolWhere({ conferenceId, filter: { size, showDisqualified, search } });
	const [largest] = await client.query.delegations({
		__args: { where: where(), orderBy: { memberCount: 'desc' }, limit: 1 },
		memberCount: true
	});
	const sizes = Array.from({ length: largest?.memberCount ?? 0 }, (_, index) => index + 1);
	const counts = await Promise.all(
		sizes.map((size) => client.query.delegationsCount({ __args: { where: where(size) } }))
	);
	return new Map(sizes.map((size, index) => [size, Number(counts[index])]));
}

/** The single participants of the pool: applied, without a custom role. */
const singlePoolWhere = ({
	conferenceId,
	search
}: {
	conferenceId: string;
	search?: PoolSearch;
}): SingleparticipantWhereInputArgument => ({
	...(search ? { AND: [searchedSingles(search)] } : {}),
	...singlesInConference(conferenceId),
	applied: { eq: true },
	assignedRoleId: { isNull: true }
});

/** One page of the single participants without a role, pinned and best rated first (see `tieredPage`). */
export async function fetchSinglePoolPage({
	conferenceId,
	searchTerm,
	page
}: {
	conferenceId: string;
	searchTerm: string;
	page: number;
}): Promise<PoolPage<BoardSingleParticipant>> {
	const pool = singlePoolWhere({
		conferenceId,
		search: await resolveSearch({ conferenceId, search: searchTerm })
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
					...paging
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
							...paging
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
		where: { conferenceId: { eq: conferenceId }, kind: kind }
	});
	const [committees, nonStateActors, customRoles] = await Promise.all([
		client.liveQuery.committees({
			__args: { where: inConference(conferenceId) },
			abbreviation: true,
			numOfSeatsPerDelegation: true,
			roles: { id: true, nation: { alpha2Code: true, alpha3Code: true } }
		}),
		client.liveQuery.conferenceRoles({
			__args: ofKind('NON_STATE_ACTOR'),
			id: true,
			name: true,
			abbreviation: true,
			icon: true,
			seatAmount: true
		}),
		client.liveQuery.conferenceRoles({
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
		client.liveQuery.conference({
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
		client.liveQuery.assignmentReviews({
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
			delegation: { members: { school: ruleSchool } },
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
	const supervisors = await client.liveQuery.conferenceSupervisors({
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
