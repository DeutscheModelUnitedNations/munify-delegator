import { waitingListOpen } from '#lib/helpers/applicationReadiness';
import type { WaitingListStatus } from '#lib/helpers/waitingListStatus';
import { m } from '#lib/paraglide/messages';

export type RegistrationStatus = 'OPEN' | 'CLOSED' | 'WAITING_LIST' | 'NOT_YET_OPEN';

/**
 * The registration status participants are shown. It closes at the advertised deadline
 * (`applicationDeadline`) on purpose: the API keeps taking applications for the grace period after it
 * (`acceptsApplications` in `#lib/helpers/applicationReadiness`), as a buffer nobody is told about.
 * The waiting list opens once that grace period is over (`waitingListOpen`), so in between the
 * registration reads closed.
 */
export const getRegistrationStatus = ({
	conference,
	now = Date.now()
}: {
	conference: Parameters<typeof waitingListOpen>[0]['conference'];
	/** A timestamp in milliseconds. */
	now?: number;
}): RegistrationStatus => {
	if (conference.state === 'PRE') return 'NOT_YET_OPEN';
	if (waitingListOpen({ conference, now })) return 'WAITING_LIST';
	if (
		conference.state === 'PARTICIPANT_REGISTRATION' &&
		now <= new Date(conference.applicationDeadline).getTime()
	) {
		return 'OPEN';
	}
	return 'CLOSED';
};

export interface StatusLightConfig {
	color: 'success' | 'warning' | 'error' | 'info';
	blink: boolean;
	tooltip?: string;
}

/**
 * How the status light shows a registration status; the waiting list tells how long it is, once
 * that is known (`waitingListStatus` undefined before the assignment is released: until then nobody
 * holds a seat, and the list would read as vacancies).
 */
export function registrationStatusLight({
	registrationStatus,
	waitingListStatus
}: {
	registrationStatus: RegistrationStatus;
	waitingListStatus: WaitingListStatus | undefined;
}): StatusLightConfig {
	if (registrationStatus === 'OPEN') return { color: 'success', blink: true };
	if (registrationStatus !== 'WAITING_LIST') {
		return { color: 'error', blink: false, tooltip: m.registrationClosed() };
	}
	if (!waitingListStatus) return { color: 'warning', blink: false, tooltip: m.waitingList() };
	return waitingListLight[waitingListStatus]();
}

const waitingListLight: Record<WaitingListStatus, () => StatusLightConfig> = {
	VACANCIES: () => ({ color: 'warning', blink: true, tooltip: m.vacancies() }),
	LONG_LIST: () => ({ color: 'warning', blink: false, tooltip: m.longWaitingList() }),
	SHORT_LIST: () => ({ color: 'warning', blink: false, tooltip: m.shortWaitingList() })
};
