import { createSubscriber } from 'svelte/reactivity';
import { asCount } from './queryHelpers';

interface Subscribeable {
	subscribe(next: (value: unknown) => void): () => void;
}

function isSubscribeable(request: object): request is Subscribeable {
	return 'subscribe' in request && typeof request.subscribe === 'function';
}

/**
 * A count query's number, kept up to date: `client.liveQuery.papersCount(…)` goes in, `current` is
 * the number. Awaited by itself, a live query of a plain value answers just that value and never
 * hears of a change; the request carries the updates, so it is listened to here for as long as
 * something on screen reads `current`.
 *
 * Read `current` in the template or a `$derived` of its own, not in the one awaiting this, or each
 * change asks for the count anew.
 */
export async function liveCount(
	request: PromiseLike<unknown> | number
): Promise<{ readonly current: number }> {
	let current = asCount(await request);
	if (typeof request === 'number' || !isSubscribeable(request)) return { current };

	const track = createSubscriber((update) =>
		request.subscribe((value) => {
			const count = asCount(value);
			if (count === current) return;
			current = count;
			// a subscription may answer at once, while the effect that starts it still runs
			setTimeout(update, 0);
		})
	);
	return {
		get current() {
			track();
			return current;
		}
	};
}
