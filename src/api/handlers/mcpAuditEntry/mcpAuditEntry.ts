import {
	queryField,
	mutationField,
	liveQueryField,
	implementObject,
	implementQuery,
	implementCount,
	objectType,
	databaseEnum
} from '#api/rumble';
import { MCP_RESOURCE } from '$app/env/private';
import {
	assertCanSetMcpEnabled,
	assertOwnAiAssistantConferences,
	canSwitchMcp,
	registerMcpAuditEntryAbilities
} from './mcpAuditEntryPermissions';
import { aiAssistantConferencesOf, setMcpEnabled } from './mcpAuditEntryService';

registerMcpAuditEntryAbilities();

implementObject({ table: 'mcpAuditEntry' });
implementQuery({ table: 'mcpAuditEntry' });
implementCount({ table: 'mcpAuditEntry' });

const teamRoleEnum = databaseEnum('teamRole');

const AiAssistantConferenceRef = objectType('AiAssistantConference', {
	description:
		"A conference the caller's AI assistant is about: one they are on the team of, or any for a system admin. Read its title and whether it switched assistants on (`mcpEnabled`) from the conference itself.",
	fields: {
		conferenceId: 'ID',
		teamRoles: {
			type: [teamRoleEnum],
			description:
				"The caller's team roles there, which their assistant acts with; empty for a system admin off the team, who counts as holding every one."
		},
		canSwitch: {
			type: 'Boolean',
			description:
				'Whether the caller may switch assistants there on or off (`setConferenceMcpEnabled`).'
		}
	}
});

liveQueryField(['teamMember', 'conference'])('myAiAssistantConferences', {
	description:
		"The conferences the caller's AI assistant is about, newest first: those they are on the team of, every one for a system admin. Empty for somebody on no team; FORBIDDEN for an AI assistant (it has `whoami`).",
	type: [AiAssistantConferenceRef],
	resolve: async ({ context: ctx }) => {
		const { userId, isAdmin } = assertOwnAiAssistantConferences(ctx);
		const conferences = await aiAssistantConferencesOf({ userId, allConferences: isAdmin });
		return conferences.map((conference) => ({
			...conference,
			canSwitch: canSwitchMcp({ isAdmin, teamRoles: conference.teamRoles })
		}));
	}
});

queryField('mcpServerUrl', {
	type: 'String',
	description:
		'The address AI assistants connect to (the MCP server), or null while it is not set up for this app. Each conference still switches assistants on for itself (`setConferenceMcpEnabled`).',
	nullable: true,
	resolve: () => MCP_RESOURCE ?? null
});

mutationField('setConferenceMcpEnabled', {
	description:
		"Switches AI assistants' access to a conference (the MCP server at `/mcp`) on or off. While it is off, no assistant sees anything of the conference, whoever connects. Project management only; FORBIDDEN for anyone else.",
	type: 'Boolean',
	args: { conferenceId: 'ID', enabled: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanSetMcpEnabled({ ctx, conferenceId: args.conferenceId });
		await setMcpEnabled({ conferenceId: args.conferenceId, enabled: args.enabled });
		return true;
	}
});
