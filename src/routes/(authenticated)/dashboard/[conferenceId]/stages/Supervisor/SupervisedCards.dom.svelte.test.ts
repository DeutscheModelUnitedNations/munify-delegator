import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, settled, unmount } from 'svelte';

// The country drawer's map reads the colour scheme at import; jsdom has no `matchMedia`.
vi.hoisted(() => {
	window.matchMedia = (query: string) =>
		({
			matches: false,
			media: query,
			addEventListener: () => {},
			removeEventListener: () => {}
		}) as unknown as MediaQueryList; // TYPE-SAFETY-EXCEPTION: test stub of a browser API
});

// A row that was deleted, or that the supervisor can no longer read, while the dashboard is open:
// the live query answers nothing for it (#736).
vi.mock('#lib/api/rumbleClient/client', () => ({
	client: {
		liveQuery: {
			delegation: async () => undefined,
			delegationMembers: async () => [],
			singleParticipant: async () => undefined
		}
	}
}));
vi.mock('./supervisedParticipant', () => ({
	fetchPostalConference: async () => ({}),
	supervisedUserSelection: {}
}));

const { default: SupervisedDelegationCard } = await import('./SupervisedDelegationCard.svelte');
const { default: SupervisedSingleParticipantCard } =
	await import('./SupervisedSingleParticipantCard.svelte');

async function flush() {
	flushSync();
	await settled();
	await new Promise((done) => setTimeout(done, 0));
	flushSync();
}

describe('supervised cards of a row that vanished', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
	});

	test('the delegation card renders nothing instead of throwing', async () => {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(SupervisedDelegationCard, {
			target,
			props: {
				conferenceId: 'conference',
				supervisorId: 'supervisor',
				delegationId: 'gone',
				isStateParticipantRegistration: false
			}
		});
		await flush();
		expect(target.textContent?.trim()).toBe('');
	});

	test('the single participant card renders nothing instead of throwing', async () => {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(SupervisedSingleParticipantCard, {
			target,
			props: {
				conferenceId: 'conference',
				singleParticipantId: 'gone',
				isStateParticipantRegistration: false
			}
		});
		await flush();
		expect(target.textContent?.trim()).toBe('');
	});
});
