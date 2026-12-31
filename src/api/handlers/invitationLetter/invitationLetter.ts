import { validated } from '#api/services/argSchemas';
import { queryField, mutationField, enumType, objectType } from '#api/rumble';
import { z } from 'zod';
import { APP_URL } from '$app/env/private';
import { m } from '#lib/paraglide/messages';
import { locales } from '#lib/paraglide/runtime';
import { assertCanIssueInvitationLetter } from './invitationLetterPermissions';
import {
	invitationLetterOptions,
	renderInvitationLetter,
	setInvitationLetterTemplate
} from './invitationLetterService';
import { letterBodySchema } from './invitationLetterText';
import { LETTER_KINDS } from '#lib/helpers/letterKinds';
import { ADDRESS_SOURCES, customAddressSchema } from '#lib/helpers/letterAddress';
import { MAX_LETTER_PEOPLE } from '#lib/signedCode/invitationLetterClaim';

// Invitation letters for visa applications (`docs/architecture/invitation-letters.md`)

const AddressSourceEnum = enumType('InvitationLetterAddressSource', {
	values: ADDRESS_SOURCES
});

const LetterKindEnum = enumType('LetterKind', {
	description:
		"An invitation for a visa, a confirmation of the registration (scholarships), or a request to the school's head to excuse from class.",
	values: LETTER_KINDS
});

const LetterAddress = objectType('InvitationLetterAddress', {
	fields: {
		lines: { type: ['String'], description: 'The address as printed, the name first.' },
		missing: { type: 'Boolean', description: 'Whether parts a letter needs are missing.' }
	}
});

const LetterPerson = objectType('InvitationLetterPerson', {
	fields: {
		userId: 'ID',
		name: 'String',
		hasBirthday: 'Boolean',
		role: {
			type: 'String',
			nullable: true,
			description: 'What the letter states they do; null before the assignment is released.'
		},
		ticked: {
			type: 'Boolean',
			description: 'Whether a letter to this recipient usually names them.'
		}
	}
});

const LetterTexts = objectType('InvitationLetterTexts', {
	description:
		'The text after the people table of one kind of letter in one language, as the dialog starts from it.',
	fields: {
		kind: LetterKindEnum,
		locale: 'String',
		template: {
			type: 'String',
			nullable: true,
			description: "The conference's own text with `{placeholders}`; null without one."
		},
		generated: {
			type: 'String',
			description: 'The text generated from the conference data for the people ticked.'
		}
	}
});

const LetterOptions = objectType('InvitationLetterOptions', {
	fields: {
		texts: [LetterTexts],
		defaultLocale: 'String',
		assignmentReleased: 'Boolean',
		defaultAddressSource: AddressSourceEnum,
		schoolAddress: { type: LetterAddress, nullable: true },
		personalAddress: LetterAddress,
		schoolHeadAddress: {
			type: LetterAddress,
			description: "Where an exemption request goes: the head of the person's school."
		},
		people: [LetterPerson]
	}
});

const localeSchema = z.enum(locales, { error: () => m.dataExportUnknownLocale() });

queryField('invitationLetterOptions', {
	description:
		'What an invitation letter to the person could say: the people it could name (supervised students or co-delegates ticked, their supervisors not), their addresses and the default language. FORBIDDEN without `manageParticipants`, NOT_FOUND for somebody without a part in the conference.',
	type: LetterOptions,
	args: { conferenceId: 'ID', userId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const signerUserId = ctx.mustBeLoggedIn().sub;
		await assertCanIssueInvitationLetter({ ctx, conferenceId: args.conferenceId });
		return invitationLetterOptions({ ...args, signerUserId });
	}
});

mutationField('invitationLetterPdf', {
	type: 'String',
	description:
		"Issues a signed letter of `kind` (an invitation for a visa when left out) to the recipient naming `userIds`, signed by the caller, and answers the PDF as base64. It goes to `customAddress` when `addressSource` is `CUSTOM`; otherwise an exemption request goes to the head of the recipient's school, whatever `addressSource` says. Nothing is stored: its QR code carries what it states. FORBIDDEN without `manageParticipants`, NOT_FOUND when somebody named takes no part in the conference.",
	args: {
		conferenceId: 'ID',
		recipientUserId: 'ID',
		userIds: ['ID'],
		locale: 'String',
		addressSource: AddressSourceEnum,
		customAddress: {
			type: ['String'],
			nullable: true,
			description: 'The address lines typed when `addressSource` is `CUSTOM`.'
		},
		kind: { type: LetterKindEnum, nullable: true },
		body: {
			type: 'String',
			nullable: true,
			description:
				'What this letter says after the people table, with `{placeholders}`; left out, the conference template or the generated text.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: {
				userIds: z
					.array(z.string())
					.min(1, { error: () => m.invitationLetterInvalidPeople() })
					.max(MAX_LETTER_PEOPLE, { error: () => m.invitationLetterInvalidPeople() }),
				locale: localeSchema,
				customAddress: customAddressSchema,
				body: letterBodySchema
			}
		});
		const signerUserId = ctx.mustBeLoggedIn().sub;
		await assertCanIssueInvitationLetter({ ctx, conferenceId: args.conferenceId });
		const pdf = await renderInvitationLetter({
			...args,
			kind: args.kind ?? 'INVITATION',
			signerUserId,
			origin: APP_URL ?? new URL(ctx.requestUrl()).origin
		});
		return Buffer.from(pdf).toString('base64');
	}
});

mutationField('setInvitationLetterTemplate', {
	type: 'Boolean',
	description:
		"Stores the conference's own text after the people table of its letters of `kind` in `locale` (paragraphs by blank lines, `{placeholders}`); `null` or empty goes back to the generated text. FORBIDDEN without `manageParticipants`.",
	args: {
		conferenceId: 'ID',
		kind: LetterKindEnum,
		locale: 'String',
		body: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { locale: localeSchema, body: letterBodySchema } });
		await assertCanIssueInvitationLetter({ ctx, conferenceId: args.conferenceId });
		await setInvitationLetterTemplate({ ...args, body: args.body ?? null });
		return true;
	}
});
