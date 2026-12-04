import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { webhookRequest, type WebhookPayload } from './webhookRules';
import {
	isPrivateAddress,
	isPrivateHost,
	type WebhookKind
} from '#lib/schemata/notificationWebhook';

/**
 * Calls a webhook: one POST, given 15 seconds. A generic webhook's host is resolved first and
 * refused when it leads into a private network, so a webhook cannot reach inside ours. The answer
 * as it came; `status` 0 when nobody answered.
 */

const TIMEOUT_MS = 15_000;
/** How much of an answer is kept: enough for a routine's session and an error message. */
const BODY_LIMIT = 4096;

export interface WebhookAnswer {
	status: number;
	body: string;
	retryAfter: string | null;
}

/** Whether every address the host resolves to is reachable from outside. */
async function resolvesPublicly(hostname: string) {
	const host = hostname.replace(/^\[|\]$/g, '');
	if (isPrivateHost(host)) return false;
	if (isIP(host)) return true;
	try {
		const addresses = await lookup(host, { all: true });
		return addresses.length > 0 && addresses.every(({ address }) => !isPrivateAddress(address));
	} catch {
		return false;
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
	payload: WebhookPayload;
}): Promise<WebhookAnswer> {
	if (kind === 'GENERIC' && !(await resolvesPublicly(new URL(url).hostname))) {
		return { status: 0, body: 'The host leads into a private network.', retryAfter: null };
	}
	const { headers, body } = webhookRequest({ kind, token, payload });
	try {
		const response = await fetch(url, {
			method: 'POST',
			headers,
			body,
			redirect: 'manual',
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		const text = (await response.text()).slice(0, BODY_LIMIT);
		return { status: response.status, body: text, retryAfter: response.headers.get('retry-after') };
	} catch (error) {
		return {
			status: 0,
			body: error instanceof Error ? error.message : 'unreachable',
			retryAfter: null
		};
	}
}
