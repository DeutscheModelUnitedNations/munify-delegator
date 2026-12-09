import type { ConferencestateEnum } from '#lib/api/rumbleClient/client';

/**
 * The readiness widget's checklist: what a conference needs before its registration opens (in
 * `PRE`) and before it takes place (in `PREPARATION`), each item done or open, from facts the
 * widget reads. Pure, so which items a stage asks for and when one counts as done are tested.
 */

export type ReadinessItemId =
	| 'committees'
	| 'applicationDeadline'
	| 'fee'
	| 'bankDetails'
	| 'documents'
	| 'guide'
	| 'calendar'
	| 'discussionPoints'
	| 'certificate'
	| 'checkSession'
	| 'chase';

/** Where an item is done: a team page by its route id, and the part of it */
export interface ReadinessTarget {
	routeId: string;
	/** A path below the conference's dashboard */
	path: string;
	query?: string;
}

export interface ReadinessItem {
	id: ReadinessItemId;
	done: boolean;
	target: ReadinessTarget;
	/** How many are still missing, where the item counts something */
	missing?: number;
}

export interface ReadinessFacts {
	/** Seats in the committees, without the non-state actors' */
	committeeSeats: number;
	applicationDeadline: Date | string;
	feeAmount?: number | null;
	iban?: string | null;
	/** A document to sign is published. */
	publishedDocument: boolean;
	guidePublished: boolean;
	startConference: Date | string;
	endConference: Date | string;
	/** The conference's time zone, which its start and end are days in */
	timezone: string;
	/** The days of the conference's schedule */
	calendarDays: readonly (Date | string)[];
	/** For each agenda item, how many points for discussion it has */
	discussionPointCounts: readonly number[];
	certificateFileId?: string | null;
	checkSessions: number;
	/** Undefined while no CHASE is linked */
	chase?: { reconciled: boolean; keptBackPapers: number };
}

const SETTINGS = (tab: string): ReadinessTarget => ({
	routeId: 'settings',
	path: 'team/configuration',
	query: `tab=${tab}`
});

/** A schedule day as `YYYY-MM-DD`: schedule days are calendar days, sent as UTC midnight. */
const dayKey = (day: Date | string) => new Date(day).toISOString().slice(0, 10);

/** The calendar day an instant falls on in a time zone, as `YYYY-MM-DD`. */
const dayIn = ({ at, timezone }: { at: Date | string; timezone: string }) =>
	new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(new Date(at));

/**
 * The calendar days from the conference's start to its end, both included. Start and end are
 * instants, read as days in the conference's time zone: a start at midnight in Berlin is the
 * day before in UTC.
 */
export function conferenceDays({
	start,
	end,
	timezone
}: {
	start: Date | string;
	end: Date | string;
	timezone: string;
}) {
	const days: string[] = [];
	const cursor = new Date(dayIn({ at: start, timezone }));
	const last = new Date(dayIn({ at: end, timezone })).getTime();
	while (cursor.getTime() <= last && days.length < 60) {
		days.push(dayKey(cursor));
		cursor.setUTCDate(cursor.getUTCDate() + 1);
	}
	return days;
}

/** The checklist of a stage; empty for a stage that has none. */
export function readinessChecks({
	state,
	facts,
	now
}: {
	state: ConferencestateEnum;
	facts: ReadinessFacts;
	now: Date;
}): ReadinessItem[] {
	if (state === 'PRE' || state === 'PARTICIPANT_REGISTRATION') {
		return [
			{
				id: 'committees',
				done: facts.committeeSeats > 0,
				target: { routeId: 'seatPlanning', path: 'team/seat-planning' }
			},
			{
				id: 'applicationDeadline',
				done: new Date(facts.applicationDeadline).getTime() > now.getTime(),
				target: SETTINGS('general')
			},
			{ id: 'fee', done: (facts.feeAmount ?? 0) > 0, target: SETTINGS('payments') },
			{ id: 'bankDetails', done: !!facts.iban, target: SETTINGS('payments') },
			{
				id: 'documents',
				done: facts.publishedDocument,
				target: {
					routeId: 'postalRegistration',
					path: 'team/postal-registration',
					query: 'tab=documents'
				}
			}
		];
	}
	if (state !== 'PREPARATION') return [];

	const scheduled = new Set(facts.calendarDays.map(dayKey));
	const missingDays = conferenceDays({
		start: facts.startConference,
		end: facts.endConference,
		timezone: facts.timezone
	}).filter((day) => !scheduled.has(day)).length;
	const withoutPoints = facts.discussionPointCounts.filter((count) => count === 0).length;

	return [
		{
			id: 'guide',
			done: facts.guidePublished,
			target: { routeId: 'guide', path: 'team/guide' }
		},
		{
			id: 'calendar',
			done: missingDays === 0,
			missing: missingDays,
			target: { routeId: 'calendar', path: 'team/calendar' }
		},
		{
			id: 'discussionPoints',
			done: facts.discussionPointCounts.length > 0 && withoutPoints === 0,
			missing: facts.discussionPointCounts.length === 0 ? undefined : withoutPoints,
			target: { routeId: 'committees', path: 'team/committees' }
		},
		{ id: 'certificate', done: !!facts.certificateFileId, target: SETTINGS('documents') },
		{
			id: 'checkSession',
			done: facts.checkSessions > 0,
			target: { routeId: 'attendance', path: 'team/attendance' }
		},
		...(facts.chase
			? [
					{
						id: 'chase' as const,
						done: facts.chase.reconciled && facts.chase.keptBackPapers === 0,
						missing: facts.chase.keptBackPapers || undefined,
						target: { routeId: 'paperHub', path: 'paperhub' }
					}
				]
			: [])
	];
}
