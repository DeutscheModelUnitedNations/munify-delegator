import { shownSteps } from '#lib/components/flowSteps/shownSteps';

/** The steps of the postal registration, in order. */
const STEPS = ['info', 'details', 'age', 'hints', 'send', 'arrival'] as const;
export type PostalStep = (typeof STEPS)[number];

/**
 * The steps that show: those done and the open one after them. A step stays done once it was
 * confirmed, but what was confirmed has to be what is stored: corrected details or another age ask
 * again. Without a known age there is nothing to confirm about it. Sending is done once somebody
 * said the documents are in the post; once they arrived, every step is done and the arrival shows.
 */
export function postalSteps({
	read,
	details,
	confirmedDetails,
	ofAge,
	confirmedOfAge,
	hintsSeen,
	sent,
	arrived
}: {
	read: boolean;
	/** The fingerprint of the details the documents print, undefined while some are missing. */
	details: string | undefined;
	confirmedDetails: string | undefined;
	/** Whether they are of age at the conference, undefined where that is not known. */
	ofAge: boolean | undefined;
	confirmedOfAge: boolean | undefined;
	hintsSeen: boolean;
	/** The person or a supervisor said the documents are in the post. */
	sent: boolean;
	/** Something of them reached the team. */
	arrived: boolean;
}) {
	const done: Record<PostalStep, boolean> = {
		info: arrived || read,
		details: arrived || (details !== undefined && confirmedDetails === details),
		age: arrived || confirmedOfAge === ofAge,
		hints: arrived || hintsSeen,
		send: arrived || sent,
		arrival: false
	};
	const steps = STEPS.filter((step) => step !== 'age' || ofAge !== undefined);
	return shownSteps({ steps, done, last: 'arrival' });
}
