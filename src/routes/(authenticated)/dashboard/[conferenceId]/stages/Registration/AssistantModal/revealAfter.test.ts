import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { revealAfter } from './revealAfter';

describe('revealAfter', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	function element() {
		const el = document.createElement('div');
		const scrollIntoView = vi.fn();
		el.scrollIntoView = scrollIntoView;
		return { el, scrollIntoView };
	}

	it('scrolls the element to the end of the view once the delay passed', () => {
		const { el, scrollIntoView } = element();
		revealAfter(400)(el);
		vi.advanceTimersByTime(399);
		expect(scrollIntoView).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'end' }));
	});

	it('does not scroll an element removed before its delay', () => {
		const { el, scrollIntoView } = element();
		const cleanup = revealAfter(400)(el);
		if (typeof cleanup === 'function') cleanup();
		vi.advanceTimersByTime(1000);
		expect(scrollIntoView).not.toHaveBeenCalled();
	});
});
