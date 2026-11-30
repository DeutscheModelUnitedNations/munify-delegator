import { logger } from '#lib/logger';

/**
 * Browser fullscreen for one element (the statistics map widget). `active` follows the document,
 * so leaving with Esc or the browser's own controls is noticed too. `supported` is false where the
 * Fullscreen API is missing (iPhone Safari); callers hide their button then. Decided in the browser
 * after hydration, so the server's markup (no button) matches the first client render. Create it
 * during component initialisation (it runs an effect).
 */
export function createFullscreen(element: () => HTMLElement | undefined) {
	let active = $state(false);
	let supported = $state(false);

	$effect(() => {
		supported = document.fullscreenEnabled === true;
		const sync = () => {
			const target = element();
			active = target !== undefined && document.fullscreenElement === target;
		};
		sync();
		document.addEventListener('fullscreenchange', sync);
		return () => document.removeEventListener('fullscreenchange', sync);
	});

	return {
		get active() {
			return active;
		},
		get supported() {
			return supported;
		},
		async toggle() {
			const target = element();
			if (!target) return;
			try {
				if (document.fullscreenElement === target) await document.exitFullscreen();
				else await target.requestFullscreen();
			} catch (error) {
				// The browser may refuse, e.g. when a permissions policy forbids fullscreen.
				logger.warn('Fullscreen was refused', error);
			}
		}
	};
}
