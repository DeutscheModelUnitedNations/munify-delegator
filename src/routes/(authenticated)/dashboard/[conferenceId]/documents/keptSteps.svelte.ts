import { detailsFingerprint, type PostalDetails } from './postalDetails';
import { savePostalProgress, type fetchPostalProgress } from './postalProgress';

type KeptProgress = Awaited<ReturnType<typeof fetchPostalProgress>>;

/**
 * The steps before the documents or the post that are kept on the server: the info read, the
 * details and the age confirmed. Each confirmation is kept when `kept.recorded`; reopening a step
 * only opens it here.
 */
export function createKeptSteps({
	kept,
	conferenceId,
	user,
	ofAge
}: {
	kept: KeptProgress;
	conferenceId: string;
	/** The person's details as they are now. */
	user: () => PostalDetails;
	/** Whether their birthday says they are of age at the conference. */
	ofAge: () => boolean | undefined;
}) {
	let read = $state(kept.read);
	let confirmedDetails = $state(kept.confirmedDetails);
	let confirmedOfAge = $state(kept.confirmedOfAge);
	const details = $derived(detailsFingerprint(user()));

	const keep = (progress: Parameters<typeof savePostalProgress>[0]['progress']) => {
		if (kept.recorded) void savePostalProgress({ conferenceId, progress });
	};

	return {
		/** The fingerprint of the details now; undefined while some are missing. */
		get details() {
			return details;
		},
		/** Whether what the person does is kept: not while impersonated, not without a part. */
		get recorded() {
			return kept.recorded;
		},
		get read() {
			return read;
		},
		get confirmedDetails() {
			return confirmedDetails;
		},
		get confirmedOfAge() {
			return confirmedOfAge;
		},
		confirmRead() {
			read = true;
			keep({ infoRead: true });
		},
		confirmDetails() {
			confirmedDetails = details;
			keep({ confirmedDetails: details });
		},
		confirmAge() {
			confirmedOfAge = ofAge();
			keep({ confirmedOfAge });
		},
		reopenInfo() {
			read = false;
		},
		reopenDetails() {
			confirmedDetails = undefined;
		},
		reopenAge() {
			confirmedOfAge = undefined;
		}
	};
}
