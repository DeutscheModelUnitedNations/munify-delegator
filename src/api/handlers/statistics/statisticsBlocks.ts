import type { StatsFilterType } from './statisticsFilters';
import {
	addressesOf,
	ageStatisticsOf,
	committeeFillRatesOf,
	countdownsOf,
	dietOf,
	genderOf,
	nationalityDistributionOf,
	paperStatsOf,
	postalPaymentProgressOf,
	registrationStatisticsOf,
	registrationTimelineOf,
	roleBasedOf,
	roleWishesOf,
	schoolStatsOf,
	supervisorStatsOf,
	waitingListOf
} from './statisticsViews';
import { rolePopularityOf } from './rolePopularity';
import { statisticsRefreshedAt, type StatisticsRows } from './statisticsData';
import { zipCoordinates } from './zipCoordinates';
import { messageStatsOf } from './messageTypes';
import { paymentTransferStatsOf, postalShipmentStatsOf } from './shipmentStats';
import { paymentTransferRowsOf, postalLostAfterDaysOf, postalShipmentRowsOf } from './shipmentData';
import { offeredSeatsOf } from '#api/handlers/conference/conferenceService';

/** What the blocks of the statistics are computed from; each view's rows are loaded once. */
interface StatisticsSource {
	conferenceId: string;
	conference: { startConference: Date; applicationDeadline: Date };
	filter: StatsFilterType;
	rows: StatisticsRows;
}

/**
 * The dashboard's blocks, each a function rumble calls only when the block is asked for: a tile of
 * the page reads the views its own figures come from, not everybody's.
 */
export function statisticsOf({ conferenceId, conference, filter, rows }: StatisticsSource) {
	return {
		refreshedAt: () => statisticsRefreshedAt(),
		countdowns: () => countdownsOf({ conference }),
		seats: () => offeredSeatsOf(conferenceId),
		registered: async () => {
			const [people, delegations, roleApplications] = await Promise.all([
				rows.people(),
				rows.delegations(),
				rows.roleApplications()
			]);
			return registrationStatisticsOf({ people, delegations, roleApplications, filter });
		},
		age: async () => ageStatisticsOf({ ages: await rows.ages(), filter }),
		diet: async () => dietOf({ people: await rows.people(), filter }),
		gender: async () => genderOf({ people: await rows.people(), filter }),
		addresses: async () =>
			addressesOf({ addresses: await rows.addresses(), filter }).map((address) => ({
				...address,
				...(address.country !== null
					? zipCoordinates({ country: address.country, zipPrefix: address.zipPrefix })
					: undefined)
			})),
		roleBased: async () => {
			const [people, delegations] = await Promise.all([rows.people(), rows.delegations()]);
			return roleBasedOf({ people, delegations, filter });
		},
		roleWishes: async () => roleWishesOf({ wishes: await rows.roleWishes(), filter }),
		rolePopularity: async () => {
			const [popularity, wishes] = await Promise.all([rows.popularityRoles(), rows.roleWishes()]);
			return rolePopularityOf({ ...popularity, wishes, filter }).map(({ role, ...counts }) => ({
				roleId: role.id,
				kind: role.kind,
				nationAlpha3Code: role.nationAlpha3Code,
				nationAlpha2Code: role.nation?.alpha2Code ?? null,
				name: role.kind === 'NATION' ? null : role.name,
				abbreviation: role.abbreviation,
				icon: role.icon,
				...counts
			}));
		},
		committeeFillRates: async () => committeeFillRatesOf(await rows.committeeFill()),
		registrationTimeline: async () =>
			registrationTimelineOf({ days: await rows.registrationDays(), filter }),
		nationalityDistribution: async () =>
			nationalityDistributionOf({ addresses: await rows.addresses(), filter }),
		schoolStats: async () => schoolStatsOf({ schools: await rows.schools(), filter }),
		waitingList: async () => waitingListOf(await rows.waitingList()),
		supervisorStats: async () => supervisorStatsOf(await rows.people()),
		postalPaymentProgress: async () => postalPaymentProgressOf(await rows.participantStatus()),
		postalShipments: async () => {
			const [shipments, lostAfterDays] = await Promise.all([
				postalShipmentRowsOf(conferenceId),
				postalLostAfterDaysOf(conferenceId)
			]);
			return postalShipmentStatsOf({ rows: shipments, lostAfterDays });
		},
		paymentTransfers: async () =>
			paymentTransferStatsOf({ rows: await paymentTransferRowsOf(conferenceId) }),
		paperStats: async () => paperStatsOf(await rows.papers()),
		messages: () => messageStatsOf(rows)
	};
}
