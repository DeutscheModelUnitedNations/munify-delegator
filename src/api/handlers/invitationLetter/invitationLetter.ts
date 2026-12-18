import { z } from 'zod';
import { APP_URL } from '$app/env/private';
import { schemaBuilder } from '#api/rumble';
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

const AddressSourceEnum = schemaBuilder.enumType('InvitationLetterAddressSource', {
	values: ADDRESS_SOURCES
});

const LetterKindEnum = schemaBuilder.enumType('LetterKind', {
	description:
		"An invitation for a visa, a confirmation of the registration (scholarships), or a request to the school's head to excuse from class.",
	values: LETTER_KINDS
});

const LetterAddress = schemaBuilder.simpleObject('InvitationLetterAddress', {
	fields: (t) => ({
		lines: t.stringList({ description: 'The address as printed, the name first.' }),
		missing: t.boolean({ description: 'Whether parts a letter needs are missing.' })
	})
});

const LetterPerson = schemaBuilder.simpleObject('InvitationLetterPerson', {
	fields: (t) => ({
		userId: t.id(),
		name: t.string(),
		hasBirthday: t.boolean(),
		role: t.string({
			nullable: true,
			description: 'What the letter states they do; null before the assignment is released.'
		}),
		ticked: t.boolean({ description: 'Whether a letter to this recipient usually names them.' })
	})
});

const LetterTexts = schemaBuilder.simpleObject('InvitationLetterTexts', {
	description:
		'The text after the people table of one kind of letter in one language, as the dialog starts from it.',
	fields: (t) => ({
		kind: t.field({ type: LetterKindEnum }),
		locale: t.string(),
		template: t.string({
			nullable: true,
			description: "The conference's own text with `{placeholders}`; null without one."
		}),
		generated: t.string({
			description: 'The text generated from the conference data for the people ticked.'
		})
	})
});

const LetterOptions = schemaBuilder.simpleObject('InvitationLetterOptions', {
	fields: (t) => ({
		texts: t.field({ type: [LetterTexts] }),
		defaultLocale: t.string(),
		assignmentReleased: t.boolean(),
		defaultAddressSource: t.field({ type: AddressSourceEnum }),
		schoolAddress: t.field({ type: LetterAddress, nullable: true }),
		personalAddress: t.field({ type: LetterAddress }),
		schoolHeadAddress: t.field({
			type: LetterAddress,
			description: "Where an exemption request goes: the head of the person's school."
		}),
		people: t.field({ type: [LetterPerson] })
	})
});

const localeSchema = z.enum(locales, { error: () => m.dataExportUnknownLocale() });

schemaBuilder.queryFields((t) => ({
	invitationLetterOptions: t.field({
		description:
			'What an invitation letter to the person could say: the people it could name (supervised students or co-delegates ticked, their supervisors not), their addresses and the default language. FORBIDDEN without `manageParticipants`, NOT_FOUND for somebody without a part in the conference.',
		type: LetterOptions,
		args: {
			conferenceId: t.arg.id({ required: true }),
			userId: t.arg.id({ required: true })
		},
		resolve: async (_root, args, ctx) => {
			const signerUserId = ctx.mustBeLoggedIn().sub;
			await assertCanIssueInvitationLetter({ ctx, conferenceId: args.conferenceId });
			return invitationLetterOptions({ ...args, signerUserId });
		}
	})
}));

schemaBuilder.mutationFields((t) => ({
	invitationLetterPdf: t.string({
		description:
			"Issues a signed letter of `kind` (an invitation for a visa when left out) to the recipient naming `userIds`, signed by the caller, and answers the PDF as base64. It goes to `customAddress` when `addressSource` is `CUSTOM`; otherwise an exemption request goes to the head of the recipient's school, whatever `addressSource` says. Nothing is stored: its QR code carries what it states. FORBIDDEN without `manageParticipants`, NOT_FOUND when somebody named takes no part in the conference.",
		args: {
			conferenceId: t.arg.id({ required: true }),
			recipientUserId: t.arg.id({ required: true }),
			userIds: t.arg.idList({ required: true }).validate(
				z
					.array(z.string())
					.min(1, { error: () => m.invitationLetterInvalidPeople() })
					.max(MAX_LETTER_PEOPLE, { error: () => m.invitationLetterInvalidPeople() })
			),
			locale: t.arg.string({ required: true }).validate(localeSchema),
			addressSource: t.arg({ type: AddressSourceEnum, required: true }),
			customAddress: t.arg
				.stringList({ description: 'The address lines typed when `addressSource` is `CUSTOM`.' })
				.validate(customAddressSchema),
			kind: t.arg({ type: LetterKindEnum }),
			body: t.arg
				.string({
					description:
						'What this letter says after the people table, with `{placeholders}`; left out, the conference template or the generated text.'
				})
				.validate(letterBodySchema)
		},
		resolve: async (_root, args, ctx) => {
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
	})
}));

schemaBuilder.mutationFields((t) => ({
	setInvitationLetterTemplate: t.boolean({
		description:
			"Stores the conference's own text after the people table of its letters of `kind` in `locale` (paragraphs by blank lines, `{placeholders}`); `null` or empty goes back to the generated text. FORBIDDEN without `manageParticipants`.",
		args: {
			conferenceId: t.arg.id({ required: true }),
			kind: t.arg({ type: LetterKindEnum, required: true }),
			locale: t.arg.string({ required: true }).validate(localeSchema),
			body: t.arg.string().validate(letterBodySchema)
		},
		resolve: async (_root, args, ctx) => {
			await assertCanIssueInvitationLetter({ ctx, conferenceId: args.conferenceId });
			await setInvitationLetterTemplate({ ...args, body: args.body ?? null });
			return true;
		}
	})
}));
