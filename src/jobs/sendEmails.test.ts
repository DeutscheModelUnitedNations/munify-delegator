import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendDueEmails = vi.fn();
const conferencesSendingEmails = vi.fn();
const announceReleasedAnnouncements = vi.fn();

vi.mock('#api/handlers/email/emailSweep', () => ({ sendDueEmails }));
vi.mock('#api/handlers/email/emailSettings', () => ({ conferencesSendingEmails }));
vi.mock('#api/handlers/announcement/announcementRelease', () => ({
	announceReleasedAnnouncements
}));
const runTeamNotifications = vi.fn();
vi.mock('#api/handlers/notification/teamNotificationSweep', () => ({ runTeamNotifications }));
vi.mock('./config', () => ({
	sendEmailsConfig: () => ({ APP_URL: 'https://delegator.example.org/some/path' })
}));

const { runSendEmails } = await import('./sendEmails');
const { logger } = await import('#lib/logger');

const cursor = { part: 'people', after: 'p500' };
/** A round that sent `sent` mails and stopped short of the end, or not. */
const round = (sent: number, more: boolean) => ({ sent, failed: 0, next: more ? cursor : null });

beforeEach(() => {
	sendDueEmails.mockReset();
	conferencesSendingEmails.mockReset();
	announceReleasedAnnouncements.mockReset().mockResolvedValue(0);
	runTeamNotifications.mockReset().mockResolvedValue({ digests: 0 });
});

describe('runSendEmails', () => {
	it('still sends the mails when telling the team fails', async () => {
		runTeamNotifications.mockRejectedValue(new Error('the database went away'));
		conferencesSendingEmails.mockResolvedValue(['a']);
		sendDueEmails.mockResolvedValueOnce(round(0, false));
		const logged = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		await runSendEmails();
		expect(logged).toHaveBeenCalledWith('Telling the team failed', expect.any(Error));
		expect(sendDueEmails).toHaveBeenCalledOnce();
		logged.mockRestore();
	});

	it('tells the team what waited and sends the summaries, linking to the origin of APP_URL', async () => {
		conferencesSendingEmails.mockResolvedValue([]);
		await runSendEmails();
		expect(runTeamNotifications).toHaveBeenCalledWith({ origin: 'https://delegator.example.org' });
	});

	it('sweeps each conference until nothing is left, going on where a round stopped, linking to the origin of APP_URL', async () => {
		conferencesSendingEmails.mockResolvedValue(['a', 'b']);
		sendDueEmails
			.mockResolvedValueOnce(round(200, true))
			.mockResolvedValueOnce(round(5, false))
			.mockResolvedValueOnce(round(0, false));
		await runSendEmails();
		expect(sendDueEmails.mock.calls).toEqual([
			[{ conferenceId: 'a', origin: 'https://delegator.example.org' }],
			[{ conferenceId: 'a', origin: 'https://delegator.example.org', from: cursor }],
			[{ conferenceId: 'b', origin: 'https://delegator.example.org' }]
		]);
	});

	it('stops a conference whose round got nowhere, though mails remain', async () => {
		conferencesSendingEmails.mockResolvedValue(['a']);
		sendDueEmails.mockResolvedValue(round(0, true));
		await runSendEmails();
		expect(sendDueEmails).toHaveBeenCalledTimes(1);
	});

	it('gives up on a conference after a bounded number of rounds', async () => {
		conferencesSendingEmails.mockResolvedValue(['a']);
		sendDueEmails.mockResolvedValue(round(1, true));
		await runSendEmails();
		expect(sendDueEmails).toHaveBeenCalledTimes(50);
	});

	it('tells open pages of the scheduled announcements whose time has come, before it sweeps', async () => {
		conferencesSendingEmails.mockResolvedValue([]);
		announceReleasedAnnouncements.mockResolvedValue(2);
		await runSendEmails();
		expect(announceReleasedAnnouncements).toHaveBeenCalledTimes(1);
		expect(sendDueEmails).not.toHaveBeenCalled();
	});
});
