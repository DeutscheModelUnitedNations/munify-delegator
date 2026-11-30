import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync } from 'svelte';
import { logger } from '#lib/logger';
import { createFullscreen } from './fullscreen.svelte';

describe('createFullscreen', () => {
	let current: Element | null = null;

	function stubDocument({ enabled = true }: { enabled?: boolean } = {}) {
		// jsdom has no Fullscreen API.
		Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: enabled });
		Object.defineProperty(document, 'fullscreenElement', {
			configurable: true,
			get: () => current
		});
		const exitFullscreen = vi.fn(async () => {
			current = null;
			document.dispatchEvent(new Event('fullscreenchange'));
		});
		Object.defineProperty(document, 'exitFullscreen', {
			configurable: true,
			value: exitFullscreen
		});
		return { exitFullscreen };
	}

	function stubElement() {
		const element = document.createElement('section');
		const requestFullscreen = vi.fn(async () => {
			current = element;
			document.dispatchEvent(new Event('fullscreenchange'));
		});
		Object.defineProperty(element, 'requestFullscreen', { value: requestFullscreen });
		return { element, requestFullscreen };
	}

	function withFullscreen(
		element: HTMLElement | undefined,
		run: (fullscreen: ReturnType<typeof createFullscreen>) => Promise<void> | void
	) {
		let fullscreen: ReturnType<typeof createFullscreen> | undefined;
		const cleanup = $effect.root(() => {
			fullscreen = createFullscreen(() => element);
		});
		flushSync();
		if (!fullscreen) throw new Error('not created');
		return Promise.resolve(run(fullscreen)).finally(cleanup);
	}

	afterEach(() => {
		current = null;
		vi.restoreAllMocks();
	});

	test('enters and leaves fullscreen for its element', async () => {
		const { exitFullscreen } = stubDocument();
		const { element, requestFullscreen } = stubElement();
		await withFullscreen(element, async (fullscreen) => {
			expect(fullscreen.supported).toBe(true);
			expect(fullscreen.active).toBe(false);

			await fullscreen.toggle();
			expect(requestFullscreen).toHaveBeenCalledOnce();
			expect(fullscreen.active).toBe(true);

			await fullscreen.toggle();
			expect(exitFullscreen).toHaveBeenCalledOnce();
			expect(fullscreen.active).toBe(false);
		});
	});

	test('notices leaving by Esc or the browser', async () => {
		stubDocument();
		const { element } = stubElement();
		await withFullscreen(element, async (fullscreen) => {
			await fullscreen.toggle();
			expect(fullscreen.active).toBe(true);

			current = null;
			document.dispatchEvent(new Event('fullscreenchange'));
			expect(fullscreen.active).toBe(false);
		});
	});

	test('is not active while another element is fullscreen', async () => {
		stubDocument();
		const { element } = stubElement();
		await withFullscreen(element, (fullscreen) => {
			current = document.createElement('div');
			document.dispatchEvent(new Event('fullscreenchange'));
			expect(fullscreen.active).toBe(false);
		});
	});

	test('stays put when the browser refuses', async () => {
		stubDocument();
		const element = document.createElement('section');
		Object.defineProperty(element, 'requestFullscreen', {
			value: vi.fn(async () => {
				throw new TypeError('Permissions check failed');
			})
		});
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		await withFullscreen(element, async (fullscreen) => {
			await fullscreen.toggle();
			expect(fullscreen.active).toBe(false);
			expect(warn).toHaveBeenCalledOnce();
		});
	});

	test('reports missing support', async () => {
		stubDocument({ enabled: false });
		await withFullscreen(undefined, async (fullscreen) => {
			expect(fullscreen.supported).toBe(false);
			await fullscreen.toggle();
			expect(fullscreen.active).toBe(false);
		});
	});
});
