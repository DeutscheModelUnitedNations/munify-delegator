import { client } from '#lib/api/rumbleClient/client';
import { logger } from '#lib/logger';
import { verifySignedCode, type SignedCodeKeys } from '#lib/signedCode/signedCode';
import {
	dayOfNumber,
	letterKindOf,
	type InvitationLetterClaim
} from '#lib/signedCode/invitationLetterClaim';
import type { LetterKind } from '#lib/helpers/letterKinds';

/** What a genuine letter states, as the page shows it. */
export function letterFacts({
	letter,
	issuedAt,
	kind
}: {
	letter: InvitationLetterClaim;
	issuedAt: number;
	kind: LetterKind;
}) {
	return {
		kind,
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
	const kind =
		checked.valid && checked.claims.kind === 'invitationLetter'
			? letterKindOf(checked.claims.letter)
			: undefined;
	if (checked.valid && checked.claims.kind === 'invitationLetter' && kind) {
		return letterFacts({ ...checked.claims, kind });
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
