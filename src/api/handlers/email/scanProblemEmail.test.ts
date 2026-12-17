import { beforeEach, describe, expect, test, vi } from 'vitest';
import { renderScanProblemEmail, sendScanProblemEmail } from './scanProblemEmail';
import type { ScanProblemNotice } from './scanNotice';

const mocks = vi.hoisted(() => ({
	findFirst: vi.fn(),
	preferencesOfMembers: vi.fn(),
	wantsNotification: vi.fn(),
	sendByHand: vi.fn()
}));
vi.mock('#api/db/db', () => ({ db: { query: { teamMember: { findFirst: mocks.findFirst } } } }));
vi.mock('#api/handlers/notification/notificationStore', () => mocks);
vi.mock('#lib/helpers/teamNotifications', () => mocks);
const { renderNoticeEmail } = vi.hoisted(() => ({ renderNoticeEmail: vi.fn() }));
vi.mock('./emailDelivery', () => ({
	loadWording: vi.fn(),
	renderNoticeEmail,
	sendByHand: mocks.sendByHand
}));

const notice: ScanProblemNotice = {
	conferenceId: 'c',
	conferenceTitle: 'MUN',
	scanner: 'Copier',
	problems: () => [],
	queued: false
};

const send = () => sendScanProblemEmail({ teamMemberId: 'member', notice, origin: undefined });

beforeEach(() => {
	vi.resetAllMocks();
	mocks.findFirst.mockResolvedValue({
		id: 'member',
		user: { id: 'ada', email: 'ada@example.org' }
	});
	mocks.preferencesOfMembers.mockResolvedValue(new Map());
	mocks.wantsNotification.mockReturnValue(true);
});

describe('sendScanProblemEmail', () => {
	test('says whether it went out', async () => {
		mocks.sendByHand.mockResolvedValueOnce(undefined);
		expect(await send()).toBe('sent');
		// an unreachable mail server gives no reason
		for (const reason of ['', 'no such mailbox']) {
			mocks.sendByHand.mockResolvedValueOnce(reason);
			expect(await send()).toBe('failed');
		}
	});

	test('sends nothing to somebody who does not want it, or left', async () => {
		mocks.wantsNotification.mockReturnValueOnce(false);
		expect(await send()).toBe('unwanted');
		mocks.findFirst.mockResolvedValueOnce(undefined);
		expect(await send()).toBe('unwanted');
		expect(mocks.sendByHand).not.toHaveBeenCalled();
	});
});

describe('renderScanProblemEmail', () => {
	/** Where the mail's button leads. */
	const buttonOf = async (queued: boolean) => {
		await renderScanProblemEmail({
			recipient: {
				id: 'ada',
				email: 'ada@example.org',
				givenName: 'Ada',
				familyName: 'Lovelace',
				locale: null,
				birthday: null
			},
			notice: { ...notice, queued },
			origin: 'https://app.example',
			wording: { texts: [], footers: [] }
		});
		const [{ button }] = renderNoticeEmail.mock.lastCall ?? [];
		return button().url;
	};

	test('leads to the pages that came to nobody, where some of them did', async () => {
		expect(await buttonOf(true)).toBe('https://app.example/my-account/scanners');
	});

	test('leads to scanning again where every page was kept for somebody', async () => {
		expect(await buttonOf(false)).toBe('https://app.example/dashboard/c/team/postal-registration');
	});
});
