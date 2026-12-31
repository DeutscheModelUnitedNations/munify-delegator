import { isPersonName } from './personName';

/**
 * Name and birthday decide about age limits and guardians' consent and stand on documents and
 * certificates, so once a person is registered for a conference only the team changes them.
 */
const IDENTITY_FIELDS = ['givenName', 'familyName', 'birthday'] as const;

export type IdentityField = (typeof IDENTITY_FIELDS)[number];

export type Identity = {
	givenName?: string | null;
	familyName?: string | null;
	birthday?: Date | string | null;
};

/**
 * The fields of a registered person's identity that are settled. One left empty, or a name the
 * profile form refuses (it asks for a valid one before anything else), is still theirs to fill in.
 */
export function settledIdentityFields(stored: Identity): IdentityField[] {
	return IDENTITY_FIELDS.filter((field) =>
		field === 'birthday' ? !!stored.birthday : isPersonName(stored[field] ?? '')
	);
}

const nameText = (name: string) => name.normalize('NFC').trim().replace(/\s+/g, ' ');
const dayText = (day: Date | string) => new Date(day).toISOString().slice(0, 10);

/**
 * The settled fields `changes` would give another value. The profile form sends every field with
 * each save, so an unchanged one is no change.
 */
export function changedSettledFields({
	stored,
	changes
}: {
	stored: Identity;
	changes: Identity;
}): IdentityField[] {
	return settledIdentityFields(stored).filter((field) => {
		const before = stored[field];
		const after = changes[field];
		if (!before || after === undefined || after === null) return false;
		if (field === 'birthday') return dayText(before) !== dayText(after);
		return nameText(String(before)) !== nameText(String(after));
	});
}
