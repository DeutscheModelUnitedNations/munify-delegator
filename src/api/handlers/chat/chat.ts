import { db } from '#api/db/db';
import type * as schema from '#api/db/schema/index';
import { enum_, object, countQuery, query, schemaBuilder, type ApiContext } from '#api/rumble';
import { assertFindFirstExists } from '@m1212e/rumble';
import { callerFacts, refreshCallerAbilities } from '#api/services/authHelper/callerFacts';
import { isSystemAdmin } from '#api/services/authHelper/rules';
import { callerUserId } from '#api/services/authHelper/utils';
import { chatPubsub, conferencePubsub, teamFunctionPubsub } from '#api/pubsub';
import {
	HAND_SET_TEAM_STATUSES,
	isGroupChat,
	messagePreview,
	teamAcknowledgement
} from '#lib/helpers/chat';
import { m } from '#lib/paraglide/messages';
import { conferenceContacts, type Contact } from './chatContacts';
import { hideChatMessages, hideReasonSchema, type HideTarget } from './chatModeration';
import {
	assertCanListContacts,
	assertCanModerateChat,
	assertCanMuteChat,
	assertInGroup,
	assertCanModerateMessage,
	assertCanSuspend,
	assertDelegationMember,
	assertCanOpenTeamChat,
	inboxesHeldBy,
	assertAcceptedTerms,
	assertAnswersInboxOfChat,
	assertPartyOfChat,
	assertTakesPartInChat,
	assertWritingParticipant,
	chatSide,
	chatsReadBy,
	groupIdsIn,
	groupChatsReadBy,
	knowsPeopleOf,
	readableChat,
	registerChatAbilities,
	writingParticipantId
} from './chatPermissions';
import {
	chatWriteRefusal,
	hasBlocked,
	inboxesReaching,
	isChatMuted,
	lastMessageOf,
	markChatRead,
	markChatUnread,
	markChatsRead,
	setChatTeamStatus,
	groupArgsSchema,
	messageBodySchema,
	openDelegationChat,
	openDirectChat,
	openGroupChat,
	openTeamChat,
	sameInbox,
	seatedInGroup,
	sendMessage,
	setChatArchived,
	setChatBlocked,
	setChatMuted,
	setGroupMessageNotificationEmails,
	setMessageNotificationEmails,
	setMessagingSuspended,
	summarizeChats,
	tallyChats,
	unreadCount,
	personOfParticipant,
	earlierReportCount,
	messageAuthor,
	teamChatTarget,
	userNameOf,
	type ChatRow,
	type ChatSummaryCounts,
	type InboxOption
} from './chatService';

registerChatAbilities();

const chatInboxEnum = enum_({ tsName: 'chatInbox' });
const chatTeamStatusEnum = enum_({ tsName: 'chatTeamStatus' });
const handSetTeamStatusEnum = schemaBuilder.enumType('ChatHandSetTeamStatus', {
	description:
		'What whoever answers an inbox says of a team chat: seen (an answer is still to come), being worked on, or finished without an answer.',
	values: HAND_SET_TEAM_STATUSES
});

/** A contact as a reader gets it: the role, and for participant care the account behind it. */
type ContactShape = Contact & { exposeAccount: boolean };

const ChatContact = schemaBuilder.objectRef<ContactShape>('ChatContact');
ChatContact.implement({
	description:
		'A seated person as the chats show them: by role and committee, never by name. `ordinal` tells apart several people sharing both.',
	fields: (t) => ({
		participantId: t.exposeID('participantId'),
		roleId: t.id({ resolve: (contact) => contact.role.id }),
		roleKind: t.string({
			description: 'NATION, NON_STATE_ACTOR or CUSTOM.',
			resolve: (contact) => contact.role.kind
		}),
		nationAlpha3Code: t.string({
			nullable: true,
			resolve: (contact) => contact.role.nationAlpha3Code
		}),
		nationAlpha2Code: t.string({
			nullable: true,
			resolve: (contact) => contact.role.nation?.alpha2Code
		}),
		roleName: t.string({ nullable: true, resolve: (contact) => contact.role.name }),
		roleAbbreviation: t.string({
			nullable: true,
			resolve: (contact) => contact.role.abbreviation
		}),
		roleIcon: t.string({ nullable: true, resolve: (contact) => contact.role.icon }),
		committeeId: t.id({ nullable: true, resolve: (contact) => contact.committee?.id }),
		committeeAbbreviation: t.string({
			nullable: true,
			resolve: (contact) => contact.committee?.abbreviation
		}),
		committeeName: t.string({ nullable: true, resolve: (contact) => contact.committee?.name }),
		ordinal: t.int({ nullable: true, resolve: (contact) => contact.ordinal }),
		userId: t.id({
			nullable: true,
			description: "The person's account: for participant care only, null for everybody else.",
			resolve: (contact) => (contact.exposeAccount ? contact.userId : null)
		}),
		suspended: t.boolean({
			nullable: true,
			description:
				'Whether participant care took the person out of the chats between participants: for participant care only.',
			resolve: (contact) => (contact.exposeAccount ? contact.suspended : null)
		})
	})
});

const ChatInboxOption = schemaBuilder.objectRef<InboxOption & { chatId: string | null }>(
	'ChatInboxOption'
);
ChatInboxOption.implement({
	description: 'A team inbox a chat can be opened with.',
	fields: (t) => ({
		inbox: t.field({ type: chatInboxEnum, resolve: (option) => option.inbox }),
		committeeId: t.id({ nullable: true, resolve: (option) => option.committee?.id }),
		committeeAbbreviation: t.string({
			nullable: true,
			resolve: (option) => option.committee?.abbreviation
		}),
		committeeName: t.string({ nullable: true, resolve: (option) => option.committee?.name }),
		roleId: t.id({
			nullable: true,
			description: 'The custom role of a `ROLE_SUPPORT` inbox.',
			resolve: (option) => option.role?.id
		}),
		roleName: t.string({ nullable: true, resolve: (option) => option.role?.name }),
		roleIcon: t.string({ nullable: true, resolve: (option) => option.role?.icon }),
		trustedPersonId: t.id({
			nullable: true,
			description:
				'The one trusted person this inbox is, to pass to `openTeamChat`; null for the trusted persons together and for every other inbox.',
			resolve: (option) => option.person?.id
		}),
		personName: t.string({
			nullable: true,
			description: 'The full name of that trusted person.',
			resolve: (option) => option.person?.name
		}),
		chatId: t.id({
			nullable: true,
			description: 'The chat with this inbox, once one was opened.',
			resolve: (option) => option.chatId
		})
	})
});

const ChatPerson = schemaBuilder.simpleObject('ChatPerson', {
	description: 'A participant of a chat by name, as participant care sees them.',
	fields: (t) => ({
		participantId: t.id(),
		userId: t.id(),
		name: t.string(),
		earlierReports: t.int({
			description:
				'How many settled reports there are about chats this person takes part in, not counting their own.'
		})
	})
});

async function sideOf({ ctx, chat }: { ctx: ApiContext; chat: ChatRow }) {
	return chatSide({ ctx, facts: await callerFacts(ctx), chat });
}

/**
 * The seated people of a chat: its one or two parties, for a delegation's group everybody of the
 * delegation, and for the group of a committee or custom role everybody seated there.
 */
async function seatedPeopleOf(chat: ChatRow) {
	const contacts = await conferenceContacts(chat.conferenceId);
	if (chat.kind === 'DELEGATION') {
		return [...contacts.values()].filter((contact) => contact.delegationId === chat.delegationId);
	}
	if (isGroupChat(chat.kind)) {
		return [...contacts.values()].filter((contact) => seatedInGroup({ contact, chat }));
	}
	return [chat.participantId, chat.otherParticipantId].flatMap((participantId) => {
		const contact = participantId ? contacts.get(participantId) : undefined;
		return contact ? [contact] : [];
	});
}

/**
 * The participants of the chat other than the caller, as contacts. The members of a delegation's
 * group are listed for participant care only: the members know each other anyway.
 */
async function contactsOfChat({ ctx, chat }: { ctx: ApiContext; chat: ChatRow }) {
	const facts = await callerFacts(ctx);
	const exposeAccount = knowsPeopleOf({ ctx, facts, chat });
	if (chat.kind === 'DELEGATION' && !exposeAccount) return [];
	const own = new Set(facts.participants.map((participant) => participant.id));
	return (await seatedPeopleOf(chat))
		.filter((contact) => !own.has(contact.participantId))
		.map((contact) => ({ ...contact, exposeAccount }));
}

/** Who the people of a chat are, for participant care: name, account and the reports before. */
async function peopleOfChat(chat: ChatRow) {
	const seated = await seatedPeopleOf(chat);
	// a party who lost their seat is still a party of a direct or team chat
	const unseated = [chat.participantId, chat.otherParticipantId].flatMap((id) =>
		id && !seated.some((contact) => contact.participantId === id) ? [id] : []
	);
	const rows = await Promise.all(
		[
			...seated.map((contact) => ({
				id: contact.participantId,
				delegationId: contact.delegationId,
				committeeId: contact.committee?.id ?? null,
				roleId: contact.role.kind === 'CUSTOM' ? contact.role.id : null
			})),
			...unseated.map((id) => ({ id, delegationId: null, committeeId: null, roleId: null }))
		].map(async ({ id, delegationId, committeeId, roleId }) => {
			const person = await personOfParticipant(id);
			if (!person?.name) return undefined;
			const earlierReports = await earlierReportCount({
				participantId: id,
				userId: person.userId,
				delegationId,
				committeeId,
				roleId
			});
			return { ...person, name: person.name, earlierReports };
		})
	);
	return rows.flatMap((row) => (row ? [row] : []));
}

const ChatRef = object({
	table: 'chat',
	adjust: (t) => ({
		side: t.string({
			description:
				'How the caller relates to the chat: `PARTICIPANT` (a party), `TEAM` (answers its inbox) or `REVIEW` (participant care reading a reported chat, who cannot write).',
			resolve: (chat, _args, ctx) => sideOf({ ctx, chat })
		}),
		contacts: t.field({
			type: [ChatContact],
			description:
				'The seated people of the chat other than the caller: the other party of a direct chat, the participant of a team chat for the inbox, both parties, everybody seated in the group of a committee or custom role, or every member of a delegation group, for participant care. Empty for a member of a delegation group and for someone who holds no seat (any more).',
			resolve: (chat, _args, ctx) => contactsOfChat({ ctx, chat })
		}),
		people: t.field({
			type: [ChatPerson],
			description:
				'Who the participants of the chat are, by name and account: for participant care only (of a team chat, and of a chat it reviews); empty for everybody else, who know the people by role, and always in a chat with the trusted persons.',
			resolve: async (chat, _args, ctx) => {
				const facts = await callerFacts(ctx);
				if (!knowsPeopleOf({ ctx, facts, chat })) return [];
				return peopleOfChat(chat);
			}
		}),
		// the account of a trusted person is theirs alone; everybody else gets the name
		trustedUserId: t.id({
			nullable: true,
			description:
				'A chat with one trusted person: their account, for themselves only (null for everybody else, and for every other chat).',
			resolve: (chat, _args, ctx) =>
				chat.trustedUserId !== null && chat.trustedUserId === callerUserId(ctx)
					? chat.trustedUserId
					: null
		}),
		trustedPersonName: t.string({
			nullable: true,
			description:
				'The full name of the one trusted person the chat is with; null for a chat with all of them and for every other chat.',
			resolve: async (chat) =>
				chat.trustedUserId ? ((await userNameOf(chat.trustedUserId)) ?? null) : null
		}),
		// what an inbox files is the inbox's own business: the participant is not told
		teamArchivedAt: t.field({
			type: 'DateTime',
			nullable: true,
			description:
				'A team chat: when its inbox put it away into the archive, for whoever answers the inbox (null for everybody else). The next message empties it.',
			resolve: async (chat, _args, ctx) =>
				(await sideOf({ ctx, chat })) === 'TEAM' ? chat.teamArchivedAt : null
		}),
		archived: t.boolean({
			description:
				'Whether the chat is in the archive of its inbox, for whoever answers the inbox (false for everybody else): put away until the next message.',
			resolve: async (chat, _args, ctx) =>
				chat.teamArchivedAt !== null && (await sideOf({ ctx, chat })) === 'TEAM'
		}),
		// where a chat stands for its inbox, and who said it, is the inbox's: the participant learns
		// only `teamAcknowledgement`
		teamStatus: t.field({
			type: chatTeamStatusEnum,
			nullable: true,
			description:
				'A team chat: where it stands for its inbox (`SEEN`, `IN_PROGRESS`, `DONE`, `ANSWERED`), for whoever answers the inbox (null for everybody else, and until somebody set one). Opening a chat sets nothing.',
			resolve: async (chat, _args, ctx) =>
				(await sideOf({ ctx, chat })) === 'TEAM' ? chat.teamStatus : null
		}),
		teamStatusAt: t.field({
			type: 'DateTime',
			nullable: true,
			description: 'When `teamStatus` was set, for whoever answers the inbox.',
			resolve: async (chat, _args, ctx) =>
				(await sideOf({ ctx, chat })) === 'TEAM' ? chat.teamStatusAt : null
		}),
		teamStatusById: t.id({
			nullable: true,
			description: 'Who of the inbox set `teamStatus`, for whoever answers the inbox.',
			resolve: async (chat, _args, ctx) =>
				(await sideOf({ ctx, chat })) === 'TEAM' ? chat.teamStatusById : null
		}),
		teamStatusByName: t.string({
			nullable: true,
			description:
				'The name of who of the inbox set `teamStatus`, for whoever answers the inbox; null once the account is gone.',
			resolve: async (chat, _args, ctx) =>
				chat.teamStatusById && (await sideOf({ ctx, chat })) === 'TEAM'
					? ((await userNameOf(chat.teamStatusById)) ?? null)
					: null
		}),
		teamAcknowledgement: t.field({
			type: chatTeamStatusEnum,
			nullable: true,
			description:
				'A team chat, for its participant: `SEEN` once the inbox saw their latest message, `IN_PROGRESS` once it is working on it; null otherwise and for everybody else. Never who.',
			resolve: async (chat, _args, ctx) =>
				chat.kind === 'TEAM' && (await sideOf({ ctx, chat })) === 'PARTICIPANT'
					? teamAcknowledgement(chat)
					: null
		}),
		unreadCount: t.int({
			description:
				'How many messages the caller (or, for a team chat, their inbox) has not read. Nothing for a group the caller muted.',
			resolve: async (chat, _args, ctx) =>
				unreadCount({
					userId: ctx.mustBeLoggedIn().sub,
					side: await sideOf({ ctx, chat }),
					chat
				})
		}),
		muted: t.boolean({
			description:
				'A group the caller muted for themselves: it counts nothing unread and sends them no mail.',
			resolve: async (chat, _args, ctx) =>
				isGroupChat(chat.kind) && isChatMuted({ userId: ctx.mustBeLoggedIn().sub, chatId: chat.id })
		}),
		lastMessagePreview: t.string({
			nullable: true,
			description:
				'The beginning of the latest message; a placeholder for one participant care hid.',
			resolve: async (chat) => {
				const last = await lastMessageOf(chat.id);
				if (!last) return null;
				return last.hiddenAt ? m.chatMessageHiddenPreview() : messagePreview(last.body);
			}
		}),
		blockedByMe: t.boolean({
			description: 'A direct chat whose other party the caller blocked.',
			resolve: async (chat, _args, ctx) => {
				const { side, participantId } = await readableChat({ ctx, id: chat.id });
				return side === 'PARTICIPANT' && participantId
					? hasBlocked({ chat, blockerParticipantId: participantId })
					: false;
			}
		}),
		writeRefusal: t.string({
			nullable: true,
			description:
				'Why the caller cannot write into the chat right now (`DISABLED`, `GROUPS_DISABLED`, `NOT_RELEASED`, `NOT_SEATED`, `SUSPENDED`, `BLOCKED`, `REVIEW`); null when they can.',
			resolve: async (chat, _args, ctx) => {
				const { side, participantId } = await readableChat({ ctx, id: chat.id });
				return chatWriteRefusal({ chat, side, writerParticipantId: participantId });
			}
		})
	})
});
query({ table: 'chat' });
countQuery({ table: 'chat' });

/** The name of the team member who wrote a message from an inbox; null once the account is gone. */
async function teamAuthorName(userId: string | null) {
	return userId ? ((await userNameOf(userId)) ?? null) : null;
}

/**
 * Whether the caller may know the names of the participants writing in the chat: in a delegation
 * group (its members know each other) and as participant care, though never in a chat with the
 * trusted persons.
 */
async function knowsParticipantNames({ ctx, chatId }: { ctx: ApiContext; chatId: string }) {
	const chat = await db.query.chat.findFirst({
		where: { id: chatId },
		columns: { kind: true, conferenceId: true, inbox: true }
	});
	if (!chat) return false;
	if (chat.kind === 'DELEGATION') return true;
	return knowsPeopleOf({ ctx, facts: await callerFacts(ctx), chat });
}

/** `chatMessage.authorName`: the author's name where the reader may know it. */
async function authorNameOf({
	ctx,
	message
}: {
	ctx: ApiContext;
	message: typeof schema.chatMessage.$inferSelect;
}) {
	if (message.fromTeam) return teamAuthorName(message.teamAuthorUserId);
	if (!message.authorParticipantId) return null;
	if (!(await knowsParticipantNames({ ctx, chatId: message.chatId }))) return null;
	return (await personOfParticipant(message.authorParticipantId))?.name ?? null;
}

const ChatMessageRef = object({
	table: 'chatMessage',
	adjust: (t) => ({
		mine: t.boolean({
			description: 'Written by the caller.',
			resolve: async (message, _args, ctx) => {
				const userId = ctx.mustBeLoggedIn().sub;
				if (message.fromTeam) return message.teamAuthorUserId === userId;
				const facts = await callerFacts(ctx);
				return facts.participants.some(
					(participant) => participant.id === message.authorParticipantId
				);
			}
		}),
		// who of the team wrote is told by name (`authorName`), not by account
		teamAuthorUserId: t.id({
			nullable: true,
			description: 'The team member who wrote from the inbox: for the team only.',
			resolve: async (message, _args, ctx) => {
				const facts = await callerFacts(ctx);
				return message.fromTeam && (facts.team.length > 0 || isSystemAdmin(ctx))
					? message.teamAuthorUserId
					: null;
			}
		}),
		authorName: t.string({
			nullable: true,
			description:
				"The author's full name where the reader may know it: of a team member writing from an inbox, of a member of the reader's own delegation group, and of anybody for participant care. Null otherwise: participants know each other by role.",
			resolve: (message, _args, ctx) => authorNameOf({ ctx, message })
		}),
		// masked for the parties once participant care hid the message (`chatPermissions.ts`)
		body: t.field({
			type: 'String',
			nullable: true,
			description:
				'The text. Null for the parties of the chat once participant care hid the message (`hiddenAt`): they see that it was hidden, not what it said. Participant care and system admins keep reading it.',
			resolve: (message) => message.body ?? null
		}),
		hiddenByName: t.string({
			nullable: true,
			description:
				'Who of participant care hid the message, for participant care and system admins; null for everybody else and for a message not hidden.',
			resolve: async (message) => teamAuthorName(message.hiddenById ?? null)
		})
	})
});
query({ table: 'chatMessage' });

const ChatGroupOption = schemaBuilder.simpleObject('ChatGroupOption', {
	description:
		'The group of a committee or custom role the caller is in, as a participant seated there or for the team.',
	fields: (t) => ({
		kind: t.string({ description: '`COMMITTEE` or `ROLE`.' }),
		committeeId: t.id({ nullable: true }),
		committeeAbbreviation: t.string({ nullable: true }),
		committeeName: t.string({ nullable: true }),
		roleId: t.id({ nullable: true }),
		roleName: t.string({ nullable: true }),
		roleIcon: t.string({ nullable: true }),
		asTeam: t.boolean({ description: 'Whether the caller is in it for the team.' }),
		chatId: t.id({ nullable: true, description: 'The group chat, once it was opened.' })
	})
});

/** The groups of the conference the caller is in (`groupIdsIn`), committees first. */
async function groupsOfCaller({ ctx, conferenceId }: { ctx: ApiContext; conferenceId: string }) {
	const facts = await callerFacts(ctx);
	const ids = groupIdsIn({ ctx, facts, conferenceId });
	if (ids.committeeIds.length === 0 && ids.roleIds.length === 0) return [];
	const team = groupIdsIn({ ctx, facts: { ...facts, groupSeats: [] }, conferenceId });
	const [committees, roles, chats] = await Promise.all([
		db.query.committee.findMany({
			where: { id: { in: [...ids.committeeIds] }, conferenceId },
			columns: { id: true, abbreviation: true, name: true },
			orderBy: { abbreviation: 'asc' }
		}),
		db.query.conferenceRole.findMany({
			where: { id: { in: [...ids.roleIds] }, conferenceId, kind: 'CUSTOM' },
			columns: { id: true, name: true, icon: true },
			orderBy: { name: 'asc' }
		}),
		db.query.chat.findMany({
			where: { conferenceId, kind: { in: ['COMMITTEE', 'ROLE'] } },
			columns: { id: true, committeeId: true, roleId: true }
		})
	]);
	const none = { committeeId: null, committeeAbbreviation: null, committeeName: null };
	const noRole = { roleId: null, roleName: null, roleIcon: null };
	return [
		...committees.map((committee) => ({
			kind: 'COMMITTEE',
			committeeId: committee.id,
			committeeAbbreviation: committee.abbreviation,
			committeeName: committee.name,
			...noRole,
			asTeam: team.committeeIds.includes(committee.id),
			chatId: chats.find((chat) => chat.committeeId === committee.id)?.id ?? null
		})),
		...roles.map((role) => ({
			kind: 'ROLE',
			...none,
			roleId: role.id,
			roleName: role.name,
			roleIcon: role.icon,
			asTeam: team.roleIds.includes(role.id),
			chatId: chats.find((chat) => chat.roleId === role.id)?.id ?? null
		}))
	];
}

/**
 * A list that changes with the functions handed out, the chats opened and the conference's
 * switches (the groups opening, the seats being released).
 */
function listenToFunctionsAndChats(
	subscriptions: Parameters<typeof chatPubsub.registerOnInstance>[0]['instance']
) {
	for (const action of ['created', 'removed'] as const) {
		teamFunctionPubsub.registerOnInstance({ instance: subscriptions, action });
		chatPubsub.registerOnInstance({ instance: subscriptions, action });
	}
	conferencePubsub.registerOnInstance({ instance: subscriptions, action: 'updated' });
}

const readableChatQuery = async ({ ctx, id }: { ctx: ApiContext; id: string }) =>
	(await ctx.abilities.chat.filter('read')).merge({ where: { id } }).query.single;

const ChatCounts = schemaBuilder.objectRef<ChatSummaryCounts>('ChatCounts');
ChatCounts.implement({
	description:
		"What waits in the caller's chats of a conference, counted over all of them however many there are.",
	// a new message, a chat read or a report settled is announced by the chat's id
	subscribe: (subscriptions, counts) => {
		for (const primaryKeyValue of counts.chatIds) {
			chatPubsub.registerOnInstance({
				instance: subscriptions,
				action: 'updated',
				primaryKeyValue
			});
		}
	},
	fields: (t) => ({
		unread: t.exposeInt('unread', {
			description: 'Unread messages in all chats the caller takes part in or answers.'
		}),
		unreadInTeam: t.exposeInt('unreadInTeam', {
			description: 'Those of them in the inboxes and groups the caller answers for the team.'
		}),
		reported: t.exposeInt('reported', {
			description: 'Chats between participants the caller only reads because they were reported.'
		}),
		latestUnreadChatIds: t.exposeIDList('latestUnreadChatIds', {
			description: 'The two chats holding something unread that were written in last.'
		})
	})
});

schemaBuilder.queryFields((t) => ({
	chatCounts: t.field({
		description:
			"How much waits in the caller's chats of a conference: unread messages, and chats reported to participant care. All zero for a visitor who is not logged in.",
		type: ChatCounts,
		args: { conferenceId: t.arg.id({ required: true }) },
		subscribe: listenToFunctionsAndChats,
		resolve: async (_root, args, ctx) => {
			// the header asks on the public conference pages too, where a visitor has no chats
			if (!ctx.oidc.user) return tallyChats([]);
			return summarizeChats({
				userId: ctx.oidc.user.sub,
				chats: await chatsReadBy({ ctx, conferenceId: args.conferenceId, written: true })
			});
		}
	}),

	chatContacts: t.field({
		description:
			"The conference's seated people, by role, once the roles are released (empty before). For a delegation member or single participant: everybody they can open a direct chat with, while the conference lets participants write each other (`messagingEnabled`; empty otherwise). For a team member answering an inbox: everybody an inbox can write to (`chatInboxes` says which), whatever the switch says. FORBIDDEN for anybody else.",
		type: [ChatContact],
		args: { conferenceId: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			const { participantId, exposeAccount } = await assertCanListContacts({
				ctx,
				conferenceId: args.conferenceId
			});
			const conference = await db.query.conference.findFirst({
				where: { id: args.conferenceId },
				columns: { messagingEnabled: true, assignmentReleased: true }
			});
			if (!conference?.assignmentReleased) return [];
			// the switch is about participants writing each other; the team's inboxes are always open
			if (participantId && !conference.messagingEnabled) return [];
			const contacts = await conferenceContacts(args.conferenceId);
			// a participant without a seat writes to nobody but the team
			if (participantId && !contacts.has(participantId)) return [];
			return [...contacts.values()]
				.filter((contact) => contact.participantId !== participantId)
				.map((contact) => ({ ...contact, exposeAccount }));
		}
	}),

	chatGroups: t.field({
		description:
			'The groups of committees and custom roles of the conference the caller is in: as a participant the one of their committee or custom role, once their seat is released and while the conference opened the groups (`groupChatsEnabled`); for the team the ones of the committees they chair or advise and the custom roles they look after, any time. Open one with `openGroupChat`.',
		type: [ChatGroupOption],
		args: { conferenceId: t.arg.id({ required: true }) },
		// functions being handed out or taken away, and groups being opened, change the list
		subscribe: listenToFunctionsAndChats,
		resolve: (_root, args, ctx) => {
			ctx.mustBeLoggedIn();
			return groupsOfCaller({ ctx, conferenceId: args.conferenceId });
		}
	}),

	chatInboxes: t.field({
		description:
			'The team inboxes a chat can be opened with. Without `participantId`: the ones the caller, taking part in the conference, may write to (participant care, the trusted persons together and each of them by name, from the registration on, and the chairs and consultants of their committee and whoever looks after their custom role once roles are released). With it: the inboxes the caller answers that reach this participant, for a team member writing to them.',
		type: [ChatInboxOption],
		args: {
			conferenceId: t.arg.id({ required: true }),
			participantId: t.arg.id()
		},
		// functions being handed out or taken away change the inboxes
		subscribe: listenToFunctionsAndChats,
		resolve: async (_root, args, ctx) => {
			ctx.mustBeLoggedIn();
			const facts = await callerFacts(ctx);
			const own = writingParticipantId({ ctx, facts, conferenceId: args.conferenceId });
			const participantId = args.participantId ?? own;
			if (!participantId) return [];
			const reaching = await inboxesReaching({
				conferenceId: args.conferenceId,
				participantId
			});
			const options = args.participantId
				? inboxesHeldBy({ ctx, facts, conferenceId: args.conferenceId, options: reaching })
				: reaching;
			const chats = await db.query.chat.findMany({
				where: { kind: 'TEAM', participantId, conferenceId: args.conferenceId },
				columns: { id: true, inbox: true, committeeId: true, roleId: true, trustedUserId: true }
			});
			return options.map((option) => ({
				...option,
				chatId: chats.find((chat) => sameInbox({ option, wanted: chat }))?.id ?? null
			}));
		}
	})
}));

/** Hides messages of a chat the caller may moderate (the permissions file said so), as the caller. */
function hideAs({
	ctx,
	chat,
	target,
	reason
}: {
	ctx: ApiContext;
	chat: ChatRow;
	target: HideTarget;
	reason: string;
}) {
	return hideChatMessages({
		chat,
		target,
		hiddenById: ctx.mustBeLoggedIn().sub,
		reason: reason.trim()
	});
}

schemaBuilder.mutationFields((t) => {
	// why participant care hides messages, the same for one message and for a person's
	const hideReason = () => t.arg.string({ required: true }).validate(hideReasonSchema);
	return {
		openDirectChat: t.drizzleField({
			description:
				'The direct chat of the caller with another seated participant of the conference, opened when they have none yet. For delegation members and single participants (FORBIDDEN otherwise) once the roles are released (CONFLICT before, and while the conference keeps participants from writing each other, `messagingEnabled`); NOT_FOUND for a participant without a seat.',
			type: ChatRef,
			args: {
				conferenceId: t.arg.id({ required: true }),
				participantId: t.arg.id({ required: true, description: 'From `chatContacts`.' })
			},
			resolve: async (select, _root, args, ctx) => {
				const fromParticipantId = await assertWritingParticipant({
					ctx,
					conferenceId: args.conferenceId
				});
				const chat = await openDirectChat({
					conferenceId: args.conferenceId,
					fromParticipantId,
					toParticipantId: args.participantId
				});
				await refreshCallerAbilities(ctx);
				return db.query.chat
					.findFirst(select(await readableChatQuery({ ctx, id: chat.id })))
					.then(assertFindFirstExists);
			}
		}),

		openDelegationChat: t.drizzleField({
			description:
				"The group chat of the caller's delegation in the conference, opened when it has none yet. For its members (FORBIDDEN otherwise), from the moment the delegation exists; CONFLICT for a delegation the released assignment gave no role and that has no group yet.",
			type: ChatRef,
			args: { conferenceId: t.arg.id({ required: true }) },
			resolve: async (select, _root, args, ctx) => {
				const delegationId = await assertDelegationMember({
					ctx,
					conferenceId: args.conferenceId
				});
				const chat = await openDelegationChat({
					conferenceId: args.conferenceId,
					delegationId
				});
				await refreshCallerAbilities(ctx);
				return db.query.chat
					.findFirst(select(await readableChatQuery({ ctx, id: chat.id })))
					.then(assertFindFirstExists);
			}
		}),

		openTeamChat: t.drizzleField({
			description:
				"The chat of a participant with a team inbox, opened when there is none yet. Without `participantId` the caller's own, as a delegation member or single participant; with it a team member opens the chat of that participant with an inbox they answer (FORBIDDEN otherwise). `trustedPersonId` (from `chatInboxes`) makes it the chat with that one trusted person. CONFLICT for an inbox that does not reach the participant (`chatInboxes`).",
			type: ChatRef,
			args: {
				conferenceId: t.arg.id({ required: true }),
				inbox: t.arg({ type: chatInboxEnum, required: true }),
				committeeId: t.arg.id({ description: "The committee of a chairs' or consultants' inbox." }),
				roleId: t.arg.id({ description: 'The custom role of a `ROLE_SUPPORT` inbox.' }),
				trustedPersonId: t.arg.id({
					description: 'One trusted person, instead of all of them together.'
				}),
				participantId: t.arg.id()
			},
			resolve: async (select, _root, args, ctx) => {
				const target = await teamChatTarget(args);
				const participantId = await assertCanOpenTeamChat({
					ctx,
					target,
					participantId: args.participantId
				});
				const chat = await openTeamChat({ ...target, participantId });
				await refreshCallerAbilities(ctx);
				return db.query.chat
					.findFirst(select(await readableChatQuery({ ctx, id: chat.id })))
					.then(assertFindFirstExists);
			}
		}),

		openGroupChat: t.drizzleField({
			description:
				'The group of a committee (`committeeId`) or custom role (`roleId`), opened when it has none yet. For whoever is in it (`chatGroups`; FORBIDDEN otherwise); INVALID_INPUT unless exactly one of the two is given.',
			type: ChatRef,
			args: {
				conferenceId: t.arg.id({ required: true }),
				committeeId: t.arg.id(),
				roleId: t.arg.id()
			},
			validate: groupArgsSchema,
			resolve: async (select, _root, args, ctx) => {
				const group = args.committeeId
					? { committeeId: args.committeeId }
					: { roleId: args.roleId ?? '' };
				await assertInGroup({ ctx, conferenceId: args.conferenceId, group });
				const chat = await openGroupChat({ conferenceId: args.conferenceId, group });
				await refreshCallerAbilities(ctx);
				return db.query.chat
					.findFirst(select(await readableChatQuery({ ctx, id: chat.id })))
					.then(assertFindFirstExists);
			}
		}),

		setChatMuted: t.field({
			description:
				'Mutes a group for the caller, or unmutes it: muted, it counts nothing unread and sends them no mail; they stay in it. For somebody in the group (FORBIDDEN otherwise, and for every other chat).',
			type: 'Boolean',
			args: {
				chatId: t.arg.id({ required: true }),
				muted: t.arg.boolean({ required: true })
			},
			resolve: async (_root, args, ctx) => {
				const { chat, userId } = await assertCanMuteChat({ ctx, id: args.chatId });
				await setChatMuted({ chat, userId, muted: args.muted });
				return true;
			}
		}),

		sendChatMessage: t.drizzleField({
			description:
				'Writes a message into a chat the caller takes part in: as a party, or from the inbox of a team chat they answer. NOT_FOUND for a chat they cannot read, FORBIDDEN for participant care reading a reported chat, TERMS_NOT_ACCEPTED for a participant who has not accepted the terms (`acceptMessagingTerms`), CONFLICT while they cannot write there (`chat.writeRefusal`). `paperId` attaches a paper of the participant of a team chat.',
			type: ChatMessageRef,
			args: {
				chatId: t.arg.id({ required: true }),
				body: t.arg.string({ required: true }).validate(messageBodySchema),
				paperId: t.arg.id()
			},
			resolve: async (select, _root, args, ctx) => {
				const { chat, side, userId, participantId } = await assertTakesPartInChat({
					ctx,
					id: args.chatId
				});
				if (side === 'PARTICIPANT') await assertAcceptedTerms(userId);
				const id = await sendMessage({
					chat,
					author: messageAuthor({ side, participantId, userId }),
					body: args.body.trim(),
					paperId: args.paperId ?? null,
					origin: ctx.requestUrl().origin
				});
				return db.query.chatMessage
					.findFirst(
						select(
							(await ctx.abilities.chatMessage.filter('read')).merge({ where: { id } }).query.single
						)
					)
					.then(assertFindFirstExists);
			}
		}),

		markChatRead: t.field({
			description:
				'Marks a chat as read up to now for the caller: their own chats and groups, the team in its groups too. A team inbox reads a chat only on purpose (`setChatTeamStatus`, an answer): there it answers false and changes nothing, as it does for participant care reading a reported chat.',
			type: 'Boolean',
			args: { chatId: t.arg.id({ required: true }) },
			resolve: async (_root, args, ctx) => {
				const { chat, side, userId } = await readableChat({ ctx, id: args.chatId });
				if (side === 'REVIEW') return false;
				return markChatRead({ chat, side, userId });
			}
		}),

		markChatUnread: t.field({
			description:
				"Marks a chat unread again for the caller, from `messageId` on or from the latest message they did not write. For a team inbox that is the inbox's, for everybody holding it, and clears its status. False when there is nothing to mark. NOT_FOUND for a chat they cannot read or a message not of the chat, FORBIDDEN for participant care reading a reported chat.",
			type: 'Boolean',
			args: { chatId: t.arg.id({ required: true }), messageId: t.arg.id() },
			resolve: async (_root, args, ctx) => {
				const { chat, side, userId, participantId } = await assertTakesPartInChat({
					ctx,
					id: args.chatId
				});
				return markChatUnread({
					chat,
					side,
					userId,
					participantId,
					messageId: args.messageId ?? null
				});
			}
		}),

		markGroupChatsRead: t.int({
			description:
				"Marks every group the caller is in (their delegation's, a committee's or custom role's, the team's groups too) as read up to now, in one conference. Answers how many.",
			args: { conferenceId: t.arg.id({ required: true }) },
			resolve: async (_root, args, ctx) => {
				const userId = ctx.mustBeLoggedIn().sub;
				const chatIds = await groupChatsReadBy({ ctx, conferenceId: args.conferenceId });
				return markChatsRead({ chatIds, userId });
			}
		}),

		setChatTeamStatus: t.field({
			description:
				'Says where a team chat stands for its inbox, for everybody holding it: `SEEN` (an answer is still to come), `IN_PROGRESS` (being worked on), `DONE` (finished, no answer needed). Reads the chat up to now. The participant learns of `SEEN` and `IN_PROGRESS`, never who. For whoever answers the inbox (FORBIDDEN otherwise, NOT_FOUND for a chat they cannot read, INVALID_INPUT for a chat that is not a team chat).',
			type: 'Boolean',
			args: {
				chatId: t.arg.id({ required: true }),
				status: t.arg({ type: handSetTeamStatusEnum, required: true })
			},
			resolve: async (_root, args, ctx) => {
				const { chat, userId } = await assertAnswersInboxOfChat({ ctx, id: args.chatId });
				await setChatTeamStatus({ chat, status: args.status, userId });
				return true;
			}
		}),

		setChatArchived: t.field({
			description:
				'Puts a team chat away into the archive of its inbox, or takes it out again, for everybody holding the inbox. Archiving reads the chat and finishes it (`teamStatus` `DONE`, unless answered); the next message brings it back. For whoever answers the inbox (FORBIDDEN otherwise, NOT_FOUND for a chat they cannot read).',
			type: 'Boolean',
			args: {
				chatId: t.arg.id({ required: true }),
				archived: t.arg.boolean({ required: true })
			},
			resolve: async (_root, args, ctx) => {
				const { chat, userId } = await assertAnswersInboxOfChat({ ctx, id: args.chatId });
				await setChatArchived({ chat, archived: args.archived, userId });
				return true;
			}
		}),

		setChatBlocked: t.field({
			description:
				'Blocks (or unblocks) the other party of a direct chat: neither can write the other while it lasts. For a party of the chat (FORBIDDEN otherwise).',
			type: 'Boolean',
			args: {
				chatId: t.arg.id({ required: true }),
				blocked: t.arg.boolean({ required: true })
			},
			resolve: async (_root, args, ctx) => {
				const { chat, participantId } = await assertPartyOfChat({ ctx, id: args.chatId });
				await setChatBlocked({ chat, blockerParticipantId: participantId, blocked: args.blocked });
				return true;
			}
		}),

		setMessagingSuspended: t.field({
			description:
				'Takes a person out of the chats between participants of their conference, or lets them back in; they keep reaching the team. Participant care only (FORBIDDEN otherwise).',
			type: 'Boolean',
			args: {
				participantId: t.arg.id({ required: true }),
				suspended: t.arg.boolean({ required: true })
			},
			resolve: async (_root, args, ctx) => {
				await assertCanSuspend({ ctx, participantId: args.participantId });
				await setMessagingSuspended({
					participantId: args.participantId,
					suspended: args.suspended
				});
				return true;
			}
		}),

		hideChatMessage: t.field({
			description:
				'Hides a message of a reported chat for everybody of it, with a reason for the team. Final: the parties read a placeholder from then on, participant care and system admins keep the text with the report. Participant care of the conference while a report of the chat is open (NOT_FOUND otherwise, FORBIDDEN for a team chat, CONFLICT for a message hidden already).',
			type: 'Boolean',
			args: {
				id: t.arg.id({ required: true }),
				reason: hideReason()
			},
			resolve: async (_root, args, ctx) => {
				const chat = await assertCanModerateMessage({ ctx, messageId: args.id });
				await hideAs({ ctx, chat, target: { messageId: args.id }, reason: args.reason });
				return true;
			}
		}),

		hideChatMessagesOf: t.field({
			description:
				'Hides everything a person wrote into a reported chat so far, for everybody of it, with a reason for the team, and answers how many messages it hid. What they write later stays visible (`setMessagingSuspended` keeps them from writing). Final, like `hideChatMessage`, and for the same people.',
			type: 'Int',
			args: {
				chatId: t.arg.id({ required: true }),
				participantId: t.arg.id({ required: true }),
				reason: hideReason()
			},
			resolve: async (_root, args, ctx) => {
				const chat = await assertCanModerateChat({ ctx, chatId: args.chatId });
				return hideAs({
					ctx,
					chat,
					target: { authorParticipantId: args.participantId },
					reason: args.reason
				});
			}
		}),

		setGroupMessageNotificationEmails: t.field({
			description:
				'Whether the mail about unread messages also tells the caller about the groups of their committee or custom role.',
			type: 'Boolean',
			args: { enabled: t.arg.boolean({ required: true }) },
			resolve: async (_root, args, ctx) => {
				await setGroupMessageNotificationEmails({
					userId: ctx.mustBeLoggedIn().sub,
					enabled: args.enabled
				});
				return true;
			}
		}),

		setMessageNotificationEmails: t.field({
			description:
				'Whether a mail tells the caller about chat messages they left unread for a while.',
			type: 'Boolean',
			args: { enabled: t.arg.boolean({ required: true }) },
			resolve: async (_root, args, ctx) => {
				await setMessageNotificationEmails({
					userId: ctx.mustBeLoggedIn().sub,
					enabled: args.enabled
				});
				return true;
			}
		})
	};
});
