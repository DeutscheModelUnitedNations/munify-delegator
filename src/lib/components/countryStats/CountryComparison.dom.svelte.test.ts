import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, settled, unmount } from 'svelte';
import { m } from '#lib/paraglide/messages';

/** The figures of one comparison request, resolved by the test when it wants to */
type Pending = { group: string; codes: string[]; resolve: (rows: unknown[]) => void };

const { pending } = vi.hoisted(() => ({ pending: [] as Pending[] }));

vi.mock('#lib/api/rumbleClient/client', () => ({
	client: {
		liveQuery: {
			conference: async () => ({
				committees: [
					{
						id: 'committee-1',
						name: 'Sicherheitsrat',
						roles: [
							{ id: 'role-1', nation: { alpha3Code: 'ken' } },
							{ id: 'role-2', nation: { alpha3Code: 'fra' } }
						]
					}
				]
			})
		},
		query: {
			countryComparison: ({
				__args
			}: {
				__args: { group: string; alpha3Codes: string[] };
			}): Promise<unknown[]> =>
				new Promise((resolve) =>
					pending.push({ group: __args.group, codes: __args.alpha3Codes, resolve })
				)
		}
	}
}));

const { default: CountryComparison } = await import('./CountryComparison.svelte');

async function flush() {
	flushSync();
	await settled();
	await new Promise((done) => setTimeout(done, 0));
	flushSync();
}

describe('CountryComparison', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	afterEach(() => {
		if (app) unmount(app);
		target.remove();
		pending.length = 0;
	});

	const tab = (title: string) =>
		[...target.querySelectorAll<HTMLElement>('[role="tab"]')].find((element) =>
			element.textContent?.includes(title)
		);
	const skeletons = () => target.querySelectorAll('.skeleton').length;

	async function show() {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(CountryComparison, {
			target,
			props: { conferenceId: 'conference-1', countryCode: 'KEN', roleId: 'role-1' }
		});
		await flush();
		// the first topic's figures arrive
		pending.shift()?.resolve([]);
		await flush();
		expect(skeletons()).toBe(0);
	}

	test('switches the topic at once and shows grey blocks until its figures arrive', async () => {
		await show();

		tab(m.countryComparisonGroupEconomy())?.click();
		await flush();

		// the click is not held up by the request: the tab is selected, the figures are loading
		expect(tab(m.countryComparisonGroupEconomy())?.getAttribute('aria-selected')).toBe('true');
		expect(pending.map(({ group }) => group)).toEqual(['economy']);
		expect(skeletons()).toBeGreaterThan(0);

		pending.shift()?.resolve([]);
		await flush();
		expect(skeletons()).toBe(0);
	});

	test('switches the view at once and shows grey blocks until its figures arrive', async () => {
		await show();

		const world = [...target.querySelectorAll('button')].find((button) =>
			button.textContent?.includes(m.countryComparisonViewWorld())
		);
		world?.click();
		await flush();

		expect(world?.getAttribute('aria-pressed')).toBe('true');
		expect(pending.map(({ codes }) => codes)).toEqual([['KEN']]);
		expect(skeletons()).toBeGreaterThan(0);
	});

	test('shows grey blocks while the figures for another partner country load', async () => {
		await show();

		const partner = target.querySelector('select');
		if (!partner) throw new Error('no partner select');
		partner.value = 'FRA';
		partner.dispatchEvent(new Event('change', { bubbles: true }));
		await flush();

		expect(pending.map(({ codes }) => codes)).toEqual([['KEN', 'FRA']]);
		expect(skeletons()).toBeGreaterThan(0);
	});
});
