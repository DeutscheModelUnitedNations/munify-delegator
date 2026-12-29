import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery, objectType } from '#api/rumble';
import { assertAllowed } from '#api/services/authHelper/utils';
import { m } from '#lib/paraglide/messages';
import { assertCanSettleReportsOf, assertPartyOfChat } from '#api/handlers/chat/chatPermissions';
import {
	participantIdOfUser,
	personOfParticipant,
	reportChat,
	reportReasonSchema,
	resolveChatReport,
	resolveChatReports,
	userNameOf
} from '#api/handlers/chat/chatService';

import { reportNoteSchema } from '#api/handlers/chat/reportNote';
import { hiddenMessagesOfReport, type HiddenMessage } from '#api/handlers/chat/chatModeration';

// The abilities of reports are registered with the chats' (`chatPermissions.ts`).

/** A hidden message with the names of who wrote and who hid it. */
async function hiddenMessageAnswer(message: HiddenMessage) {
	const [author, hiddenByName] = await Promise.all([
		message.authorParticipantId ? personOfParticipant(message.authorParticipantId) : undefined,
		message.hiddenById ? userNameOf(message.hiddenById) : undefined
	]);
	return { ...message, authorName: author?.name ?? null, hiddenByName: hiddenByName ?? null };
}

const HiddenChatMessage = objectType('HiddenChatMessage', {
	description:
		'A message participant care hid while the report was open, as the record keeps it: the text, who wrote it, who hid it and why.',
	fields: {
		id: 'ID',
		body: 'String',
		createdAt: 'DateTime',
		authorParticipantId: { type: 'ID', nullable: true },
		authorName: {
			type: 'String',
			nullable: true,
			description: 'Who wrote it; null once their participation is gone.'
		},
		hiddenAt: 'DateTime',
		hiddenReason: 'String',
		hiddenByName: {
			type: 'String',
			nullable: true
		}
	}
});

const ChatReportRef = implementObject({
	table: 'chatReport',
	fields: (t) => ({
		reporterName: t.field({
			type: 'String',
			nullable: true,
			description: 'Who reported the chat.',
			resolve: async ({ parent: report }) => (await userNameOf(report.reporterUserId)) ?? null
		}),
		reporterParticipantId: t.field({
			type: 'ID',
			nullable: true,
			description:
				"The reporter's participant row in the conference: which of the chat's people it was.",
			resolve: ({ parent: report }) =>
				participantIdOfUser({ userId: report.reporterUserId, conferenceId: report.conferenceId })
		}),
		resolvedByName: t.field({
			type: 'String',
			nullable: true,
			description: 'Who settled the report.',
			resolve: async ({ parent: report }) =>
				report.resolvedById ? ((await userNameOf(report.resolvedById)) ?? null) : null
		}),
		// whoever reads the report reads the record of its case: participant care and system admins
		hiddenMessages: t.field({
			type: [HiddenChatMessage],
			description:
				'The messages participant care hid while this report was the oldest open one of its chat, the oldest first; kept with the report once it is settled and the chat is private again.',
			resolve: async ({ parent: report }) => {
				const messages = await hiddenMessagesOfReport(report.id);
				return Promise.all(messages.map(hiddenMessageAnswer));
			}
		})
	})
});
implementQuery({ table: 'chatReport' });

mutationField('reportChat', {
	description:
		'Asks participant care to look at a direct chat or a delegation group the caller is a party of (FORBIDDEN otherwise): while the report is open, participant care reads the chat.',
	type: 'Boolean',
	args: { chatId: 'ID', reason: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { reason: reportReasonSchema } });
		const { chat, userId } = await assertPartyOfChat({ ctx, id: args.chatId });
		await reportChat({
			chat,
			reporterUserId: userId,
			reason: args.reason.trim(),
			origin: ctx.requestUrl().origin
		});
		return true;
	}
});

mutationField('resolveChatReports', {
	description:
		"Settles every open report of a chat at once, with an optional note for the team, and answers how many it settled; the chat is private again. Participant care of the chat's conference only (NOT_FOUND otherwise, and for a chat without an open report).",
	type: 'Int',
	args: { chatId: 'ID', note: { type: 'String', nullable: true } },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { note: reportNoteSchema } });
		const resolvedById = ctx.mustBeLoggedIn().sub;
		const chat = await assertCanSettleReportsOf({ ctx, chatId: args.chatId });
		return resolveChatReports({
			chatId: chat.id,
			resolvedById,
			note: args.note?.trim() || null
		});
	}
});

mutationField('resolveChatReport', {
	description:
		'Settles a report. Once none of its reports is open the chat is private again. Participant care of its conference only (NOT_FOUND otherwise).',
	type: ChatReportRef,
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const resolvedById = ctx.mustBeLoggedIn().sub;
		await assertAllowed({
			ctx,
			table: 'chatReport',
			action: 'update',
			id: args.id,
			options: { message: m.chatReportNotFound }
		});
		await resolveChatReport({ id: args.id, resolvedById });
		return args.id;
	}
});
