import { callManagementApi, managementApiConfigured } from '#api/services/oidc/managementApi';
import { logger } from '#lib/logger';

/**
 * What the identity provider (Logto) stores about the person, read through its Management API
 * with the machine-to-machine credentials (`OIDC_M2M_*`): the account, its linked logins, its
 * second factors (without their secrets) and its sign-in log. The account's id there is the
 * user's id here (`sub`).
 *
 * The export does not fail without it: `available: false` says why, and the report tells the
 * person their data at the provider could not be read this time.
 */
export type IdentityProviderData =
	| {
			available: true;
			account: unknown;
			mfaVerifications: unknown;
			logs: unknown[];
			/** Whether the log had more entries than `MAX_LOG_PAGES` reads. */
			logsTruncated: boolean;
	  }
	| { available: false; reason: string };

const LOG_PAGE_SIZE = 100;
/** At most this many pages of the sign-in log (10,000 entries). */
const MAX_LOG_PAGES = 100;

/**
 * Keys whose values are secrets, wherever they appear in an answer: password hashes, tokens, TOTP
 * secrets and backup codes. The export keeps the key and says what was there.
 */
const SECRET_KEY = /password|secret|token|code_?verifier|backup_?codes?|^codes$|credential/i;

export const REMOVED_SECRET = '[secret removed]';

/** The answer without its secrets (`SECRET_KEY`), at any depth. */
export function withoutSecrets(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(withoutSecrets);
	if (value === null || typeof value !== 'object') return value;
	return Object.fromEntries(
		Object.entries(value).map(([key, inner]) => [
			key,
			SECRET_KEY.test(key) && inner !== null && typeof inner !== 'boolean'
				? REMOVED_SECRET
				: withoutSecrets(inner)
		])
	);
}

function isAccountOf(body: unknown, userId: string) {
	return typeof body === 'object' && body !== null && 'id' in body && body.id === userId;
}

async function readJson(path: string) {
	const response = await callManagementApi({ path });
	if (!response.ok) throw new Error(`GET ${path} answered ${response.status}`);
	// a missing count is an unknown one (NaN), not zero: then pages are read until a short one
	const total = response.headers.get('total-number');
	return { body: await response.json(), total: total === null ? Number.NaN : Number(total) };
}

/** Reads it all; never throws. */
export async function identityProviderData(userId: string): Promise<IdentityProviderData> {
	if (!managementApiConfigured()) {
		return { available: false, reason: 'The Management API credentials are not configured.' };
	}
	const user = encodeURIComponent(userId);
	try {
		const [account, mfaVerifications] = await Promise.all([
			readJson(`/users/${user}?includeSsoIdentities=true`),
			readJson(`/users/${user}/mfa-verifications`)
		]);
		// anything but their account (a provider without this API answers something else) is no answer
		if (!isAccountOf(account.body, userId)) {
			throw new Error('The provider answered no account for this user.');
		}
		if (!Array.isArray(mfaVerifications.body)) {
			throw new Error('The provider answered no list of second factors.');
		}
		const logs: unknown[] = [];
		let logsTruncated = false;
		for (let page = 1; ; page++) {
			const { body, total } = await readJson(
				`/logs?userId=${user}&page=${page}&page_size=${LOG_PAGE_SIZE}`
			);
			if (!Array.isArray(body)) throw new Error('The provider answered no list of log entries.');
			const entries: unknown[] = body;
			logs.push(...entries);
			const done =
				entries.length < LOG_PAGE_SIZE || (Number.isFinite(total) && logs.length >= total);
			if (done) break;
			if (page === MAX_LOG_PAGES) {
				logsTruncated = true;
				break;
			}
		}
		return {
			available: true,
			account: withoutSecrets(account.body),
			mfaVerifications: withoutSecrets(mfaVerifications.body),
			logs: logs.map(withoutSecrets),
			logsTruncated
		};
	} catch (error) {
		logger.warn('Reading the identity provider for a data export failed', error);
		return {
			available: false,
			reason: error instanceof Error ? error.message : 'The identity provider could not be read.'
		};
	}
}
