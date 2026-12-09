import { createHmac, hkdfSync, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { CERTIFICATE_SECRET } from '$app/env/private';

/**
 * The secrets of a kiosk session, none of them stored: the link that opens it on a device
 * (`claim`) and the cookie the device keeps (`device`) are `<session id>.<MAC>`, each MAC keyed
 * with its own label derived from `CERTIFICATE_SECRET`, so the table alone opens nothing and
 * the claim link does not work as a device cookie. The PIN is stored as a salted scrypt hash.
 */

export type KioskTokenKind = 'claim' | 'device';

const SEPARATOR = '.';
/** 128 bits of the MAC, base64url. */
const MAC_LENGTH = 22;

const keys = new Map<KioskTokenKind, Buffer>();

/** Derived on first use, not when the module loads (`vite build` runs without the secret). */
function keyOf(kind: KioskTokenKind) {
	let key = keys.get(kind);
	if (!key) {
		key = Buffer.from(hkdfSync('sha256', CERTIFICATE_SECRET, '', `munify-kiosk-${kind}-1`, 32));
		keys.set(kind, key);
	}
	return key;
}

function macOf({ kind, sessionId }: { kind: KioskTokenKind; sessionId: string }) {
	return createHmac('sha256', keyOf(kind))
		.update(sessionId)
		.digest('base64url')
		.slice(0, MAC_LENGTH);
}

/** The token of a session, for its claim link or its device cookie. */
export function kioskToken({ kind, sessionId }: { kind: KioskTokenKind; sessionId: string }) {
	return `${sessionId}${SEPARATOR}${macOf({ kind, sessionId })}`;
}

/** The session a token names, or undefined when it is no token of that kind. */
export function sessionIdOfToken({
	kind,
	token
}: {
	kind: KioskTokenKind;
	token: string;
}): string | undefined {
	const at = token.lastIndexOf(SEPARATOR);
	if (at <= 0) return undefined;
	const sessionId = token.slice(0, at);
	const given = Buffer.from(token.slice(at + 1));
	const expected = Buffer.from(macOf({ kind, sessionId }));
	if (given.length !== expected.length || !timingSafeEqual(given, expected)) return undefined;
	return sessionId;
}

function scryptAsync({ pin, salt, length }: { pin: string; salt: Buffer; length: number }) {
	return new Promise<Buffer>((resolve, reject) =>
		scrypt(pin, salt, length, (error, key) => (error ? reject(error) : resolve(key)))
	);
}
const PIN_KEY_LENGTH = 32;

/** A salted hash of a PIN: `<salt>.<hash>`, both base64url. */
export async function hashPin(pin: string) {
	const salt = randomBytes(16);
	const hash = await scryptAsync({ pin, salt, length: PIN_KEY_LENGTH });
	return `${salt.toString('base64url')}${SEPARATOR}${hash.toString('base64url')}`;
}

/** Whether `pin` is the one `stored` was hashed from. */
export async function pinMatches({ pin, stored }: { pin: string; stored: string }) {
	const [salt, hash] = stored.split(SEPARATOR);
	if (!salt || !hash) return false;
	const expected = Buffer.from(hash, 'base64url');
	const given = await scryptAsync({
		pin,
		salt: Buffer.from(salt, 'base64url'),
		length: expected.length
	});
	return given.length === expected.length && timingSafeEqual(given, expected);
}
