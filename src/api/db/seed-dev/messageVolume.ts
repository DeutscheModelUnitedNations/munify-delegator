import { Faker, base } from '@faker-js/faker';
import type * as schema from '../schema';
import type { ConferenceSeed } from './context';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** How many weeks back the chats reach. */
const DAYS_BACK = 21;

/** Hours people write in, weighted towards afternoons and evenings. */
const HOURS = [
	7, 8, 10, 12, 13, 14, 15, 15, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20, 21, 21, 22, 23
];

const PARTICIPANT_LINES = [
	'Hallo! Habt ihr schon eine Position zum ersten Tagesordnungspunkt?',
	'Wollen wir zusammen an einem Arbeitspapier schreiben?',
	'Ich schicke dir heute Abend meinen Entwurf.',
	'Danke, das hilft mir sehr weiter!',
	'Wann ist eigentlich die Abgabefrist für die Positionspapiere?',
	'Kannst du mir sagen, wo ich die Geschäftsordnung finde?',
	'Super, dann sehen wir uns am ersten Konferenztag.',
	'Wir sind grundsätzlich dafür, aber nicht ohne Finanzierungszusage.'
];

const TEAM_LINES = [
	'Hallo! Danke für deine Nachricht, wir kümmern uns darum.',
	'Das findest du im Vorbereitungsleitfaden im Abschnitt zu deinem Gremium.',
	'Gute Frage! Die Frist steht im Kalender, wir erinnern auch noch per Mail.',
	'Erledigt, schau gern noch einmal in dein Dashboard.'
];

type Chat = typeof schema.chat.$inferInsert;
type Writer = { participant: { userId: string; participantId: string } } | { team: string };

type Person = {
	userId: string;
	participantId: string;
	committeeId: string | null;
	delegationId: string;
};
type Message = { from: Writer; at: number };

/** Writes the volume's chats into the batch, from its own generator. */
function createVolumeWriter({
	cs,
	random,
	now
}: {
	cs: ConferenceSeed;
	random: Faker;
	now: number;
}) {
	let chatNumber = 0;

	/** Every message is read by every participant of the chat, the team's by the inbox. */
	const addChat = ({
		chat,
		members,
		messages,
		archived = false
	}: {
		chat: Omit<Chat, 'conferenceId' | 'id'>;
		/** The chat's participants, also those who never wrote in it */
		members: Person[];
		messages: Message[];
		archived?: boolean;
	}) => {
		const chatId = cs.rowId(`volume-chat-${chatNumber++}`);
		const sorted = messages.toSorted((a, b) => a.at - b.at);
		const fromParticipants = sorted.filter((message) => 'participant' in message.from);
		const team = chat.kind === 'TEAM';
		cs.batch.chat.push({
			...chat,
			id: chatId,
			conferenceId: cs.id,
			lastMessageAt: new Date(sorted[sorted.length - 1].at),
			lastParticipantMessageAt:
				team && fromParticipants.length > 0
					? new Date(fromParticipants[fromParticipants.length - 1].at)
					: null,
			teamReadAt: team ? new Date(now) : null,
			// read and settled by the inbox: answered when the team wrote last
			teamStatus: team ? ('team' in sorted[sorted.length - 1].from ? 'ANSWERED' : 'DONE') : null,
			teamStatusAt: team ? new Date(now) : null,
			teamArchivedAt: archived ? new Date(now) : null
		});
		cs.batch.chatMessage.push(
			...sorted.map((message, index) => ({
				id: `${chatId}-message-${index}`,
				chatId,
				createdAt: new Date(message.at),
				...authorOf({ random, from: message.from })
			}))
		);
		const readers = new Set(members.map((member) => member.userId));
		for (const userId of readers) cs.batch.chatRead.push({ chatId, userId, readAt: new Date(now) });
	};

	/** A moment on one of the last weeks, at an hour people write in. */
	const momentAgo = () => {
		const day = new Date(now - random.number.int({ min: 1, max: DAYS_BACK }) * DAY);
		day.setHours(random.helpers.arrayElement(HOURS), random.number.int({ min: 0, max: 59 }));
		return Math.min(day.getTime(), now - 10 * MINUTE);
	};

	/** A conversation of `turns` messages from the writers by turns, minutes to hours apart. */
	const conversation = ({ writers, turns }: { writers: Writer[]; turns: number }) => {
		let at = momentAgo();
		return Array.from({ length: turns }, (_, turn) => {
			const message = { from: writers[turn % writers.length], at: Math.min(at, now - MINUTE) };
			at += random.number.int({ min: 2, max: 8 * 60 }) * MINUTE;
			return message;
		});
	};

	/** Minutes until the team answers: mostly within the hour, sometimes days. */
	const answerDelay = () =>
		random.helpers.weightedArrayElement([
			{ weight: 5, value: random.number.int({ min: 5, max: 90 }) },
			{ weight: 3, value: random.number.int({ min: 2 * 60, max: 12 * 60 }) },
			{ weight: 2, value: random.number.int({ min: 24 * 60, max: 3 * 24 * 60 }) }
		]);

	/** A team chat: questions answered after minutes to days; the last one may still wait. */
	const teamChat = ({
		person,
		chat,
		team
	}: {
		person: Person;
		chat: Omit<Chat, 'conferenceId' | 'id' | 'kind' | 'participantId'>;
		team: string;
	}) => {
		const messages: Message[] = [];
		let at = momentAgo();
		const questions = random.number.int({ min: 1, max: 3 });
		for (let question = 0; question < questions && at < now; question++) {
			messages.push({ from: { participant: person }, at });
			const answeredAt = at + answerDelay() * MINUTE;
			if (answeredAt >= now) break;
			messages.push({ from: { team }, at: answeredAt });
			at = answeredAt + random.number.int({ min: 30, max: 2 * 24 * 60 }) * MINUTE;
		}
		const waiting = 'participant' in messages[messages.length - 1].from;
		addChat({
			chat: { ...chat, kind: 'TEAM', participantId: person.participantId },
			members: [person],
			messages,
			archived: !waiting && random.number.float() < 0.4
		});
	};

	return { addChat, conversation, teamChat };
}

type VolumeWriter = ReturnType<typeof createVolumeWriter>;

/** A message's author and a line for them to say. */
function authorOf({ random, from }: { random: Faker; from: Writer }) {
	if ('team' in from) {
		return {
			body: random.helpers.arrayElement(TEAM_LINES),
			fromTeam: true,
			authorParticipantId: null,
			teamAuthorUserId: from.team
		};
	}
	return {
		body: random.helpers.arrayElement(PARTICIPANT_LINES),
		fromTeam: false,
		authorParticipantId: from.participant.participantId,
		teamAuthorUserId: null
	};
}

/** Seventy direct chats between delegates of different delegations, three in four within a committee. */
function addDirectChats({
	random,
	writer,
	inCommittee
}: {
	random: Faker;
	writer: VolumeWriter;
	inCommittee: Person[];
}) {
	const pairs = new Set<string>();
	for (let attempt = 0; attempt < 400 && pairs.size < 70; attempt++) {
		const a = random.helpers.arrayElement(inCommittee);
		const sameCommittee = random.number.float() < 0.75;
		const candidates = inCommittee.filter(
			(person) =>
				person.delegationId !== a.delegationId &&
				(person.committeeId === a.committeeId) === sameCommittee
		);
		if (candidates.length === 0) continue;
		const b = random.helpers.arrayElement(candidates);
		const [participantId, otherParticipantId] = [a.participantId, b.participantId].sort();
		const key = `${participantId}|${otherParticipantId}`;
		if (pairs.has(key)) continue;
		pairs.add(key);
		writer.addChat({
			chat: { kind: 'DIRECT', participantId, otherParticipantId },
			members: [a, b],
			messages: writer.conversation({
				writers: [{ participant: a }, { participant: b }],
				turns: random.number.int({ min: 1, max: 12 })
			})
		});
	}
}

/** The groups of up to 25 anonymous delegations with more than one member. */
function addDelegationGroups({
	random,
	writer,
	seated
}: {
	random: Faker;
	writer: VolumeWriter;
	seated: Person[];
}) {
	const delegations = [...Map.groupBy(seated, (person) => person.delegationId)].filter(
		([, members]) => members.length > 1
	);
	for (const [delegationId, members] of delegations.slice(0, 25)) {
		writer.addChat({
			chat: { kind: 'DELEGATION', delegationId },
			members,
			messages: writer.conversation({
				writers: members.map((participant) => ({ participant })),
				turns: random.number.int({ min: 2, max: 15 })
			})
		});
	}
}

/** Participant care's chats, and the committees' inboxes, busier in some committees than others. */
function addTeamInboxes({
	cs,
	random,
	writer,
	seated,
	inCommittee
}: {
	cs: ConferenceSeed;
	random: Faker;
	writer: VolumeWriter;
	seated: Person[];
	inCommittee: Person[];
}) {
	for (const person of random.helpers.arrayElements(seated, Math.min(40, seated.length))) {
		writer.teamChat({ person, chat: { inbox: 'PARTICIPANT_CARE' }, team: 'dev-team-care' });
	}
	for (const [index, committee] of cs.committees.entries()) {
		const members = inCommittee.filter((person) => person.committeeId === committee.id);
		const inboxes = [
			{ inbox: 'CHAIR' as const, team: 'dev-team-member', count: (index * 3) % 11 },
			{ inbox: 'CONSULTANT' as const, team: 'dev-team-reviewer', count: index % 4 }
		];
		for (const { inbox, team, count } of inboxes) {
			for (const person of random.helpers.arrayElements(members, Math.min(members.length, count))) {
				writer.teamChat({ person, chat: { inbox, committeeId: committee.id }, team });
			}
		}
	}
}

/**
 * Weeks of anonymous chats in a conference whose plan asks for them (`with.messageVolume`), around
 * the personas' hand-made ones and never with a persona: direct chats (mostly within a committee,
 * some across), delegation groups, and the team inboxes of participant care and of the committees'
 * chairs and consultants, answered after minutes to days, some still waiting, some archived.
 * Everything is read, so no persona's inbox or mail fills up. Feeds the statistics' messages
 * section; the trusted persons stay with the personas' few messages, which the section withholds.
 */
export function addMessageVolume(cs: ConferenceSeed) {
	if (!cs.plan.with.messageVolume) return;
	// its own generator, so the shared one draws the same for everything seeded after this
	const random = new Faker({ locale: base });
	random.seed(42);
	const seated = cs.nationDelegations
		.filter((delegation) => delegation.members.every((member) => !member.userId.startsWith('dev-')))
		.flatMap((delegation) =>
			delegation.members.map((member) => ({
				userId: member.userId,
				participantId: cs.participant(member.userId).id,
				committeeId: member.committeeId,
				delegationId: delegation.delegationId
			}))
		);
	const inCommittee = seated.filter((person) => person.committeeId !== null);
	if (inCommittee.length < 4) return;

	const writer = createVolumeWriter({ cs, random, now: Date.now() });
	addDirectChats({ random, writer, inCommittee });
	addDelegationGroups({ random, writer, seated });
	addTeamInboxes({ cs, random, writer, seated, inCommittee });
}
