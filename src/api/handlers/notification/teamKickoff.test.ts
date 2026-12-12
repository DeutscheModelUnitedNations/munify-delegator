// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';

const findFirst = vi.fn();
const findMany = vi.fn();
const count = vi.fn();
const preferencesOfMembers = vi.fn();
const scheduleOfUser = vi.fn();
const workspaceOfConference = vi.fn();
const slackUserOf = vi.fn();
const deliverSlackMessage = vi.fn();
const sendByHand = vi.fn();
const loadWording = vi.fn();
const storedReviewedPaperChoice = vi.fn();

vi.mock('$app/env/private', () => ({ SLACK_API_URL: 'https://slack.test/api' }));
vi.mock('#api/db/db', async () => ({
	db: { query: { teamMember: { findFirst, findMany } }, $count: count },
	schema: await import('#api/db/schema/index')
}));
vi.mock('./notificationStore', () => ({
	preferencesOfMembers,
	scheduleOfUser,
	workspaceOfConference,
	storedReviewedPaperChoice
}));
vi.mock('./slackUsers', () => ({ slackUserOf }));
vi.mock('#api/pubsub', () => ({ emailLogPubsub: {} }));
vi.mock('#api/handlers/email/mailTransport', () => ({ mailTransport: {} }));
vi.mock('./slackNotifications', () => ({ deliverSlackMessage }));
vi.mock('#api/handlers/email/emailDelivery', async (importOriginal) => ({
	...(await importOriginal<typeof import('#api/handlers/email/emailDelivery')>()),
	sendByHand,
	loadWording
}));

const { sendTeamKickoff, sendTeamKickoffs, kickoffMembersSchema } = await import('./teamKickoff');
const { DEFAULT_NOTIFICATION_SCHEDULE } = await import('#lib/helpers/notificationSchedule');

const user = {
	id: 'u1',
	email: 'ada@example.org',
	givenName: 'Ada',
	familyName: 'Lovelace',
	locale: 'de',
	birthday: null,
	messageNotificationEmails: true
};
const member = (role = 'REVIEWER') => ({
	id: 'tm1',
	role,
	conferenceId: 'c1',
	userId: 'u1',
	user,
	conference: { title: 'MUN-SH' },
	functions: [
		{
			id: 'f-sr',
			committeeId: 'sr',
			roleId: null,
			kind: 'CHAIR',
			committee: { abbreviation: 'SR', name: 'Sicherheitsrat' },
			role: null
		}
	]
});
const workspace = { id: 'w1', name: 'DMUN', slackTeamName: 'dmun', botTokenCiphertext: 'x' };

beforeEach(() => {
	vi.clearAllMocks();
	findFirst.mockResolvedValue(member());
	count.mockResolvedValue(2);
	preferencesOfMembers.mockResolvedValue(new Map());
	scheduleOfUser.mockResolvedValue({ ...DEFAULT_NOTIFICATION_SCHEDULE, lastDigestAt: null });
	workspaceOfConference.mockResolvedValue(workspace);
	slackUserOf.mockResolvedValue({ connection: 'CONNECTED', slackUserId: 'U1' });
	deliverSlackMessage.mockResolvedValue(true);
	sendByHand.mockResolvedValue(undefined);
	loadWording.mockResolvedValue({ texts: [], footers: [] });
});

describe('sendTeamKickoff', () => {
	test('a function just given: the mail once per function, and Slack in the same words', async () => {
		expect(
			await sendTeamKickoff({ teamMemberId: 'tm1', functionId: 'f-sr', origin: 'https://app.test' })
		).toEqual({ mail: true, slack: true });
		expect(sendByHand).toHaveBeenCalledWith(
			expect.objectContaining({
				conferenceId: 'c1',
				kind: 'TEAM_KICKOFF',
				userId: 'u1',
				subjectKey: 'f-sr',
				to: 'ada@example.org',
				sentById: null
			})
		);
		const [{ render }] = sendByHand.mock.calls[0] ?? [];
		const mail = await render();
		expect(mail.subject).toBe('MUN-SH: so erreicht dich DELEGATOR');
		expect(mail.text).toContain('Vorsitz des Gremiums Sicherheitsrat (SR)');
		expect(mail.text).toContain('gerade sind das 2');
		expect(mail.text).toContain('https://app.test/my-account/notifications');

		const [{ text }] = deliverSlackMessage.mock.calls[0] ?? [];
		const slack: string = text();
		expect(slack).toContain('*Deine Benachrichtigungen*');
		expect(slack).toContain('• Postfach Vorsitz SR – E-Mail, Slack und Zusammenfassung');
		expect(slack).toContain('erreicht dich im Workspace DMUN');
		expect(slack).toContain('|Benachrichtigungseinstellungen>');
	});

	test('by hand: logged with the sender, a fresh key each time', async () => {
		await sendTeamKickoff({ teamMemberId: 'tm1', sentById: 'pm', origin: 'https://app.test' });
		await sendTeamKickoff({ teamMemberId: 'tm1', sentById: 'pm', origin: 'https://app.test' });
		const keys = sendByHand.mock.calls.map(([args]) => args.subjectKey);
		expect(keys[0]).not.toBe(keys[1]);
		expect(sendByHand.mock.calls[0]?.[0]).toMatchObject({ sentById: 'pm' });
	});

	test('Slack only where the workspace knows them; the mail says so', async () => {
		slackUserOf.mockResolvedValue({ connection: 'NOT_FOUND', slackUserId: null });
		expect(await sendTeamKickoff({ teamMemberId: 'tm1', origin: 'https://app.test' })).toEqual({
			mail: true,
			slack: false
		});
		expect(deliverSlackMessage).not.toHaveBeenCalled();
		const mail = await sendByHand.mock.calls[0]?.[0].render();
		expect(mail.text).toContain('nur per E-Mail');
	});

	test('no workspace: mail only, nobody looked up', async () => {
		workspaceOfConference.mockResolvedValue(undefined);
		expect(await sendTeamKickoff({ teamMemberId: 'tm1', origin: 'https://app.test' })).toEqual({
			mail: true,
			slack: false
		});
		expect(slackUserOf).not.toHaveBeenCalled();
	});

	test('follows are counted only for roles that may follow agenda items', async () => {
		findFirst.mockResolvedValue(member('MEMBER'));
		await sendTeamKickoff({ teamMemberId: 'tm1', origin: 'https://app.test' });
		expect(count).not.toHaveBeenCalled();
		const mail = await sendByHand.mock.calls[0]?.[0].render();
		expect(mail.text).not.toContain('Tagesordnungspunkten, denen du folgst');
	});

	test('a failed mail is answered as such; Slack is still tried', async () => {
		sendByHand.mockResolvedValue('refused');
		expect(await sendTeamKickoff({ teamMemberId: 'tm1', origin: 'https://app.test' })).toEqual({
			mail: false,
			slack: true
		});
	});

	test('a member that is gone gets nothing', async () => {
		findFirst.mockResolvedValue(undefined);
		expect(await sendTeamKickoff({ teamMemberId: 'tm1', origin: 'https://app.test' })).toBe(
			undefined
		);
		expect(sendByHand).not.toHaveBeenCalled();
	});
});

describe('sendTeamKickoffs', () => {
	test('refuses a member of another team (NOT_FOUND)', async () => {
		findMany.mockResolvedValue([{ id: 'tm1' }]);
		await expect(
			sendTeamKickoffs({
				conferenceId: 'c1',
				teamMemberIds: ['tm1', 'elsewhere'],
				sentById: 'pm',
				origin: 'https://app.test'
			})
		).rejects.toMatchObject({ extensions: { code: 'NOT_FOUND' } });
		expect(sendByHand).not.toHaveBeenCalled();
	});

	test('counts how it went', async () => {
		findMany.mockResolvedValue([{ id: 'tm1' }, { id: 'tm2' }]);
		sendByHand.mockResolvedValueOnce(undefined).mockResolvedValueOnce('refused');
		deliverSlackMessage.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
		expect(
			await sendTeamKickoffs({
				conferenceId: 'c1',
				teamMemberIds: ['tm1', 'tm2'],
				sentById: 'pm',
				origin: 'https://app.test'
			})
		).toEqual({ mailed: 1, onSlack: 1, failed: 1 });
	});
});

describe('kickoffMembersSchema', () => {
	test('wants somebody, at most 200, each once', () => {
		expect(kickoffMembersSchema.safeParse([]).success).toBe(false);
		expect(
			kickoffMembersSchema.safeParse(Array.from({ length: 201 }, (_, i) => `${i}`)).success
		).toBe(false);
		expect(kickoffMembersSchema.parse(['a', 'a', 'b'])).toEqual(['a', 'b']);
	});
});
