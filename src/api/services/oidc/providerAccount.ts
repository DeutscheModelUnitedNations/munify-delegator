import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { OIDC_ROLE_MAP } from '$app/env/private';
import { callManagementApi, forgetAccountState, responseError } from './managementApi';
import { LINK_ROLE, type OidcRole } from './oidcRoles';
import { appRolesOf } from './roleClaims';

/**
 * A person's login at the identity provider (Logto), read and changed through its Management API
 * for the team (`#api/handlers/accountManagement`). Checks no permissions. Every function throws a
 * `ProviderAccountError` when the provider refuses or cannot be asked.
 */

export class ProviderAccountError extends Error {
	constructor(
		message: string,
		/** The account is not at the provider (anymore). */
		readonly gone = false,
		/** The provider's error code, e.g. `password_policy.expiration_not_enabled`. */
		readonly providerCode?: string
	) {
		super(message);
	}
}

const FACTOR_TYPES = [
	'Totp',
	'WebAuthn',
	'BackupCode',
	'EmailVerificationCode',
	'PhoneVerificationCode'
] as const;

const accountSchema = z.object({
	id: z.string(),
	username: z.string().nullable().catch(null),
	primaryEmail: z.string().nullable().catch(null),
	isSuspended: z.boolean().catch(false),
	hasPassword: z.boolean().optional().catch(undefined),
	lastSignInAt: z.number().nullable().catch(null),
	createdAt: z.number().optional().catch(undefined),
	identities: z.record(z.string(), z.unknown()).catch({}),
	ssoIdentities: z
		.array(z.object({ issuer: z.string().catch(''), identityId: z.string().catch('') }))
		.optional()
		.catch(undefined)
});

const factorSchema = z.object({
	id: z.string(),
	type: z.enum(FACTOR_TYPES),
	createdAt: z.string().optional().catch(undefined),
	lastUsedAt: z.string().optional().catch(undefined),
	name: z.string().optional().catch(undefined),
	agent: z.string().optional().catch(undefined),
	remainCodes: z.number().optional().catch(undefined)
});

const logSchema = z.object({
	id: z.string(),
	key: z.string(),
	createdAt: z.number(),
	payload: z
		.object({
			result: z.enum(['Success', 'Error']).catch('Error'),
			userAgent: z.string().optional().catch(undefined),
			userAgentParsed: z
				.object({
					browser: z.object({ name: z.string().optional() }).optional(),
					os: z.object({ name: z.string().optional() }).optional(),
					device: z.object({ type: z.string().optional() }).optional()
				})
				.optional()
				.catch(undefined)
		})
		.catch({ result: 'Error' })
});

const sessionsSchema = z.object({
	sessions: z.array(z.object({ payload: z.object({ uid: z.string() }) }))
});

export type ProviderFactor = z.infer<typeof factorSchema>;

export interface SignInEvent {
	id: string;
	/** Logto's log key, e.g. `Interaction.SignIn.Submit`. */
	key: string;
	at: Date;
	success: boolean;
	/** Browser and system, never the address it came from. */
	device: string | null;
}

/** How many sign-in events the card shows. */
const SIGN_IN_EVENTS = 30;

async function readJson({ path, what }: { path: string; what: string }): Promise<unknown> {
	const response = await callManagementApi({ path }).catch((error: unknown) => {
		throw new ProviderAccountError(`${what}: ${String(error)}`);
	});
	if (!response.ok) throw await refusal({ what, response });
	return response.json();
}

async function change({
	path,
	method,
	body,
	what
}: {
	path: string;
	method: 'PATCH' | 'DELETE';
	body?: unknown;
	what: string;
}) {
	const response = await callManagementApi({ path, method, body }).catch((error: unknown) => {
		throw new ProviderAccountError(`${what}: ${String(error)}`);
	});
	if (!response.ok) throw await refusal({ what, response });
}

/** The provider's refusal, telling an account that is gone from everything else. */
async function refusal({ what, response }: { what: string; response: Response }) {
	const body: unknown = await response
		.clone()
		.json()
		.catch(() => undefined);
	const code =
		typeof body === 'object' && body !== null && 'code' in body ? String(body.code) : undefined;
	const error = await responseError({ what, response });
	return new ProviderAccountError(
		error.message,
		response.status === 404 && !!code?.startsWith('entity.not'),
		code
	);
}

const userPath = (userId: string) => `/users/${encodeURIComponent(userId)}`;

/** Everything the team sees of the login: the account, its second factors and recent sign-ins. */
export async function readProviderAccount(userId: string) {
	const user = userPath(userId);
	const [account, factors, logs] = await Promise.all([
		readJson({ path: `${user}?includeSsoIdentities=true`, what: 'reading the account' }),
		readJson({ path: `${user}/mfa-verifications`, what: 'reading its second factors' }),
		readJson({
			path: `/logs?userId=${encodeURIComponent(userId)}&page_size=100`,
			what: 'reading its log'
		})
	]);
	const parsedAccount = accountSchema.safeParse(account);
	if (!parsedAccount.success || parsedAccount.data.id !== userId) {
		throw new ProviderAccountError('the provider answered no account for this user');
	}
	return {
		account: parsedAccount.data,
		factors: parseList({ value: factors, schema: factorSchema }),
		signIns: signInEvents(parseList({ value: logs, schema: logSchema }))
	};
}

function parseList<T>({ value, schema }: { value: unknown; schema: z.ZodType<T> }): T[] {
	if (!Array.isArray(value)) return [];
	return value.flatMap((entry) => {
		const parsed = schema.safeParse(entry);
		return parsed.success ? [parsed.data] : [];
	});
}

/**
 * The sign-ins among the provider's log entries (it also logs token refreshes and the like):
 * interactions only, newest first.
 */
export function signInEvents(logs: z.infer<typeof logSchema>[]): SignInEvent[] {
	return logs
		.filter((log) => log.key.startsWith('Interaction.'))
		.sort((a, b) => b.createdAt - a.createdAt)
		.slice(0, SIGN_IN_EVENTS)
		.map((log) => ({
			id: log.id,
			key: log.key,
			at: new Date(log.createdAt),
			success: log.payload.result === 'Success',
			device: deviceOf(log.payload)
		}));
}

/** "Firefox, Windows" from what the provider parsed, else from the user agent itself. */
export function deviceOf(payload: {
	userAgent?: string;
	userAgentParsed?: { browser?: { name?: string }; os?: { name?: string } };
}): string | null {
	const parsed = [payload.userAgentParsed?.browser?.name, payload.userAgentParsed?.os?.name].filter(
		(part): part is string => !!part
	);
	if (parsed.length) return parsed.join(', ');
	const agent = payload.userAgent;
	if (!agent) return null;
	const browser =
		[
			['Edg/', 'Edge'],
			['OPR/', 'Opera'],
			['Firefox/', 'Firefox'],
			['Chrome/', 'Chrome'],
			['Safari/', 'Safari']
		].find(([marker]) => agent.includes(marker!))?.[1] ?? null;
	const os =
		[
			['iPhone', 'iOS'],
			['iPad', 'iPadOS'],
			['Android', 'Android'],
			['Windows', 'Windows'],
			['Mac OS X', 'macOS'],
			['Linux', 'Linux']
		].find(([marker]) => agent.includes(marker!))?.[1] ?? null;
	const known = [browser, os].filter((part): part is string => !!part);
	return known.length ? known.join(', ') : agent.slice(0, 80);
}

const roleSchema = z.object({ name: z.string() });

/** How many of an account's roles one page of the provider's answer holds. */
const ROLES_PAGE_SIZE = 100;
/** More roles than this on one account is no account the app knows. */
const ROLES_MAX_PAGES = 10;

/** The provider's answer for an endpoint oidc-mock does not serve (`oidc-mock` ≤ 0.3: the roles). */
const MOCK_HAS_NO_ENDPOINT = 'oidc_mock.no_endpoint';

/**
 * The system roles (`OIDC_ROLE_MAP`) the account holds at the provider now: its user roles, by
 * name, as the role claim of its next sign-in would carry them. `undefined` where the provider is
 * oidc-mock, which serves no roles (the roles stored at sign-in, `user.systemRoles`, then decide).
 */
export async function providerSystemRoles(userId: string): Promise<OidcRole[] | undefined> {
	const names: string[] = [];
	for (let page = 1; page <= ROLES_MAX_PAGES; page++) {
		let answer: unknown;
		try {
			answer = await readJson({
				path: `${userPath(userId)}/roles?page=${page}&page_size=${ROLES_PAGE_SIZE}`,
				what: 'reading its roles'
			});
		} catch (error) {
			if (error instanceof ProviderAccountError && error.providerCode === MOCK_HAS_NO_ENDPOINT) {
				return undefined;
			}
			throw error;
		}
		if (!Array.isArray(answer)) throw new ProviderAccountError('the provider answered no roles');
		names.push(...parseList({ value: answer, schema: roleSchema }).map((role) => role.name));
		if (answer.length < ROLES_PAGE_SIZE) {
			return appRolesOf({ names, roleMap: OIDC_ROLE_MAP }).filter((role) => role !== LINK_ROLE);
		}
	}
	throw new ProviderAccountError('the account holds more roles than can be read');
}

/** Whether the provider can make a password expire (Logto's password expiration policy). */
export async function passwordExpirationEnabled() {
	const experience = await readJson({
		path: '/sign-in-exp',
		what: 'reading the sign-in experience'
	});
	const parsed = z
		.object({ passwordExpiration: z.object({ enabled: z.boolean() }) })
		.safeParse(experience);
	return parsed.success && parsed.data.passwordExpiration.enabled;
}

/**
 * Gives the account `password` and asks for a new one at the next sign-in. `onSet` runs once the
 * password is set, before it is made to expire, which can still fail.
 */
export async function setTemporaryPassword({
	userId,
	password,
	onSet
}: {
	userId: string;
	password: string;
	onSet?: () => void;
}) {
	const user = userPath(userId);
	await change({
		path: `${user}/password`,
		method: 'PATCH',
		body: { password },
		what: 'setting the password'
	});
	onSet?.();
	await change({
		path: `${user}/password/expiration`,
		method: 'PATCH',
		body: { isExpired: true },
		what: 'expiring the password'
	});
}

export async function removeFactor({ userId, factorId }: { userId: string; factorId: string }) {
	await change({
		path: `${userPath(userId)}/mfa-verifications/${encodeURIComponent(factorId)}`,
		method: 'DELETE',
		what: 'removing the second factor'
	});
}

export async function unlinkIdentity({ userId, target }: { userId: string; target: string }) {
	await change({
		path: `${userPath(userId)}/identities/${encodeURIComponent(target)}`,
		method: 'DELETE',
		what: 'unlinking the login'
	});
}

export async function setSuspended({ userId, suspended }: { userId: string; suspended: boolean }) {
	await change({
		path: `${userPath(userId)}/is-suspended`,
		method: 'PATCH',
		body: { isSuspended: suspended },
		what: suspended ? 'suspending the account' : 'unsuspending the account'
	});
	forgetAccountState(userId);
}

/**
 * Ends every session of the account at the provider and revokes the grants of every app, so no
 * app can refresh its tokens. A session started while it works is ended too: it reads the list
 * again until it comes back empty, giving up after a few rounds. An access token an app already
 * holds stays valid until it expires (the provider's access token lifetime): apps that only check
 * tokens locally, as this one does, notice at the next refresh. `onEnded` counts the sessions
 * ended so far.
 */
export async function signOutEverywhere(userId: string, onEnded?: (ended: number) => void) {
	const user = userPath(userId);
	let ended = 0;
	for (let round = 0; round < SIGN_OUT_ROUNDS; round++) {
		const parsed = sessionsSchema.safeParse(
			await readJson({ path: `${user}/sessions`, what: 'reading the sessions' })
		);
		if (!parsed.success) {
			throw new ProviderAccountError('the provider answered no list of sessions');
		}
		if (parsed.data.sessions.length === 0) return ended;
		for (const session of parsed.data.sessions) {
			await change({
				path: `${user}/sessions/${encodeURIComponent(session.payload.uid)}?revokeGrantsTarget=all`,
				method: 'DELETE',
				what: 'ending a session'
			});
			ended++;
			onEnded?.(ended);
		}
	}
	throw new ProviderAccountError('new sessions kept starting while signing out');
}

/** How often signing out reads the sessions again before it gives up. */
const SIGN_OUT_ROUNDS = 3;

const LOWER = 'abcdefghijkmnpqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';

/**
 * A temporary password that is read out on the phone and typed once: four groups of four letters
 * and digits without look-alikes (no l/1, O/0), joined by dashes, with at least one lower-case and
 * one upper-case letter and one digit, so the usual password policies accept it.
 */
export function temporaryPassword() {
	const all = LOWER + UPPER + DIGITS;
	const pick = (from: string) => from[randomInt(from.length)]!;
	for (;;) {
		const characters = Array.from({ length: 16 }, () => pick(all));
		const hasEach = [LOWER, UPPER, DIGITS].every((set) =>
			characters.some((character) => set.includes(character))
		);
		if (!hasEach) continue;
		return [0, 4, 8, 12].map((start) => characters.slice(start, start + 4).join('')).join('-');
	}
}
