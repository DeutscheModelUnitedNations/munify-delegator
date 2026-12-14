import { countsInPaperStatistics } from '#lib/helpers/paperStatistics';
import type * as schema from '#api/db/schema/index';
import { type StatsFilterType, matchesStatsFilter } from './statisticsFilters';
import { normalizeCountry } from './zipTable';

/**
 * The statistics dashboard reads materialized views (the `statistics_materialized_views`
 * migration documents each one) rather than the live tables: the figures are aggregations over
 * every registration of a conference, which is far too much work to repeat per request. The
 * views are grouped by the filter dimensions, so every function here sums a few pre-aggregated
 * rows. `statisticsData.ts` loads them and keeps them refreshed.
 *
 * Not every block honours the filter: registration totals, the supervisor breakdown, postal and
 * payment progress, committee seats, the waiting list and the paper statistics always describe
 * the whole conference, because they are about its operational state rather than about a subset
 * of registrations.
 */

type PeopleRow = (typeof schema.statisticsPeople)['$inferSelect'];
type DelegationsRow = (typeof schema.statisticsDelegations)['$inferSelect'];
type SchoolsRow = (typeof schema.statisticsSchools)['$inferSelect'];
type RegistrationDayRow = (typeof schema.statisticsRegistrationDays)['$inferSelect'];
type RoleApplicationsRow = (typeof schema.statisticsRoleApplications)['$inferSelect'];
type RoleWishesRow = (typeof schema.statisticsRoleWishes)['$inferSelect'];
type AgesRow = (typeof schema.statisticsAges)['$inferSelect'];
type AddressesRow = (typeof schema.statisticsAddresses)['$inferSelect'];
type ParticipantStatusRow = (typeof schema.statisticsParticipantStatus)['$inferSelect'];
type CommitteeFillRow = (typeof schema.statisticsCommitteeFill)['$inferSelect'];
type WaitingListRow = (typeof schema.statisticsWaitingList)['$inferSelect'];
type PapersRow = (typeof schema.statisticsPapers)['$inferSelect'];

/** The summed `count` of the rows the predicate selects. */
function sumWhere<R extends { count: number }>({
	rows,
	predicate
}: {
	rows: R[];
	predicate: (row: R) => boolean;
}) {
	return rows.reduce((sum, row) => (predicate(row) ? sum + row.count : sum), 0);
}

function percentage({ part, whole }: { part: number; whole: number }) {
	return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** Adds `count` to the entry under `key`, creating it with `create` on first sight. */
function accumulate<K, V>({ map, key, create }: { map: Map<K, V>; key: K; create: () => V }) {
	const existing = map.get(key);
	if (existing) return existing;
	const entry = create();
	map.set(key, entry);
	return entry;
}

// ── Countdowns ──────────────────────────────────────────────────────────────

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function countdownsOf({
	conference,
	now = new Date()
}: {
	conference: { startConference: Date; applicationDeadline: Date };
	now?: Date;
}) {
	return {
		daysUntilConference: Math.floor(
			(conference.startConference.getTime() - now.getTime()) / MS_PER_DAY
		),
		daysUntilEndRegistration: Math.floor(
			(conference.applicationDeadline.getTime() - now.getTime()) / MS_PER_DAY
		)
	};
}

// ── Registration totals (unfiltered, but for the supervisor count) ─────────

function appliedSplit({ total, applied }: { total: number; applied: number }) {
	return { total, applied, notApplied: total - applied };
}

export function registrationStatisticsOf({
	people,
	delegations,
	roleApplications,
	filter
}: {
	people: PeopleRow[];
	delegations: DelegationsRow[];
	roleApplications: RoleApplicationsRow[];
	filter: StatsFilterType;
}) {
	const ofKind = ({
		kind,
		predicate = () => true
	}: {
		kind: PeopleRow['kind'];
		predicate?: (row: PeopleRow) => boolean;
	}) => sumWhere({ rows: people, predicate: (row) => row.kind === kind && predicate(row) });
	const isApplied = (row: { applied: boolean }) => row.applied;

	const delegationsTotal = delegations.reduce((sum, row) => sum + row.delegations, 0);
	const delegationsApplied = delegations.reduce(
		(sum, row) => (row.applied ? sum + row.delegations : sum),
		0
	);
	const delegationMembers = appliedSplit({
		total: ofKind({ kind: 'DELEGATION_MEMBER' }),
		applied: ofKind({ kind: 'DELEGATION_MEMBER', predicate: isApplied })
	});
	const singleParticipants = appliedSplit({
		total: ofKind({ kind: 'SINGLE_PARTICIPANT' }),
		applied: ofKind({ kind: 'SINGLE_PARTICIPANT', predicate: isApplied })
	});

	return {
		...appliedSplit({
			total: delegationMembers.total + singleParticipants.total,
			applied: delegationMembers.applied + singleParticipants.applied
		}),
		delegations: appliedSplit({ total: delegationsTotal, applied: delegationsApplied }),
		delegationMembers,
		singleParticipants: {
			...singleParticipants,
			byRole: roleApplications
				.toSorted((a, b) => a.name.localeCompare(b.name))
				.map((role) => ({
					role: role.name,
					icon: role.icon ?? undefined,
					...appliedSplit({ total: role.total, applied: role.applied })
				}))
		},
		supervisors: ofKind({
			kind: 'SUPERVISOR',
			predicate: (row) => matchesStatsFilter({ filter, row })
		})
	};
}

// ── Supervisors (unfiltered) ────────────────────────────────────────────────

/** "Accepted" means at least one of their participants got a role. */
export function supervisorStatsOf(people: PeopleRow[]) {
	const supervisors = people.filter((row) => row.kind === 'SUPERVISOR');
	const count = (predicate: (row: PeopleRow) => boolean) =>
		sumWhere({ rows: supervisors, predicate });

	return {
		total: count(() => true),
		accepted: count((row) => row.accepted),
		rejected: count((row) => !row.accepted),
		plansAttendance: count((row) => row.attends),
		doesNotPlanAttendance: count((row) => !row.attends),
		acceptedAndPresent: count((row) => row.accepted && row.attends),
		acceptedAndNotPresent: count((row) => row.accepted && !row.attends),
		rejectedAndPresent: count((row) => !row.accepted && row.attends),
		rejectedAndNotPresent: count((row) => !row.accepted && !row.attends)
	};
}

// ── Diet and gender (filtered; supervisors only when they attend) ───────────

/** The people of each column of the diet and gender matrices. */
function matrixGroups({ people, filter }: { people: PeopleRow[]; filter: StatsFilterType }) {
	const of = ({
		kind,
		predicate
	}: {
		kind: PeopleRow['kind'];
		predicate: (row: PeopleRow) => boolean;
	}) => people.filter((row) => row.kind === kind && predicate(row));
	const filtered = (row: PeopleRow) => matchesStatsFilter({ filter, row });

	return {
		singleParticipants: of({ kind: 'SINGLE_PARTICIPANT', predicate: filtered }),
		delegationMembers: of({ kind: 'DELEGATION_MEMBER', predicate: filtered }),
		supervisors: of({ kind: 'SUPERVISOR', predicate: (row) => row.attends && filtered(row) }),
		teamMembers: of({ kind: 'TEAM_MEMBER', predicate: () => true })
	};
}

function mapGroups<T>({
	groups,
	of
}: {
	groups: ReturnType<typeof matrixGroups>;
	of: (rows: PeopleRow[]) => T;
}) {
	return {
		singleParticipants: of(groups.singleParticipants),
		delegationMembers: of(groups.delegationMembers),
		supervisors: of(groups.supervisors),
		teamMembers: of(groups.teamMembers)
	};
}

export function dietOf({ people, filter }: { people: PeopleRow[]; filter: StatsFilterType }) {
	return mapGroups({
		groups: matrixGroups({ people, filter }),
		of: (rows) => ({
			omnivore: sumWhere({ rows, predicate: (row) => row.foodPreference === 'OMNIVORE' }),
			vegetarian: sumWhere({ rows, predicate: (row) => row.foodPreference === 'VEGETARIAN' }),
			vegan: sumWhere({ rows, predicate: (row) => row.foodPreference === 'VEGAN' })
		})
	});
}

export function genderOf({ people, filter }: { people: PeopleRow[]; filter: StatsFilterType }) {
	return mapGroups({
		groups: matrixGroups({ people, filter }),
		of: (rows) => ({
			male: sumWhere({ rows, predicate: (row) => row.gender === 'MALE' }),
			female: sumWhere({ rows, predicate: (row) => row.gender === 'FEMALE' }),
			diverse: sumWhere({ rows, predicate: (row) => row.gender === 'DIVERSE' }),
			noStatement: sumWhere({ rows, predicate: (row) => row.gender === 'NO_STATEMENT' })
		})
	});
}

// ── Role assignment breakdown (filtered) ────────────────────────────────────

export function roleBasedOf({
	people,
	delegations,
	filter
}: {
	people: PeopleRow[];
	delegations: DelegationsRow[];
	filter: StatsFilterType;
}) {
	// A filter that already selects one side of the split makes the other side meaningless, so
	// it stays at zero rather than showing a number the filter contradicts.
	const showWithRole = filter !== 'NOT_APPLIED' && filter !== 'APPLIED_WITHOUT_ROLE';
	const showWithoutRole = filter !== 'NOT_APPLIED' && filter !== 'APPLIED_WITH_ROLE';

	// Only applications get a role, so both sides count applied registrations only. Counting
	// the unapplied as "without a role" put them in both "rejected" and "not applied".
	const side = (withRole: boolean) => {
		const shown = withRole ? showWithRole : showWithoutRole;
		const selected = (row: { applied: boolean; hasRole: boolean }) =>
			shown && row.applied && row.hasRole === withRole && matchesStatsFilter({ filter, row });
		return {
			members: sumWhere({
				rows: people,
				predicate: (row) => row.kind === 'DELEGATION_MEMBER' && selected(row)
			}),
			singles: sumWhere({
				rows: people,
				predicate: (row) => row.kind === 'SINGLE_PARTICIPANT' && selected(row)
			}),
			delegations: delegations.reduce(
				(sum, row) => (selected(row) ? sum + row.delegations : sum),
				0
			)
		};
	};
	const withRole = side(true);
	const withoutRole = side(false);

	// Committee seats only exist for nations, so non-state actors are left out here.
	const committeeSeated = (hasCommittee: boolean) =>
		sumWhere({
			rows: people,
			predicate: (row) =>
				row.kind === 'DELEGATION_MEMBER' &&
				row.applied &&
				row.hasNation &&
				row.hasCommittee === hasCommittee
		});

	return {
		delegationMembersWithRole: withRole.members,
		delegationMembersWithoutRole: withoutRole.members,
		delegationMembersWithCommittee: committeeSeated(true),
		delegationMembersWithoutCommittee: committeeSeated(false),
		singleParticipantsWithRole: withRole.singles,
		singleParticipantsWithoutRole: withoutRole.singles,
		delegationsWithAssignment: withRole.delegations,
		delegationsWithoutAssignment: withoutRole.delegations
	};
}

// ── Ages (filtered) ─────────────────────────────────────────────────────────

const AGE_CATEGORY_NAMES: Record<string, string> = {
	nationDelegates: 'Nation Delegates',
	nsaParticipants: 'NSA Participants',
	unassignedDelegationMembers: 'Unassigned Delegation Members',
	unassigned: 'Unassigned'
};

/** Delegation categories first, then the roles by name, then single participants without one. */
function ageCategoryRank(categoryId: string) {
	const fixed = ['nationDelegates', 'nsaParticipants', 'unassignedDelegationMembers'];
	if (fixed.includes(categoryId)) return fixed.indexOf(categoryId);
	return categoryId === 'unassigned' ? fixed.length + 1 : fixed.length;
}

type AgeGroup = { count: number; ageSum: number };

const averageOf = (group: AgeGroup) => (group.count > 0 ? group.ageSum / group.count : null);

/**
 * Age breakdown of a conference's participants, at the end of the conference: overall, per
 * category (nation delegates, non-state actor delegates, unassigned delegation members, single
 * participants per role and without one), per committee of the nation delegates, and per age.
 * Participants without a birthday are counted separately rather than dropped silently, so the
 * dashboard can show how complete the data is.
 */
export function ageStatisticsOf({ ages, filter }: { ages: AgesRow[]; filter: StatsFilterType }) {
	const rows = ages.filter((row) => matchesStatsFilter({ filter, row }));
	const known = rows.filter((row): row is AgesRow & { age: number } => row.age !== null);
	const newGroup = (): AgeGroup => ({ count: 0, ageSum: 0 });
	const add = ({ group, row }: { group: AgeGroup; row: { age: number; count: number } }) => {
		group.count += row.count;
		group.ageSum += row.age * row.count;
	};

	const overall = newGroup();
	const categories = new Map<string, AgeGroup & { name: string; type: AgesRow['categoryType'] }>();
	const committees = new Map<string, AgeGroup & { name: string; abbreviation: string }>();
	const byAge = new Map<number, Map<string, number>>();

	for (const row of known) {
		add({ group: overall, row });
		add({
			group: accumulate({
				map: categories,
				key: row.categoryId,
				create: () => ({
					...newGroup(),
					name: row.roleName ?? AGE_CATEGORY_NAMES[row.categoryId] ?? row.categoryId,
					type: row.categoryType
				})
			}),
			row
		});
		if (row.committeeId) {
			add({
				group: accumulate({
					map: committees,
					key: row.committeeId,
					create: () => ({
						...newGroup(),
						name: row.committeeName ?? '',
						abbreviation: row.committeeAbbreviation ?? ''
					})
				}),
				row
			});
		}
		const atAge = accumulate({ map: byAge, key: row.age, create: () => new Map<string, number>() });
		atAge.set(row.categoryId, (atAge.get(row.categoryId) ?? 0) + row.count);
	}

	return {
		overall: {
			average: averageOf(overall),
			total: overall.count,
			missingBirthdays: sumWhere({ rows, predicate: (row) => row.age === null })
		},
		distribution: [...byAge]
			.toSorted(([a], [b]) => a - b)
			.map(([age, byCategory]) => ({
				age,
				count: [...byCategory.values()].reduce((sum, count) => sum + count, 0),
				byCategory: [...byCategory].map(([categoryId, count]) => ({ categoryId, count }))
			})),
		byCategory: [...categories]
			.toSorted(
				([a, x], [b, y]) => ageCategoryRank(a) - ageCategoryRank(b) || x.name.localeCompare(y.name)
			)
			.map(([categoryId, group]) => ({
				categoryId,
				categoryName: group.name,
				categoryType: group.type,
				count: group.count,
				average: averageOf(group)
			})),
		byCommittee: [...committees]
			.toSorted(([, x], [, y]) => x.name.localeCompare(y.name))
			.map(([committeeId, group]) => ({
				committeeId,
				committeeName: group.name,
				abbreviation: group.abbreviation,
				count: group.count,
				average: averageOf(group)
			}))
	};
}

// ── Postal and payment status (unfiltered) ──────────────────────────────────

/** Which of postal and payment are complete; neither is not counted, it is the remainder. */
function completionBucket({ postal, payment }: { postal: boolean; payment: boolean }) {
	if (postal && payment) return 'bothComplete';
	if (postal) return 'postalOnlyComplete';
	if (payment) return 'paymentOnlyComplete';
	return undefined;
}

function postalBucket(row: ParticipantStatusRow) {
	if (row.postalDone) return 'postalDone';
	return row.postalProblem ? 'postalProblem' : 'postalPending';
}

function paymentBucket(row: ParticipantStatusRow) {
	if (row.paymentStatus === 'DONE') return 'paymentDone';
	return row.paymentStatus === 'PROBLEM' ? 'paymentProblem' : 'paymentPending';
}

/**
 * Postal and payment progress of the people expected to complete both: participants who got a
 * seat and supervisors who attend, counted even when nothing is recorded for them yet.
 */
export function postalPaymentProgressOf(statuses: ParticipantStatusRow[]) {
	const withStatus = statuses.filter((row) => row.hasStatus);
	const maxParticipants = sumWhere({ rows: statuses, predicate: (row) => row.expected });
	const counts = {
		postalDone: 0,
		postalPending: 0,
		postalProblem: 0,
		paymentDone: 0,
		paymentPending: 0,
		paymentProblem: 0,
		bothComplete: 0,
		postalOnlyComplete: 0,
		paymentOnlyComplete: 0
	};
	for (const row of withStatus) {
		if (!row.expected) continue;
		counts[postalBucket(row)] += row.count;
		counts[paymentBucket(row)] += row.count;
		const completion = completionBucket({
			postal: row.postalDone,
			payment: row.paymentStatus === 'DONE'
		});
		if (completion) counts[completion] += row.count;
	}

	return {
		maxParticipants,
		...counts,
		postalPercentage: percentage({ part: counts.postalDone, whole: maxParticipants }),
		paymentPercentage: percentage({ part: counts.paymentDone, whole: maxParticipants }),
		// Participants with no status row at all fall in here too.
		neitherComplete:
			maxParticipants - counts.bothComplete - counts.postalOnlyComplete - counts.paymentOnlyComplete
	};
}

// ── Addresses and nationalities (filtered) ──────────────────────────────────

/** People per country and ZIP area (the first three digits). */
export function addressesOf({
	addresses,
	filter
}: {
	addresses: AddressesRow[];
	filter: StatsFilterType;
}) {
	const groups = new Map<
		string,
		{ country: string | null; zipPrefix: string | null; count: number }
	>();
	for (const row of addresses) {
		if (!matchesStatsFilter({ filter, row })) continue;
		// Older user rows hold alpha-2 codes; `DE` and `DEU` are one country.
		const country = row.country === null ? null : normalizeCountry(row.country);
		const group = accumulate({
			map: groups,
			key: `${country ?? ''}:${row.zipPrefix ?? ''}`,
			create: () => ({
				country,
				zipPrefix: row.zipPrefix,
				count: 0
			})
		});
		group.count += row.count;
	}

	return [...groups.values()];
}

/** People per country of their address; people without one are left out. */
export function nationalityDistributionOf({
	addresses,
	filter
}: {
	addresses: AddressesRow[];
	filter: StatsFilterType;
}) {
	const counts = new Map<string, number>();
	for (const row of addresses) {
		if (row.country === null || !matchesStatsFilter({ filter, row })) continue;
		counts.set(row.country, (counts.get(row.country) ?? 0) + row.count);
	}
	return [...counts].map(([country, count]) => ({ country, count }));
}

// ── Committee fill rates (unfiltered, applied delegations only) ─────────────

export function committeeFillRatesOf(committees: CommitteeFillRow[]) {
	return committees
		.toSorted((a, b) => a.name.localeCompare(b.name))
		.map((committee) => ({
			committeeId: committee.committeeId,
			name: committee.name,
			abbreviation: committee.abbreviation,
			totalSeats: committee.totalSeats,
			assignedSeats: committee.assignedSeats,
			fillPercentage: percentage({ part: committee.assignedSeats, whole: committee.totalSeats })
		}));
}

// ── Registration timeline and schools (filtered) ────────────────────────────

const DAY_COUNTERS = {
	DELEGATION: 'cumulativeDelegations',
	SINGLE_PARTICIPANT: 'cumulativeSingleParticipants',
	SUPERVISOR: 'cumulativeSupervisors'
} as const;

/** Running totals per day; days without registrations are filled in so the x axis stays linear. */
export function registrationTimelineOf({
	days,
	filter
}: {
	days: RegistrationDayRow[];
	filter: StatsFilterType;
}) {
	const matching = days.filter((row) => matchesStatsFilter({ filter, row }));
	if (matching.length === 0) return [];

	const sorted = matching.toSorted((a, b) => a.day.localeCompare(b.day));
	const totals = {
		cumulativeDelegations: 0,
		cumulativeDelegationMembers: 0,
		cumulativeSingleParticipants: 0,
		cumulativeSupervisors: 0
	};
	const timeline: ({ date: Date } & typeof totals)[] = [];

	const cursor = new Date(`${sorted[0].day}T00:00:00Z`);
	const end = new Date(`${sorted[sorted.length - 1].day}T00:00:00Z`);
	let next = 0;
	while (cursor <= end) {
		const day = cursor.toISOString().slice(0, 10);
		for (; next < sorted.length && sorted[next].day === day; next++) {
			totals[DAY_COUNTERS[sorted[next].kind]] += sorted[next].registrations;
			totals.cumulativeDelegationMembers += sorted[next].members;
		}
		timeline.push({ date: new Date(cursor), ...totals });
		cursor.setUTCDate(cursor.getUTCDate() + 1);
	}
	return timeline;
}

/** Delegation members and single participants per school, each by their own school. */
export function schoolStatsOf({
	schools,
	filter
}: {
	schools: SchoolsRow[];
	filter: StatsFilterType;
}) {
	const people = new Map<string, number>();
	for (const row of schools) {
		if (!matchesStatsFilter({ filter, row })) continue;
		const key = row.school || 'Unknown';
		people.set(key, (people.get(key) ?? 0) + row.people);
	}
	return [...people]
		.map(([school, count]) => ({ school, people: count }))
		.toSorted((a, b) => b.people - a.people);
}

// ── Waiting list (unfiltered) ───────────────────────────────────────────────

export function waitingListOf(entries: WaitingListRow[]) {
	const total = sumWhere({ rows: entries, predicate: () => true });
	const visible = sumWhere({ rows: entries, predicate: (row) => !row.hidden });
	const assigned = sumWhere({ rows: entries, predicate: (row) => row.assigned });
	return { total, visible, hidden: total - visible, assigned, unassigned: total - assigned };
}

// ── Papers (unfiltered) ─────────────────────────────────────────────────────

/** The paper statistics; papers sent back without a review are left out (`countsInPaperStatistics`). */
export function paperStatsOf(allPapers: PapersRow[]) {
	const papers = allPapers.filter((row) => countsInPaperStatistics(row.status));
	const count = (predicate: (row: PapersRow) => boolean) => sumWhere({ rows: papers, predicate });
	const total = count(() => true);
	const withReviews = count((row) => row.hasReview);

	const committees = new Map<string, { name: string; abbreviation: string; count: number }>();
	for (const row of papers) {
		if (!row.committeeId) continue;
		accumulate({
			map: committees,
			key: row.committeeId,
			create: () => ({
				name: row.committeeName ?? '',
				abbreviation: row.committeeAbbreviation ?? '',
				count: 0
			})
		}).count += row.count;
	}

	return {
		total,
		byType: {
			positionPaper: count((row) => row.type === 'POSITION_PAPER'),
			workingPaper: count((row) => row.type === 'WORKING_PAPER'),
			introductionPaper: count((row) => row.type === 'INTRODUCTION_PAPER')
		},
		byStatus: {
			draft: count((row) => row.status === 'DRAFT'),
			submitted: count((row) => row.status === 'SUBMITTED'),
			changesRequested: count((row) => row.status === 'CHANGES_REQUESTED'),
			revised: count((row) => row.status === 'REVISED'),
			accepted: count((row) => row.status === 'ACCEPTED')
		},
		withReviews,
		withoutReviews: total - withReviews,
		byCommittee: [...committees].map(([committeeId, data]) => ({ committeeId, ...data }))
	};
}

// ── Role wishes (filtered) ──────────────────────────────────────────────────

/**
 * Per role, how many delegations wished for it at which place of their list, and how many of them
 * got it. Roles nobody wished for are left out. The most wanted first: by first wishes, then by
 * all wishes, then by name.
 */
export function roleWishesOf({
	wishes,
	filter
}: {
	wishes: RoleWishesRow[];
	filter: StatsFilterType;
}) {
	const roles = new Map<
		string,
		{
			roleId: string;
			kind: RoleWishesRow['kind'];
			nationAlpha3Code: string | null;
			name: string | null;
			total: number;
			granted: number;
			ranks: Map<number, { rank: number; count: number; granted: number }>;
		}
	>();
	for (const row of wishes) {
		if (!matchesStatsFilter({ filter, row })) continue;
		const role = accumulate({
			map: roles,
			key: row.roleId,
			create: () => ({
				roleId: row.roleId,
				kind: row.kind,
				nationAlpha3Code: row.nationAlpha3Code,
				name: row.name,
				total: 0,
				granted: 0,
				ranks: new Map()
			})
		});
		const rank = accumulate({
			map: role.ranks,
			key: row.rank,
			create: () => ({ rank: row.rank, count: 0, granted: 0 })
		});
		role.total += row.count;
		rank.count += row.count;
		if (row.granted) {
			role.granted += row.count;
			rank.granted += row.count;
		}
	}

	const firstWishes = (role: { ranks: Map<number, { count: number }> }) =>
		role.ranks.get(1)?.count ?? 0;
	return [...roles.values()]
		.toSorted(
			(a, b) =>
				firstWishes(b) - firstWishes(a) ||
				b.total - a.total ||
				(a.name ?? a.nationAlpha3Code ?? '').localeCompare(b.name ?? b.nationAlpha3Code ?? '')
		)
		.map(({ ranks, ...role }) => ({
			...role,
			byRank: [...ranks.values()].toSorted((a, b) => a.rank - b.rank)
		}));
}
