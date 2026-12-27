import { getAgeAtConference } from '#lib/helpers/ageChecker';

export interface WaitingListRow {
	id: string;
	userId: string;
	createdAt: Date;
	/** Whether the entrant sent an application that was given no place: they come first. */
	rejectedApplication: boolean;
	/** The stars and the note the application got in the sighting, for triaging the list. */
	applicationEvaluation: number | null;
	applicationReviewNote: string | null;
	/** The place on the list among those still waiting; none once seated or hidden. */
	position: number | undefined;
	/** When the entrant was given a seat. */
	assignedAt: Date | null;
	seated: boolean;
	family_name: string;
	given_name: string;
	email: string;
	phone: string | null;
	birthday: Date | null;
	conferenceAge: number | undefined;
	participationCount: number;
	city: string | null;
	school: string | null;
	motivation: string | null;
	experience: string | null;
	requests: string | null;
	hidden: boolean;
}

type Maybe<T> = T | null | undefined;

/** A waiting list entry as the page fetches it. */
export interface WaitingListSourceEntry {
	id: string;
	user: {
		id: string;
		givenName: string;
		familyName: string;
		email: string;
		phone?: Maybe<string>;
		city?: Maybe<string>;
		birthday?: Maybe<Date | string>;
		conferenceParticipationsCount: number | null;
	};
	school?: Maybe<{ name: string }>;
	experience?: Maybe<string>;
	motivation?: Maybe<string>;
	requests?: Maybe<string>;
	hidden: boolean;
	assignedAt?: Maybe<Date | string>;
	createdAt: Date | string;
	rejectedApplication: boolean;
	applicationEvaluation?: Maybe<number>;
	applicationReviewNote?: Maybe<string>;
}

function conferenceAge({
	birthday,
	startConference
}: {
	birthday: Maybe<Date | string>;
	startConference: Maybe<Date | string>;
}): number | undefined {
	if (!birthday || !startConference) return undefined;
	return getAgeAtConference({ birthday, startConference });
}

/**
 * One table row; `startConference` decides the age the person will be at the conference, and
 * `positions` (entry id to place, `waitingListPositions`) the place on the list.
 */
export function toWaitingListRow({
	entry,
	startConference,
	positions = new Map()
}: {
	entry: WaitingListSourceEntry;
	startConference: Maybe<Date | string>;
	positions?: ReadonlyMap<string, number>;
}): WaitingListRow {
	const { user } = entry;
	return {
		id: entry.id,
		userId: user.id,
		createdAt: new Date(entry.createdAt),
		rejectedApplication: entry.rejectedApplication,
		applicationEvaluation: entry.applicationEvaluation ?? null,
		applicationReviewNote: entry.applicationReviewNote ?? null,
		position: positions.get(entry.id),
		assignedAt: entry.assignedAt ? new Date(entry.assignedAt) : null,
		seated: !!entry.assignedAt,
		family_name: user.familyName,
		given_name: user.givenName,
		email: user.email,
		phone: user.phone ?? null,
		birthday: user.birthday ? new Date(user.birthday) : null,
		conferenceAge: conferenceAge({ birthday: user.birthday, startConference }),
		participationCount: user.conferenceParticipationsCount ?? 0,
		city: user.city ?? null,
		school: entry.school?.name ?? null,
		motivation: entry.motivation ?? null,
		experience: entry.experience ?? null,
		requests: entry.requests ?? null,
		hidden: entry.hidden
	};
}

/**
 * Places on the list, 1 for the first, from the entries still waiting, first come first: rejected
 * applicants keep their order among themselves and come before everybody else, who kept no
 * deadline (as the table engine's `position`).
 */
export function waitingListPositions(
	waiting: readonly { id: string; rejectedApplication: boolean }[]
) {
	const ordered = [
		...waiting.filter((entry) => entry.rejectedApplication),
		...waiting.filter((entry) => !entry.rejectedApplication)
	];
	return new Map(ordered.map((entry, index) => [entry.id, index + 1]));
}
