import { describe, expect, test } from 'vitest';
import {
	schoolStatsOf,
	addressesOf,
	ageStatisticsOf,
	dietOf,
	nationalityDistributionOf,
	paperStatsOf,
	postalPaymentProgressOf,
	registrationStatisticsOf,
	registrationTimelineOf,
	roleBasedOf,
	roleWishesOf,
	supervisorStatsOf
} from './statisticsViews';
import { matchesStatsFilter } from './statisticsFilters';

type PeopleRow = Parameters<typeof supervisorStatsOf>[0][number];
type DelegationsRow = Parameters<typeof roleBasedOf>[0]['delegations'][number];
type AgesRow = Parameters<typeof ageStatisticsOf>[0]['ages'][number];
type StatusRow = Parameters<typeof postalPaymentProgressOf>[0][number];

const person = (overrides: Partial<PeopleRow>): PeopleRow => ({
	conferenceId: 'c',
	kind: 'DELEGATION_MEMBER',
	applied: false,
	hasRole: false,
	hasNation: false,
	hasCommittee: false,
	accepted: false,
	attends: true,
	gender: null,
	foodPreference: null,
	count: 1,
	...overrides
});

const delegations = (overrides: Partial<DelegationsRow>): DelegationsRow => ({
	conferenceId: 'c',
	applied: false,
	hasRole: false,
	delegations: 1,
	members: 1,
	...overrides
});

describe('matchesStatsFilter', () => {
	const rows = {
		notApplied: { applied: false, hasRole: false },
		applied: { applied: true, hasRole: false },
		withRole: { applied: true, hasRole: true }
	};

	test('selects by applied and role', () => {
		const selected = (filter: Parameters<typeof matchesStatsFilter>[0]['filter']) =>
			Object.entries(rows)
				.filter(([, row]) => matchesStatsFilter({ filter, row }))
				.map(([name]) => name);

		expect(selected('ALL')).toEqual(['notApplied', 'applied', 'withRole']);
		expect(selected('APPLIED')).toEqual(['applied', 'withRole']);
		expect(selected('NOT_APPLIED')).toEqual(['notApplied']);
		expect(selected('APPLIED_WITH_ROLE')).toEqual(['withRole']);
		expect(selected('APPLIED_WITHOUT_ROLE')).toEqual(['applied']);
	});
});

describe('registrationStatisticsOf', () => {
	test('totals ignore the filter, the supervisor count follows it', () => {
		const people = [
			person({ kind: 'DELEGATION_MEMBER', applied: true, count: 5 }),
			person({ kind: 'DELEGATION_MEMBER', applied: false, count: 2 }),
			person({ kind: 'SINGLE_PARTICIPANT', applied: true, count: 3 }),
			person({ kind: 'SUPERVISOR', applied: true, count: 4 }),
			person({ kind: 'SUPERVISOR', applied: false, count: 1 }),
			person({ kind: 'TEAM_MEMBER', count: 9 })
		];
		const stats = registrationStatisticsOf({
			people,
			delegations: [
				delegations({ applied: true, delegations: 2 }),
				delegations({ delegations: 1 })
			],
			roleApplications: [
				{
					conferenceId: 'c',
					roleId: 'r2',
					name: 'Presse',
					icon: null,
					total: 2,
					applied: 1
				},
				{
					conferenceId: 'c',
					roleId: 'r1',
					name: 'Gericht',
					icon: 'gavel',
					total: 0,
					applied: 0
				}
			],
			filter: 'APPLIED'
		});

		expect(stats).toMatchObject({
			total: 10,
			applied: 8,
			notApplied: 2,
			delegations: { total: 3, applied: 2, notApplied: 1 },
			delegationMembers: { total: 7, applied: 5, notApplied: 2 },
			singleParticipants: { total: 3, applied: 3, notApplied: 0 },
			supervisors: 4
		});
		expect(stats.singleParticipants.byRole).toEqual([
			{ role: 'Gericht', icon: 'gavel', total: 0, applied: 0, notApplied: 0 },
			{ role: 'Presse', icon: undefined, total: 2, applied: 1, notApplied: 1 }
		]);
	});
});

describe('supervisors', () => {
	const supervisors = [
		person({ kind: 'SUPERVISOR', accepted: true, attends: true, foodPreference: 'VEGAN' }),
		person({ kind: 'SUPERVISOR', accepted: true, attends: false, foodPreference: 'VEGAN' }),
		person({ kind: 'SUPERVISOR', accepted: false, attends: true, count: 2 })
	];

	test('are split by acceptance and attendance', () => {
		expect(supervisorStatsOf(supervisors)).toEqual({
			total: 4,
			accepted: 2,
			rejected: 2,
			plansAttendance: 3,
			doesNotPlanAttendance: 1,
			acceptedAndPresent: 1,
			acceptedAndNotPresent: 1,
			rejectedAndPresent: 2,
			rejectedAndNotPresent: 0
		});
	});

	test('only count towards the diet when they attend', () => {
		expect(dietOf({ people: supervisors, filter: 'ALL' }).supervisors).toEqual({
			omnivore: 0,
			vegetarian: 0,
			vegan: 1
		});
	});
});

describe('roleBasedOf', () => {
	const people = [
		person({ applied: true, hasRole: true, hasNation: true, hasCommittee: true, count: 3 }),
		person({ applied: true, hasRole: true, hasNation: true, count: 1 }),
		person({ applied: true, hasRole: false, count: 2 }),
		person({ kind: 'SINGLE_PARTICIPANT', applied: true, hasRole: true, count: 4 })
	];
	const rows = [
		delegations({ applied: true, hasRole: true, delegations: 2 }),
		delegations({ applied: true, delegations: 1 })
	];

	test('splits members, single participants and delegations by role', () => {
		expect(roleBasedOf({ people, delegations: rows, filter: 'ALL' })).toEqual({
			delegationMembersWithRole: 4,
			delegationMembersWithoutRole: 2,
			delegationMembersWithCommittee: 3,
			delegationMembersWithoutCommittee: 1,
			singleParticipantsWithRole: 4,
			singleParticipantsWithoutRole: 0,
			delegationsWithAssignment: 2,
			delegationsWithoutAssignment: 1
		});
	});

	test('counts applied registrations only', () => {
		const withUnapplied = [
			...people,
			person({ applied: false, hasRole: false, count: 5 }),
			person({ kind: 'SINGLE_PARTICIPANT', applied: false, hasRole: false, count: 7 })
		];
		const unappliedDelegations = [...rows, delegations({ applied: false, delegations: 3 })];
		const stats = roleBasedOf({
			people: withUnapplied,
			delegations: unappliedDelegations,
			filter: 'ALL'
		});
		expect(stats.delegationMembersWithoutRole).toBe(2);
		expect(stats.singleParticipantsWithoutRole).toBe(0);
		expect(stats.delegationsWithoutAssignment).toBe(1);
	});

	test('leaves the side a filter excludes at zero', () => {
		const stats = roleBasedOf({ people, delegations: rows, filter: 'APPLIED_WITH_ROLE' });
		expect(stats.delegationMembersWithoutRole).toBe(0);
		expect(stats.delegationsWithoutAssignment).toBe(0);
		expect(stats.delegationMembersWithRole).toBe(4);
	});
});

describe('ageStatisticsOf', () => {
	const age = (overrides: Partial<AgesRow>): AgesRow => ({
		conferenceId: 'c',
		categoryId: 'nationDelegates',
		categoryType: 'delegationMember',
		roleName: null,
		committeeId: null,
		committeeName: null,
		committeeAbbreviation: null,
		applied: true,
		hasRole: true,
		age: 16,
		count: 1,
		...overrides
	});
	const rows = [
		age({ committeeId: 'gv', committeeName: 'GV', committeeAbbreviation: 'GV', age: 16, count: 3 }),
		age({ committeeId: 'gv', committeeName: 'GV', committeeAbbreviation: 'GV', age: 18, count: 1 }),
		age({ categoryId: 'unassigned', categoryType: 'singleParticipant', hasRole: false, age: 20 }),
		age({
			categoryId: 'role_x',
			categoryType: 'singleParticipant',
			roleName: 'Presse',
			age: 17,
			count: 2
		}),
		age({ age: null, count: 5 })
	];

	test('weights every age by its head count', () => {
		const stats = ageStatisticsOf({ ages: rows, filter: 'ALL' });

		expect(stats.overall).toEqual({
			average: (16 * 3 + 18 + 20 + 17 * 2) / 7,
			total: 7,
			missingBirthdays: 5
		});
		expect(stats.byCommittee).toEqual([
			{ committeeId: 'gv', committeeName: 'GV', abbreviation: 'GV', count: 4, average: 16.5 }
		]);
		expect(stats.distribution.map(({ age, count }) => [age, count])).toEqual([
			[16, 3],
			[17, 2],
			[18, 1],
			[20, 1]
		]);
	});

	test('orders delegation categories before roles before single participants without one', () => {
		expect(
			ageStatisticsOf({ ages: rows, filter: 'ALL' }).byCategory.map((c) => c.categoryName)
		).toEqual(['Nation Delegates', 'Presse', 'Unassigned']);
	});

	test('applies the filter', () => {
		const stats = ageStatisticsOf({ ages: rows, filter: 'APPLIED_WITHOUT_ROLE' });
		expect(stats.overall).toEqual({ average: 20, total: 1, missingBirthdays: 0 });
	});
});

describe('postalPaymentProgressOf', () => {
	const status = (overrides: Partial<StatusRow>): StatusRow => ({
		conferenceId: 'c',
		expected: true,
		hasStatus: true,
		paymentStatus: 'PENDING',
		postalDone: false,
		postalProblem: false,
		didAttend: false,
		count: 1,
		...overrides
	});

	test('measures progress against everyone expected, with or without a status row', () => {
		const postalPaymentProgress = postalPaymentProgressOf([
			status({ paymentStatus: 'DONE', postalDone: true, count: 2 }),
			status({ paymentStatus: 'DONE' }),
			status({ postalProblem: true }),
			status({ hasStatus: false, paymentStatus: null, count: 4 }),
			status({ expected: false, paymentStatus: 'DONE', didAttend: true })
		]);

		expect(postalPaymentProgress).toEqual({
			maxParticipants: 8,
			postalDone: 2,
			postalPending: 1,
			postalProblem: 1,
			postalPercentage: 25,
			paymentDone: 3,
			paymentPending: 1,
			paymentProblem: 0,
			paymentPercentage: 38,
			bothComplete: 2,
			postalOnlyComplete: 0,
			paymentOnlyComplete: 1,
			neitherComplete: 5
		});
	});
});

describe('registrationTimelineOf', () => {
	test('accumulates per day and fills the days in between', () => {
		const day = (
			date: string,
			kind: 'DELEGATION' | 'SINGLE_PARTICIPANT' | 'SUPERVISOR',
			registrations: number,
			members = 0
		) => ({
			conferenceId: 'c',
			day: date,
			kind,
			applied: true,
			hasRole: false,
			registrations,
			members
		});

		expect(
			registrationTimelineOf({
				days: [
					day('2026-03-30', 'SUPERVISOR', 1),
					day('2026-03-28', 'DELEGATION', 2, 7),
					day('2026-03-28', 'SINGLE_PARTICIPANT', 1)
				],
				filter: 'ALL'
			})
		).toEqual([
			{
				date: new Date('2026-03-28T00:00:00Z'),
				cumulativeDelegations: 2,
				cumulativeDelegationMembers: 7,
				cumulativeSingleParticipants: 1,
				cumulativeSupervisors: 0
			},
			{
				date: new Date('2026-03-29T00:00:00Z'),
				cumulativeDelegations: 2,
				cumulativeDelegationMembers: 7,
				cumulativeSingleParticipants: 1,
				cumulativeSupervisors: 0
			},
			{
				date: new Date('2026-03-30T00:00:00Z'),
				cumulativeDelegations: 2,
				cumulativeDelegationMembers: 7,
				cumulativeSingleParticipants: 1,
				cumulativeSupervisors: 1
			}
		]);
	});
});

describe('addressesOf', () => {
	test('merges the filter dimensions of one address', () => {
		const address = (applied: boolean, zipPrefix: string | null, count: number) => ({
			conferenceId: 'c',
			applied,
			hasRole: false,
			country: 'DEU',
			zipPrefix,
			count
		});

		expect(
			addressesOf({
				addresses: [address(true, '241', 2), address(false, '241', 1), address(true, null, 4)],
				filter: 'ALL'
			})
		).toEqual([
			{ country: 'DEU', zipPrefix: '241', count: 3 },
			{ country: 'DEU', zipPrefix: null, count: 4 }
		]);
	});

	test('counts alpha-2 countries of older rows with their alpha-3 code', () => {
		const address = (country: string, count: number) => ({
			conferenceId: 'c',
			applied: true,
			hasRole: false,
			country,
			zipPrefix: '241',
			count
		});

		expect(
			addressesOf({ addresses: [address('DEU', 2), address('DE', 1)], filter: 'ALL' })
		).toEqual([{ country: 'DEU', zipPrefix: '241', count: 3 }]);
	});
});

describe('nationalityDistributionOf', () => {
	const address = (applied: boolean, country: string | null, count: number) => ({
		conferenceId: 'c',
		applied,
		hasRole: false,
		country,
		zipPrefix: null,
		count
	});

	test('sums the counts per country and skips addresses without one', () => {
		expect(
			nationalityDistributionOf({
				addresses: [
					address(true, 'DEU', 2),
					address(false, 'DEU', 1),
					address(true, 'AUT', 4),
					address(true, null, 5)
				],
				filter: 'ALL'
			})
		).toEqual([
			{ country: 'DEU', count: 3 },
			{ country: 'AUT', count: 4 }
		]);
	});

	test('leaves out addresses the filter excludes', () => {
		expect(
			nationalityDistributionOf({
				addresses: [address(true, 'DEU', 2), address(false, 'DEU', 1), address(false, 'AUT', 4)],
				filter: 'APPLIED'
			})
		).toEqual([{ country: 'DEU', count: 2 }]);
	});
});

describe('schoolStatsOf', () => {
	const row = (school: string | null, people: number, applied = true) => ({
		conferenceId: 'c',
		applied,
		hasRole: false,
		schoolId: school,
		school,
		people
	});

	test('counts people by their own school, most first, without one as "Unknown"', () => {
		expect(
			schoolStatsOf({
				schools: [row('Kiel', 2), row('Lübeck', 5), row('Kiel', 4, false), row(null, 1)],
				filter: 'ALL'
			})
		).toEqual([
			{ school: 'Kiel', people: 6 },
			{ school: 'Lübeck', people: 5 },
			{ school: 'Unknown', people: 1 }
		]);
	});

	test('follows the filter', () => {
		expect(
			schoolStatsOf({ schools: [row('Kiel', 2), row('Kiel', 4, false)], filter: 'NOT_APPLIED' })
		).toEqual([{ school: 'Kiel', people: 4 }]);
	});
});

describe('roleWishesOf', () => {
	type WishRow = Parameters<typeof roleWishesOf>[0]['wishes'][number];
	const wish = (overrides: Partial<WishRow>): WishRow => ({
		conferenceId: 'c',
		roleId: 'deu',
		kind: 'NATION',
		nationAlpha3Code: 'DEU',
		name: null,
		rank: 1,
		applied: true,
		hasRole: false,
		granted: false,
		count: 1,
		...overrides
	});

	test('sums the rows of a role by rank and counts who got it', () => {
		const [germany] = roleWishesOf({
			wishes: [
				wish({ rank: 2, count: 3 }),
				wish({ rank: 1, count: 2, hasRole: true, granted: true }),
				wish({ rank: 1, count: 4 })
			],
			filter: 'ALL'
		});
		expect(germany).toEqual({
			roleId: 'deu',
			kind: 'NATION',
			nationAlpha3Code: 'DEU',
			name: null,
			total: 9,
			granted: 2,
			byRank: [
				{ rank: 1, count: 6, granted: 2 },
				{ rank: 2, count: 3, granted: 0 }
			]
		});
	});

	test('puts the roles with the most first wishes first, then by all wishes and name', () => {
		const order = roleWishesOf({
			wishes: [
				wish({ roleId: 'fra', nationAlpha3Code: 'FRA', rank: 2, count: 10 }),
				wish({ roleId: 'usa', nationAlpha3Code: 'USA', rank: 1, count: 3 }),
				wish({ roleId: 'deu', nationAlpha3Code: 'DEU', rank: 1, count: 3 }),
				wish({ roleId: 'deu', nationAlpha3Code: 'DEU', rank: 3, count: 1 }),
				wish({ roleId: 'chn', nationAlpha3Code: 'CHN', rank: 1, count: 3 })
			],
			filter: 'ALL'
		}).map((role) => role.roleId);
		expect(order).toEqual(['deu', 'chn', 'usa', 'fra']);
	});

	test('follows the filter and leaves out roles nobody selected wished for', () => {
		const roles = roleWishesOf({
			wishes: [
				wish({ roleId: 'deu', applied: true, count: 2 }),
				wish({ roleId: 'fra', nationAlpha3Code: 'FRA', applied: false, count: 5 })
			],
			filter: 'APPLIED'
		});
		expect(roles.map((role) => [role.roleId, role.total])).toEqual([['deu', 2]]);
	});
});

describe('paperStatsOf', () => {
	const row = (
		status: 'SUBMITTED' | 'REVISED' | 'ACCEPTED' | 'CHANGES_REQUESTED' | 'NOT_REVIEWED',
		count: number
	) => ({
		conferenceId: 'c',
		type: 'POSITION_PAPER' as const,
		status,
		hasReview: status !== 'SUBMITTED',
		committeeId: null,
		committeeName: null,
		committeeAbbreviation: null,
		count
	});

	test('counts revised papers apart from first submissions', () => {
		const stats = paperStatsOf([
			row('SUBMITTED', 3),
			row('REVISED', 2),
			row('CHANGES_REQUESTED', 1),
			row('ACCEPTED', 4)
		]);
		expect(stats.byStatus).toEqual({
			draft: 0,
			submitted: 3,
			changesRequested: 1,
			revised: 2,
			accepted: 4
		});
		expect(stats.total).toBe(10);
	});

	test('leaves papers sent back without a review out of every number', () => {
		const stats = paperStatsOf([row('ACCEPTED', 4), row('NOT_REVIEWED', 2)]);
		expect(stats.total).toBe(4);
		expect(stats.withReviews).toBe(4);
		expect(stats.withoutReviews).toBe(0);
		expect(stats.byType.positionPaper).toBe(4);
	});
});
