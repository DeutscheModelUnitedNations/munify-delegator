import { queryField, enumType, objectType } from '#api/rumble';
import { db } from '#api/db/db';
import { assertFindFirstExists } from '#api/services/rows';
import { assertCanReadStatistics } from './statisticsPermissions';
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
import { statisticsRefreshedAt, statisticsRowsOf, type StatisticsRows } from './statisticsData';
import { zipCoordinates } from './zipCoordinates';
import { messageStatsOf, messageStatsType } from './messageTypes';
import { paymentTransferStatsOf, postalShipmentStatsOf } from './shipmentStats';
import { paymentTransferRowsOf, postalLostAfterDaysOf, postalShipmentRowsOf } from './shipmentData';
import {
	committeeFillRate,
	countdownsType,
	registeredType,
	registrationTimelineEntry,
	roleBasedStats,
	rolePopularityEntry,
	roleWishStats,
	seatsType
} from './registrationTypes';
import { offeredSeatsOf } from '#api/handlers/conference/conferenceService';
import {
	addressesType,
	ageStatsType,
	dietType,
	genderType,
	nationalityStats,
	schoolStats
} from './peopleTypes';
import {
	paperStatsType,
	paymentTransfersType,
	postalPaymentProgressType,
	postalShipmentsType,
	supervisorStatsType,
	waitingListStats
} from './progressTypes';

// The statistics are aggregations over every registration of a conference, served from
// materialized views rather than computed per request. The `refresh-statistics` job
// (`src/jobs/refreshStatistics.ts`) keeps them current. The result's types live beside this file,
// one module per part of the dashboard: `registrationTypes.ts`, `peopleTypes.ts` and
// `progressTypes.ts`.

const StatsFilterEnum = enumType('StatsFilter', {
	description:
		'Which registrations the statistics count: ALL, the ones that have sent their application (APPLIED) or not yet (NOT_APPLIED), the applied ones with a role (APPLIED_WITH_ROLE: a nation, non-state actor or custom role) or without (APPLIED_WITHOUT_ROLE). Blocks about the operational state ignore it; their descriptions say so.',
	values: ['ALL', 'APPLIED', 'NOT_APPLIED', 'APPLIED_WITH_ROLE', 'APPLIED_WITHOUT_ROLE']
});

/** What the blocks of the statistics are computed from; each view's rows are loaded once. */
interface StatisticsSource {
	conferenceId: string;
	conference: { startConference: Date; applicationDeadline: Date };
	filter: StatsFilterType;
	rows: StatisticsRows;
}

const StatisticsResult = objectType('StatisticsResult', {
	description:
		"A conference's statistics dashboard. Every block is computed whatever the query selects, all from the same views.",
	fields: {
		refreshedAt: {
			type: 'DateTime',
			nullable: true,
			description:
				'When the figures were last recomputed; they lag the data by up to that long. Null before the first refresh.'
		},
		countdowns: {
			type: countdownsType,
			description: 'Days until the conference and until the application deadline.'
		},
		seats: {
			type: seatsType,
			description:
				'The seats the conference offers, by kind of role. Live, not from the views; ignores the filter.'
		},
		registered: {
			type: registeredType,
			description: 'How many registered and applied, in total and per kind of registration.'
		},
		age: {
			type: ageStatsType,
			description: 'Ages at the end of the conference, of the registrations the filter selects.'
		},
		diet: {
			type: dietType,
			description: 'Food preferences, of the registrations the filter selects and of the team.'
		},
		gender: {
			type: genderType,
			description: 'Genders, of the registrations the filter selects and of the team.'
		},
		addresses: {
			type: [addressesType],
			description:
				'Where the delegation members and single participants the filter selects live, by country and ZIP area.'
		},
		roleBased: {
			type: roleBasedStats,
			description: 'Who got a role, among the applied registrations the filter selects.'
		},
		roleWishes: {
			type: [roleWishStats],
			description:
				'The nations and non-state actors delegations the filter selects wished for, most first wishes first. Roles nobody wished for are left out.'
		},
		rolePopularity: {
			type: [rolePopularityEntry],
			description:
				'Every nation and non-state actor with its seats and the wishes for it of the delegations the filter selects, by rank. Sorted by seats, then least popular first.'
		},
		committeeFillRates: {
			type: [committeeFillRate],
			description: 'Seats and assigned seats per committee, by name. Ignores the filter.'
		},
		registrationTimeline: {
			type: [registrationTimelineEntry],
			description:
				'Running totals of the registrations the filter selects, one entry per day from the first registration to the last.'
		},
		nationalityDistribution: {
			type: [nationalityStats],
			description:
				'The countries the delegation members and single participants the filter selects live in; people without an address are left out.'
		},
		schoolStats: {
			type: [schoolStats],
			description:
				'The schools of the delegation members and single participants the filter selects, most people first.'
		},
		waitingList: { type: waitingListStats, description: 'The waiting list. Ignores the filter.' },
		supervisorStats: {
			type: supervisorStatsType,
			description: 'The supervisors, accepted or not and attending or not. Ignores the filter.'
		},
		postalPaymentProgress: {
			type: postalPaymentProgressType,
			description: 'How far postal registration and payment are. Ignores the filter.'
		},
		paymentTransfers: {
			type: paymentTransfersType,
			description:
				'The money on its way: transfers said to be made and not received yet. Current; ignores the filter.'
		},
		paperStats: {
			type: paperStatsType,
			description: 'The papers, by type, status and committee. Ignores the filter.'
		},
		messages: {
			type: messageStatsType,
			description:
				'What participants wrote in the chats: per kind of chat and inbox, over time, who wrote at all, how the team answers, and between which committees. Ignores the filter.'
		}
	}
});

/** Every block of the dashboard. */
async function statisticsOf({ conferenceId, conference, filter, rows }: StatisticsSource) {
	const [
		people,
		delegations,
		roleApplications,
		ages,
		addresses,
		wishes,
		popularity,
		committeeFill,
		registrationDays,
		schools,
		waitingList,
		participantStatus,
		papers
	] = await Promise.all([
		rows.people(),
		rows.delegations(),
		rows.roleApplications(),
		rows.ages(),
		rows.addresses(),
		rows.roleWishes(),
		rows.popularityRoles(),
		rows.committeeFill(),
		rows.registrationDays(),
		rows.schools(),
		rows.waitingList(),
		rows.participantStatus(),
		rows.papers()
	]);
	const [refreshedAt, seats, transfers, messages] = await Promise.all([
		statisticsRefreshedAt(),
		offeredSeatsOf(conferenceId),
		paymentTransferRowsOf(conferenceId),
		messageStatsOf(rows)
	]);
	return {
		refreshedAt,
		countdowns: countdownsOf({ conference }),
		seats,
		registered: registrationStatisticsOf({ people, delegations, roleApplications, filter }),
		age: ageStatisticsOf({ ages, filter }),
		diet: dietOf({ people, filter }),
		gender: genderOf({ people, filter }),
		addresses: addressesOf({ addresses, filter }).map((address) => ({
			...address,
			...(address.country !== null
				? zipCoordinates({ country: address.country, zipPrefix: address.zipPrefix })
				: undefined)
		})),
		roleBased: roleBasedOf({ people, delegations, filter }),
		roleWishes: roleWishesOf({ wishes, filter }),
		rolePopularity: rolePopularityOf({ ...popularity, wishes, filter }).map(
			({ role, ...counts }) => ({
				roleId: role.id,
				kind: role.kind,
				nationAlpha3Code: role.nationAlpha3Code,
				nationAlpha2Code: role.nation?.alpha2Code ?? null,
				name: role.kind === 'NATION' ? null : role.name,
				abbreviation: role.abbreviation,
				icon: role.icon,
				...counts
			})
		),
		committeeFillRates: committeeFillRatesOf(committeeFill),
		registrationTimeline: registrationTimelineOf({ days: registrationDays, filter }),
		nationalityDistribution: nationalityDistributionOf({ addresses, filter }),
		schoolStats: schoolStatsOf({ schools, filter }),
		waitingList: waitingListOf(waitingList),
		supervisorStats: supervisorStatsOf(people),
		postalPaymentProgress: postalPaymentProgressOf(participantStatus),
		paymentTransfers: paymentTransferStatsOf({ rows: transfers }),
		paperStats: paperStatsOf(papers),
		messages
	};
}

queryField('getConferenceStatistics', {
	description:
		'The statistics dashboard of a conference, for any member of its team. Only aggregates: no figure names a person. Refused with FORBIDDEN for anybody else.',
	type: StatisticsResult,
	args: {
		conferenceId: 'ID',
		filter: {
			type: StatsFilterEnum,
			nullable: true,
			description: 'Which registrations the blocks that follow the filter count; ALL when left out.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadStatistics({ ctx, conferenceId: args.conferenceId });

		const conference = await db.query.conference
			.findFirst({
				where: { id: args.conferenceId },
				columns: { startConference: true, applicationDeadline: true }
			})
			.then(assertFindFirstExists);

		return statisticsOf({
			conferenceId: args.conferenceId,
			conference,
			filter: args.filter ?? 'ALL',
			rows: statisticsRowsOf(args.conferenceId)
		});
	}
});

// A field of its own: it reads a row per participant from the tables, not the views, and every
// field of an object is worked out before rumble picks those asked for. As a block of the
// dashboard, each of the page's tiles would wait for it.
queryField('getPostalShipmentStatistics', {
	description:
		"Where a conference's postal documents are: not sent, on their way, possibly lost, arrived. Current, unlike the figures of `getConferenceStatistics`. For any member of its team, only aggregates; refused with FORBIDDEN for anybody else.",
	type: postalShipmentsType,
	args: { conferenceId: 'ID' },
	resolve: async ({ args: { conferenceId }, context: ctx }) => {
		await assertCanReadStatistics({ ctx, conferenceId });
		const [rows, lostAfterDays] = await Promise.all([
			postalShipmentRowsOf(conferenceId),
			postalLostAfterDaysOf(conferenceId)
		]);
		return postalShipmentStatsOf({ rows, lostAfterDays });
	}
});
