import { z } from 'zod';
import { APP_URL } from '$app/env/private';
import { schemaBuilder } from '#api/rumble';
import { m } from '#lib/paraglide/messages';
import { locales } from '#lib/paraglide/runtime';
import { assertCanIssueInvitationLetter } from './invitationLetterPermissions';
import {
	ADDRESS_SOURCES,
	invitationLetterOptions,
	renderInvitationLetter
} from './invitationLetterService';
import { MAX_LETTER_PEOPLE } from '#lib/signedCode/invitationLetterClaim';

// Invitation letters for visa applications (`docs/architecture/invitation-letters.md`)

const AddressSourceEnum = schemaBuilder.enumType('InvitationLetterAddressSource', {
	values: ADDRESS_SOURCES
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

const LetterOptions = schemaBuilder.simpleObject('InvitationLetterOptions', {
	fields: (t) => ({
		defaultLocale: t.string(),
		assignmentReleased: t.boolean(),
		defaultAddressSource: t.field({ type: AddressSourceEnum }),
		schoolAddress: t.field({ type: LetterAddress, nullable: true }),
		personalAddress: t.field({ type: LetterAddress }),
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
			await assertCanIssueInvitationLetter({ ctx, conferenceId: args.conferenceId });
			return invitationLetterOptions(args);
		}
	})
}));

schemaBuilder.mutationFields((t) => ({
	invitationLetterPdf: t.string({
		description:
			'Issues a signed invitation letter (for visa applications) to the recipient naming `userIds`, signed by the caller, and answers the PDF as base64. Nothing is stored: its QR code carries what it states. FORBIDDEN without `manageParticipants`, NOT_FOUND when somebody named takes no part in the conference.',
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
			addressSource: t.arg({ type: AddressSourceEnum, required: true })
		},
		resolve: async (_root, args, ctx) => {
			const signerUserId = ctx.mustBeLoggedIn().sub;
			await assertCanIssueInvitationLetter({ ctx, conferenceId: args.conferenceId });
			const pdf = await renderInvitationLetter({
				...args,
				signerUserId,
				origin: APP_URL ?? new URL(ctx.requestUrl()).origin
			});
			return Buffer.from(pdf).toString('base64');
		}
	})
}));
