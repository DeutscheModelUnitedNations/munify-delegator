import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, settled, unmount } from 'svelte';
import { m } from '#lib/paraglide/messages';

const { conferences } = vi.hoisted(() => ({ conferences: vi.fn() }));

vi.mock('#lib/api/rumbleClient/client', () => ({ client: { liveQuery: { conferences } } }));
vi.mock('#lib/state/currentUser.svelte.js', () => ({
	getOptionalCurrentUser: async () => ({ sub: 'user-1', isAdmin: false })
}));
vi.mock('./myParticipations', () => ({
	fetchMyParticipations: async () => ({ in: () => undefined })
}));

const { default: ConferenceSelectorCard } = await import('./ConferenceSelectorCard.svelte');

const IN_A_MONTH = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

const openConference = {
	id: 'conference-1',
	title: 'MUN-SH 2027',
	longTitle: null,
	location: 'Kiel',
	language: 'de',
	imageFile: null,
	state: 'PARTICIPANT_REGISTRATION',
	startConference: IN_A_MONTH,
	endConference: IN_A_MONTH,
	applicationDeadline: IN_A_MONTH
};

async function flush() {
	flushSync();
	await settled();
	await new Promise((done) => setTimeout(done, 0));
	flushSync();
}

describe('ConferenceSelectorCard', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
		conferences.mockReset();
	});

	async function show() {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(ConferenceSelectorCard, { target, props: { conferenceId: 'conference-1' } });
		await flush();
	}

	test('links a conference open for registration to signing up', async () => {
		conferences.mockResolvedValue([openConference]);
		await show();

		expect(conferences).toHaveBeenCalledWith(
			expect.objectContaining({ __args: { where: { id: { eq: 'conference-1' } } } })
		);
		const link = target.querySelector('a');
		expect(link?.getAttribute('href')).toContain('conference-1');
		expect(link?.textContent).toContain('MUN-SH 2027');
		expect(link?.textContent).toContain(m.signup());
	});

	// #596: the dashboard listed a conference the caller no longer read by the time its card asked,
	// and the card's NOT_FOUND failed the whole page
	test('shows nothing for a conference the caller no longer reads', async () => {
		conferences.mockResolvedValue([]);
		await show();

		expect(target.querySelector('a')).toBeNull();
	});
});
