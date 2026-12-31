import { enumType, objectType } from '#api/rumble';

// The GraphQL types of the statistics about the people taking part: their ages, diets, genders,
// where they live and their schools. All of them follow the filter (team members, who have no
// application, are always counted in full). `statisticsViews.ts` computes them.

const dietVariations = objectType('StatisticsResultRegisteredParticipantDietVariations', {
	description: 'People by the food preference in their profile; those without one are left out.',
	fields: {
		omnivore: { type: 'Int', description: 'People eating everything.' },
		vegetarian: { type: 'Int', description: 'People eating vegetarian.' },
		vegan: { type: 'Int', description: 'People eating vegan.' }
	}
});

const genderVariations = objectType('StatisticsResultRegisteredParticipantGenderVariations', {
	description: 'People by the gender in their profile; those without one are left out.',
	fields: {
		male: { type: 'Int', description: 'People stating male.' },
		female: { type: 'Int', description: 'People stating female.' },
		diverse: { type: 'Int', description: 'People stating diverse.' },
		noStatement: { type: 'Int', description: 'People who chose not to state one.' }
	}
});

/** The four columns of the diet and gender matrices, described once. */
const MATRIX_COLUMNS = {
	singleParticipants: 'Single participants the filter selects.',
	delegationMembers: 'Delegation members the filter selects.',
	supervisors: 'Supervisors the filter selects who plan to attend.',
	teamMembers: "The conference's team members, whatever the filter."
};

export const dietType = objectType('StatisticsResultRegisteredParticipantDiet', {
	description: 'Food preferences, for each kind of part in the conference.',
	fields: {
		singleParticipants: { type: dietVariations, description: MATRIX_COLUMNS.singleParticipants },
		delegationMembers: { type: dietVariations, description: MATRIX_COLUMNS.delegationMembers },
		supervisors: { type: dietVariations, description: MATRIX_COLUMNS.supervisors },
		teamMembers: { type: dietVariations, description: MATRIX_COLUMNS.teamMembers }
	}
});

export const genderType = objectType('StatisticsResultRegisteredParticipantGender', {
	description: 'Genders, for each kind of part in the conference.',
	fields: {
		singleParticipants: { type: genderVariations, description: MATRIX_COLUMNS.singleParticipants },
		delegationMembers: { type: genderVariations, description: MATRIX_COLUMNS.delegationMembers },
		supervisors: { type: genderVariations, description: MATRIX_COLUMNS.supervisors },
		teamMembers: { type: genderVariations, description: MATRIX_COLUMNS.teamMembers }
	}
});

const ageCategoryBreakdown = objectType('StatisticsResultAgeCategoryBreakdown', {
	description: 'How many people of one age are in one category.',
	fields: {
		categoryId: {
			type: 'String',
			description: 'The category, as in `StatisticsResultAgeCategoryStats`.'
		},
		count: { type: 'Int', description: 'People of the age in the category.' }
	}
});

const ageDistributionEntry = objectType('StatisticsResultAgeDistributionEntry', {
	description: 'The people of one age.',
	fields: {
		age: { type: 'Int', description: 'Age in whole years at the end of the conference.' },
		count: { type: 'Int', description: 'People of that age.' },
		byCategory: { type: [ageCategoryBreakdown], description: 'The same people, split by category.' }
	}
});

/** Which kind of registration an age category groups. */
const AgeCategoryType = enumType('StatisticsResultAgeCategoryType', {
	description:
		'Which kind of registration an age category groups: members of delegations or single participants.',
	values: ['delegationMember', 'singleParticipant']
});

const ageCategoryStats = objectType('StatisticsResultAgeCategoryStats', {
	description:
		'The ages in one category: nation delegates, non-state actor delegates, delegation members without an assignment, single participants of one role, or single participants without a role.',
	fields: {
		categoryId: {
			type: 'String',
			description:
				'`nationDelegates`, `nsaParticipants`, `unassignedDelegationMembers`, `unassigned` (single participants without a role) or `role_<roleId>`.'
		},
		categoryName: {
			type: 'String',
			description: "The role's name for a role's category, otherwise an English label."
		},
		categoryType: {
			type: AgeCategoryType,
			description: 'Which kind of registration the category groups.'
		},
		count: { type: 'Int', description: 'People in the category with a birthday.' },
		average: {
			type: 'Float',
			nullable: true,
			description: 'Their average age; null when nobody has a birthday.'
		}
	}
});

const ageCommitteeStats = objectType('StatisticsResultAgeCommitteeStats', {
	description: 'The ages of the nation delegates seated in one committee.',
	fields: {
		committeeId: { type: 'String', description: "The committee's id." },
		committeeName: { type: 'String', description: "The committee's name." },
		abbreviation: { type: 'String', description: "The committee's abbreviation." },
		count: { type: 'Int', description: 'Delegates in the committee with a birthday.' },
		average: {
			type: 'Float',
			nullable: true,
			description: 'Their average age; null when nobody has a birthday.'
		}
	}
});

const ageOverall = objectType('StatisticsResultAgeOverall', {
	description: 'The ages of everybody the filter selects.',
	fields: {
		average: {
			type: 'Float',
			nullable: true,
			description: 'Average age at the end of the conference; null when nobody has a birthday.'
		},
		total: { type: 'Int', description: 'People with a birthday, whom the average covers.' },
		missingBirthdays: { type: 'Int', description: 'People left out because they have no birthday.' }
	}
});

export const ageStatsType = objectType('StatisticsResultAge', {
	description:
		'Ages of delegation members and single participants at the end of the conference. People without a birthday are only counted in `overall.missingBirthdays`.',
	fields: {
		overall: { type: ageOverall, description: 'Everybody together.' },
		distribution: {
			type: [ageDistributionEntry],
			description: 'How many people have each age, youngest first.'
		},
		byCategory: {
			type: [ageCategoryStats],
			description: 'Per category: delegations first, then the roles by name, then the rest.'
		},
		byCommittee: {
			type: [ageCommitteeStats],
			description: 'Per committee of the nation delegates, by name.'
		}
	}
});

export const addressesType = objectType('StatisticsResultAddresses', {
	description:
		'Delegation members and single participants living in one area: a country and the first three digits of a ZIP code.',
	fields: {
		count: { type: 'Int', description: 'People living in the area.' },
		country: {
			type: 'String',
			nullable: true,
			description: 'Country of the address (alpha-3); null for people without one.'
		},
		zipPrefix: {
			type: 'String',
			nullable: true,
			description: 'The first three digits of the ZIP code; the view groups by area, not by ZIP.'
		},
		lat: {
			type: 'Float',
			nullable: true,
			description: 'Centre of the area, or of the country when the area is unknown.'
		},
		lng: {
			type: 'Float',
			nullable: true,
			description: 'Centre of the area, or of the country when the area is unknown.'
		},
		atCountryCentre: {
			type: 'Boolean',
			nullable: true,
			description:
				'True when lat/lng are the centre of the country: no ZIP, or one without known coordinates.'
		}
	}
});

export const nationalityStats = objectType('StatisticsResultNationality', {
	description: 'Delegation members and single participants living in one country.',
	fields: {
		country: { type: 'String', description: 'The country of their address (alpha-3).' },
		count: { type: 'Int', description: 'People living there.' }
	}
});

export const schoolStats = objectType('StatisticsResultSchool', {
	description: 'The people of one school.',
	fields: {
		school: { type: 'String', description: "The school's name; `Unknown` for people without one." },
		people: {
			type: 'Int',
			description: 'Delegation members and single participants whose own school it is.'
		}
	}
});
