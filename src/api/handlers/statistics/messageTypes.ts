import { schemaBuilder } from '#api/rumble';
import type { StatisticsRows } from './statisticsData';
import {
	messageCommitteeInboxesOf,
	messageHoursOf,
	messageInboxesOf,
	messageNetworkOf,
	messageReachOf,
	messageResponsesOf,
	messageTimelineOf,
	messageTotalsOf
} from './messageStats';

// The GraphQL types of the statistics page's messages section, computed by `messageStats.ts`.
// They describe the whole conference, whatever the filter, and count only what participants wrote.

const maskedCountType = schemaBuilder.simpleObject('StatisticsMaskedCount', {
	description:
		'A count of a breakdown the whole team reads, withheld where it could point at a person.',
	fields: (t) => ({
		count: t.int({
			nullable: true,
			description: 'The count; null when it is withheld.'
		}),
		fewerThanFive: t.boolean({
			description:
				'Withheld because it is one to four. False for a withheld count means it is withheld so a small one beside it cannot be worked out from the total.'
		})
	})
});

const perKindType = ({ name, description }: { name: string; description: string }) =>
	schemaBuilder.simpleObject(`StatisticsMessagesPerKind${name}`, {
		description,
		fields: (t) => ({
			team: t.int({ description: 'With a team inbox (every inbox, the trusted persons too).' }),
			direct: t.int({ description: 'Between two participants.' }),
			delegationGroups: t.int({ description: 'In delegation groups.' }),
			committeeGroups: t.int({ description: 'In committee groups.' }),
			roleGroups: t.int({ description: 'In custom role groups.' }),
			total: t.int({ description: 'All of them.' })
		})
	});

const messagesPerKindType = perKindType({
	name: 'Messages',
	description: 'Messages participants wrote, per kind of chat.'
});
const chatsPerKindType = perKindType({
	name: 'Chats',
	description: 'Chats with at least one message by a participant, per kind of chat.'
});

const inboxesType = schemaBuilder.simpleObject('StatisticsMessageInboxes', {
	description:
		'What participants wrote to each kind of team inbox. Counts of one to four are withheld.',
	fields: (t) => ({
		participantCare: t.field({ type: maskedCountType }),
		chairs: t.field({ type: maskedCountType, description: 'Every committee together.' }),
		consultants: t.field({ type: maskedCountType, description: 'Every committee together.' }),
		trustedPersons: t.field({
			type: maskedCountType,
			description: 'All of them together and each alone, never split by person.'
		}),
		roleSupport: t.field({ type: maskedCountType, description: 'Every custom role together.' })
	})
});

const committeeInboxType = schemaBuilder.simpleObject('StatisticsMessageCommitteeInbox', {
	description: "What participants wrote to a committee's chairs and consultants.",
	fields: (t) => ({
		committeeId: t.string(),
		name: t.string(),
		abbreviation: t.string(),
		chairs: t.field({ type: maskedCountType }),
		consultants: t.field({ type: maskedCountType })
	})
});

const timelineDayType = schemaBuilder.simpleObject('StatisticsMessageDay', {
	description:
		"Participants' messages on one day of the conference's time zone. Days without messages are listed too.",
	fields: (t) => ({
		date: t.field({ type: 'Date', description: 'The day.' }),
		team: t.int({ description: 'To the team.' }),
		direct: t.int({ description: 'Between two participants.' }),
		groups: t.int({ description: 'In groups of any kind.' })
	})
});

const hourType = schemaBuilder.simpleObject('StatisticsMessageHour', {
	description: "Participants' messages in one hour of one weekday, in the conference's time zone.",
	fields: (t) => ({
		weekday: t.int({ description: '1 Monday to 7 Sunday.' }),
		hour: t.int({ description: '0 to 23.' }),
		messages: t.int()
	})
});

const reachType = schemaBuilder.simpleObject('StatisticsMessageReach', {
	description:
		'The seated participants (a role, released) and how many of them wrote at least once.',
	fields: (t) => ({
		seated: t.int({ description: 'Every seated participant, the whole the others are part of.' }),
		wroteAny: t.int({ description: 'Wrote anywhere.' }),
		wroteTeam: t.int({ description: 'Wrote to a team inbox.' }),
		wroteDirect: t.int({ description: 'Wrote to another participant.' }),
		wroteDelegationGroup: t.int({ description: 'Wrote in their delegation group.' }),
		wroteCommitteeGroup: t.int({ description: 'Wrote in a committee group.' }),
		wroteRoleGroup: t.int({ description: 'Wrote in a custom role group.' })
	})
});

const responsesType = schemaBuilder.simpleObject('StatisticsMessageResponses', {
	description:
		"How the team inboxes answer, all of them together. A question is a participant's message that opens a chat or follows a team message; the team's next message answers it.",
	fields: (t) => ({
		answered: t.int({ description: 'Questions the team answered.' }),
		unanswered: t.int({ description: 'Questions without an answer yet.' }),
		medianMinutes: t.int({
			nullable: true,
			description: 'Median minutes until the answer; null before the first answer.'
		}),
		waiting: t.int({
			description: "Team chats whose last message is the participant's and that are not archived."
		}),
		archived: t.int({ description: 'Team chats an inbox put into its archive.' })
	})
});

const networkNodeKindEnum = schemaBuilder.enumType('StatisticsMessageNodeKind', {
	values: {
		COMMITTEE: { description: 'The delegates seated in a committee.' },
		ROLE: { description: 'The single participants holding a custom role.' },
		OTHER: {
			description: 'Delegates seated without a committee, and people without a seat any more.'
		}
	} as const
});

const networkNodeType = schemaBuilder.simpleObject('StatisticsMessageNode', {
	description: 'A place of the direct messages network.',
	fields: (t) => ({
		key: t.string({ description: 'COMMITTEE:<id>, ROLE:<id> or OTHER; edges name it.' }),
		kind: t.field({ type: networkNodeKindEnum }),
		name: t.string({ nullable: true, description: 'Null for OTHER.' }),
		abbreviation: t.string({ nullable: true }),
		icon: t.string({ nullable: true, description: "A custom role's icon." }),
		sent: t.int({ description: 'Direct messages its people wrote.' }),
		received: t.int({ description: 'Direct messages its people got.' })
	})
});

const networkEdgeType = schemaBuilder.simpleObject('StatisticsMessageEdge', {
	description:
		'Direct messages from the people of one place to those of another (or the same: a loop).',
	fields: (t) => ({
		from: t.string({ description: "The writers' node key." }),
		to: t.string({ description: "The readers' node key." }),
		messages: t.int()
	})
});

const networkType = schemaBuilder.simpleObject('StatisticsMessageNetwork', {
	description: 'Direct messages between the places people are seated in, with exact counts.',
	fields: (t) => ({
		nodes: t.field({ type: [networkNodeType] }),
		edges: t.field({ type: [networkEdgeType], description: 'Most messages first.' })
	})
});

export const messageStatsType = schemaBuilder
	.objectRef<{ rows: StatisticsRows }>('StatisticsResultMessages')
	.implement({
		description:
			"What participants wrote in the conference's chats, hidden messages included, never a text or a person. Ignores the filter.",
		fields: (t) => ({
			messages: t.field({
				type: messagesPerKindType,
				description: 'Messages per kind of chat, exact.',
				resolve: async ({ rows }) => messageTotalsOf(await rows.messages()).messages
			}),
			chats: t.field({
				type: chatsPerKindType,
				description: 'Chats with at least one message by a participant, per kind of chat.',
				resolve: async ({ rows }) => messageTotalsOf(await rows.messages()).chats
			}),
			inboxes: t.field({
				type: inboxesType,
				resolve: async ({ rows }) => messageInboxesOf(await rows.messages())
			}),
			committeeInboxes: t.field({
				type: [committeeInboxType],
				description:
					'Every committee of the conference by abbreviation. Counts of one to four are withheld.',
				resolve: async ({ rows }) =>
					messageCommitteeInboxesOf({
						rows: await rows.messages(),
						committees: (await rows.messagePlaces()).committees
					})
			}),
			timeline: t.field({
				type: [timelineDayType],
				description: 'One entry per day from the first message to the last.',
				resolve: async ({ rows }) => messageTimelineOf(await rows.messageTimes())
			}),
			hours: t.field({
				type: [hourType],
				description: 'Only the weekday hours with messages.',
				resolve: async ({ rows }) => messageHoursOf(await rows.messageTimes())
			}),
			reach: t.field({
				type: reachType,
				resolve: async ({ rows }) => messageReachOf(await rows.messageReach())
			}),
			responses: t.field({
				type: responsesType,
				resolve: async ({ rows }) => messageResponsesOf(await rows.messageResponses())
			}),
			network: t.field({
				type: networkType,
				resolve: async ({ rows }) =>
					messageNetworkOf({
						rows: await rows.messageNetwork(),
						...(await rows.messagePlaces())
					})
			})
		})
	});
