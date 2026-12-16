import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, settled, unmount } from 'svelte';
import type { MyConferenceParticipation } from '#lib/api/myConferenceParticipation';

const conferenceQuery = vi.hoisted(() => vi.fn());
vi.mock('#lib/api/rumbleClient/client', () => ({
	client: { liveQuery: { conference: conferenceQuery } }
}));
vi.mock('#lib/state/currentUser.svelte.js', () => ({
	getCurrentUser: () => Promise.resolve({ sub: 'user-1', isAdmin: false })
}));
vi.mock('$app/state', () => ({
	page: {
		url: new URL('https://delegator.test/dashboard/conf-1'),
		route: { id: '/(authenticated)/dashboard/[conferenceId]' }
	}
}));
vi.mock('$app/paths', () => ({ resolve: (path: string) => `/${path.replace(/^\/+/, '')}` }));
// the unread count fetches on its own; nothing of it matters here
vi.mock('./ParticipantMessagesNavButton.svelte', () => ({ default: () => {} }));

const { default: ParticipantNavMenu } = await import('./ParticipantNavMenu.svelte');

/** The mocked queries resolve in a later task than `settled()` waits for */
async function rendered() {
	await new Promise((resolve) => setTimeout(resolve, 50));
	await settled();
}

function conference() {
	return {
		state: 'PREPARATION',
		startConference: new Date('2027-03-01'),
		assignmentReleased: true,
		unlockPayments: true,
		unlockPostals: true,
		linkToPreparationGuide: null,
		guidePublished: false,
		isOpenPaperSubmission: false,
		showCalendar: false,
		linkToPaperInbox: null
	};
}

// TYPE-SAFETY-EXCEPTION: a single participant without a role; the menu reads only these fields
const participation = {
	singleParticipant: { assignedRole: null },
	delegationMember: null,
	supervisor: null,
	participantStatus: null,
	user: { birthday: null }
} as unknown as MyConferenceParticipation;

/**
 * Switching from a conference one takes part in to one one is on the team of, the conference
 * shell's `participation` turns undefined in the same update that names the next conference. The
 * menu read its props live, so its deriveds re-ran against that before the shell tore it down,
 * threw inside Svelte's flush ("reading 'singleParticipant'") and left the page dead. The shell
 * mounts one menu per conference; the menu keeps what it was mounted with.
 */
describe('ParticipantNavMenu', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	beforeEach(() => {
		conferenceQuery.mockReset();
		conferenceQuery.mockImplementation(() => Promise.resolve(conference()));
		target = document.body.appendChild(document.createElement('div'));
	});

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
	});

	test('keeps its conference and participation when the shell hands over the next ones', async () => {
		const props = $state<{
			conferenceId: string;
			participation: MyConferenceParticipation | undefined;
			userType: 'singleParticipant';
		}>({ conferenceId: 'conf-1', participation, userType: 'singleParticipant' });
		// TYPE-SAFETY-EXCEPTION: `participation: undefined` is what the shell handed over, which the
		// prop's type rules out
		app = mount(ParticipantNavMenu, { target, props: props as never });
		await rendered();
		expect(target.querySelector('a[href="/dashboard/conf-1"]')).not.toBeNull();

		props.conferenceId = 'conf-2';
		props.participation = undefined;
		flushSync();
		await rendered();

		expect(conferenceQuery.mock.calls.map(([args]) => args.__args.id)).toEqual(['conf-1']);
		expect(target.querySelector('a[href="/dashboard/conf-1"]')).not.toBeNull();
	});
});
