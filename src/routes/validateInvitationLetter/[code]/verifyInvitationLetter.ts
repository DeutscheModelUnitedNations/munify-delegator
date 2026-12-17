import { client } from '#lib/api/rumbleClient/client';
import { logger } from '#lib/logger';
import { verifySignedCode, type SignedCodeKeys } from '#lib/signedCode/signedCode';
import { dayOfNumber, type InvitationLetterClaim } from '#lib/signedCode/invitationLetterClaim';

/** What a genuine invitation letter states, as the page shows it. */
export function letterFacts({
	letter,
	issuedAt
}: {
	letter: InvitationLetterClaim;
	issuedAt: number;
}) {
	return {
		issuedAt: new Date(issuedAt * 1000),
		recipient: letter.r,
		signer: letter.g,
		conference: letter.t,
		start: letter.s ? new Date(letter.s) : undefined,
		end: letter.e ? new Date(letter.e) : undefined,
		people: letter.p.map(([name, birthday]) => ({
			name,
			birthday: birthday === undefined ? undefined : dayOfNumber(birthday)
		}))
	};
}

export type VerifiedLetter = ReturnType<typeof letterFacts>;

/** The letter `code` states when it is genuine; undefined for anything else, forged or not ours. */
export async function checkInvitationLetter({
	code,
	keys
}: {
	code: string;
	keys: SignedCodeKeys;
}): Promise<VerifiedLetter | undefined> {
	const checked = await verifySignedCode({ text: code, keys });
	if (checked.valid && checked.claims.kind === 'invitationLetter') {
		return letterFacts(checked.claims);
	}
	logger.warn('Invitation letter verification failed', { valid: checked.valid });
	return undefined;
}

/** Checks the letter against the keys the API publishes. */
export async function verifyInvitationLetter(code: string) {
	const entries = await client.query.signedCodeKeys({ kid: true, publicKey: true });
	return checkInvitationLetter({
		code,
		keys: new Map(entries.map(({ kid, publicKey }) => [kid, publicKey]))
	});
}
