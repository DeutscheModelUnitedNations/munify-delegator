import { describe, expect, it } from 'vitest';
import {
	filterNations,
	groupByRegion,
	isFiltered,
	NO_SEAT_FILTER,
	regionOf,
	seatsByCommitteeOf,
	toggleCommittee,
	toggleRegion,
	type NationSeatRow
} from './seatFilters';

function row(
	name: string,
	region: NationSeatRow['region'],
	seatsByCommittee: Record<string, number>
): NationSeatRow {
	return {
		id: name,
		alpha2Code: name.slice(0, 2).toLowerCase(),
		alpha3Code: name.slice(0, 3).toLowerCase(),
		name,
		region,
		seatsByCommittee,
		total: Object.values(seatsByCommittee).reduce((sum, seats) => sum + seats, 0)
	};
}

const kenya = row('Kenia', 'African Group', { ga: 2, sc: 1, ecosoc: 0 });
const chile = row('Chile', 'Latin American and Caribbean Group', { ga: 2, sc: 0, ecosoc: 1 });
const brazil = row('Brasilien', 'Latin American and Caribbean Group', { ga: 2, sc: 1, ecosoc: 1 });
const estonia = row('Estland', 'Eastern European Group', { ga: 2, sc: 0, ecosoc: 0 });
const rows = [kenya, chile, brazil, estonia];

const names = (list: NationSeatRow[]) => list.map((nation) => nation.name);

describe('filterNations', () => {
	it('keeps every nation without a filter', () => {
		expect(filterNations({ rows, filter: NO_SEAT_FILTER })).toEqual(rows);
	});

	it('searches the name in any case', () => {
		expect(names(filterNations({ rows, filter: { ...NO_SEAT_FILTER, query: ' kEN ' } }))).toEqual([
			'Kenia'
		]);
	});

	it('keeps nations with at least as many seats as the delegation has members', () => {
		const filter = { ...NO_SEAT_FILTER, delegationSize: 3 };
		expect(names(filterNations({ rows, filter }))).toEqual(['Kenia', 'Chile', 'Brasilien']);
	});

	it('leaves out hidden regional groups', () => {
		const filter = {
			...NO_SEAT_FILTER,
			hiddenRegions: ['Latin American and Caribbean Group' as const]
		};
		expect(names(filterNations({ rows, filter }))).toEqual(['Kenia', 'Estland']);
	});

	it('keeps nations without a regional group whatever groups are hidden', () => {
		const unknown = row('Palästina', null, { ga: 2 });
		const filter = { ...NO_SEAT_FILTER, hiddenRegions: ['African Group' as const] };
		expect(names(filterNations({ rows: [kenya, unknown], filter }))).toEqual(['Palästina']);
	});

	it('wants a seat in every chosen committee', () => {
		expect(
			names(filterNations({ rows, filter: { ...NO_SEAT_FILTER, committeeIds: ['sc'] } }))
		).toEqual(['Kenia', 'Brasilien']);
		expect(
			names(filterNations({ rows, filter: { ...NO_SEAT_FILTER, committeeIds: ['sc', 'ecosoc'] } }))
		).toEqual(['Brasilien']);
	});

	it('treats a committee missing from a row as no seat', () => {
		expect(
			filterNations({ rows, filter: { ...NO_SEAT_FILTER, committeeIds: ['unknown'] } })
		).toEqual([]);
	});
});

describe('groupByRegion', () => {
	it('groups in UN order, sorts by name and drops empty groups', () => {
		const unknown = row('Palästina', null, { ga: 2 });
		const groups = groupByRegion({ rows: [...rows, unknown], locale: 'de' });
		expect(groups.map((group) => group.region)).toEqual([
			'African Group',
			'Eastern European Group',
			'Latin American and Caribbean Group',
			null
		]);
		expect(names(groups[2].rows)).toEqual(['Brasilien', 'Chile']);
	});
});

describe('toggles', () => {
	it('adds and removes a committee', () => {
		expect(toggleCommittee({ chosen: ['ga'], id: 'sc' })).toEqual(['ga', 'sc']);
		expect(toggleCommittee({ chosen: ['ga', 'sc'], id: 'ga' })).toEqual(['sc']);
	});

	it('hides and shows a regional group', () => {
		expect(toggleRegion({ hidden: [], region: 'African Group' })).toEqual(['African Group']);
		expect(toggleRegion({ hidden: ['African Group'], region: 'African Group' })).toEqual([]);
	});
});

describe('isFiltered', () => {
	it('is false for the empty filter and a blank search', () => {
		expect(isFiltered(NO_SEAT_FILTER)).toBe(false);
		expect(isFiltered({ ...NO_SEAT_FILTER, query: '  ' })).toBe(false);
	});

	it('is true once any part narrows', () => {
		expect(isFiltered({ ...NO_SEAT_FILTER, query: 'ke' })).toBe(true);
		expect(isFiltered({ ...NO_SEAT_FILTER, delegationSize: 2 })).toBe(true);
		expect(isFiltered({ ...NO_SEAT_FILTER, hiddenRegions: ['African Group'] })).toBe(true);
		expect(isFiltered({ ...NO_SEAT_FILTER, committeeIds: ['ga'] })).toBe(true);
	});
});

describe('seatsByCommitteeOf', () => {
	it('gives the seats per delegation where the role sits and 0 elsewhere', () => {
		const committees = [
			{ id: 'ga', numOfSeatsPerDelegation: 2, roles: [{ id: 'ken' }, { id: 'chl' }] },
			{ id: 'sc', numOfSeatsPerDelegation: 1, roles: [{ id: 'chl' }] }
		];
		expect(seatsByCommitteeOf({ roleId: 'ken', committees })).toEqual({ ga: 2, sc: 0 });
		expect(seatsByCommitteeOf({ roleId: 'chl', committees })).toEqual({ ga: 2, sc: 1 });
	});
});

describe('regionOf', () => {
	it('names the regional group of a UN member', () => {
		expect(regionOf('KEN')).toBe('African Group');
	});

	it('is null for a code without a group', () => {
		expect(regionOf('XXX')).toBeNull();
	});
});
