import { m } from '#lib/paraglide/messages';
import type { EntityType, FilterableCount, RoleCounts } from '../statsFilterValue';

type Maybe<T> = T | null | undefined;

const categoryColors = new Map([
	['nationDelegates', '#3b82f6'], // blue
	['nsaParticipants', '#8b5cf6'], // violet
	['unassignedDelegationMembers', '#6b7280'] // gray
]);

/** Colors for roles (single participants), picked by the role's index. */
const roleColors = ['#10b981', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#84cc16'];

/** A category's fixed color, or for a role the color at its index. */
export function getCategoryColor({
	categoryId,
	index
}: {
	categoryId: string;
	index: number;
}): string {
	return categoryColors.get(categoryId) ?? roleColors[index % roleColors.length];
}

const categoryNames = new Map<string, () => string>([
	['nationDelegates', m.statsNationDelegates],
	['nsaParticipants', m.statsNSAParticipants],
	['unassignedDelegationMembers', m.statsUnassignedDelegationMembers],
	['unassigned', m.statsUnassigned]
]);

/** The translated name of a fixed category; roles keep their own name. */
export function getCategoryDisplayName({
	categoryId,
	categoryName
}: {
	categoryId: string;
	categoryName: string;
}): string {
	return categoryNames.get(categoryId)?.() ?? categoryName;
}

interface AgeStats {
	distribution?: Maybe<readonly { byCategory: readonly { categoryId: string; count: number }[] }[]>;
	byCategory?: Maybe<readonly { categoryId: string; categoryName: string; categoryType: string }[]>;
}

/** One stacked series per category, counting its people at every age of the distribution. */
export function ageChartSeries(age: Maybe<AgeStats>) {
	const distribution = age?.distribution ?? [];
	if (distribution.length === 0) return [];
	let roleIndex = 0;
	return (age?.byCategory ?? []).map((category) => {
		const colorIndex = category.categoryType === 'singleParticipant' ? roleIndex++ : 0;
		return {
			name: getCategoryDisplayName({
				categoryId: category.categoryId,
				categoryName: category.categoryName
			}),
			data: distribution.map(
				(d) => d.byCategory.find((c) => c.categoryId === category.categoryId)?.count ?? 0
			),
			color: getCategoryColor({ categoryId: category.categoryId, index: colorIndex })
		};
	});
}

/** Everyone who got a seat or role. */
export const acceptedOf = (roleBased: RoleCounts) =>
	roleBased.delegationMembersWithRole + roleBased.singleParticipantsWithRole;

/** Everyone who applied but got no seat or role (yet). */
export const rejectedOf = (roleBased: RoleCounts) =>
	roleBased.delegationMembersWithoutRole + roleBased.singleParticipantsWithoutRole;

/**
 * The names of the two sides of the role split. Until the assignment is released nobody has been
 * accepted or rejected, applications just have a role or not yet.
 */
export function roleSplitLabels(assignmentReleased: boolean) {
	return assignmentReleased
		? { withRole: m.statsFilterAccepted(), withoutRole: m.statsFilterRejected() }
		: { withRole: m.statsWithRole(), withoutRole: m.statsWithoutRole() };
}

/** Accepted, rejected and not applied, for the stacked bar of the registration widget. */
export function acceptanceChartData({
	stats,
	assignmentReleased
}: {
	stats: Maybe<{ registered?: Maybe<{ notApplied: number }>; roleBased?: Maybe<RoleCounts> }>;
	assignmentReleased: boolean;
}) {
	const registered = stats?.registered;
	const roleBased = stats?.roleBased;
	if (!registered || !roleBased) return [];
	const labels = roleSplitLabels(assignmentReleased);
	return [
		{ name: labels.withRole, value: acceptedOf(roleBased), color: '#10b981' }, // emerald/success
		{ name: labels.withoutRole, value: rejectedOf(roleBased), color: '#f59e0b' }, // amber/warning
		{ name: m.registrationNotApplied(), value: registered.notApplied, color: '#6b7280' } // gray
	];
}

/** The roles of one kind and the people they seat, as the statistics' `seats` block gives them. */
type SeatsOfKind = { roles: number; seats: number };

/** The seats of nations, non-state actors and custom roles, for the stacked bar of the seats widget. */
export function seatCompositionChartData(seats: {
	nations: SeatsOfKind;
	nonStateActors: SeatsOfKind;
	customRoles: SeatsOfKind;
}) {
	return [
		{ name: m.statsSeatsNations(), value: seats.nations.seats, color: '#3b82f6' }, // blue
		{ name: m.statsSeatsNonStateActors(), value: seats.nonStateActors.seats, color: '#8b5cf6' }, // violet
		{ name: m.statsSeatsCustomRoles(), value: seats.customRoles.seats, color: '#10b981' } // emerald
	].filter((part) => part.value > 0);
}

/** How many submitted applications there are per seat, to one decimal; none without seats. */
export function applicationsPerSeat({ submitted, seats }: { submitted: number; seats: number }) {
	return seats > 0 ? Math.round((submitted / seats) * 10) / 10 : undefined;
}

type FilteredValue = (args: {
	object: FilterableCount | undefined;
	roleBasedData?: RoleCounts;
	entityType?: EntityType;
}) => number | undefined;

/** Delegation members, single participants and supervisors under the current filter. */
export function distributionChartData({
	stats,
	filteredValue
}: {
	stats: Maybe<{
		registered?: Maybe<{
			delegationMembers: FilterableCount;
			singleParticipants: FilterableCount;
			supervisors: number;
		}>;
		roleBased?: Maybe<RoleCounts>;
	}>;
	filteredValue: FilteredValue;
}) {
	const registered = stats?.registered;
	if (!registered) return [];
	const roleBased = stats?.roleBased ?? undefined;
	const count = ({ object, entityType }: { object: FilterableCount; entityType: EntityType }) =>
		filteredValue({ object, roleBasedData: roleBased, entityType }) ?? 0;
	return [
		{
			name: m.delegationMembers(),
			value: count({ object: registered.delegationMembers, entityType: 'delegationMembers' }),
			color: '#3b82f6' // blue/primary
		},
		{
			name: m.singleParticipants(),
			value: count({ object: registered.singleParticipants, entityType: 'singleParticipants' }),
			color: '#8b5cf6' // violet/secondary
		},
		{ name: m.supervisors(), value: registered.supervisors, color: '#f59e0b' } // amber/accent
	];
}
