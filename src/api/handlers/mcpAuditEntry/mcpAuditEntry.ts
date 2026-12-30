import { enum_, object, countQuery, query, schemaBuilder } from '#api/rumble';
import { MCP_RESOURCE } from '$app/env/private';
import { conferencePubsub, teamMemberPubsub } from '#api/pubsub';
import {
	assertCanSetMcpEnabled,
	assertOwnAiAssistantConferences,
	canSwitchMcp,
	registerMcpAuditEntryAbilities
} from './mcpAuditEntryPermissions';
import { aiAssistantConferencesOf, setMcpEnabled } from './mcpAuditEntryService';

registerMcpAuditEntryAbilities();

object({ table: 'mcpAuditEntry' });
query({ table: 'mcpAuditEntry' });
countQuery({ table: 'mcpAuditEntry' });

const teamRoleEnum = enum_({ tsName: 'teamRole' });

const AiAssistantConferenceRef = schemaBuilder.simpleObject('AiAssistantConference', {
	description:
		"A conference the caller's AI assistant is about: one they are on the team of, or any for a system admin. Read its title and whether it switched assistants on (`mcpEnabled`) from the conference itself.",
	fields: (t) => ({
		conferenceId: t.id(),
		teamRoles: t.field({
			type: [teamRoleEnum],
			description:
				"The caller's team roles there, which their assistant acts with; empty for a system admin off the team, who counts as holding every one."
		}),
		canSwitch: t.boolean({
			description:
				'Whether the caller may switch assistants there on or off (`setConferenceMcpEnabled`).'
		})
	})
});

schemaBuilder.queryFields((t) => ({
	myAiAssistantConferences: t.field({
		description:
			"The conferences the caller's AI assistant is about, newest first: those they are on the team of, every one for a system admin. Empty for somebody on no team; FORBIDDEN for an AI assistant (it has `whoami`).",
		type: [AiAssistantConferenceRef],
		smartSubscription: true,
		// joining or leaving a team changes the list, and so does a new or deleted conference (an
		// admin's list); updates are announced by id and reach the conference rows, not this list
		subscribe: (instance) => {
			for (const action of ['created', 'removed'] as const) {
				teamMemberPubsub.registerOnInstance({ instance, action });
				conferencePubsub.registerOnInstance({ instance, action });
			}
		},
		resolve: async (_root, _args, ctx) => {
			const { userId, isAdmin } = assertOwnAiAssistantConferences(ctx);
			const conferences = await aiAssistantConferencesOf({ userId, allConferences: isAdmin });
			return conferences.map((conference) => ({
				...conference,
				canSwitch: canSwitchMcp({ isAdmin, teamRoles: conference.teamRoles })
			}));
		}
	}),

	mcpServerUrl: t.string({
		description:
			'The address AI assistants connect to (the MCP server), or null while it is not set up for this app. Each conference still switches assistants on for itself (`setConferenceMcpEnabled`).',
		nullable: true,
		resolve: () => MCP_RESOURCE ?? null
	})
}));

schemaBuilder.mutationFields((t) => ({
	setConferenceMcpEnabled: t.field({
		description:
			"Switches AI assistants' access to a conference (the MCP server at `/mcp`) on or off. While it is off, no assistant sees anything of the conference, whoever connects. Project management only; FORBIDDEN for anyone else.",
		type: 'Boolean',
		args: {
			conferenceId: t.arg.id({ required: true }),
			enabled: t.arg.boolean({ required: true })
		},
		resolve: async (_root, args, ctx) => {
			await assertCanSetMcpEnabled({ ctx, conferenceId: args.conferenceId });
			await setMcpEnabled({ conferenceId: args.conferenceId, enabled: args.enabled });
			return true;
		}
	})
}));
