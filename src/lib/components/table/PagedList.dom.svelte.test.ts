import { createRawSnippet, mount, unmount } from 'svelte';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { PageArgs } from '#lib/api/allRows';
import { m } from '#lib/paraglide/messages';
import PagedList from './PagedList.svelte';

describe('PagedList', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	/** A list of `total` numbered rows behind a count and a page query. */
	async function show(total: number) {
		const page = vi.fn(async ({ limit, offset }: PageArgs) =>
			Array.from({ length: total }, (_, index) => index).slice(offset, offset + limit)
		);
		target = document.body.appendChild(document.createElement('div'));
		app = mount(PagedList<number>, {
			target,
			props: {
				count: async () => total,
				page,
				pageSize: 25,
				children: createRawSnippet((rows: () => number[]) => ({
					render: () => `<p data-testid="rows">${rows().join(' ')}</p>`
				})),
				empty: createRawSnippet(() => ({ render: () => '<p data-testid="empty">none</p>' }))
			}
		});
		await vi.waitFor(() => expect(target.querySelector('[data-testid]')).not.toBeNull());
		return page;
	}

	const pager = () => target.querySelector(`nav[aria-label="${m.dataGridPagination()}"]`);

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
	});

	test('asks for one page and says how many rows the server counts', async () => {
		const page = await show(1234);
		expect(page.mock.calls).toEqual([[{ limit: 25, offset: 0 }]]);
		expect(pager()?.textContent).toContain('1234');
	});

	test('reaches the last page of a list longer than any limit', async () => {
		const page = await show(1234);
		const last = [...target.querySelectorAll('nav button')].find(
			(button) => button.textContent?.trim() === '50'
		);
		last?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await vi.waitFor(() => expect(page).toHaveBeenLastCalledWith({ limit: 25, offset: 1225 }));
	});

	test('shows no pager for a list that fits on one page', async () => {
		await show(3);
		expect(target.querySelector('[data-testid="rows"]')?.textContent).toBe('0 1 2');
		expect(pager()).toBeNull();
	});

	test('shows the empty text for no rows', async () => {
		await show(0);
		expect(target.querySelector('[data-testid="empty"]')).not.toBeNull();
		expect(pager()).toBeNull();
	});
});
