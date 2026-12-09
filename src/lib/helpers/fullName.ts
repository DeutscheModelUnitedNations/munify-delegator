/**
 * A person's name as one line: given name, then family name, as stored. Unlike `formatNames` it
 * keeps the case the person wrote.
 */
export function fullName({ givenName, familyName }: { givenName: string; familyName: string }) {
	return `${givenName} ${familyName}`;
}
