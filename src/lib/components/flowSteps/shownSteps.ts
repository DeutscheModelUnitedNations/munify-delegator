/**
 * The steps of a flow that show: those done and the open one after them, numbered. Once all are
 * done, the last one stays open (`last`).
 */
export function shownSteps<S extends string>({
	steps,
	done,
	last
}: {
	steps: readonly S[];
	done: Record<S, boolean>;
	last: S;
}) {
	const open = steps.find((step) => !done[step]) ?? last;
	return {
		open,
		shown: steps
			.slice(0, steps.indexOf(open) + 1)
			.map((step, index) => ({ step, number: index + 1, done: step !== open }))
	};
}

/** How a step of a flow looks: its heading, what it says once done, and how it opens again. */
export interface StepLook {
	title: string;
	summary: string;
	reopen?: () => void;
	editLabel?: string;
	editIcon?: string;
}
