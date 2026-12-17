import { afterEach, describe, expect, test } from 'vitest';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import { m } from '#lib/paraglide/messages';
import LoadState from './LoadState.svelte';

describe('LoadState', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	const children = createRawSnippet(() => ({ render: () => '<p data-testid="content">Data</p>' }));
	const pending = createRawSnippet(() => ({
		render: () => '<div data-testid="placeholder" class="skeleton"></div>'
	}));

	function show(props: { loading: boolean; error?: string; withPending?: boolean }) {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(LoadState, {
			target,
			props: {
				loading: props.loading,
				error: props.error,
				children,
				pending: props.withPending ? pending : undefined
			}
		});
		flushSync();
	}

	const byTestId = (id: string) => target.querySelector(`[data-testid="${id}"]`);

	afterEach(() => {
		if (app) unmount(app);
		app = undefined;
		target.remove();
	});

	test('draws the placeholder while loading, announced as busy and hidden from screen readers', () => {
		show({ loading: true, withPending: true });
		const status = target.querySelector('[role="status"]');
		expect(status?.getAttribute('aria-busy')).toBe('true');
		expect(status?.textContent).toContain(m.a11yLoadingContent());
		expect(byTestId('placeholder')?.closest('[aria-hidden="true"]')).not.toBeNull();
		expect(target.querySelector('.animate-spin')).toBeNull();
		expect(byTestId('content')).toBeNull();
	});

	test('falls back to the spinner without a placeholder', () => {
		show({ loading: true });
		expect(target.querySelector('.animate-spin')).not.toBeNull();
		expect(byTestId('content')).toBeNull();
	});

	test('shows the error instead of the placeholder once loading failed', () => {
		show({ loading: false, error: 'Broken', withPending: true });
		expect(target.querySelector('.alert-error')?.textContent).toContain('Broken');
		expect(byTestId('placeholder')).toBeNull();
	});

	test('shows the content once loaded', () => {
		show({ loading: false, withPending: true });
		expect(byTestId('content')).not.toBeNull();
		expect(byTestId('placeholder')).toBeNull();
	});
});
