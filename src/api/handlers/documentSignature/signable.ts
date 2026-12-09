import type { DocumentFacts, ParticipationKind } from '#lib/documents/conditions';
import type { DocumentKind } from '#lib/documents/schema';
import { documentApplies } from '#lib/documents/status';

/**
 * Whether a person may sign a document now, and what: its current version, while the conference
 * unlocked the documents and the document asks them (people without a part sign nothing). A
 * paper-only document only the team records (`byTeam`).
 */
export function signableOf<V, F extends DocumentFacts>({
	unlocked,
	document,
	facts,
	byTeam
}: {
	unlocked: boolean;
	document:
		| {
				kind: DocumentKind;
				audience: readonly ParticipationKind[];
				conditionFacts: readonly string[] | null;
				paperOnly: boolean;
				currentVersion: V | null;
		  }
		| undefined;
	facts: F | undefined;
	/** The team records a signature on paper. */
	byTeam: boolean;
}): { refusal: 'locked' | 'missing' | 'notForYou' | 'paperOnly' } | { version: V; facts: F } {
	if (!unlocked) return { refusal: 'locked' };
	if (!document) return { refusal: 'missing' };
	const version = document.currentVersion;
	if (!version || !facts) return { refusal: 'notForYou' };
	const applies = documentApplies({
		kind: document.kind,
		audience: document.audience,
		conditionFacts: document.conditionFacts,
		published: true,
		participation: facts.participation,
		minor: facts.minor
	});
	if (!applies) return { refusal: 'notForYou' };
	return document.paperOnly && !byTeam ? { refusal: 'paperOnly' } : { version, facts };
}

/** What the participant flow learns about the person's part: null where it is not known. */
export function situationAnswer({
	unlocked,
	participation,
	facts,
	birthdayKnown,
	placeholders
}: {
	unlocked: boolean;
	participation: ParticipationKind | undefined;
	facts: DocumentFacts | undefined;
	birthdayKnown: boolean;
	placeholders: Readonly<Record<string, string>>;
}) {
	return {
		unlocked,
		participation: participation ?? null,
		minor: facts?.minor ?? null,
		birthdayKnown,
		placeholders
	};
}

/** Why a signature with these facts is refused, if it is: checked in this order. */
export function signingRefusal({
	outdated,
	detailsComplete,
	answersValid,
	nameMatches
}: {
	/** The person signed another version than the current one. */
	outdated: boolean;
	/** The birthday and every detail the document prints are known. */
	detailsComplete: boolean;
	answersValid: boolean;
	nameMatches: boolean;
}): 'outdated' | 'details' | 'answers' | 'name' | undefined {
	if (outdated) return 'outdated';
	if (!detailsComplete) return 'details';
	if (!answersValid) return 'answers';
	return nameMatches ? undefined : 'name';
}
