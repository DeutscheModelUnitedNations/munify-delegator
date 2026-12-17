import Fuse from 'fuse.js';
import type { ConferencestateEnum } from '#lib/api/rumbleClient/client';

interface SwitchableConference {
	id: string;
	title: string;
	state: ConferencestateEnum;
	startConference: Date;
}

/** At most this many conferences found by name; a word for conferences lists them all. */
export const MAX_CONFERENCE_MATCHES = 6;

const CONFERENCE_WORDS = [
	'konferenz',
	'konferenzen',
	'conference',
	'conferences',
	'wechseln',
	'switch'
];

/**
 * Whether the search asks for every conference: a word for conferences or switching, or the start
 * of one (four letters at least, so a name like "Conrad" does not bring up the list on its way).
 */
export function asksForConferences(term: string) {
	return CONFERENCE_WORDS.some(
		(word) => term === word || (term.length >= 4 && word.startsWith(term))
	);
}

/** Running and coming conferences by start, the nearest first; past ones after them, newest first. */
function byRelevance(a: SwitchableConference, b: SwitchableConference) {
	const aPast = a.state === 'POST';
	const bPast = b.state === 'POST';
	if (aPast !== bPast) return aPast ? 1 : -1;
	const byStart = a.startConference.getTime() - b.startConference.getTime();
	return aPast ? -byStart : byStart;
}

/**
 * The other conferences a search finds, to switch to by keyboard: by name from two letters on
 * (fuzzy, anywhere in the title), or all of them for a word like "Konferenz". Never the one open.
 */
export function matchConferences<T extends SwitchableConference>({
	conferences,
	currentId,
	search
}: {
	conferences: readonly T[];
	currentId: string;
	search: string;
}): T[] {
	const term = search.trim().toLowerCase();
	if (term.length < 2) return [];
	const others = conferences.filter((conference) => conference.id !== currentId);
	if (asksForConferences(term)) return others.toSorted(byRelevance);
	return new Fuse(others, { keys: ['title'], threshold: 0.35, ignoreLocation: true })
		.search(term)
		.slice(0, MAX_CONFERENCE_MATCHES)
		.map((result) => result.item);
}
