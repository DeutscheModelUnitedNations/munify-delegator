import { describe, expect, test } from 'vitest';
import { m } from '#lib/paraglide/messages';
import { filteredStatValue } from '../statsFilterValue';
import {
	acceptanceChartData,
	acceptedOf,
	ageChartSeries,
	applicationsPerSeat,
	distributionChartData,
	getCategoryColor,
	getCategoryDisplayName,
	rejectedOf,
	seatCompositionChartData
} from './chartData';

const roleBased = {
	delegationMembersWithRole: 3,
	delegationMembersWithoutRole: 1,
	singleParticipantsWithRole: 2,
	singleParticipantsWithoutRole: 4
};

describe('getCategoryColor', () => {
	test('uses fixed colors for known categories and cycles role colors by index', () => {
		expect(getCategoryColor({ categoryId: 'nationDelegates', index: 5 })).toBe('#3b82f6');
		expect(getCategoryColor({ categoryId: 'nsaParticipants', index: 0 })).toBe('#8b5cf6');
		expect(getCategoryColor({ categoryId: 'unassignedDelegationMembers', index: 0 })).toBe(
			'#6b7280'
		);
		expect(getCategoryColor({ categoryId: 'role-1', index: 0 })).toBe('#10b981');
		expect(getCategoryColor({ categoryId: 'role-7', index: 7 })).toBe(
			getCategoryColor({ categoryId: 'role-1', index: 1 })
		);
	});
});

describe('getCategoryDisplayName', () => {
	test('translates fixed categories and keeps role names', () => {
		expect(getCategoryDisplayName({ categoryId: 'nationDelegates', categoryName: 'x' })).toBe(
			m.statsNationDelegates()
		);
		expect(getCategoryDisplayName({ categoryId: 'nsaParticipants', categoryName: 'x' })).toBe(
			m.statsNSAParticipants()
		);
		expect(
			getCategoryDisplayName({ categoryId: 'unassignedDelegationMembers', categoryName: 'x' })
		).toBe(m.statsUnassignedDelegationMembers());
		expect(getCategoryDisplayName({ categoryId: 'unassigned', categoryName: 'x' })).toBe(
			m.statsUnassigned()
		);
		expect(getCategoryDisplayName({ categoryId: 'role-1', categoryName: 'Press' })).toBe('Press');
	});
});

describe('ageChartSeries', () => {
	test('is empty without a distribution', () => {
		expect(ageChartSeries(undefined)).toEqual([]);
		expect(ageChartSeries({ distribution: null, byCategory: [] })).toEqual([]);
		expect(ageChartSeries({ distribution: [], byCategory: [] })).toEqual([]);
	});

	test('builds one series per category with role colors by role index', () => {
		const series = ageChartSeries({
			distribution: [
				{ byCategory: [{ categoryId: 'nationDelegates', count: 2 }] },
				{
					byCategory: [
						{ categoryId: 'nationDelegates', count: 1 },
						{ categoryId: 'r2', count: 4 }
					]
				}
			],
			byCategory: [
				{ categoryId: 'nationDelegates', categoryName: 'n', categoryType: 'delegationMember' },
				{ categoryId: 'r1', categoryName: 'Press', categoryType: 'singleParticipant' },
				{ categoryId: 'r2', categoryName: 'Judge', categoryType: 'singleParticipant' }
			]
		});
		expect(series).toEqual([
			{ name: m.statsNationDelegates(), data: [2, 1], color: '#3b82f6' },
			{ name: 'Press', data: [0, 0], color: '#10b981' },
			{ name: 'Judge', data: [0, 4], color: '#f59e0b' }
		]);
	});

	test('has no series without categories', () => {
		expect(ageChartSeries({ distribution: [{ byCategory: [] }] })).toEqual([]);
	});
});

describe('acceptedOf / rejectedOf', () => {
	test('sum both entity types', () => {
		expect(acceptedOf(roleBased)).toBe(5);
		expect(rejectedOf(roleBased)).toBe(5);
	});
});

describe('acceptanceChartData', () => {
	test('needs registrations and role counts', () => {
		expect(acceptanceChartData({ stats: undefined, assignmentReleased: true })).toEqual([]);
		expect(
			acceptanceChartData({
				stats: { registered: { notApplied: 1 }, roleBased: null },
				assignmentReleased: true
			})
		).toEqual([]);
		expect(
			acceptanceChartData({ stats: { registered: null, roleBased }, assignmentReleased: true })
		).toEqual([]);
	});

	test('shows accepted, rejected and not applied', () => {
		expect(
			acceptanceChartData({
				stats: { registered: { notApplied: 7 }, roleBased },
				assignmentReleased: true
			}).map((d) => d.value)
		).toEqual([5, 5, 7]);
	});

	test('names the sides by the release of the assignment', () => {
		const names = (assignmentReleased: boolean) =>
			acceptanceChartData({
				stats: { registered: { notApplied: 7 }, roleBased },
				assignmentReleased
			}).map((d) => d.name);
		expect(names(true)).toEqual([
			m.statsFilterAccepted(),
			m.statsFilterRejected(),
			m.registrationNotApplied()
		]);
		expect(names(false)).toEqual([
			m.statsWithRole(),
			m.statsWithoutRole(),
			m.registrationNotApplied()
		]);
	});
});

describe('distributionChartData', () => {
	const registered = {
		delegationMembers: { total: 10, applied: 6, notApplied: 4 },
		singleParticipants: { total: 3, applied: 2, notApplied: 1 },
		supervisors: 2
	};

	test('needs registrations', () => {
		expect(distributionChartData({ stats: undefined, filteredValue: () => 1 })).toEqual([]);
		expect(distributionChartData({ stats: { registered: null }, filteredValue: () => 1 })).toEqual(
			[]
		);
	});

	test('counts each group under the filter', () => {
		const applied = distributionChartData({
			stats: { registered, roleBased },
			filteredValue: ({ object, roleBasedData, entityType }) =>
				filteredStatValue({ filter: 'applied', object, roleBasedData, entityType })
		});
		expect(applied.map((d) => d.value)).toEqual([6, 2, 2]);
		const withRole = distributionChartData({
			stats: { registered, roleBased },
			filteredValue: ({ object, roleBasedData, entityType }) =>
				filteredStatValue({
					filter: 'appliedWithRole',
					object,
					roleBasedData,
					entityType
				})
		});
		expect(withRole.map((d) => d.value)).toEqual([3, 2, 2]);
	});

	test('counts a missing value as zero', () => {
		const result = distributionChartData({
			stats: { registered, roleBased: null },
			filteredValue: ({ object, roleBasedData, entityType }) =>
				filteredStatValue({
					filter: 'appliedWithRole',
					object,
					roleBasedData,
					entityType
				})
		});
		expect(result.map((d) => d.value)).toEqual([0, 0, 2]);
	});
});

describe('seatCompositionChartData', () => {
	test('shows the seats of each kind and leaves out kinds without any', () => {
		expect(
			seatCompositionChartData({
				nations: { roles: 30, seats: 120 },
				nonStateActors: { roles: 0, seats: 0 },
				customRoles: { roles: 2, seats: 10 }
			})
		).toEqual([
			{ name: m.statsSeatsNations(), value: 120, color: '#3b82f6' },
			{ name: m.statsSeatsCustomRoles(), value: 10, color: '#10b981' }
		]);
	});
});

describe('applicationsPerSeat', () => {
	test('divides to one decimal', () => {
		expect(applicationsPerSeat({ submitted: 244, seats: 186 })).toBe(1.3);
		expect(applicationsPerSeat({ submitted: 90, seats: 100 })).toBe(0.9);
	});

	test('has nothing to say without seats', () => {
		expect(applicationsPerSeat({ submitted: 10, seats: 0 })).toBeUndefined();
	});
});
