// @vitest-environment node
import { describe, expect, test, vi } from 'vitest';

const loadGroupUnreadOfTeam = vi.fn();
const oldestUnreadOfInboxes = vi.fn();

vi.mock('#api/db/db', () => ({
	db: {
		query: {
			conference: { findFirst: async () => ({ title: 'MUN-SH' }) },
			teamMember: { findMany: async () => [] }
		}
	},
	schema: {}
}));
vi.mock('./notificationStore', () => ({
	workspaceOfConference: async () => ({ id: 'w1' }),
	preferencesOfMembers: async () => [],
	schedulesOfUsers: async () => new Map()
}));
vi.mock('#api/handlers/email/unreadMessages', () => ({
	loadGroupUnreadOfTeam,
	oldestUnreadOfInboxes
}));
vi.mock('./slackApi', () => ({ slackEscape: (text: string) => text }));
vi.mock('./slackToken', () => ({}));
vi.mock('./slackUsers', () => ({}));
vi.mock('#api/handlers/email/scanProblemEmail', () => ({}));
vi.mock('#api/handlers/email/paperSubmittedEmail', () => ({}));

const { tellWaitingOnSlack } = await import('./slackNotifications');

describe('tellWaitingOnSlack', () => {
	test('leaves a linked conference without a team alone instead of asking for nobody', async () => {
		await tellWaitingOnSlack({ conferenceId: 'c1', origin: 'https://app' });
		// an empty id list would be `in ()`, which Postgres refuses
		expect(loadGroupUnreadOfTeam).not.toHaveBeenCalled();
		expect(oldestUnreadOfInboxes).not.toHaveBeenCalled();
	});
});
