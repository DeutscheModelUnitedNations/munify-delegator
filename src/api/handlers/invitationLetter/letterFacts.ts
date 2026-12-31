import { m } from '#lib/paraglide/messages';
import type { Locale } from '#lib/paraglide/runtime';
import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
import {
	dayNumber,
	letterKindClaim,
	type InvitationLetterClaim
} from '#lib/signedCode/invitationLetterClaim';
import { fullName, type LetterFacts } from './invitationLetterText';

type Role = { nationAlpha3Code: string | null; name: string | null };

/** A person's registrations as `participantsOf` loads them, with their assigned seats. */
export type ParticipantRoles = {
	conferenceSupervisor: unknown;
	delegationMember: {
		assignedCommittee: { name: string } | null;
		delegation: { assignedRole: Role | null };
	} | null;
	singleParticipant: { assignedRole: Role | null } | null;
};

const roleName = (role: Role) =>
	role.nationAlpha3Code
		? getFullTranslatedCountryNameFromISO3Code(role.nationAlpha3Code)
		: (role.name ?? '');

/**
 * What the person does at the conference, in the current locale. A seat only once the assignment
 * is released: before, not even the person knows it.
 */
export function roleOf({
	participant,
	released
}: {
	participant: ParticipantRoles;
	released: boolean;
}) {
	if (participant.conferenceSupervisor) return m.invitationLetterRoleSupervisor();
	if (!released) return null;
	const member = participant.delegationMember;
	const role = member?.delegation.assignedRole ?? participant.singleParticipant?.assignedRole;
	if (!role) return null;
	const committee = member?.assignedCommittee?.name;
	return committee
		? m.invitationLetterRoleInCommittee({ role: roleName(role), committee })
		: roleName(role);
}

/** German for conferences held in German or without a language (as `typstLang`), else English. */
export function defaultLetterLocale(language: string | null): Locale {
	return !language || language === 'deu' || language === 'de' ? 'de' : 'en';
}

/** What the QR code states: the letter in short, checkable by anybody (`/validateInvitationLetter`). */
export function letterClaim(facts: LetterFacts): InvitationLetterClaim {
	return {
		t: facts.conference.longTitle?.trim() || facts.conference.title,
		s: facts.conference.startConference.getTime(),
		e: facts.conference.endConference.getTime(),
		r: fullName(facts.recipient),
		g: facts.signer.name,
		p: facts.people.map((person) =>
			person.birthday ? [fullName(person), dayNumber(person.birthday)] : [fullName(person)]
		),
		...letterKindClaim(facts.kind)
	};
}
