import { mutationField, objectType } from '#api/rumble';
import { assertCanIssueNsaCards, participantForNewCard } from './nsaCardPermissions';
import { nsaCards, reprintNsaCard } from './nsaCardService';

const NsaCard = objectType('NsaCard', {
	description: "A printed NSA card's contents: whose it is, and its signed code for the QR.",
	fields: {
		conferenceParticipantId: 'ID',
		givenName: 'String',
		familyName: 'String',
		nsaName: { type: 'String', nullable: true },
		nsaIcon: { type: 'String', nullable: true },
		cardNumber: 'Int',
		code: {
			type: 'String',
			description:
				'The signed card code (kind `nsaCard`); `signedCodeLink` makes it the link the QR code holds.'
		}
	}
});

mutationField('issueNsaCards', {
	description:
		"The printable cards of the conference's NSA delegates, all of them or those of the given participant rows (participant care). A mutation so no cache hands back old codes; signing writes nothing, so a card comes out the same until its number is raised.",
	type: [NsaCard],
	args: { conferenceId: 'ID', conferenceParticipantIds: { type: ['ID'], nullable: true } },
	resolve: async ({ args, context: ctx }) => {
		await assertCanIssueNsaCards({ ctx, conferenceId: args.conferenceId });
		return nsaCards({
			conferenceId: args.conferenceId,
			conferenceParticipantIds: args.conferenceParticipantIds?.map(String)
		});
	}
});

mutationField('reprintNsaCard', {
	description:
		"A new card for a lost one: raises the person's card number, so the earlier cards stop scanning, and answers the new card (participant care).",
	type: NsaCard,
	args: { conferenceParticipantId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const participant = await participantForNewCard({
			ctx,
			conferenceParticipantId: String(args.conferenceParticipantId)
		});
		return reprintNsaCard({
			conferenceId: participant.conferenceId,
			conferenceParticipantId: participant.id
		});
	}
});
