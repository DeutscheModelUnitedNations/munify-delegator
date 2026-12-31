import { validated } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	objectType,
	databaseEnum
} from '#api/rumble';
import {
	assertCanManageEmails,
	assertCanNotifyBadgeFound,
	registerEmailAbilities
} from './emailPermissions';
import {
	emailStats,
	emailParagraphsSchema,
	emailsPerSecondSchema,
	localeSchema,
	notifyBadgeFound,
	openEmailCounts,
	optionalEmailLineSchema,
	optionalEmailParagraphsSchema,
	optionalLocaleSchema,
	personEmails,
	previewEmailFor,
	sendOpenEmails,
	sendOwedEmail,
	setEmailFooter,
	setEmailText,
	setEmailsPerSecond,
	skipEmails,
	switchableKindSchema,
	switchEmailKind
} from './emailService';

registerEmailAbilities();

const emailKindEnum = databaseEnum('emailKind');
const emailStatusEnum = databaseEnum('emailStatus');
databaseEnum('emailTrigger');

implementObject({ table: 'conferenceEmailSetting' });
implementQuery({ table: 'conferenceEmailSetting' });
implementObject({ table: 'conferenceEmailText' });
implementQuery({ table: 'conferenceEmailText' });
implementObject({ table: 'conferenceEmailFooter' });
implementQuery({ table: 'conferenceEmailFooter' });
implementObject({ table: 'emailLog' });
implementQuery({ table: 'emailLog' });
implementCount({ table: 'emailLog' });

const EmailPreview = objectType('EmailPreview', { fields: { subject: 'String', html: 'String' } });

const EmailKindStats = objectType('EmailKindStats', {
	description: 'What the log says about one kind of automatic mail in a conference.',
	fields: { kind: emailKindEnum, sent: 'Int', failed: 'Int', skipped: 'Int' }
});

const OpenEmailCount = objectType('OpenEmailCount', {
	description: 'How many mails of one kind a conference owes and has not sent.',
	fields: { kind: emailKindEnum, open: 'Int' }
});

const PersonEmail = objectType('PersonEmail', {
	description: 'A mail one person is owed right now, which the team can send them by hand.',
	fields: {
		kind: emailKindEnum,
		subjectKey: { type: 'String', description: 'With kind and person, which mail it is.' },
		detail: {
			type: 'String',
			nullable: true,
			description: "What tells it apart from the person's other mails of its kind."
		},
		automatic: { type: 'Boolean', description: 'The conference sends it on its own.' },
		lastStatus: {
			type: emailStatusEnum,
			nullable: true,
			description: 'How the last try went; none if it was never sent.'
		},
		lastAt: { type: 'Date', nullable: true }
	}
});

const SendPersonEmailResult = objectType('SendPersonEmailResult', {
	fields: {
		sent: 'Boolean',
		error: { type: 'String', nullable: true, description: 'Why the mail service did not send it.' }
	}
});

const REVISION_DESCRIPTION = 'Ignored; a new value makes the client ask again after a change.';

queryField('personEmails', {
	description:
		'The mails a person is owed in the conference right now, switched on or not, with how each went so far. Reminders count any time before their date: they can be sent early by hand. For participant care of the conference; FORBIDDEN otherwise.',
	type: [PersonEmail],
	args: {
		conferenceId: 'ID',
		userId: 'ID',
		revision: { type: 'String', nullable: true, description: REVISION_DESCRIPTION }
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		return personEmails({ conferenceId: args.conferenceId, userId: args.userId });
	}
});

queryField('openEmailCounts', {
	description:
		'How many mails of each kind the conference owes right now and has not sent, skipped or given up on: what sending them by hand would send. All kinds when `kinds` is left out; the team invitation, which never follows from state, is never counted.',
	type: [OpenEmailCount],
	args: {
		conferenceId: 'ID',
		kinds: { type: [emailKindEnum], nullable: true },
		revision: { type: 'String', nullable: true, description: REVISION_DESCRIPTION }
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		return openEmailCounts({ conferenceId: args.conferenceId, kinds: args.kinds });
	}
});

queryField('emailStats', {
	description: "Sent, failed and skipped mails per kind, after the conference's log.",
	type: [EmailKindStats],
	args: {
		conferenceId: 'ID',
		revision: { type: 'Int', nullable: true, description: REVISION_DESCRIPTION }
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		return emailStats(args.conferenceId);
	}
});

queryField('emailPreview', {
	description:
		"A mail of `kind` as it would look, addressed to the caller with made-up details: in `locale` (else the caller's), with the text being edited when `draft` is set (else what is stored), and with `footer` as the footer when given (else the stored one; empty for none).",
	type: EmailPreview,
	args: {
		conferenceId: 'ID',
		kind: emailKindEnum,
		locale: { type: 'String', nullable: true, description: "Empty or left out: the caller's." },
		draft: {
			type: 'Boolean',
			nullable: true,
			description: 'Preview `subject`, `heading` and `body` instead of the stored text.'
		},
		subject: { type: 'String', nullable: true },
		heading: { type: 'String', nullable: true },
		body: { type: 'String', nullable: true },
		footer: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: {
				locale: optionalLocaleSchema,
				subject: optionalEmailLineSchema,
				heading: optionalEmailLineSchema,
				body: optionalEmailParagraphsSchema,
				footer: optionalEmailParagraphsSchema
			}
		});
		const { callerId } = await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		return previewEmailFor({
			conferenceId: args.conferenceId,
			callerId,
			kind: args.kind,
			locale: args.locale ?? undefined,
			origin: ctx.requestUrl().origin,
			draft: args.draft
				? { subject: args.subject, heading: args.heading, body: args.body }
				: undefined,
			footerDraft: args.footer ?? undefined
		});
	}
});

/** A conference and some kinds of its mails. */
const conferenceKindsArgs = { conferenceId: 'ID', kinds: [emailKindEnum] } as const;

mutationField('sendPersonEmail', {
	description:
		'Sends a person one mail they are owed right now, however often it went out before and whether or not its kind is switched on. Logged as sent by hand, by the caller. CONFLICT when they are not owed it (any more).',
	type: SendPersonEmailResult,
	args: { conferenceId: 'ID', userId: 'ID', kind: emailKindEnum, subjectKey: 'String' },
	resolve: async ({ args, context: ctx }) => {
		const { callerId } = await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		return sendOwedEmail({ ...args, sentById: callerId, origin: ctx.requestUrl().origin });
	}
});

mutationField('notifyBadgeFound', {
	description:
		'Tells the person of a participant row by mail that the badge they lost was handed in to participant care (BADGE_FOUND). Sent right away and logged as sent by hand, by the caller; every call sends it again. NOT_FOUND for a row the caller may not update.',
	type: SendPersonEmailResult,
	args: { id: { type: 'ID', description: "The person's participant row." } },
	resolve: async ({ args, context: ctx }) => {
		const { callerId } = await assertCanNotifyBadgeFound({ ctx, participantId: args.id });
		return notifyBadgeFound({ participantId: args.id, sentById: callerId });
	}
});

mutationField('sendOpenEmails', {
	description:
		'Sends everything of `kinds` the conference owes right now and has not sent, switched to automatic or not, in the background. Answers how many mails that is.',
	type: 'Int',
	args: conferenceKindsArgs,
	resolve: async ({ args, context: ctx }) => {
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		return sendOpenEmails({
			conferenceId: args.conferenceId,
			kinds: args.kinds,
			origin: ctx.requestUrl().origin
		});
	}
});

mutationField('skipOpenEmails', {
	description:
		'Marks everything of `kinds` the conference owes right now as skipped, so it is never sent. Answers how many mails that was.',
	type: 'Int',
	args: conferenceKindsArgs,
	resolve: async ({ args, context: ctx }) => {
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		return skipEmails(args);
	}
});

mutationField('upsertConferenceEmailText', {
	description:
		"Changes a conference's own text for one kind and language. A field left out stays as it is; an empty one or `null` goes back to the default. Once all three are back, the row goes. A subject or heading over 200 characters, or a body over 10,000, is refused with INVALID_INPUT.",
	type: 'Boolean',
	args: {
		conferenceId: 'ID',
		kind: emailKindEnum,
		locale: 'String',
		subject: { type: 'String', nullable: true },
		heading: { type: 'String', nullable: true },
		body: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { locale: localeSchema } });
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		await setEmailText(args);
		return true;
	}
});

mutationField('setConferenceEmailFooter', {
	description:
		'Writes the footer under every mail the conference sends, for one language. An empty one removes it: mails in that language go out without. Over 10,000 characters is refused with INVALID_INPUT.',
	type: 'Boolean',
	args: { conferenceId: 'ID', locale: 'String', text: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { locale: localeSchema, text: emailParagraphsSchema }
		});
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		await setEmailFooter(args);
		return true;
	}
});

mutationField('setConferenceEmailsPerSecond', {
	description:
		'Sets how many mails per second the sweeps of a conference (the team\'s "send now" and the `send-emails` job) send at most; `null` lifts the limit. A whole number from 1 to 1000, else INVALID_INPUT.',
	type: 'Boolean',
	args: { conferenceId: 'ID', emailsPerSecond: { type: 'Int', nullable: true } },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { emailsPerSecond: emailsPerSecondSchema.nullish() }
		});
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		await setEmailsPerSecond({
			conferenceId: args.conferenceId,
			emailsPerSecond: args.emailsPerSecond ?? null
		});
		return true;
	}
});

mutationField('setConferenceEmailEnabled', {
	description:
		'Switches the automatic sending of one kind on or off for a conference: the `send-emails` job sends what is owed of the kinds switched on. The kinds always sent where they happen (the team invitation, the found badge) cannot be switched (INVALID_INPUT).',
	type: 'Boolean',
	args: {
		conferenceId: 'ID',
		kind: emailKindEnum,
		enabled: 'Boolean',
		notifyExisting: {
			type: 'Boolean',
			nullable: true,
			description:
				'Switching on with `false` marks everybody the kind would reach right now as skipped, so only what happens from now on is sent.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: switchableKindSchema });
		await assertCanManageEmails({ ctx, conferenceId: args.conferenceId });
		await switchEmailKind(args);
		return true;
	}
});
