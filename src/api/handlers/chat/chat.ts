import { validated } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	liveQueryField,
	implementObject,
	implementQuery,
	implementCount,
	enumType,
	objectType,
	databaseEnum,
	type ApiContext
} from '#api/rumble';
import { db } from '#api/db/db';
import type * as schema from '#api/db/schema/index';
import { callerFacts } from '#api/services/authHelper/callerFacts';
import { isSystemAdmin } from '#api/services/authHelper/rules';
import { callerUserId } from '#api/services/authHelper/utils';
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
	type ChatSummaryCounts,
	tallyChats,
	unreadCount,
	personOfParticipant,
	earlierReportCount,
	messageAuthor,
	teamChatTarget,
	userNameOf,
	type ChatRow,
	type InboxOption
} from './chatService';

registerChatAbilities();

const chatInboxEnum = databaseEnum('chatInbox');
const chatTeamStatusEnum = databaseEnum('chatTeamStatus');
const handSetTeamStatusEnum = enumType('ChatHandSetTeamStatus', {
	description:
		'What whoever answers an inbox says of a team chat: seen (an answer is still to come), being worked on, or finished without an answer.',
	values: HAND_SET_TEAM_STATUSES
});

/** The committee of a contact or an inbox, as fields of the answer. */
const committeeAnswer = (committee: InboxOption['committee'] | null) => ({
	committeeId: committee?.id ?? null,
	committeeAbbreviation: committee?.abbreviation ?? null,
	committeeName: committee?.name ?? null
});

/** A contact as a reader gets it: the role, and for participant care the account behind it. */
function contactAnswer({ contact, exposeAccount }: { contact: Contact; exposeAccount: boolean }) {
	const { participantId, role, committee, ordinal, userId, suspended } = contact;
	return {
		participantId,
		roleId: role.id,
		roleKind: role.kind,
		nationAlpha3Code: role.nationAlpha3Code,
		nationAlpha2Code: role.nation?.alpha2Code ?? null,
		roleName: role.name,
		roleAbbreviation: role.abbreviation,
		roleIcon: role.icon,
		...committeeAnswer(committee),
		ordinal,
		userId: exposeAccount ? userId : null,
		suspended: exposeAccount ? suspended : null
	};
}

/** The role of an inbox, as fields of the answer. */
const roleAnswer = (role: InboxOption['role'] | null) => ({
	roleId: role?.id ?? null,
	roleName: role?.name ?? null,
	roleIcon: role?.icon ?? null
});

/** A team inbox as `chatInboxes` answers it. */
function inboxAnswer({ option, chatId }: { option: InboxOption; chatId: string | null }) {
	const { inbox, committee, role, person } = option;
	return {
		inbox,
		...committeeAnswer(committee),
		...roleAnswer(role),
		trustedPersonId: person?.id ?? null,
		personName: person?.name ?? null,
		chatId
	};
}

const ChatContact = objectType('ChatContact', {
	description:
		'A seated person as the chats show them: by role and committee, never by name. `ordinal` tells apart several people sharing both.',
	fields: {
		participantId: 'ID',
		roleId: 'ID',
		roleKind: {
			type: 'String',
			description: 'NATION, NON_STATE_ACTOR or CUSTOM.'
		},
		nationAlpha3Code: {
			type: 'String',
			nullable: true
		},
		nationAlpha2Code: {
			type: 'String',
			nullable: true
		},
		roleName: {
			type: 'String',
			nullable: true
		},
		roleAbbreviation: {
			type: 'String',
			nullable: true
		},
		roleIcon: {
			type: 'String',
			nullable: true
		},
		committeeId: {
			type: 'ID',
			nullable: true
		},
		committeeAbbreviation: {
			type: 'String',
			nullable: true
		},
		committeeName: {
			type: 'String',
			nullable: true
		},
		ordinal: { type: 'Int', nullable: true },
		userId: {
			type: 'ID',
			nullable: true,
			description: "The person's account: for participant care only, null for everybody else."
		},
		suspended: {
			type: 'Boolean',
			nullable: true,
			description:
				'Whether participant care took the person out of the chats between participants: for participant care only.'
		}
	}
});

const ChatInboxOption = objectType('ChatInboxOption', {
	description: 'A team inbox a chat can be opened with.',
	fields: {
		inbox: chatInboxEnum,
		committeeId: {
			type: 'ID',
			nullable: true
		},
		committeeAbbreviation: {
			type: 'String',
			nullable: true
		},
		committeeName: {
			type: 'String',
			nullable: true
		},
		roleId: {
			type: 'ID',
			nullable: true,
			description: 'The custom role of a `ROLE_SUPPORT` inbox.'
		},
		roleName: {
			type: 'String',
			nullable: true
		},
		roleIcon: {
			type: 'String',
			nullable: true
		},
		trustedPersonId: {
			type: 'ID',
			nullable: true,
			description:
				'The one trusted person this inbox is, to pass to `openTeamChat`; null for the trusted persons together and for every other inbox.'
		},
		personName: {
			type: 'String',
			nullable: true,
			description: 'The full name of that trusted person.'
		},
		chatId: {
			type: 'ID',
			nullable: true,
			description: 'The chat with this inbox, once one was opened.'
		}
	}
});

const ChatPerson = objectType('ChatPerson', {
	description: 'A participant of a chat by name, as participant care sees them.',
	fields: {
		participantId: 'ID',
		userId: 'ID',
		name: 'String',
		earlierReports: {
			type: 'Int',
			description:
				'How many settled reports there are about chats this person takes part in, not counting their own.'
		}
	}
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
		.map((contact) => contactAnswer({ contact, exposeAccount }));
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

const ChatRef = implementObject({
	table: 'chat',
	fields: (t) => ({
		side: t.field({
			type: 'String',
			description:
				'How the caller relates to the chat: `PARTICIPANT` (a party), `TEAM` (answers its inbox) or `REVIEW` (participant care reading a reported chat, who cannot write).',
			resolve: ({ parent: chat, context: ctx }) => sideOf({ ctx, chat })
		}),
		contacts: t.field({
			type: [ChatContact],
			description:
				'The seated people of the chat other than the caller: the other party of a direct chat, the participant of a team chat for the inbox, both parties, everybody seated in the group of a committee or custom role, or every member of a delegation group, for participant care. Empty for a member of a delegation group and for someone who holds no seat (any more).',
			resolve: ({ parent: chat, context: ctx }) => contactsOfChat({ ctx, chat })
		}),
		people: t.field({
			type: [ChatPerson],
			description:
				'Who the participants of the chat are, by name and account: for participant care only (of a team chat, and of a chat it reviews); empty for everybody else, who know the people by role, and always in a chat with the trusted persons.',
			resolve: async ({ parent: chat, context: ctx }) => {
				const facts = await callerFacts(ctx);
				if (!knowsPeopleOf({ ctx, facts, chat })) return [];
				return peopleOfChat(chat);
			}
		}),
		// the account of a trusted person is theirs alone; everybody else gets the name
		trustedUserId: t.field({
			type: 'ID',
			nullable: true,
			description:
				'A chat with one trusted person: their account, for themselves only (null for everybody else, and for every other chat).',
			resolve: ({ parent: chat, context: ctx }) =>
				chat.trustedUserId !== null && chat.trustedUserId === callerUserId(ctx)
					? chat.trustedUserId
					: null
		}),
		trustedPersonName: t.field({
			type: 'String',
			nullable: true,
			description:
				'The full name of the one trusted person the chat is with; null for a chat with all of them and for every other chat.',
			resolve: async ({ parent: chat }) =>
				chat.trustedUserId ? ((await userNameOf(chat.trustedUserId)) ?? null) : null
		}),
		// what an inbox files is the inbox's own business: the participant is not told
		teamArchivedAt: t.field({
			type: 'DateTime',
			nullable: true,
			description:
				'A team chat: when its inbox put it away into the archive, for whoever answers the inbox (null for everybody else). The next message empties it.',
			resolve: async ({ parent: chat, context: ctx }) =>
				(await sideOf({ ctx, chat })) === 'TEAM' ? chat.teamArchivedAt : null
		}),
		archived: t.field({
			type: 'Boolean',
			description:
				'Whether the chat is in the archive of its inbox, for whoever answers the inbox (false for everybody else): put away until the next message.',
			resolve: async ({ parent: chat, context: ctx }) =>
				chat.teamArchivedAt !== null && (await sideOf({ ctx, chat })) === 'TEAM'
		}),
		// where a chat stands for its inbox, and who said it, is the inbox's: the participant learns
		// only `teamAcknowledgement`
		teamStatus: t.field({
			type: chatTeamStatusEnum,
			nullable: true,
			description:
				'A team chat: where it stands for its inbox (`SEEN`, `IN_PROGRESS`, `DONE`, `ANSWERED`), for whoever answers the inbox (null for everybody else, and until somebody set one). Opening a chat sets nothing.',
			resolve: async ({ parent: chat, context: ctx }) =>
				(await sideOf({ ctx, chat })) === 'TEAM' ? chat.teamStatus : null
		}),
		teamStatusAt: t.field({
			type: 'DateTime',
			nullable: true,
			description: 'When `teamStatus` was set, for whoever answers the inbox.',
			resolve: async ({ parent: chat, context: ctx }) =>
				(await sideOf({ ctx, chat })) === 'TEAM' ? chat.teamStatusAt : null
		}),
		teamStatusById: t.field({
			type: 'ID',
			nullable: true,
			description: 'Who of the inbox set `teamStatus`, for whoever answers the inbox.',
			resolve: async ({ parent: chat, context: ctx }) =>
				(await sideOf({ ctx, chat })) === 'TEAM' ? chat.teamStatusById : null
		}),
		teamStatusByName: t.field({
			type: 'String',
			nullable: true,
			description:
				'The name of who of the inbox set `teamStatus`, for whoever answers the inbox; null once the account is gone.',
			resolve: async ({ parent: chat, context: ctx }) =>
				chat.teamStatusById && (await sideOf({ ctx, chat })) === 'TEAM'
					? ((await userNameOf(chat.teamStatusById)) ?? null)
					: null
		}),
		teamAcknowledgement: t.field({
			type: chatTeamStatusEnum,
			nullable: true,
			description:
				'A team chat, for its participant: `SEEN` once the inbox saw their latest message, `IN_PROGRESS` once it is working on it; null otherwise and for everybody else. Never who.',
			resolve: async ({ parent: chat, context: ctx }) =>
				chat.kind === 'TEAM' && (await sideOf({ ctx, chat })) === 'PARTICIPANT'
					? teamAcknowledgement(chat)
					: null
		}),
		unreadCount: t.field({
			type: 'Int',
			description:
				'How many messages the caller (or, for a team chat, their inbox) has not read. Nothing for a group the caller muted.',
			resolve: async ({ parent: chat, context: ctx }) =>
				unreadCount({
					userId: ctx.mustBeLoggedIn().sub,
					side: await sideOf({ ctx, chat }),
					chat
				})
		}),
		muted: t.field({
			type: 'Boolean',
			description:
				'A group the caller muted for themselves: it counts nothing unread and sends them no mail.',
			resolve: async ({ parent: chat, context: ctx }) =>
				isGroupChat(chat.kind) && isChatMuted({ userId: ctx.mustBeLoggedIn().sub, chatId: chat.id })
		}),
		lastMessagePreview: t.field({
			type: 'String',
			nullable: true,
			description:
				'The beginning of the latest message; a placeholder for one participant care hid.',
			resolve: async ({ parent: chat }) => {
				const last = await lastMessageOf(chat.id);
				if (!last) return null;
				return last.hiddenAt ? m.chatMessageHiddenPreview() : messagePreview(last.body);
			}
		}),
		blockedByMe: t.field({
			type: 'Boolean',
			description: 'A direct chat whose other party the caller blocked.',
			resolve: async ({ parent: chat, context: ctx }) => {
				const { side, participantId } = await readableChat({ ctx, id: chat.id });
				return side === 'PARTICIPANT' && participantId
					? hasBlocked({ chat, blockerParticipantId: participantId })
					: false;
			}
		}),
		writeRefusal: t.field({
			type: 'String',
			nullable: true,
			description:
				'Why the caller cannot write into the chat right now (`DISABLED`, `GROUPS_DISABLED`, `NOT_RELEASED`, `NOT_SEATED`, `SUSPENDED`, `BLOCKED`, `REVIEW`); null when they can.',
			resolve: async ({ parent: chat, context: ctx }) => {
				const { side, participantId } = await readableChat({ ctx, id: chat.id });
				return chatWriteRefusal({ chat, side, writerParticipantId: participantId });
			}
		})
	})
});
implementQuery({ table: 'chat' });
implementCount({ table: 'chat' });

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

const ChatMessageRef = implementObject({
	table: 'chatMessage',
	fields: (t) => ({
		mine: t.field({
			type: 'Boolean',
			description: 'Written by the caller.',
			resolve: async ({ parent: message, context: ctx }) => {
				const userId = ctx.mustBeLoggedIn().sub;
				if (message.fromTeam) return message.teamAuthorUserId === userId;
				const facts = await callerFacts(ctx);
				return facts.participants.some(
					(participant) => participant.id === message.authorParticipantId
				);
			}
		}),
		// who of the team wrote is told by name (`authorName`), not by account
		teamAuthorUserId: t.field({
			type: 'ID',
			nullable: true,
			description: 'The team member who wrote from the inbox: for the team only.',
			resolve: async ({ parent: message, context: ctx }) => {
				const facts = await callerFacts(ctx);
				return message.fromTeam && (facts.team.length > 0 || isSystemAdmin(ctx))
					? message.teamAuthorUserId
					: null;
			}
		}),
		authorName: t.field({
			type: 'String',
			nullable: true,
			description:
				"The author's full name where the reader may know it: of a team member writing from an inbox, of a member of the reader's own delegation group, and of anybody for participant care. Null otherwise: participants know each other by role.",
			resolve: ({ parent: message, context: ctx }) => authorNameOf({ ctx, message })
		}),
		// masked for the parties once participant care hid the message (`chatPermissions.ts`)
		body: t.field({
			type: 'String',
			nullable: true,
			description:
				'The text. Null for the parties of the chat once participant care hid the message (`hiddenAt`): they see that it was hidden, not what it said. Participant care and system admins keep reading it.',
			resolve: ({ parent: message }) => message.body ?? null
		}),
		hiddenByName: t.field({
			type: 'String',
			nullable: true,
			description:
				'Who of participant care hid the message, for participant care and system admins; null for everybody else and for a message not hidden.',
			resolve: async ({ parent: message }) => teamAuthorName(message.hiddenById ?? null)
		})
	})
});
implementQuery({ table: 'chatMessage' });

const ChatGroupOption = objectType('ChatGroupOption', {
	description:
		'The group of a committee or custom role the caller is in, as a participant seated there or for the team.',
	fields: {
		kind: { type: 'String', description: '`COMMITTEE` or `ROLE`.' },
		committeeId: { type: 'ID', nullable: true },
		committeeAbbreviation: { type: 'String', nullable: true },
		committeeName: { type: 'String', nullable: true },
		roleId: { type: 'ID', nullable: true },
		roleName: { type: 'String', nullable: true },
		roleIcon: { type: 'String', nullable: true },
		asTeam: { type: 'Boolean', description: 'Whether the caller is in it for the team.' },
		chatId: { type: 'ID', nullable: true, description: 'The group chat, once it was opened.' }
	}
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
 * What a list of groups and inboxes changes with: the functions handed out, the chats opened and
 * the conference's switches (the groups opening, the seats being released).
 */
const FUNCTIONS_AND_CHATS = [
	'teamFunction',
	{ table: 'chat', on: ['created', 'removed'] },
	'conference'
] as const;

const ChatCounts = objectType('ChatCounts', {
	description:
		"What waits in the caller's chats of a conference, counted over all of them however many there are.",
	fields: {
		unread: {
			type: 'Int',
			description: 'Unread messages in all chats the caller takes part in or answers.'
		},
		unreadInTeam: {
			type: 'Int',
			description: 'Those of them in the inboxes and groups the caller answers for the team.'
		},
		reported: {
			type: 'Int',
			description: 'Chats between participants the caller only reads because they were reported.'
		},
		latestUnreadChatIds: {
			type: ['ID'],
			description: 'The two chats holding something unread that were written in last.'
		}
	}
});

// a new message, a chat read or a report settled is announced as a change of the chat
liveQueryField([
	...FUNCTIONS_AND_CHATS,
	{ table: 'chat', on: ['updated'], among: ({ chatIds }: ChatSummaryCounts) => chatIds }
])('chatCounts', {
	description:
		"How much waits in the caller's chats of a conference: unread messages, and chats reported to participant care. All zero for a visitor who is not logged in.",
	type: ChatCounts,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		// the header asks on the public conference pages too, where a visitor has no chats
		if (!ctx.oidc.user) return tallyChats([]);
		return summarizeChats({
			userId: ctx.oidc.user.sub,
			chats: await chatsReadBy({ ctx, conferenceId: args.conferenceId, written: true })
		});
	}
});

queryField('chatContacts', {
	description:
		"The conference's seated people, by role, once the roles are released (empty before). For a delegation member or single participant: everybody they can open a direct chat with, while the conference lets participants write each other (`messagingEnabled`; empty otherwise). For a team member answering an inbox: everybody an inbox can write to (`chatInboxes` says which), whatever the switch says. FORBIDDEN for anybody else.",
	type: [ChatContact],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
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
			.map((contact) => contactAnswer({ contact, exposeAccount }));
	}
});

liveQueryField(FUNCTIONS_AND_CHATS)('chatGroups', {
	description:
		'The groups of committees and custom roles of the conference the caller is in: as a participant the one of their committee or custom role, once their seat is released and while the conference opened the groups (`groupChatsEnabled`); for the team the ones of the committees they chair or advise and the custom roles they look after, any time. Open one with `openGroupChat`.',
	type: [ChatGroupOption],
	args: { conferenceId: 'ID' },
	resolve: ({ args, context: ctx }) => {
		ctx.mustBeLoggedIn();
		return groupsOfCaller({ ctx, conferenceId: args.conferenceId });
	}
});

liveQueryField(FUNCTIONS_AND_CHATS)('chatInboxes', {
	description:
		'The team inboxes a chat can be opened with. Without `participantId`: the ones the caller, taking part in the conference, may write to (participant care, the trusted persons together and each of them by name, from the registration on, and the chairs and consultants of their committee and whoever looks after their custom role once roles are released). With it: the inboxes the caller answers that reach this participant, for a team member writing to them.',
	type: [ChatInboxOption],
	args: { conferenceId: 'ID', participantId: { type: 'ID', nullable: true } },
	resolve: async ({ args, context: ctx }) => {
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
		return options.map((option) =>
			inboxAnswer({
				option,
				chatId: chats.find((chat) => sameInbox({ option, wanted: chat }))?.id ?? null
			})
		);
	}
});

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

mutationField('openDirectChat', {
	description:
		'The direct chat of the caller with another seated participant of the conference, opened when they have none yet. For delegation members and single participants (FORBIDDEN otherwise) once the roles are released (CONFLICT before, and while the conference keeps participants from writing each other, `messagingEnabled`); NOT_FOUND for a participant without a seat.',
	type: ChatRef,
	args: { conferenceId: 'ID', participantId: { type: 'ID', description: 'From `chatContacts`.' } },
	resolve: async ({ args, context: ctx }) => {
		const fromParticipantId = await assertWritingParticipant({
			ctx,
			conferenceId: args.conferenceId
		});
		const chat = await openDirectChat({
			conferenceId: args.conferenceId,
			fromParticipantId,
			toParticipantId: args.participantId
		});
		return chat.id;
	}
});

mutationField('openDelegationChat', {
	description:
		"The group chat of the caller's delegation in the conference, opened when it has none yet. For its members (FORBIDDEN otherwise), from the moment the delegation exists; CONFLICT for a delegation the released assignment gave no role and that has no group yet.",
	type: ChatRef,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const delegationId = await assertDelegationMember({
			ctx,
			conferenceId: args.conferenceId
		});
		const chat = await openDelegationChat({
			conferenceId: args.conferenceId,
			delegationId
		});
		return chat.id;
	}
});

mutationField('openTeamChat', {
	description:
		"The chat of a participant with a team inbox, opened when there is none yet. Without `participantId` the caller's own, as a delegation member or single participant; with it a team member opens the chat of that participant with an inbox they answer (FORBIDDEN otherwise). `trustedPersonId` (from `chatInboxes`) makes it the chat with that one trusted person. CONFLICT for an inbox that does not reach the participant (`chatInboxes`).",
	type: ChatRef,
	args: {
		conferenceId: 'ID',
		inbox: chatInboxEnum,
		committeeId: {
			type: 'ID',
			nullable: true,
			description: "The committee of a chairs' or consultants' inbox."
		},
		roleId: {
			type: 'ID',
			nullable: true,
			description: 'The custom role of a `ROLE_SUPPORT` inbox.'
		},
		trustedPersonId: {
			type: 'ID',
			nullable: true,
			description: 'One trusted person, instead of all of them together.'
		},
		participantId: { type: 'ID', nullable: true }
	},
	resolve: async ({ args, context: ctx }) => {
		const target = await teamChatTarget(args);
		const participantId = await assertCanOpenTeamChat({
			ctx,
			target,
			participantId: args.participantId
		});
		const chat = await openTeamChat({ ...target, participantId });
		return chat.id;
	}
});

mutationField('openGroupChat', {
	description:
		'The group of a committee (`committeeId`) or custom role (`roleId`), opened when it has none yet. For whoever is in it (`chatGroups`; FORBIDDEN otherwise); INVALID_INPUT unless exactly one of the two is given.',
	type: ChatRef,
	args: {
		conferenceId: 'ID',
		committeeId: { type: 'ID', nullable: true },
		roleId: { type: 'ID', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: groupArgsSchema });
		const group = args.committeeId
			? { committeeId: args.committeeId }
			: { roleId: args.roleId ?? '' };
		await assertInGroup({ ctx, conferenceId: args.conferenceId, group });
		const chat = await openGroupChat({ conferenceId: args.conferenceId, group });
		return chat.id;
	}
});

mutationField('setChatMuted', {
	description:
		'Mutes a group for the caller, or unmutes it: muted, it counts nothing unread and sends them no mail; they stay in it. For somebody in the group (FORBIDDEN otherwise, and for every other chat).',
	type: 'Boolean',
	args: { chatId: 'ID', muted: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		const { chat, userId } = await assertCanMuteChat({ ctx, id: args.chatId });
		await setChatMuted({ chat, userId, muted: args.muted });
		return true;
	}
});

mutationField('sendChatMessage', {
	description:
		'Writes a message into a chat the caller takes part in: as a party, or from the inbox of a team chat they answer. NOT_FOUND for a chat they cannot read, FORBIDDEN for participant care reading a reported chat, TERMS_NOT_ACCEPTED for a participant who has not accepted the terms (`acceptMessagingTerms`), CONFLICT while they cannot write there (`chat.writeRefusal`). `paperId` attaches a paper of the participant of a team chat.',
	type: ChatMessageRef,
	args: { chatId: 'ID', body: 'String', paperId: { type: 'ID', nullable: true } },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { body: messageBodySchema } });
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
		return id;
	}
});

mutationField('markChatRead', {
	description:
		'Marks a chat as read up to now for the caller: their own chats and groups, the team in its groups too. A team inbox reads a chat only on purpose (`setChatTeamStatus`, an answer): there it answers false and changes nothing, as it does for participant care reading a reported chat.',
	type: 'Boolean',
	args: { chatId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const { chat, side, userId } = await readableChat({ ctx, id: args.chatId });
		if (side === 'REVIEW') return false;
		return markChatRead({ chat, side, userId });
	}
});

mutationField('markChatUnread', {
	description:
		"Marks a chat unread again for the caller, from `messageId` on or from the latest message they did not write. For a team inbox that is the inbox's, for everybody holding it, and clears its status. False when there is nothing to mark. NOT_FOUND for a chat they cannot read or a message not of the chat, FORBIDDEN for participant care reading a reported chat.",
	type: 'Boolean',
	args: { chatId: 'ID', messageId: { type: 'ID', nullable: true } },
	resolve: async ({ args, context: ctx }) => {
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
});

mutationField('markGroupChatsRead', {
	type: 'Int',
	description:
		"Marks every group the caller is in (their delegation's, a committee's or custom role's, the team's groups too) as read up to now, in one conference. Answers how many.",
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const userId = ctx.mustBeLoggedIn().sub;
		const chatIds = await groupChatsReadBy({ ctx, conferenceId: args.conferenceId });
		return markChatsRead({ chatIds, userId });
	}
});

mutationField('setChatTeamStatus', {
	description:
		'Says where a team chat stands for its inbox, for everybody holding it: `SEEN` (an answer is still to come), `IN_PROGRESS` (being worked on), `DONE` (finished, no answer needed). Reads the chat up to now. The participant learns of `SEEN` and `IN_PROGRESS`, never who. For whoever answers the inbox (FORBIDDEN otherwise, NOT_FOUND for a chat they cannot read, INVALID_INPUT for a chat that is not a team chat).',
	type: 'Boolean',
	args: { chatId: 'ID', status: handSetTeamStatusEnum },
	resolve: async ({ args, context: ctx }) => {
		const { chat, userId } = await assertAnswersInboxOfChat({ ctx, id: args.chatId });
		await setChatTeamStatus({ chat, status: args.status, userId });
		return true;
	}
});

mutationField('setChatArchived', {
	description:
		'Puts a team chat away into the archive of its inbox, or takes it out again, for everybody holding the inbox. Archiving reads the chat and finishes it (`teamStatus` `DONE`, unless answered); the next message brings it back. For whoever answers the inbox (FORBIDDEN otherwise, NOT_FOUND for a chat they cannot read).',
	type: 'Boolean',
	args: { chatId: 'ID', archived: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		const { chat, userId } = await assertAnswersInboxOfChat({ ctx, id: args.chatId });
		await setChatArchived({ chat, archived: args.archived, userId });
		return true;
	}
});

mutationField('setChatBlocked', {
	description:
		'Blocks (or unblocks) the other party of a direct chat: neither can write the other while it lasts. For a party of the chat (FORBIDDEN otherwise).',
	type: 'Boolean',
	args: { chatId: 'ID', blocked: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		const { chat, participantId } = await assertPartyOfChat({ ctx, id: args.chatId });
		await setChatBlocked({ chat, blockerParticipantId: participantId, blocked: args.blocked });
		return true;
	}
});

mutationField('setMessagingSuspended', {
	description:
		'Takes a person out of the chats between participants of their conference, or lets them back in; they keep reaching the team. Participant care only (FORBIDDEN otherwise).',
	type: 'Boolean',
	args: { participantId: 'ID', suspended: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanSuspend({ ctx, participantId: args.participantId });
		await setMessagingSuspended({
			participantId: args.participantId,
			suspended: args.suspended
		});
		return true;
	}
});

mutationField('hideChatMessage', {
	description:
		'Hides a message of a reported chat for everybody of it, with a reason for the team. Final: the parties read a placeholder from then on, participant care and system admins keep the text with the report. Participant care of the conference while a report of the chat is open (NOT_FOUND otherwise, FORBIDDEN for a team chat, CONFLICT for a message hidden already).',
	type: 'Boolean',
	args: { id: 'ID', reason: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { reason: hideReasonSchema } });
		const chat = await assertCanModerateMessage({ ctx, messageId: args.id });
		await hideAs({ ctx, chat, target: { messageId: args.id }, reason: args.reason });
		return true;
	}
});

mutationField('hideChatMessagesOf', {
	description:
		'Hides everything a person wrote into a reported chat so far, for everybody of it, with a reason for the team, and answers how many messages it hid. What they write later stays visible (`setMessagingSuspended` keeps them from writing). Final, like `hideChatMessage`, and for the same people.',
	type: 'Int',
	args: { chatId: 'ID', participantId: 'ID', reason: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { reason: hideReasonSchema } });
		const chat = await assertCanModerateChat({ ctx, chatId: args.chatId });
		return hideAs({
			ctx,
			chat,
			target: { authorParticipantId: args.participantId },
			reason: args.reason
		});
	}
});

mutationField('setGroupMessageNotificationEmails', {
	description:
		'Whether the mail about unread messages also tells the caller about the groups of their committee or custom role.',
	type: 'Boolean',
	args: { enabled: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		await setGroupMessageNotificationEmails({
			userId: ctx.mustBeLoggedIn().sub,
			enabled: args.enabled
		});
		return true;
	}
});

mutationField('setMessageNotificationEmails', {
	description: 'Whether a mail tells the caller about chat messages they left unread for a while.',
	type: 'Boolean',
	args: { enabled: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		await setMessageNotificationEmails({
			userId: ctx.mustBeLoggedIn().sub,
			enabled: args.enabled
		});
		return true;
	}
});
