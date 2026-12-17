import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, settled, unmount } from 'svelte';
import { m } from '#lib/paraglide/messages';

const CODE = 'BCDF6789';

type Preview = {
	family_name: string;
	given_name: string;
	school_name: string;
	school_city: string;
	different_school: boolean;
};

const api = vi.hoisted(() => {
	let resolvePreview: (preview: unknown) => void = () => {};
	return {
		resolvePreview: (preview: unknown) => resolvePreview(preview),
		client: {
			liveQuery: {
				delegationMember: vi.fn(async () => ({ supervisors: [] }))
			},
			query: {
				previewConferenceSupervisor: vi.fn(
					() =>
						new Promise((done) => {
							resolvePreview = done;
						})
				)
			},
			mutate: {
				connectToConferenceSupervisor: vi.fn(async () => ({ id: 'supervisor' }))
			}
		}
	};
});

vi.mock('#lib/api/rumbleClient/client', () => ({ client: api.client }));
// A supervisor's link: the code arrives filled in
vi.mock('$app/state', () => ({
	page: { url: new URL(`https://example.test/dashboard/c1?supervisorCode=${CODE}#supervisors`) }
}));
vi.mock('svelte-sonner', () => ({ toast: { promise: vi.fn() } }));

const { default: SupervisorTable } = await import('./SupervisorTable.svelte');

/** Lets the awaited parts of the script run as far as their data allows */
async function letItRun() {
	await settled();
	await new Promise((done) => setTimeout(done, 0));
	flushSync();
}

describe('SupervisorTable', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	afterEach(() => {
		if (app) unmount(app);
		target.remove();
		vi.clearAllMocks();
		vi.unstubAllGlobals();
	});

	test('ignores a submit while the code is still being looked up, then connects once it is', async () => {
		// jsdom has neither; arriving by link scrolls the section into view
		vi.stubGlobal('matchMedia', () => ({ matches: true }));
		Element.prototype.scrollIntoView = vi.fn();
		const failures: unknown[] = [];
		const onRejection = (reason: unknown) => failures.push(reason);
		process.on('unhandledRejection', onRejection);
		try {
			target = document.body.appendChild(document.createElement('div'));
			app = mount(SupervisorTable, {
				target,
				props: { conferenceId: 'c1', delegationMemberId: 'm1' }
			});
			await letItRun();

			// The form is there (and its handler attached) while the preview has not arrived yet
			const form = target.querySelector('form');
			expect(form).not.toBeNull();
			expect(api.client.query.previewConferenceSupervisor).toHaveBeenCalled();
			form?.dispatchEvent(new Event('submit', { cancelable: true }));
			await letItRun();

			expect(failures).toEqual([]);
			expect(api.client.mutate.connectToConferenceSupervisor).not.toHaveBeenCalled();

			const preview: Preview = {
				family_name: 'Muster',
				given_name: 'Mia',
				school_name: 'Schule',
				school_city: 'Stadt',
				different_school: false
			};
			api.resolvePreview(preview);
			await letItRun();

			const button = [...target.querySelectorAll('button')].find((b) =>
				b.textContent?.includes(m.connectSupervisorBtn())
			);
			expect(button).toBeDefined();
			button?.click();
			await letItRun();

			expect(failures).toEqual([]);
			expect(api.client.mutate.connectToConferenceSupervisor).toHaveBeenCalledWith(
				expect.objectContaining({ __args: { conferenceId: 'c1', connectionCode: CODE } })
			);
		} finally {
			process.off('unhandledRejection', onRejection);
		}
	});
});
