import getNationRegionalGroup from '#lib/helpers/getNationRegionalGroup';
import {
	isRegionalGroup,
	regionalGroups,
	type RegionalGroup
} from '#lib/helpers/seatPlanning/unMembers';

/** One nation of the seat overview: where it sits and how many delegates it has there. */
export interface NationSeatRow {
	id: string;
	alpha2Code: string;
	alpha3Code: string;
	name: string;
	region: RegionalGroup | null;
	/** committee id → seats the nation holds there (0 when it is not part of it) */
	seatsByCommittee: Record<string, number>;
	total: number;
}

export interface SeatFilter {
	/** part of the nation's name, any case */
	query: string;
	/** members of the visitor's delegation; 0 for no limit */
	delegationSize: number;
	/** regional groups switched off */
	hiddenRegions: readonly RegionalGroup[];
	/** committees the nation must sit in, every one of them */
	committeeIds: readonly string[];
}

export const NO_SEAT_FILTER: SeatFilter = {
	query: '',
	delegationSize: 0,
	hiddenRegions: [],
	committeeIds: []
};

/** A nation's UN regional group, or null where it belongs to none (observers, unknown codes) */
export function regionOf(alpha3Code: string): RegionalGroup | null {
	const region = getNationRegionalGroup(alpha3Code) ?? '';
	return isRegionalGroup(region) ? region : null;
}

/** Whether any part of the filter narrows the nations */
export function isFiltered(filter: SeatFilter) {
	return (
		filter.query.trim() !== '' ||
		filter.delegationSize > 0 ||
		filter.hiddenRegions.length > 0 ||
		filter.committeeIds.length > 0
	);
}

/** The seats a role holds in each committee: the committee's seats per delegation where it sits, 0 elsewhere. */
export function seatsByCommitteeOf({
	roleId,
	committees
}: {
	roleId: string;
	committees: readonly {
		id: string;
		numOfSeatsPerDelegation: number;
		roles: readonly { id: string }[];
	}[];
}): Record<string, number> {
	return Object.fromEntries(
		committees.map((committee) => [
			committee.id,
			committee.roles.some((seated) => seated.id === roleId) ? committee.numOfSeatsPerDelegation : 0
		])
	);
}

/**
 * The nations that match every part of the filter. A delegation can only represent a nation with
 * at least as many seats as it has members, so the size keeps nations with enough seats.
 */
export function filterNations({ rows, filter }: { rows: NationSeatRow[]; filter: SeatFilter }) {
	const query = filter.query.trim().toLocaleLowerCase();
	return rows.filter(
		(row) =>
			(!query || row.name.toLocaleLowerCase().includes(query)) &&
			row.total >= filter.delegationSize &&
			!(row.region && filter.hiddenRegions.includes(row.region)) &&
			filter.committeeIds.every((id) => (row.seatsByCommittee[id] ?? 0) > 0)
	);
}

/**
 * Rows grouped by regional group in the order the UN lists them, each sorted by name; groups
 * without rows are left out. Nations without a known group come last.
 */
export function groupByRegion({ rows, locale }: { rows: NationSeatRow[]; locale: string }) {
	const byName = (a: NationSeatRow, b: NationSeatRow) => a.name.localeCompare(b.name, locale);
	return [...regionalGroups, null]
		.map((region) => ({
			region,
			rows: rows.filter((row) => row.region === region).sort(byName)
		}))
		.filter((group) => group.rows.length > 0);
}

/** Adds the committee if it is not chosen yet, removes it otherwise. */
export function toggleCommittee({ chosen, id }: { chosen: readonly string[]; id: string }) {
	return chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id];
}

/** Switches a regional group off if it is shown, on otherwise. */
export function toggleRegion({
	hidden,
	region
}: {
	hidden: readonly RegionalGroup[];
	region: RegionalGroup;
}) {
	return hidden.includes(region) ? hidden.filter((other) => other !== region) : [...hidden, region];
}
