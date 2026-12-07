import { beforeEach, describe, expect, test, vi } from 'vitest';

const confirmDialog = vi.fn();
const sendTeamKickoff = vi.fn();
const promise = vi.fn();
vi.mock('#lib/state/dialogs.svelte.js', () => ({ confirmDialog }));
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { mutate: { sendTeamKickoff } } }));
vi.mock('svelte-sonner', () => ({ toast: { promise } }));

const { kickoffResultMessage, sendKickoff } = await import('./sendKickoff');

beforeEach(() => {
	vi.clearAllMocks();
	confirmDialog.mockResolvedValue(true);
	sendTeamKickoff.mockResolvedValue({ mailed: 2, onSlack: 1, failed: 0 });
});

describe('kickoffResultMessage', () => {
	test('counts mails and Slack messages, and the failures when there are any', () => {
		expect(kickoffResultMessage({ mailed: 2, onSlack: 1, failed: 0 })).toBe(
			'Kickoff verschickt: 2 per E-Mail, 1 davon auch per Slack.'
		);
		expect(kickoffResultMessage({ mailed: 1, onSlack: 0, failed: 1 })).toContain(
			'1 Mail(s) konnten nicht verschickt werden'
		);
	});
});

describe('sendKickoff', () => {
	test('asks by name for one member, then sends', async () => {
		expect(
			await sendKickoff({ conferenceId: 'c1', members: [{ id: 'tm1', name: 'Ada Lovelace' }] })
		).toBe(true);
		expect(confirmDialog.mock.calls[0]?.[0].text).toContain('Ada Lovelace');
		expect(sendTeamKickoff).toHaveBeenCalledWith(
			expect.objectContaining({ __args: { conferenceId: 'c1', teamMemberIds: ['tm1'] } })
		);
		expect(promise).toHaveBeenCalledOnce();
	});

	test('asks by count for a selection', async () => {
		await sendKickoff({
			conferenceId: 'c1',
			members: [
				{ id: 'tm1', name: 'Ada' },
				{ id: 'tm2', name: 'Grace' }
			]
		});
		expect(confirmDialog.mock.calls[0]?.[0].text).toContain('2 Teammitglieder');
		expect(sendTeamKickoff.mock.calls[0]?.[0].__args.teamMemberIds).toEqual(['tm1', 'tm2']);
	});

	test('sends nothing when not confirmed', async () => {
		confirmDialog.mockResolvedValue(false);
		expect(await sendKickoff({ conferenceId: 'c1', members: [{ id: 'tm1', name: 'Ada' }] })).toBe(
			false
		);
		expect(sendTeamKickoff).not.toHaveBeenCalled();
	});

	test('a refused request answers false (the toast tells why)', async () => {
		sendTeamKickoff.mockRejectedValue(new Error('refused'));
		expect(await sendKickoff({ conferenceId: 'c1', members: [{ id: 'tm1', name: 'Ada' }] })).toBe(
			false
		);
	});
});
