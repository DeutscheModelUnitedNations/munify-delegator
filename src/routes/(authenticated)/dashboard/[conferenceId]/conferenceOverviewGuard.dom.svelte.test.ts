import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Page from './+page.svelte';

// The overview fetches everything itself; here only whether the page renders it, and for which id
const overview = vi.hoisted(() => ({ ids: [] as string[] }));
vi.mock('./ConferenceOverview.svelte', () => ({
	// A Svelte 5 component is a function of its anchor and props
	default: (_anchor: unknown, props: { conferenceId: string }) => {
		overview.ids.push(props.conferenceId);
	}
}));

/**
 * Leaving a conference (to `/`), the shell can still create a page for the new pathname that is
 * handed the next route's params, without a `conferenceId`. It rendered the overview, which sent
 * `conference(id:)` without an id (#815) and built links without it (`route_param_missing`, #816).
 */
describe('conference overview page', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
		overview.ids.length = 0;
	});

	function render(params: { conferenceId?: string }) {
		target = document.body.appendChild(document.createElement('div'));
		// TYPE-SAFETY-EXCEPTION: the params of a navigation away, which the route's type rules out
		app = mount(Page, { target, props: { params, data: {} } as never });
		flushSync();
	}

	test('renders the overview of the conference the route names', () => {
		render({ conferenceId: 'conf-1' });
		expect(overview.ids).toEqual(['conf-1']);
	});

	test('renders nothing for params without a conference', () => {
		render({});
		expect(overview.ids).toEqual([]);
	});
});
