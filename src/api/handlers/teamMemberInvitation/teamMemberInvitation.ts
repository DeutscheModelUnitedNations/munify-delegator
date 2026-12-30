import { validated } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	implementObject,
	implementQuery,
	enumType,
	inputType,
	objectType,
	databaseEnum
} from '#api/rumble';
import { db } from '#api/db/db';
import {
	checkInvitationEmails,
	createInvitations,
	INVITATION_EMAIL_STATUSES,
	invitationEmailsSchema,
	invitationsSchema,
	updateInvitation
} from './teamMemberInvitationService';
import {
	assertCanManageInvitations,
	assertCanUpdateInvitation,
	partitionGrantableInvitations,
	registerTeamMemberInvitationAbilities
} from './teamMemberInvitationPermissions';

registerTeamMemberInvitationAbilities();

implementObject({
	table: 'teamMemberInvitation',
	fields: (t) => ({
		userExists: t.field({
			description:
				'Whether the invited address already has an account, which changes the invitation copy.',
			type: 'Boolean',
			resolve: async ({ parent: invitation }) =>
				(await db.query.user.findFirst({
					where: { email: invitation.email },
					columns: { id: true }
				})) !== undefined
		})
	})
});
implementQuery({ table: 'teamMemberInvitation' });
const teamRoleEnum = databaseEnum('teamRole');

const CreateInvitationInput = inputType('CreateInvitationInput', {
	fields: { email: 'String', role: teamRoleEnum }
});

const CreatedInvitation = objectType('CreatedInvitation', {
	fields: {
		id: { type: 'ID', description: "The invitation's id, also for someone added directly." },
		email: 'String',
		role: teamRoleEnum,
		token: {
			type: 'String',
			nullable: true,
			description: 'Plaintext, for copy-to-clipboard. Null when the user was added directly.'
		},
		expiresAt: 'DateTime',
		addedDirectly: {
			type: 'Boolean',
			description: 'An existing account joined the team right away; nothing was mailed.'
		}
	}
});

const InvitationError = objectType('InvitationError', {
	fields: { email: 'String', error: 'String' }
});

const CreateInvitationsResult = objectType('CreateInvitationsResult', {
	fields: { created: [CreatedInvitation], errors: [InvitationError] }
});

const RegeneratedInvitation = objectType('RegeneratedInvitation', {
	fields: {
		token: { type: 'String', description: 'The new plaintext token, for copy-to-clipboard.' },
		expiresAt: 'DateTime'
	}
});

mutationField('createTeamMemberInvitations', {
	description:
		'Invites several people at once: an address with an account joins the team right away, any other gets a mailed link. Each address is handled independently: one failure (no valid address, already on the team or invited, taking part in the conference, a role the caller may not hand out) is reported in `errors` and the rest still go through, which is why this returns a result object rather than throwing. Project management invites to any role, team coordinators to any but project management.',
	type: CreateInvitationsResult,
	args: { conferenceId: 'ID', invitations: [CreateInvitationInput] },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { invitations: invitationsSchema } });
		const { callerId } = await assertCanManageInvitations({
			ctx,
			conferenceId: args.conferenceId
		});
		const { grantable, refused } = await partitionGrantableInvitations({
			ctx,
			conferenceId: args.conferenceId,
			invitations: args.invitations
		});

		const result = await createInvitations({
			callerId,
			origin: ctx.requestUrl().origin,
			conferenceId: args.conferenceId,
			invitations: grantable
		});

		return { created: result.created, errors: [...refused, ...result.errors] };
	}
});

mutationField('revokeTeamMemberInvitation', {
	description:
		'Makes an invitation unusable. CONFLICT when it was revoked or used already, NOT_FOUND for one the caller may not manage.',
	type: 'Boolean',
	args: { invitationId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const invitation = await assertCanUpdateInvitation({ ctx, invitationId: args.invitationId });
		await updateInvitation({ invitation, revoke: true });
		return true;
	}
});

mutationField('regenerateTeamMemberInvitation', {
	description:
		'Issues a fresh link for an invitation, with a new expiry; this also undoes a revocation. CONFLICT when it was used already, or the address has been invited again since it was revoked.',
	type: RegeneratedInvitation,
	args: {
		invitationId: 'ID',
		sendEmail: {
			type: 'Boolean',
			nullable: true,
			description: 'Mails the new link to the invitee.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		const invitation = await assertCanUpdateInvitation({ ctx, invitationId: args.invitationId });
		return updateInvitation({
			invitation,
			regenerate: {
				callerId: ctx.mustBeLoggedIn().sub,
				origin: ctx.requestUrl().origin,
				sendEmail: args.sendEmail ?? false
			}
		});
	}
});

const TeamInvitationEmailStatus = enumType('TeamInvitationEmailStatus', {
	values: INVITATION_EMAIL_STATUSES
});

const EmailStatusResult = objectType('EmailStatusResult', {
	fields: {
		email: { type: 'String', description: 'The address, trimmed and lowercased.' },
		status: TeamInvitationEmailStatus
	}
});

queryField('checkTeamInvitationEmails', {
	description:
		'Tells the invite form what will happen to each address before anything is sent: already on the team, already invited, a known account that would be added directly, or a new one. For whoever may invite to the conference (manageTeam).',
	type: [EmailStatusResult],
	args: { conferenceId: 'ID', emails: ['String'] },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { emails: invitationEmailsSchema } });
		await assertCanManageInvitations({ ctx, conferenceId: args.conferenceId });
		return checkInvitationEmails({ conferenceId: args.conferenceId, emails: args.emails });
	}
});
