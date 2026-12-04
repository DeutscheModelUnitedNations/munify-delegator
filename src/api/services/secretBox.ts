import { CERTIFICATE_SECRET } from '$app/env/private';

/**
 * A secret at rest (a Slack bot token, a webhook's token). The database holds it encrypted
 * (AES-256-GCM) under a key derived from `CERTIFICATE_SECRET` with a label per kind of secret, so a
 * copy of the database alone opens nothing, and every instance agrees on the key without storing
 * one.
 */

const IV_LENGTH = 12;

/** Encryption and decryption under the key of `label`, derived on first use (not at build). */
export function createSecretBox(label: string) {
	let key: Promise<CryptoKey> | undefined;
	const boxKey = () =>
		(key ??= (async () => {
			const secret = await crypto.subtle.importKey(
				'raw',
				new TextEncoder().encode(CERTIFICATE_SECRET),
				{ name: 'HMAC', hash: 'SHA-256' },
				false,
				['sign']
			);
			const bytes = await crypto.subtle.sign('HMAC', secret, new TextEncoder().encode(label));
			return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
		})());

	return {
		async seal(plain: string) {
			const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
			const sealed = await crypto.subtle.encrypt(
				{ name: 'AES-GCM', iv },
				await boxKey(),
				new TextEncoder().encode(plain)
			);
			return Buffer.concat([iv, new Uint8Array(sealed)]).toString('base64');
		},
		async open(ciphertext: string) {
			const bytes = new Uint8Array(Buffer.from(ciphertext, 'base64'));
			const opened = await crypto.subtle.decrypt(
				{ name: 'AES-GCM', iv: bytes.subarray(0, IV_LENGTH) },
				await boxKey(),
				bytes.subarray(IV_LENGTH)
			);
			return new TextDecoder().decode(opened);
		}
	};
}
