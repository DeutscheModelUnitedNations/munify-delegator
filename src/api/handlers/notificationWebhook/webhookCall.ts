import { lookup as dnsLookup } from 'node:dns';
import { request } from 'node:https';
import type { LookupFunction } from 'node:net';
import { webhookRequest, type AnyWebhookPayload } from './webhookRules';
import {
	isPrivateAddress,
	isPrivateHost,
	type WebhookKind
} from '#lib/schemata/notificationWebhook';

/**
 * Calls a webhook: one POST, given 15 seconds, its answer read up to 4 KiB. A generic webhook
 * connects only to addresses its host resolved to that lie outside private networks
 * (`publicLookup`, the same resolution the connection uses), so a webhook cannot reach inside
 * ours. The answer as it came; `status` 0 when nobody answered.
 */

const TIMEOUT_MS = 15_000;
/** How much of an answer is kept: enough for a routine's session and an error message. */
const BODY_LIMIT = 4096;
const PRIVATE_NETWORK = 'The host leads into a private network.';

export interface WebhookAnswer {
	status: number;
	body: string;
	retryAfter: string | null;
}

/**
 * Resolves a host for the connection, refusing it when any of its addresses is private: the
 * connection is made to what this answers, so a name cannot resolve publicly for a check and
 * privately for the call.
 */
export const publicLookup: LookupFunction = (hostname, options, callback) => {
	dnsLookup(hostname, { all: true }, (error, addresses) => {
		if (error) return callback(error, '');
		const [first] = addresses;
		if (!first || addresses.some(({ address }) => isPrivateAddress(address))) {
			return callback(new Error(PRIVATE_NETWORK), '');
		}
		if (options.all) return callback(null, addresses);
		callback(null, first.address, first.family);
	});
};

/** At most `BODY_LIMIT` bytes of an answer, the rest left unread. */
async function readLimited(stream: AsyncIterable<Uint8Array>) {
	const chunks: Uint8Array[] = [];
	let size = 0;
	for await (const chunk of stream) {
		chunks.push(chunk);
		size += chunk.byteLength;
		if (size >= BODY_LIMIT) break;
	}
	return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, BODY_LIMIT));
}

const unanswered = (error: unknown): WebhookAnswer => ({
	status: 0,
	body: error instanceof Error ? error.message : 'unreachable',
	retryAfter: null
});

/** A generic webhook's POST, connected through `publicLookup`; redirects are not followed. */
function postPinned({
	url,
	headers,
	body
}: {
	url: string;
	headers: Record<string, string>;
	body: string;
}): Promise<WebhookAnswer> {
	return new Promise((resolve) => {
		const call = request(
			url,
			{ method: 'POST', headers, lookup: publicLookup, signal: AbortSignal.timeout(TIMEOUT_MS) },
			(response) => {
				readLimited(response).then(
					(text) =>
						resolve({
							status: response.statusCode ?? 0,
							body: text,
							retryAfter: response.headers['retry-after'] ?? null
						}),
					(error: unknown) => resolve(unanswered(error))
				);
			}
		);
		call.on('error', (error) => resolve(unanswered(error)));
		call.end(body);
	});
}

/** A routine's POST to the Anthropic API, whose host is fixed. */
async function postRoutine({
	url,
	headers,
	body
}: {
	url: string;
	headers: Record<string, string>;
	body: string;
}): Promise<WebhookAnswer> {
	try {
		const response = await fetch(url, {
			method: 'POST',
			headers,
			body,
			redirect: 'manual',
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		const text = response.body ? await readLimited(response.body) : '';
		return { status: response.status, body: text, retryAfter: response.headers.get('retry-after') };
	} catch (error) {
		return unanswered(error);
	}
}

export async function callWebhook({
	kind,
	url,
	token,
	payload
}: {
	kind: WebhookKind;
	url: string;
	token: string;
	payload: AnyWebhookPayload;
}): Promise<WebhookAnswer> {
	const { headers, body } = webhookRequest({ kind, token, payload });
	if (kind === 'CLAUDE_ROUTINE') return postRoutine({ url, headers, body });
	// an address written as such is never looked up: it is checked here
	if (isPrivateHost(new URL(url).hostname)) return unanswered(new Error(PRIVATE_NETWORK));
	return postPinned({ url, headers, body });
}
