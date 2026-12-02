// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';

const findMember = vi.fn();
const toldRows = vi.fn();
const inserted = vi.fn();
const preferencesOfMembers = vi.fn();
const workspaceOfConference = vi.fn();
const deliverSlackMessage = vi.fn();

vi.mock('drizzle-orm', async (importOriginal) => ({
	...(await importOriginal<typeof import('drizzle-orm')>()),
	and: () => undefined,
	eq: () => undefined
}));
vi.mock('#api/db/db', () => ({
	db: {
		query: { teamMember: { findFirst: findMember } },
		select: () => ({ from: () => ({ where: () => ({ limit: toldRows }) }) }),
		insert: () => ({ values: inserted })
	},
	schema: { slackNotification: {} }
}));
vi.mock('./notificationStore', () => ({ preferencesOfMembers, workspaceOfConference }));
vi.mock('./slackNotifications', () => ({
	deliverSlackMessage,
	announcementSlackText: () => 'announcement',
	teamWelcomeSlackText: () => 'welcome'
}));

const { tellTeamMailOnSlack } = await import('./teamMails');

const recipient = {
	id: 'u1',
	email: 'a@example.org',
	givenName: 'Ada',
	familyName: 'Lovelace',
	locale: 'de',
	birthday: null
};
const welcome = { kind: 'TEAM_WELCOME' as const, subjectKey: 'tm1', recipient };
const conference = { id: 'c1', title: 'MUN-SH' };
const choose = (email: boolean, slack: boolean) =>
	preferencesOfMembers.mockResolvedValue(
		new Map([
			[
				'tm1',
				[
					{ topic: 'TEAM_MAILS', teamFunctionId: null, channel: 'EMAIL', enabled: email },
					{ topic: 'TEAM_MAILS', teamFunctionId: null, channel: 'SLACK', enabled: slack }
				]
			]
		])
	);
const tell = (email = welcome) =>
	tellTeamMailOnSlack({ conference, email, origin: 'https://delegator.example' });

beforeEach(() => {
	vi.clearAllMocks();
	findMember.mockResolvedValue({ id: 'tm1' });
	toldRows.mockResolvedValue([]);
	workspaceOfConference.mockResolvedValue({ id: 'w1' });
	deliverSlackMessage.mockResolvedValue(true);
});

describe('tellTeamMailOnSlack', () => {
	test('leaves other mails, and mails to participants, to the mail', async () => {
		expect(await tell({ ...welcome, kind: 'PAYMENT_RECEIVED' as never })).toEqual({ mail: true });
		findMember.mockResolvedValue(undefined);
		expect(await tell()).toEqual({ mail: true });
		expect(deliverSlackMessage).not.toHaveBeenCalled();
	});

	test('sends by mail alone by default', async () => {
		preferencesOfMembers.mockResolvedValue(new Map());
		expect(await tell()).toEqual({ mail: true });
		expect(deliverSlackMessage).not.toHaveBeenCalled();
	});

	test('tells on Slack instead of the mail, once', async () => {
		choose(false, true);
		expect(await tell()).toEqual({ mail: false });
		expect(deliverSlackMessage).toHaveBeenCalledOnce();
		expect(inserted).toHaveBeenCalledWith({
			teamMemberId: 'tm1',
			inboxKey: 'team-mail',
			subjectId: 'TEAM_WELCOME:tm1'
		});
		toldRows.mockResolvedValue([{ id: 'row' }]);
		expect(await tell()).toEqual({ mail: false });
		expect(deliverSlackMessage).toHaveBeenCalledOnce();
	});

	test('sends both when both are chosen', async () => {
		choose(true, true);
		expect(await tell()).toEqual({ mail: true });
		expect(deliverSlackMessage).toHaveBeenCalledOnce();
	});

	test('falls back to the mail when Slack cannot reach them', async () => {
		choose(false, true);
		deliverSlackMessage.mockResolvedValue(false);
		expect(await tell()).toEqual({ mail: true });
		expect(inserted).not.toHaveBeenCalled();
		workspaceOfConference.mockResolvedValue(undefined);
		expect(await tell()).toEqual({ mail: true });
	});
});
