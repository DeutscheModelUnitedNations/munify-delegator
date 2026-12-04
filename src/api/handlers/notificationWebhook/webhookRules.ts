import { z } from 'zod';
import { isIP } from 'node:net';
import { m } from '#lib/paraglide/messages';

/**
 * What a webhook is and how it is called, the pure part: which addresses and tokens it takes, the
 * request it makes, and what an answer means. `webhookCall.ts` sends it.
 */

export type WebhookKind = 'CLAUDE_ROUTINE' | 'GENERIC';

/** A Claude Code routine's fire URL, as the routine's API trigger shows it. */
const ROUTINE_URL =
	/^https:\/\/api\.anthropic\.com\/v1\/claude_code\/routines\/trig_[A-Za-z0-9]+\/fire$/;

/** A routine's token: `sk-ant-oat01-…`. */
const ROUTINE_TOKEN = /^sk-ant-oat01-[A-Za-z0-9_-]+$/;

/** The longest `text` a routine takes. */
export const ROUTINE_TEXT_LIMIT = 65_536;

export const webhookNameSchema = z
	.string()
	.trim()
	.min(1, { error: () => m.webhookNameMissing() })
	.max(80, { error: () => m.webhookNameTooLong({ max: 80 }) });

/** A token: printable, without spaces, as long as tokens get. */
const tokenSchema = z
	.string()
	.trim()
	.min(8, { error: () => m.webhookTokenMalformed() })
	.max(2048, { error: () => m.webhookTokenMalformed() })
	.regex(/^[\x21-\x7e]+$/, { error: () => m.webhookTokenMalformed() });

/** Whether `url` is what a webhook of `kind` may call: a routine's fire URL, or any https URL. */
export function webhookUrlIssue({ kind, url }: { kind: WebhookKind; url: string }) {
	if (kind === 'CLAUDE_ROUTINE') {
		return ROUTINE_URL.test(url) ? undefined : m.webhookRoutineUrlMalformed();
	}
	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		return m.webhookUrlMalformed();
	}
	if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
		return m.webhookUrlMalformed();
	}
	return isPrivateHost(parsed.hostname) ? m.webhookUrlPrivate() : undefined;
}

/** Whether `token` fits a webhook of `kind`. */
export function webhookTokenIssue({ kind, token }: { kind: WebhookKind; token: string }) {
	if (!tokenSchema.safeParse(token).success) return m.webhookTokenMalformed();
	if (kind === 'CLAUDE_ROUTINE' && !ROUTINE_TOKEN.test(token))
		return m.webhookRoutineTokenMalformed();
	return undefined;
}

/** A new webhook, checked as a whole: the URL and token have to fit its kind. */
export const webhookInputSchema = z
	.looseObject({
		name: webhookNameSchema,
		kind: z.enum(['CLAUDE_ROUTINE', 'GENERIC']),
		url: z.string().trim(),
		token: z.string().trim()
	})
	.superRefine((input, issues) => {
		const urlIssue = webhookUrlIssue(input);
		if (urlIssue) issues.addIssue({ code: 'custom', path: ['url'], message: urlIssue });
		const tokenIssue = webhookTokenIssue(input);
		if (tokenIssue) issues.addIssue({ code: 'custom', path: ['token'], message: tokenIssue });
	});

/**
 * The IPv4 ranges nobody outside reaches, as [first address, prefix length]: this network,
 * private, shared (carrier-grade NAT), loopback, link-local, benchmarking, multicast and reserved.
 */
const PRIVATE_IPV4: readonly [string, number][] = [
	['0.0.0.0', 8],
	['10.0.0.0', 8],
	['100.64.0.0', 10],
	['127.0.0.0', 8],
	['169.254.0.0', 16],
	['172.16.0.0', 12],
	['192.168.0.0', 16],
	['198.18.0.0', 15],
	['224.0.0.0', 3]
];

const ipv4Number = (address: string) =>
	address.split('.').reduce((value, octet) => value * 256 + Number(octet), 0);

/** Whether an IPv4 address lies in one of `PRIVATE_IPV4`. */
function isPrivateIpv4(address: string) {
	const value = ipv4Number(address);
	return PRIVATE_IPV4.some(([first, bits]) => {
		const size = 2 ** (32 - bits);
		return Math.floor(value / size) === Math.floor(ipv4Number(first) / size);
	});
}

/** Whether an IP address (v4 or v6) is one only the network inside reaches. */
export function isPrivateAddress(address: string) {
	const version = isIP(address);
	if (version === 4) return isPrivateIpv4(address);
	if (version !== 6) return true;
	const lower = address.toLowerCase();
	const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower);
	if (mapped?.[1]) return isPrivateIpv4(mapped[1]);
	return (
		lower === '::' ||
		lower === '::1' ||
		lower.startsWith('fc') ||
		lower.startsWith('fd') ||
		lower.startsWith('fe8') ||
		lower.startsWith('fe9') ||
		lower.startsWith('fea') ||
		lower.startsWith('feb') ||
		lower.startsWith('ff')
	);
}

/**
 * Whether a host name is one only the network inside reaches, as far as the name tells: an
 * address of such a network, `localhost` and names without a dot. Names are resolved again before
 * each call (`webhookCall.ts`).
 */
export function isPrivateHost(hostname: string) {
	const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();
	if (isIP(host)) return isPrivateAddress(host);
	return (
		host === 'localhost' ||
		host.endsWith('.localhost') ||
		host.endsWith('.local') ||
		host.endsWith('.internal') ||
		!host.includes('.')
	);
}

/** A paper a webhook tells of. */
export interface WebhookPaper {
	paperId: string;
	versionId: string;
	version: number;
	url: string;
}

/** What a webhook is told: an agenda item's papers waiting for a review. Never personal data. */
export interface WebhookPayload {
	conferenceId: string;
	conferenceTitle: string;
	agendaItemId: string;
	agendaItemTitle: string;
	committeeAbbreviation: string;
	papers: readonly WebhookPaper[];
	/** Set for the test from the settings page. */
	test?: boolean;
}

/**
 * The `text` a Claude Code routine gets: what waits and the links, one per line. The routine's own
 * prompt decides what to do with it (it arrives as `<routine-fire-payload>`).
 */
export function routineText(payload: WebhookPayload) {
	const lines = payload.test
		? [
				'MUNify DELEGATOR: test of this webhook, no papers. Do nothing but answer that the test arrived.'
			]
		: [
				`MUNify DELEGATOR: ${payload.papers.length} paper(s) waiting for a review on agenda item "${payload.agendaItemTitle}" (${payload.committeeAbbreviation}) of "${payload.conferenceTitle}".`,
				`conferenceId: ${payload.conferenceId}`,
				`agendaItemId: ${payload.agendaItemId}`,
				...payload.papers.map(
					(paper) =>
						`- ${paper.url} (paperId: ${paper.paperId}, version ${paper.version}, versionId: ${paper.versionId})`
				)
			];
	const text = lines.join('\n');
	return text.length > ROUTINE_TEXT_LIMIT ? text.slice(0, ROUTINE_TEXT_LIMIT) : text;
}

/** The HTTP request a webhook makes: a POST with the token as bearer. */
export function webhookRequest({
	kind,
	token,
	payload
}: {
	kind: WebhookKind;
	token: string;
	payload: WebhookPayload;
}): { headers: Record<string, string>; body: string } {
	const headers: Record<string, string> = {
		authorization: `Bearer ${token}`,
		'content-type': 'application/json'
	};
	if (kind === 'CLAUDE_ROUTINE') {
		return {
			headers: {
				...headers,
				'anthropic-version': '2023-06-01',
				'anthropic-beta': 'experimental-cc-routine-2026-04-01'
			},
			body: JSON.stringify({ text: routineText(payload) })
		};
	}
	return {
		headers,
		body: JSON.stringify({
			source: 'munify-delegator',
			test: payload.test ?? false,
			conferenceId: payload.conferenceId,
			agendaItemId: payload.agendaItemId,
			papers: payload.papers
		})
	};
}

/**
 * What an answer means: `SENT` (2xx), `WAIT` (429: try again after `Retry-After`), `DISABLE` (the
 * token or target is wrong for good: 400, 401, 403, 404, 410), `FAILED` (anything else, tried again
 * in a later run).
 */
export type WebhookOutcome = 'SENT' | 'WAIT' | 'DISABLE' | 'FAILED';

export function outcomeOf(status: number): WebhookOutcome {
	if (status >= 200 && status < 300) return 'SENT';
	if (status === 429) return 'WAIT';
	if ([400, 401, 403, 404, 410].includes(status)) return 'DISABLE';
	return 'FAILED';
}

const DEFAULT_WAIT_SECONDS = 60;
const MAX_WAIT_SECONDS = 6 * 3600;

/** Until when to wait after a 429: its `Retry-After` (seconds or a date), a minute without one. */
export function retryAfterOf({ header, now }: { header: string | null; now: Date }) {
	const seconds = header === null ? NaN : Number(header);
	let wait = Number.isFinite(seconds) && seconds >= 0 ? seconds : NaN;
	if (Number.isNaN(wait) && header) {
		const at = Date.parse(header);
		if (!Number.isNaN(at)) wait = Math.max(0, (at - now.getTime()) / 1000);
	}
	if (Number.isNaN(wait)) wait = DEFAULT_WAIT_SECONDS;
	return new Date(now.getTime() + Math.min(wait, MAX_WAIT_SECONDS) * 1000);
}

/** The session a routine started, from its answer; undefined for any other answer. */
export function sessionUrlOf(body: string) {
	try {
		const parsed: unknown = JSON.parse(body);
		const url = z.object({ claude_code_session_url: z.url() }).safeParse(parsed);
		return url.success ? url.data.claude_code_session_url : undefined;
	} catch {
		return undefined;
	}
}

/** Why a webhook was switched off, as its owner reads it: the status and the answer, shortened. */
export function disabledReasonOf({ status, body }: { status: number; body: string }) {
	let message = body;
	try {
		const parsed = z
			.object({ error: z.object({ message: z.string() }) })
			.safeParse(JSON.parse(body));
		if (parsed.success) message = parsed.data.error.message;
	} catch {
		// not JSON: the answer as it is
	}
	const short = message.replace(/\s+/g, ' ').trim().slice(0, 200);
	return short ? `HTTP ${status}: ${short}` : `HTTP ${status}`;
}
