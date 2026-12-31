import { LIST_LIMITS } from '#lib/api/listLimits';
import { client } from '#lib/api/rumbleClient/client';
import { roleSeats } from '#lib/helpers/conferenceRole';
import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
import { regionOf, seatsByCommitteeOf, type NationSeatRow } from './seatFilters';

/** Everything the public seat overview shows: the committees with their nations, plus the NSAs. */
export function fetchConferenceSeats(conferenceId: string) {
	return client.subscribe.conference({
		__args: { id: conferenceId },
		title: true,
		longTitle: true,
		state: true,
		committees: {
			__args: { limit: LIST_LIMITS.committees },
			abbreviation: true,
			name: true,
			numOfSeatsPerDelegation: true,
			roles: { __args: { limit: LIST_LIMITS.committeeRoles }, id: true },
			agendaItems: { __args: { limit: LIST_LIMITS.agendaItems }, title: true, teaserText: true }
		},
		roles: {
			kind: true,
			abbreviation: true,
			name: true,
			description: true,
			icon: true,
			seatAmount: true,
			nation: { alpha2Code: true, alpha3Code: true }
		}
	});
}

export type ConferenceSeats = Awaited<ReturnType<typeof fetchConferenceSeats>>;

/** The nation roles that sit in at least one committee, with their seats per committee. */
export function nationSeatRows(conference: ConferenceSeats): NationSeatRow[] {
	const { committees } = conference;
	return conference.roles.flatMap((role) => {
		const nation = role.kind === 'NATION' ? role.nation : null;
		if (!nation) return [];
		const total = roleSeats({ role, committees });
		if (total === 0) return [];
		return [
			{
				id: role.id,
				alpha2Code: nation.alpha2Code,
				alpha3Code: nation.alpha3Code,
				name: getFullTranslatedCountryNameFromISO3Code(nation.alpha3Code),
				region: regionOf(nation.alpha3Code),
				seatsByCommittee: seatsByCommitteeOf({ roleId: role.id, committees }),
				total
			}
		];
	});
}

/** The conference's non-state actors */
export function nonStateActorsOf(conference: ConferenceSeats) {
	return conference.roles.filter((role) => role.kind === 'NON_STATE_ACTOR');
}
