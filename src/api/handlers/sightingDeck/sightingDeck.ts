import { validated } from '#api/services/argSchemas';
import { queryField, objectType } from '#api/rumble';
import { schoolFilterOf, schoolFilterSchema, sightingStatusSchema } from './sightingDeckQuery';
import { assertCanReadSightingDeck } from './sightingDeckPermissions';
import {
	deckSizeSchema,
	entryIdsSchema,
	findSightingNameMatches,
	loadSightingDeck,
	loadSightingEntries,
	schoolLimitSchema,
	searchSightingSchools
} from './sightingDeckService';

const SightingDeckEntry = objectType('SightingDeckEntry', {
	description: 'One application under review: what the deck orders, filters and colours it by.',
	fields: {
		kind: { type: 'String', description: '`delegation` or `single` (a single participant).' },
		id: { type: 'ID', description: "The delegation's or single participant's id." },
		school: {
			type: 'String',
			nullable: true,
			description: "Its people's schools as one line, most common first; null when none named one."
		},
		size: { type: 'Int', description: 'How many people the application is for.' },
		status: {
			type: 'String',
			description:
				'How far the sighting has come with it: `unrated`, `flagged` (flagged but not rated), `rated` or `disqualified`.'
		},
		required: { type: 'Boolean', description: 'Marked as one that has to get a seat.' }
	}
});

const SightingDeckCounts = objectType('SightingDeckCounts', {
	description: "The deck's applications (after its filters) by status.",
	fields: {
		rated: { type: 'Int', description: 'Rated applications.' },
		flagged: { type: 'Int', description: 'Flagged applications not rated yet.' },
		disqualified: { type: 'Int', description: 'Disqualified applications.' },
		unrated: { type: 'Int', description: 'Applications nobody has looked at yet.' }
	}
});

const SightingDeck = objectType('SightingDeck', {
	description:
		'A window of the sighting deck (after its filters) around the card on top, and what the navigation needs: the position, the totals and where the next unrated card lies past the window.',
	fields: {
		total: { type: 'Int', description: 'Applications in the deck after its filters.' },
		counts: { type: SightingDeckCounts, description: 'The deck by status.' },
		overallRated: {
			type: 'Int',
			description:
				'Applications of the whole conference rated or disqualified, whatever the filters.'
		},
		overallTotal: {
			type: 'Int',
			description: 'Applications under review in the whole conference.'
		},
		index: { type: 'Int', description: 'The position of the card on top in the deck.' },
		start: { type: 'Int', description: "The position of the window's first card in the deck." },
		entries: { type: [SightingDeckEntry], description: 'The cards of the window, in order.' },
		current: {
			type: SightingDeckEntry,
			nullable: true,
			description: 'The card on top; null for an empty deck.'
		},
		unreviewedPastWindow: {
			type: SightingDeckEntry,
			nullable: true,
			description:
				'The first unrated card after the window, or else the first unrated card of the deck.'
		}
	}
});

const SightingSchool = objectType('SightingSchool', {
	description: 'A school of the people in the applications under review.',
	fields: {
		schoolId: { type: 'ID', nullable: true, description: 'None for the people without a school.' },
		school: { type: 'String', description: "The school's name; empty for the people without one." },
		city: { type: 'String', nullable: true, description: "The school's city." },
		applications: { type: 'Int', description: 'Applications with someone from the school.' },
		people: { type: 'Int', description: 'People in the applications from the school.' }
	}
});

const SightingNameMatch = objectType('SightingNameMatch', {
	description: 'An application whose codename or id matched.',
	fields: { id: { type: 'ID', description: "The delegation's or single participant's id." } }
});

/** The descriptions of the arguments both deck queries filter by. */
const FILTER_ARGS = {
	status:
		'Only applications of this status: `all` (also when left out), `unrated`, `rated`, `flagged`, `disqualified` or `noted` (with a note).',
	schoolId: 'Only applications with someone from this school.',
	withoutSchool:
		'Only applications with someone who named no school; not together with `schoolId` (INVALID_INPUT).'
};

const statusFilterSchema = sightingStatusSchema.nullish();

queryField('sightingDeck', {
	description:
		"A window of the sighting's deck: the conference's applied delegations (largest first), then its single participants, filtered and ordered here. With tens of thousands of applications the browser holds neither the deck nor its reviews, only the window around the card on top. Not live: a review drops the cached answer and the page asks again. Participant care only (FORBIDDEN otherwise).",
	type: SightingDeck,
	args: {
		conferenceId: 'ID',
		status: { type: 'String', nullable: true, description: FILTER_ARGS.status },
		schoolId: { type: 'ID', nullable: true, description: FILTER_ARGS.schoolId },
		withoutSchool: { type: 'Boolean', nullable: true, description: FILTER_ARGS.withoutSchool },
		currentId: {
			type: 'ID',
			nullable: true,
			description:
				'The card to put on top. One the filters hide leaves the card that took its place on top.'
		},
		index: {
			type: 'Int',
			nullable: true,
			description: 'The position to put on top instead; wins over `currentId`.'
		},
		size: {
			type: 'Int',
			nullable: true,
			description: 'Cards in the window, 1 to 200; 60 when left out.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { status: statusFilterSchema, size: deckSizeSchema.nullish() },
			whole: schoolFilterSchema
		});
		await assertCanReadSightingDeck({ ctx, conferenceId: args.conferenceId });
		return loadSightingDeck({
			conferenceId: args.conferenceId,
			status: args.status,
			school: schoolFilterOf(args),
			currentId: args.currentId ?? null,
			index: args.index ?? null,
			size: args.size
		});
	}
});

queryField('sightingEntries', {
	description:
		'The entries among `ids` that pass the filters, in deck order: the hits of a search, with their status. Participant care only (FORBIDDEN otherwise).',
	type: [SightingDeckEntry],
	args: {
		conferenceId: 'ID',
		ids: {
			type: ['ID'],
			description:
				'Delegation and single participant ids, at most 100; those not under review in the conference are left out.'
		},
		status: { type: 'String', nullable: true, description: FILTER_ARGS.status },
		schoolId: { type: 'ID', nullable: true, description: FILTER_ARGS.schoolId },
		withoutSchool: { type: 'Boolean', nullable: true, description: FILTER_ARGS.withoutSchool }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { ids: entryIdsSchema, status: statusFilterSchema },
			whole: schoolFilterSchema
		});
		await assertCanReadSightingDeck({ ctx, conferenceId: args.conferenceId });
		return loadSightingEntries({
			conferenceId: args.conferenceId,
			ids: args.ids,
			status: args.status,
			school: schoolFilterOf(args)
		});
	}
});

queryField('sightingNameMatches', {
	description:
		"The conference's applications under review whose codename or id contains the search, at most 50. Participant care only (FORBIDDEN otherwise).",
	type: [SightingNameMatch],
	args: {
		conferenceId: 'ID',
		search: { type: 'String', description: 'Text to look for; blank finds nothing.' }
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadSightingDeck({ ctx, conferenceId: args.conferenceId });
		return findSightingNameMatches(args);
	}
});

queryField('sightingSchools', {
	description:
		'The schools to pick from in the school filter: a few matching a search, not all thousands, by name. Participant care only (FORBIDDEN otherwise).',
	type: [SightingSchool],
	args: {
		conferenceId: 'ID',
		search: {
			type: 'String',
			nullable: true,
			description: "Text the school's name contains; every school when left out."
		},
		limit: {
			type: 'Int',
			nullable: true,
			description: 'Schools to answer, 1 to 50; 20 when left out.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { limit: schoolLimitSchema.nullish() } });
		await assertCanReadSightingDeck({ ctx, conferenceId: args.conferenceId });
		return searchSightingSchools(args);
	}
});
