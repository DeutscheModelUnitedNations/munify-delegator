import { enumType, objectType } from '#api/rumble';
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

const maskedCountType = objectType('StatisticsMaskedCount', {
	description:
		'A count of a breakdown the whole team reads, withheld where it could point at a person.',
	fields: {
		count: { type: 'Int', nullable: true, description: 'The count; null when it is withheld.' },
		fewerThanFive: {
			type: 'Boolean',
			description:
				'Withheld because it is one to four. False for a withheld count means it is withheld so a small one beside it cannot be worked out from the total.'
		}
	}
});

const perKindType = ({ name, description }: { name: string; description: string }) =>
	objectType(`StatisticsMessagesPerKind${name}`, {
		description: description,
		fields: {
			team: {
				type: 'Int',
				description: 'With a team inbox (every inbox, the trusted persons too).'
			},
			direct: { type: 'Int', description: 'Between two participants.' },
			delegationGroups: { type: 'Int', description: 'In delegation groups.' },
			committeeGroups: { type: 'Int', description: 'In committee groups.' },
			roleGroups: { type: 'Int', description: 'In custom role groups.' },
			total: { type: 'Int', description: 'All of them.' }
		}
	});

const messagesPerKindType = perKindType({
	name: 'Messages',
	description: 'Messages participants wrote, per kind of chat.'
});
const chatsPerKindType = perKindType({
	name: 'Chats',
	description: 'Chats with at least one message by a participant, per kind of chat.'
});

const inboxesType = objectType('StatisticsMessageInboxes', {
	description:
		'What participants wrote to each kind of team inbox. Counts of one to four are withheld.',
	fields: {
		participantCare: maskedCountType,
		chairs: { type: maskedCountType, description: 'Every committee together.' },
		consultants: { type: maskedCountType, description: 'Every committee together.' },
		trustedPersons: {
			type: maskedCountType,
			description: 'All of them together and each alone, never split by person.'
		},
		roleSupport: { type: maskedCountType, description: 'Every custom role together.' }
	}
});

const committeeInboxType = objectType('StatisticsMessageCommitteeInbox', {
	description: "What participants wrote to a committee's chairs and consultants.",
	fields: {
		committeeId: 'String',
		name: 'String',
		abbreviation: 'String',
		chairs: maskedCountType,
		consultants: maskedCountType
	}
});

const timelineDayType = objectType('StatisticsMessageDay', {
	description:
		"Participants' messages on one day of the conference's time zone. Days without messages are listed too.",
	fields: {
		date: { type: 'Date', description: 'The day.' },
		team: { type: 'Int', description: 'To the team.' },
		direct: { type: 'Int', description: 'Between two participants.' },
		groups: { type: 'Int', description: 'In groups of any kind.' }
	}
});

const hourType = objectType('StatisticsMessageHour', {
	description: "Participants' messages in one hour of one weekday, in the conference's time zone.",
	fields: {
		weekday: { type: 'Int', description: '1 Monday to 7 Sunday.' },
		hour: { type: 'Int', description: '0 to 23.' },
		messages: 'Int'
	}
});

const reachType = objectType('StatisticsMessageReach', {
	description:
		'The seated participants (a role, released) and how many of them wrote at least once.',
	fields: {
		seated: {
			type: 'Int',
			description: 'Every seated participant, the whole the others are part of.'
		},
		wroteAny: { type: 'Int', description: 'Wrote anywhere.' },
		wroteTeam: { type: 'Int', description: 'Wrote to a team inbox.' },
		wroteDirect: { type: 'Int', description: 'Wrote to another participant.' },
		wroteDelegationGroup: { type: 'Int', description: 'Wrote in their delegation group.' },
		wroteCommitteeGroup: { type: 'Int', description: 'Wrote in a committee group.' },
		wroteRoleGroup: { type: 'Int', description: 'Wrote in a custom role group.' }
	}
});

const responsesType = objectType('StatisticsMessageResponses', {
	description:
		"How the team inboxes answer, all of them together. A question is a participant's message that opens a chat or follows a team message; the team's next message answers it.",
	fields: {
		answered: { type: 'Int', description: 'Questions the team answered.' },
		unanswered: { type: 'Int', description: 'Questions without an answer yet.' },
		medianMinutes: {
			type: 'Int',
			nullable: true,
			description: 'Median minutes until the answer; null before the first answer.'
		},
		waiting: {
			type: 'Int',
			description: "Team chats whose last message is the participant's and that are not archived."
		},
		archived: { type: 'Int', description: 'Team chats an inbox put into its archive.' }
	}
});

const networkNodeKindEnum = enumType('StatisticsMessageNodeKind', {
	description:
		'COMMITTEE: the delegates seated in a committee; ROLE: the single participants holding a custom role; OTHER: delegates seated without a committee, and people without a seat any more.',
	values: ['COMMITTEE', 'ROLE', 'OTHER']
});

const networkNodeType = objectType('StatisticsMessageNode', {
	description: 'A place of the direct messages network.',
	fields: {
		key: { type: 'String', description: 'COMMITTEE:<id>, ROLE:<id> or OTHER; edges name it.' },
		kind: networkNodeKindEnum,
		name: { type: 'String', nullable: true, description: 'Null for OTHER.' },
		abbreviation: { type: 'String', nullable: true },
		icon: { type: 'String', nullable: true, description: "A custom role's icon." },
		sent: { type: 'Int', description: 'Direct messages its people wrote.' },
		received: { type: 'Int', description: 'Direct messages its people got.' }
	}
});

const networkEdgeType = objectType('StatisticsMessageEdge', {
	description:
		'Direct messages from the people of one place to those of another (or the same: a loop).',
	fields: {
		from: { type: 'String', description: "The writers' node key." },
		to: { type: 'String', description: "The readers' node key." },
		messages: 'Int'
	}
});

const networkType = objectType('StatisticsMessageNetwork', {
	description: 'Direct messages between the places people are seated in, with exact counts.',
	fields: {
		nodes: [networkNodeType],
		edges: { type: [networkEdgeType], description: 'Most messages first.' }
	}
});

export const messageStatsType = objectType('StatisticsResultMessages', {
	description:
		"What participants wrote in the conference's chats, hidden messages included, never a text or a person. Ignores the filter.",
	fields: {
		messages: { type: messagesPerKindType, description: 'Messages per kind of chat, exact.' },
		chats: {
			type: chatsPerKindType,
			description: 'Chats with at least one message by a participant, per kind of chat.'
		},
		inboxes: inboxesType,
		committeeInboxes: {
			type: [committeeInboxType],
			description:
				'Every committee of the conference by abbreviation. Counts of one to four are withheld.'
		},
		timeline: {
			type: [timelineDayType],
			description: 'One entry per day from the first message to the last.'
		},
		hours: {
			type: [hourType],
			description: 'Only the weekday hours with messages.'
		},
		reach: reachType,
		responses: responsesType,
		network: networkType
	}
});

/** The messages block, computed from its views. */
export async function messageStatsOf(rows: StatisticsRows) {
	const [messages, places, times, reach, responses, network] = await Promise.all([
		rows.messages(),
		rows.messagePlaces(),
		rows.messageTimes(),
		rows.messageReach(),
		rows.messageResponses(),
		rows.messageNetwork()
	]);
	const totals = messageTotalsOf(messages);
	return {
		messages: totals.messages,
		chats: totals.chats,
		inboxes: messageInboxesOf(messages),
		committeeInboxes: messageCommitteeInboxesOf({ rows: messages, committees: places.committees }),
		timeline: messageTimelineOf(times),
		hours: messageHoursOf(times),
		reach: messageReachOf(reach),
		responses: messageResponsesOf(responses),
		network: messageNetworkOf({ rows: network, ...places })
	};
}
