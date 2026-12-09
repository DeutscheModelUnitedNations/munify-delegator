import { setFlowInteraction } from './flowInteraction';

/**
 * Gives the flow's steps the interaction context, started by `start` (the first click or key
 * press). Call it before the component's first `await`, after which no context can be set.
 */
export function trackFlowStart() {
	let started = $state(false);
	setFlowInteraction({
		get started() {
			return started;
		}
	});
	return {
		start: () => {
			started = true;
		}
	};
}
