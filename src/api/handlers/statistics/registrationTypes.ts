import { enum_, schemaBuilder } from '#api/rumble';

// The GraphQL types of the statistics about registrations: how many registered and applied, the
// roles they got, the committee seats and the registrations over time. `statisticsViews.ts`
// computes them.

export const countdownsType = schemaBuilder.simpleObject('StatisticsResultCountdowns', {
	description: 'Whole days left until the dates the team works towards.',
	fields: (t) => ({
		daysUntilConference: t.int({
			description: 'Days until the conference starts; negative once it has.'
		}),
		daysUntilEndRegistration: t.int({
			description: 'Days until the application deadline; negative once it has passed.'
		})
	})
});

/** The descriptions of `total`, `applied` and `notApplied` for the registrations they count. */
function appliedSplit(what: string) {
	return {
		total: `Every registered ${what}, whether applied or not.`,
		applied: `The ${what} that have sent their application.`,
		notApplied: `The ${what} that have not sent their application yet.`
	};
}

const delegationsSplit = appliedSplit('delegations');
const membersSplit = appliedSplit('delegation members');
const roleWishSplit = appliedSplit('single participants wishing for the role');
const singlesSplit = appliedSplit('single participants');
const peopleSplit = appliedSplit('delegation members and single participants');

const registeredDelegations = schemaBuilder.simpleObject('StatisticsResultRegisteredDelegations', {
	description: 'Delegations, counted as one each.',
	fields: (t) => ({
		total: t.int({ description: delegationsSplit.total }),
		applied: t.int({ description: delegationsSplit.applied }),
		notApplied: t.int({ description: delegationsSplit.notApplied })
	})
});

const registeredDelegationMembers = schemaBuilder.simpleObject(
	'StatisticsResultRegisteredDelegationMembers',
	{
		description: 'Delegation members, counted by the application of their delegation.',
		fields: (t) => ({
			total: t.int({ description: membersSplit.total }),
			applied: t.int({ description: membersSplit.applied }),
			notApplied: t.int({ description: membersSplit.notApplied })
		})
	}
);

const registeredSingleParticipantsByRole = schemaBuilder.simpleObject(
	'StatisticsResultRegisteredSingleParticipantsByRole',
	{
		description:
			'Single participants who named one custom role among their wishes; someone naming several counts for each.',
		fields: (t) => ({
			role: t.string({ description: "The custom role's name." }),
			icon: t.string({
				nullable: true,
				description: "The role's icon (a Phosphor name without the `ph-` prefix), if it has one."
			}),
			total: t.int({ description: roleWishSplit.total }),
			applied: t.int({ description: roleWishSplit.applied }),
			notApplied: t.int({ description: roleWishSplit.notApplied })
		})
	}
);

const registeredSingleParticipants = schemaBuilder.simpleObject(
	'StatisticsResultRegisteredSingleParticipants',
	{
		description: 'Single participants, and the custom roles they wish for.',
		fields: (t) => ({
			total: t.int({ description: singlesSplit.total }),
			applied: t.int({ description: singlesSplit.applied }),
			notApplied: t.int({ description: singlesSplit.notApplied }),
			byRole: t.field({
				type: [registeredSingleParticipantsByRole],
				description: 'Every custom role of the conference, by name, with who wishes for it.'
			})
		})
	}
);

export const registeredType = schemaBuilder.simpleObject('StatisticsResultRegistered', {
	description:
		'How many registered and applied. Everything but `supervisors` covers the whole conference, whatever the filter.',
	fields: (t) => ({
		total: t.int({ description: peopleSplit.total }),
		applied: t.int({ description: peopleSplit.applied }),
		notApplied: t.int({ description: peopleSplit.notApplied }),
		delegations: t.field({ type: registeredDelegations, description: 'The delegations.' }),
		delegationMembers: t.field({
			type: registeredDelegationMembers,
			description: 'The members of the delegations.'
		}),
		singleParticipants: t.field({
			type: registeredSingleParticipants,
			description: 'The single participants.'
		}),
		supervisors: t.int({
			description:
				'Supervisors the filter selects; a supervisor takes `applied` and the role from the people they supervise.'
		})
	})
});

const seatsOfKind = schemaBuilder.simpleObject('StatisticsResultSeatsOfKind', {
	description: 'The roles of one kind and how many people they seat.',
	fields: (t) => ({
		roles: t.int({ description: 'How many roles of this kind there are.' }),
		seats: t.int({ description: 'How many people they seat together.' })
	})
});

export const seatsType = schemaBuilder.simpleObject('StatisticsResultSeats', {
	description:
		'The seats the conference offers, by kind of role. Live, and the same whatever the filter. Supervisors hold no seat.',
	fields: (t) => ({
		total: t.int({ description: 'Every seat, of all kinds.' }),
		nations: t.field({
			type: seatsOfKind,
			description:
				'Nations seated in at least one committee; a nation seats `numOfSeatsPerDelegation` per committee.'
		}),
		nonStateActors: t.field({
			type: seatsOfKind,
			description: 'Non-state actors; each seats its `seatAmount`.'
		}),
		customRoles: t.field({
			type: seatsOfKind,
			description: 'Custom roles for single participants; each seats its `seatAmount`.'
		})
	})
});

export const roleBasedStats = schemaBuilder.simpleObject('StatisticsResultRoleBased', {
	description:
		'Who got a role, among the applied registrations the filter selects. A side the filter excludes (with or without a role) is 0.',
	fields: (t) => ({
		delegationMembersWithRole: t.int({
			description: 'Members of applied delegations with a nation or a non-state actor.'
		}),
		delegationMembersWithoutRole: t.int({
			description: 'Members of applied delegations without a nation or non-state actor.'
		}),
		delegationMembersWithCommittee: t.int({
			description:
				'Members of applied nation delegations seated in a committee. Ignores the filter: committee seats exist only for nations.'
		}),
		delegationMembersWithoutCommittee: t.int({
			description:
				'Members of applied nation delegations not yet seated in a committee. Ignores the filter.'
		}),
		singleParticipantsWithRole: t.int({
			description: 'Applied single participants with a custom role.'
		}),
		singleParticipantsWithoutRole: t.int({
			description: 'Applied single participants without a custom role.'
		}),
		delegationsWithAssignment: t.int({
			description: 'Applied delegations with a nation or a non-state actor.'
		}),
		delegationsWithoutAssignment: t.int({
			description: 'Applied delegations without a nation or non-state actor.'
		})
	})
});

export const committeeFillRate = schemaBuilder.simpleObject('StatisticsResultCommitteeFillRate', {
	description:
		"One committee's seats and how many of them applied delegations' members hold. Ignores the filter.",
	fields: (t) => ({
		committeeId: t.id({ description: "The committee's id." }),
		name: t.string({ description: "The committee's name." }),
		abbreviation: t.string({ description: "The committee's abbreviation." }),
		totalSeats: t.int({ description: 'Every seat of the committee, over all its nations.' }),
		assignedSeats: t.int({ description: 'The seats a delegation member is assigned to.' }),
		fillPercentage: t.int({
			description: '`assignedSeats` of `totalSeats`, in whole percent; 0 without seats.'
		})
	})
});

export const registrationTimelineEntry = schemaBuilder.simpleObject(
	'StatisticsResultRegistrationTimeline',
	{
		description:
			'The registrations up to and including one day, among those the filter selects. Days without registrations are listed too, so the days run without gaps.',
		fields: (t) => ({
			date: t.field({ type: 'Date', description: 'The day (UTC).' }),
			cumulativeDelegations: t.int({ description: 'Delegations created up to the day.' }),
			cumulativeDelegationMembers: t.int({
				description: 'Members of the delegations created up to the day, as they are now.'
			}),
			cumulativeSingleParticipants: t.int({
				description: 'Single participants registered up to the day.'
			}),
			cumulativeSupervisors: t.int({ description: 'Supervisors registered up to the day.' })
		})
	}
);

const roleKindEnum = enum_({ tsName: 'conferenceRoleKind' });

const roleWishRank = schemaBuilder.simpleObject('StatisticsResultRoleWishRank', {
	description: 'The delegations that put a role at one place of their wish list.',
	fields: (t) => ({
		rank: t.int({ description: "The wish's place in the delegation's list; 1 is the first wish." }),
		count: t.int({ description: 'Delegations wishing for the role at this place.' }),
		granted: t.int({ description: 'Of them, the delegations that got the role.' })
	})
});

export const roleWishStats = schemaBuilder.simpleObject('StatisticsResultRoleWishes', {
	description:
		'How often delegations the filter selects wished for one nation or non-state actor, by place in their wish list.',
	fields: (t) => ({
		roleId: t.id({ description: "The role's id." }),
		kind: t.field({ type: roleKindEnum, description: 'Nation or non-state actor.' }),
		nationAlpha3Code: t.string({
			nullable: true,
			description: "A nation's alpha-3 code; null for a non-state actor."
		}),
		name: t.string({ nullable: true, description: "A non-state actor's name; null for a nation." }),
		total: t.int({ description: 'Delegations wishing for the role at any place.' }),
		granted: t.int({ description: 'Of them, the delegations that got the role.' }),
		byRank: t.field({
			type: [roleWishRank],
			description: 'The wishes by place, first wishes first; places nobody chose are left out.'
		})
	})
});

export const rolePopularityEntry = schemaBuilder.simpleObject('StatisticsResultRolePopularity', {
	description:
		'One nation or non-state actor, its seats and how many delegations the filter selects wished for it, by rank. Roles nobody wished for are listed with 0.',
	fields: (t) => ({
		roleId: t.id({ description: "The role's id." }),
		kind: t.field({
			type: roleKindEnum,
			description: 'NATION or NON_STATE_ACTOR.'
		}),
		nationAlpha3Code: t.string({
			nullable: true,
			description: "A nation's ISO alpha-3 code; null for a non-state actor."
		}),
		nationAlpha2Code: t.string({
			nullable: true,
			description: "A nation's ISO alpha-2 code, for its flag; null for a non-state actor."
		}),
		name: t.string({
			nullable: true,
			description: "A non-state actor's name; null for a nation (the client translates its code)."
		}),
		abbreviation: t.string({ nullable: true, description: "A non-state actor's abbreviation." }),
		icon: t.string({ nullable: true, description: "A non-state actor's Phosphor icon name." }),
		seats: t.int({
			description:
				'The people the role seats: a nation the seats of every committee it sits in, a non-state actor its seat amount. Read live, not from the views.'
		}),
		applications: t.int({ description: 'Delegations that named the role among their wishes.' }),
		firstChoice: t.int({ description: 'Delegations that named the role as their first wish.' }),
		secondChoice: t.int({ description: 'Delegations that named the role as their second wish.' }),
		thirdChoice: t.int({ description: 'Delegations that named the role as their third wish.' }),
		laterChoice: t.int({ description: 'Delegations that named the role fourth or later.' }),
		weightedPopularity: t.float({
			description: 'The sum over the wishes of 1 / rank: a first wish counts 1, a second 0.5, …'
		})
	})
});
