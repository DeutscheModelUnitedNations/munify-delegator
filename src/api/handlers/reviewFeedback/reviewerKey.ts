/**
 * The anonymous parts of a rating (`reviewFeedback`): the reviewer's pseudonym and the week.
 * Without imports, so the dev seed computes them the same way.
 */

const textEncoder = new TextEncoder();

/**
 * The reviewer's pseudonym in one conference: HMAC-SHA-256 (hex) of conference and reviewer under
 * a key derived from `secret`. The same reviewer gets the same key within a conference and an
 * unrelated one in the next; without the secret nobody can tell whose it is.
 */
export async function reviewerKeyOf({
	secret,
	conferenceId,
	reviewerId
}: {
	secret: string;
	conferenceId: string;
	reviewerId: string;
}) {
	const base = await crypto.subtle.importKey(
		'raw',
		textEncoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	// a key of its own, so the hashes say nothing about other uses of the secret
	const derived = await crypto.subtle.sign('HMAC', base, textEncoder.encode('review-feedback'));
	const key = await crypto.subtle.importKey(
		'raw',
		derived,
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const signature = await crypto.subtle.sign(
		'HMAC',
		key,
		textEncoder.encode(`${conferenceId}:${reviewerId}`)
	);
	return Buffer.from(signature).toString('hex');
}

/** The short code a reviewer key is shown as: `R-` and its first six hex digits. */
export function reviewerCodeOf(reviewerKey: string) {
	return `R-${reviewerKey.slice(0, 6).toUpperCase()}`;
}

/** The Monday (UTC) of the week `date` falls in, at midnight: all a rating keeps of its time. */
export function weekOf(date: Date) {
	const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
	const sinceMonday = (day.getUTCDay() + 6) % 7;
	day.setUTCDate(day.getUTCDate() - sinceMonday);
	return day;
}
