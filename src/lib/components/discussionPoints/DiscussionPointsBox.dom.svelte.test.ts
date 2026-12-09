import { afterEach, describe, expect, test } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { m } from '#lib/paraglide/messages';
import DiscussionPointsBox from './DiscussionPointsBox.svelte';

describe('DiscussionPointsBox', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	function show(props: { points?: readonly string[] }) {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(DiscussionPointsBox, { target, props });
		flushSync();
	}

	const box = () => target.querySelector('[data-testid="discussion-points"]');

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
	});

	test('lists the points under the heading', () => {
		show({ points: ['Funding', 'Oversight'] });
		expect(box()?.querySelector('h2')?.textContent).toContain(m.discussionPoints());
		expect([...target.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
			'Funding',
			'Oversight'
		]);
	});

	test('shows nothing without points', () => {
		show({ points: [] });
		expect(box()).toBeNull();
	});

	// A parent's awaited value still pending left the prop unset for one run (#756).
	test('shows nothing, and does not throw, while the points are not set yet', () => {
		show({});
		expect(box()).toBeNull();
	});
});
