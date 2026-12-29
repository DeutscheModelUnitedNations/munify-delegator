import { objectType, databaseEnum } from '#api/rumble';

// The GraphQL types of the statistics about registrations: how many registered and applied, the
// roles they got, the committee seats and the registrations over time. `statisticsViews.ts`
// computes them.

export const countdownsType = objectType('StatisticsResultCountdowns', {
	description: 'Whole days left until the dates the team works towards.',
	fields: {
		daysUntilConference: {
			type: 'Int',
			description: 'Days until the conference starts; negative once it has.'
		},
		daysUntilEndRegistration: {
			type: 'Int',
			description: 'Days until the application deadline; negative once it has passed.'
		}
	}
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

const registeredDelegations = objectType('StatisticsResultRegisteredDelegations', {
	description: 'Delegations, counted as one each.',
	fields: {
		total: { type: 'Int', description: delegationsSplit.total },
		applied: { type: 'Int', description: delegationsSplit.applied },
		notApplied: { type: 'Int', description: delegationsSplit.notApplied }
	}
});

const registeredDelegationMembers = objectType('StatisticsResultRegisteredDelegationMembers', {
	description: 'Delegation members, counted by the application of their delegation.',
	fields: {
		total: { type: 'Int', description: membersSplit.total },
		applied: { type: 'Int', description: membersSplit.applied },
		notApplied: { type: 'Int', description: membersSplit.notApplied }
	}
});

const registeredSingleParticipantsByRole = objectType(
	'StatisticsResultRegisteredSingleParticipantsByRole',
	{
		description:
			'Single participants who named one custom role among their wishes; someone naming several counts for each.',
		fields: {
			role: { type: 'String', description: "The custom role's name." },
			icon: {
				type: 'String',
				nullable: true,
				description: "The role's icon (a Phosphor name without the `ph-` prefix), if it has one."
			},
			total: { type: 'Int', description: roleWishSplit.total },
			applied: { type: 'Int', description: roleWishSplit.applied },
			notApplied: { type: 'Int', description: roleWishSplit.notApplied }
		}
	}
);

const registeredSingleParticipants = objectType('StatisticsResultRegisteredSingleParticipants', {
	description: 'Single participants, and the custom roles they wish for.',
	fields: {
		total: { type: 'Int', description: singlesSplit.total },
		applied: { type: 'Int', description: singlesSplit.applied },
		notApplied: { type: 'Int', description: singlesSplit.notApplied },
		byRole: {
			type: [registeredSingleParticipantsByRole],
			description: 'Every custom role of the conference, by name, with who wishes for it.'
		}
	}
});

export const registeredType = objectType('StatisticsResultRegistered', {
	description:
		'How many registered and applied. Everything but `supervisors` covers the whole conference, whatever the filter.',
	fields: {
		total: { type: 'Int', description: peopleSplit.total },
		applied: { type: 'Int', description: peopleSplit.applied },
		notApplied: { type: 'Int', description: peopleSplit.notApplied },
		delegations: { type: registeredDelegations, description: 'The delegations.' },
		delegationMembers: {
			type: registeredDelegationMembers,
			description: 'The members of the delegations.'
		},
		singleParticipants: {
			type: registeredSingleParticipants,
			description: 'The single participants.'
		},
		supervisors: {
			type: 'Int',
			description:
				'Supervisors the filter selects; a supervisor takes `applied` and the role from the people they supervise.'
		}
	}
});

const seatsOfKind = objectType('StatisticsResultSeatsOfKind', {
	description: 'The roles of one kind and how many people they seat.',
	fields: {
		roles: { type: 'Int', description: 'How many roles of this kind there are.' },
		seats: { type: 'Int', description: 'How many people they seat together.' }
	}
});

export const seatsType = objectType('StatisticsResultSeats', {
	description:
		'The seats the conference offers, by kind of role. Live, and the same whatever the filter. Supervisors hold no seat.',
	fields: {
		total: { type: 'Int', description: 'Every seat, of all kinds.' },
		nations: {
			type: seatsOfKind,
			description:
				'Nations seated in at least one committee; a nation seats `numOfSeatsPerDelegation` per committee.'
		},
		nonStateActors: {
			type: seatsOfKind,
			description: 'Non-state actors; each seats its `seatAmount`.'
		},
		customRoles: {
			type: seatsOfKind,
			description: 'Custom roles for single participants; each seats its `seatAmount`.'
		}
	}
});

export const roleBasedStats = objectType('StatisticsResultRoleBased', {
	description:
		'Who got a role, among the applied registrations the filter selects. A side the filter excludes (with or without a role) is 0.',
	fields: {
		delegationMembersWithRole: {
			type: 'Int',
			description: 'Members of applied delegations with a nation or a non-state actor.'
		},
		delegationMembersWithoutRole: {
			type: 'Int',
			description: 'Members of applied delegations without a nation or non-state actor.'
		},
		delegationMembersWithCommittee: {
			type: 'Int',
			description:
				'Members of applied nation delegations seated in a committee. Ignores the filter: committee seats exist only for nations.'
		},
		delegationMembersWithoutCommittee: {
			type: 'Int',
			description:
				'Members of applied nation delegations not yet seated in a committee. Ignores the filter.'
		},
		singleParticipantsWithRole: {
			type: 'Int',
			description: 'Applied single participants with a custom role.'
		},
		singleParticipantsWithoutRole: {
			type: 'Int',
			description: 'Applied single participants without a custom role.'
		},
		delegationsWithAssignment: {
			type: 'Int',
			description: 'Applied delegations with a nation or a non-state actor.'
		},
		delegationsWithoutAssignment: {
			type: 'Int',
			description: 'Applied delegations without a nation or non-state actor.'
		}
	}
});

export const committeeFillRate = objectType('StatisticsResultCommitteeFillRate', {
	description:
		"One committee's seats and how many of them applied delegations' members hold. Ignores the filter.",
	fields: {
		committeeId: { type: 'ID', description: "The committee's id." },
		name: { type: 'String', description: "The committee's name." },
		abbreviation: { type: 'String', description: "The committee's abbreviation." },
		totalSeats: { type: 'Int', description: 'Every seat of the committee, over all its nations.' },
		assignedSeats: { type: 'Int', description: 'The seats a delegation member is assigned to.' },
		fillPercentage: {
			type: 'Int',
			description: '`assignedSeats` of `totalSeats`, in whole percent; 0 without seats.'
		}
	}
});

export const registrationTimelineEntry = objectType('StatisticsResultRegistrationTimeline', {
	description:
		'The registrations up to and including one day, among those the filter selects. Days without registrations are listed too, so the days run without gaps.',
	fields: {
		date: { type: 'Date', description: 'The day (UTC).' },
		cumulativeDelegations: { type: 'Int', description: 'Delegations created up to the day.' },
		cumulativeDelegationMembers: {
			type: 'Int',
			description: 'Members of the delegations created up to the day, as they are now.'
		},
		cumulativeSingleParticipants: {
			type: 'Int',
			description: 'Single participants registered up to the day.'
		},
		cumulativeSupervisors: { type: 'Int', description: 'Supervisors registered up to the day.' }
	}
});

const roleKindEnum = databaseEnum('conferenceRoleKind');

const roleWishRank = objectType('StatisticsResultRoleWishRank', {
	description: 'The delegations that put a role at one place of their wish list.',
	fields: {
		rank: {
			type: 'Int',
			description: "The wish's place in the delegation's list; 1 is the first wish."
		},
		count: { type: 'Int', description: 'Delegations wishing for the role at this place.' },
		granted: { type: 'Int', description: 'Of them, the delegations that got the role.' }
	}
});

export const roleWishStats = objectType('StatisticsResultRoleWishes', {
	description:
		'How often delegations the filter selects wished for one nation or non-state actor, by place in their wish list.',
	fields: {
		roleId: { type: 'ID', description: "The role's id." },
		kind: { type: roleKindEnum, description: 'Nation or non-state actor.' },
		nationAlpha3Code: {
			type: 'String',
			nullable: true,
			description: "A nation's alpha-3 code; null for a non-state actor."
		},
		name: {
			type: 'String',
			nullable: true,
			description: "A non-state actor's name; null for a nation."
		},
		total: { type: 'Int', description: 'Delegations wishing for the role at any place.' },
		granted: { type: 'Int', description: 'Of them, the delegations that got the role.' },
		byRank: {
			type: [roleWishRank],
			description: 'The wishes by place, first wishes first; places nobody chose are left out.'
		}
	}
});

export const rolePopularityEntry = objectType('StatisticsResultRolePopularity', {
	description:
		'One nation or non-state actor, its seats and how many delegations the filter selects wished for it, by rank. Roles nobody wished for are listed with 0.',
	fields: {
		roleId: { type: 'ID', description: "The role's id." },
		kind: { type: roleKindEnum, description: 'NATION or NON_STATE_ACTOR.' },
		nationAlpha3Code: {
			type: 'String',
			nullable: true,
			description: "A nation's ISO alpha-3 code; null for a non-state actor."
		},
		nationAlpha2Code: {
			type: 'String',
			nullable: true,
			description: "A nation's ISO alpha-2 code, for its flag; null for a non-state actor."
		},
		name: {
			type: 'String',
			nullable: true,
			description: "A non-state actor's name; null for a nation (the client translates its code)."
		},
		abbreviation: {
			type: 'String',
			nullable: true,
			description: "A non-state actor's abbreviation."
		},
		icon: {
			type: 'String',
			nullable: true,
			description: "A non-state actor's Phosphor icon name."
		},
		seats: {
			type: 'Int',
			description:
				'The people the role seats: a nation the seats of every committee it sits in, a non-state actor its seat amount. Read live, not from the views.'
		},
		applications: {
			type: 'Int',
			description: 'Delegations that named the role among their wishes.'
		},
		firstChoice: {
			type: 'Int',
			description: 'Delegations that named the role as their first wish.'
		},
		secondChoice: {
			type: 'Int',
			description: 'Delegations that named the role as their second wish.'
		},
		thirdChoice: {
			type: 'Int',
			description: 'Delegations that named the role as their third wish.'
		},
		laterChoice: { type: 'Int', description: 'Delegations that named the role fourth or later.' },
		weightedPopularity: {
			type: 'Float',
			description: 'The sum over the wishes of 1 / rank: a first wish counts 1, a second 0.5, …'
		}
	}
});
