import type { Attachment } from 'svelte/attachments';
import { prefersReducedMotion } from 'svelte/motion';

/**
 * Scrolls a chat entry into view once its delayed entrance starts, so the assistant's conversation
 * follows the newest bubble. Leaving before then cancels it.
 */
export function revealAfter(delay: number): Attachment<HTMLElement> {
	return (element) => {
		const timer = setTimeout(() => {
			element.scrollIntoView({
				behavior: prefersReducedMotion.current ? 'instant' : 'smooth',
				block: 'end'
			});
		}, delay);
		return () => clearTimeout(timer);
	};
}
