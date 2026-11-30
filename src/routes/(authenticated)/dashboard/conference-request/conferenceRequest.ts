import * as z from 'zod';
import { tzOffset } from '@date-fns/tz';
import { dateToDatetimeLocal, datetimeLocalToDate } from '#lib/helpers/conferenceTimezoneDate';
import type { ConferenceSeedingSchema } from '#lib/seeding/seedSchema';

/**
 * Helpers behind the conference request form (`/team/conference-request`).
 * The form never talks to the API: it only produces a JSON document that matches
 * `ConferenceSeedingSchema` so an admin can import it on `/dashboard/create`.
 */

const SEED_SCHEMA_URL = 'https://delegator.munify.cloud/schemata/seed';

/** Seeded conferences are created with the database default timezone. */
const CONFERENCE_TIMEZONE = 'Europe/Berlin';

export type SeedJson = z.input<typeof ConferenceSeedingSchema>;

export type CommitteeDraft = {
	key: string;
	name: string;
	abbreviation: string;
	numOfSeatsPerDelegation: number;
	nations: string[];
};

export type NsaDraft = {
	key: string;
	name: string;
	abbreviation: string;
	seatAmount: number;
	description: string;
	icon: string;
};

export type RoleDraft = {
	key: string;
	name: string;
	description: string;
	icon: string;
	/** How many single participants the role seats (the press: as many as it has places). */
	seatAmount: number;
};

export type DateField = 'applicationDeadline' | 'startConference' | 'endConference';

export type RequestFormState = {
	title: string;
	longTitle: string;
	location: string;
	website: string;
	language: string;
	/** `datetime-local` values (`YYYY-MM-DDTHH:mm`), interpreted in Europe/Berlin */
	applicationDeadline: string;
	startConference: string;
	endConference: string;
	committees: CommitteeDraft[];
	nsa: NsaDraft[];
	customConferenceRole: RoleDraft[];
	/**
	 * UTC offsets (e.g. `+02:00`) taken from an import. The hour that is repeated when the clocks go
	 * back exists twice on the wall clock, so the offset is what tells the two occurrences apart.
	 */
	offsetHints: Partial<Record<DateField, string>>;
};

export const emptyRequestForm = (): RequestFormState => ({
	title: '',
	longTitle: '',
	location: '',
	website: '',
	language: '',
	applicationDeadline: '',
	startConference: '',
	endConference: '',
	committees: [],
	nsa: [],
	customConferenceRole: [],
	offsetHints: {}
});

export const newCommittee = (): CommitteeDraft => ({
	key: crypto.randomUUID(),
	name: '',
	abbreviation: '',
	numOfSeatsPerDelegation: 1,
	nations: []
});

export const newNsa = (): NsaDraft => ({
	key: crypto.randomUUID(),
	name: '',
	abbreviation: '',
	seatAmount: 1,
	description: '',
	icon: ''
});

export const newRole = (): RoleDraft => ({
	key: crypto.randomUUID(),
	name: '',
	description: '',
	icon: '',
	seatAmount: 1
});

const LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** `2027-03-10T09:00` (Berlin wall clock) → `2027-03-10T09:00:00+01:00`; empty if incomplete */
export const localToIso = ({
	value,
	preferredOffset
}: {
	value: string;
	preferredOffset?: string;
}): string => {
	const match = LOCAL_PATTERN.exec(value);
	if (!match) return '';
	const [, year, month, day, hour, minute] = match;
	const withOffset = (offset: string) => `${year}-${month}-${day}T${hour}:${minute}:00${offset}`;

	// the repeated hour of the autumn clock change is ambiguous, an imported offset resolves it
	if (preferredOffset && isoToLocal(withOffset(preferredOffset)) === value) {
		return withOffset(preferredOffset);
	}

	const instant = datetimeLocalToDate({ datetimeLocal: value, timezone: CONFERENCE_TIMEZONE });
	// the hour skipped by the spring clock change never happens: the instant would read as another time
	if (isoToLocal(instant.toISOString()) !== value) return '';
	return withOffset(offsetText(tzOffset(CONFERENCE_TIMEZONE, instant)));
};

/** `120` (minutes east of UTC) → `+02:00` */
const offsetText = (minutes: number): string => {
	const pad = (n: number) => String(n).padStart(2, '0');
	const abs = Math.abs(minutes);
	return `${minutes < 0 ? '-' : '+'}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
};

/** `2027-03-10T09:00:00+01:00` → `2027-03-10T09:00` (Berlin wall clock); empty if unparsable */
export const isoToLocal = (value: string): string => {
	const ms = Date.parse(value);
	if (Number.isNaN(ms)) return '';
	return dateToDatetimeLocal({ date: new Date(ms), timezone: CONFERENCE_TIMEZONE });
};

/** A complete input that names a time which does not exist in Europe/Berlin (clocks jump forward) */
export const isNonexistentLocalTime = (value: string): boolean =>
	LOCAL_PATTERN.test(value) && localToIso({ value }) === '';

const isoOffset = (value: string): string | undefined => {
	if (Number.isNaN(Date.parse(value))) return undefined;
	if (/Z$/i.test(value)) return '+00:00';
	return /([+-]\d{2}:\d{2})$/.exec(value)?.[1];
};

/** Builds the JSON document an admin imports on `/dashboard/create` */
export const toSeedJson = (state: RequestFormState): SeedJson => ({
	$schema: SEED_SCHEMA_URL,
	conference: {
		title: state.title.trim(),
		longTitle: state.longTitle.trim(),
		location: state.location.trim(),
		website: state.website.trim(),
		language: state.language.trim(),
		applicationDeadline: localToIso({
			value: state.applicationDeadline,
			preferredOffset: state.offsetHints.applicationDeadline
		}),
		startConference: localToIso({
			value: state.startConference,
			preferredOffset: state.offsetHints.startConference
		}),
		endConference: localToIso({
			value: state.endConference,
			preferredOffset: state.offsetHints.endConference
		})
	},
	nsa: state.nsa.map((nsa) => ({
		name: nsa.name.trim(),
		abbreviation: nsa.abbreviation.trim(),
		seatAmount: nsa.seatAmount,
		description: nsa.description.trim(),
		icon: nsa.icon.trim()
	})),
	committees: state.committees.map((committee) => ({
		name: committee.name.trim(),
		abbreviation: committee.abbreviation.trim(),
		nations: committee.nations,
		numOfSeatsPerDelegation: committee.numOfSeatsPerDelegation
	})),
	customConferenceRole: state.customConferenceRole.map((role) => ({
		name: role.name.trim(),
		description: role.description.trim(),
		icon: role.icon.trim(),
		seatAmount: role.seatAmount
	}))
});

// A document has to look like a seed document (a `conference` object) and every list entry has to be an
// object: otherwise the import is rejected instead of silently replacing the form with a reduced copy.
// Only the individual fields are lenient, an incomplete request is shown with what is wrong.
const text = z.string().catch('');
const count = z.number().catch(1);

const importSchema = z.object({
	conference: z.object({
		title: text,
		longTitle: text,
		location: text,
		website: text,
		language: text,
		applicationDeadline: text,
		startConference: text,
		endConference: text
	}),
	nsa: z
		.array(
			z.object({
				name: text,
				abbreviation: text,
				seatAmount: count,
				description: text,
				icon: text
			})
		)
		.default([]),
	committees: z
		.array(
			z.object({
				name: text,
				abbreviation: text,
				numOfSeatsPerDelegation: count,
				nations: z.array(z.string()).catch([])
			})
		)
		.default([]),
	customConferenceRole: z
		.array(z.object({ name: text, description: text, icon: text, seatAmount: count }))
		.default([])
});

/** Parses JSON text (import or stored draft) into form state; `null` if it is not a seed document */
export const fromSeedJsonText = (raw: string): RequestFormState | null => {
	let json: unknown;
	try {
		json = JSON.parse(raw);
	} catch {
		return null;
	}
	const parsed = importSchema.safeParse(json);
	if (!parsed.success) return null;

	const { conference, nsa, committees, customConferenceRole } = parsed.data;
	const field = (key: keyof typeof conference) => conference[key] ?? '';
	return {
		title: field('title'),
		longTitle: field('longTitle'),
		location: field('location'),
		website: field('website'),
		language: field('language'),
		applicationDeadline: isoToLocal(field('applicationDeadline')),
		startConference: isoToLocal(field('startConference')),
		endConference: isoToLocal(field('endConference')),
		offsetHints: {
			applicationDeadline: isoOffset(field('applicationDeadline')),
			startConference: isoOffset(field('startConference')),
			endConference: isoOffset(field('endConference'))
		},
		nsa: nsa.map((item) => ({ ...item, key: crypto.randomUUID() })),
		committees: committees.map((item) => ({ ...item, key: crypto.randomUUID() })),
		customConferenceRole: customConferenceRole.map((item) => ({
			...item,
			key: crypto.randomUUID()
		}))
	};
};
