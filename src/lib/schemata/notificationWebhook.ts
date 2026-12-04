import { z } from 'zod';
import { m } from '#lib/paraglide/messages';

/**
 * What a webhook to tell about papers takes (`#api/handlers/notificationWebhook/`): a name, and an
 * address and token fitting its kind. Shared by the settings form and the API, which also resolves
 * a generic webhook's host before each call.
 */

export type WebhookKind = 'CLAUDE_ROUTINE' | 'GENERIC';

/** A Claude Code routine's fire URL, as the routine's API trigger shows it. */
const ROUTINE_URL =
	/^https:\/\/api\.anthropic\.com\/v1\/claude_code\/routines\/trig_[A-Za-z0-9]+\/fire$/;

/** A routine's token: `sk-ant-oat01-…`. */
const ROUTINE_TOKEN = /^sk-ant-oat01-[A-Za-z0-9_-]+$/;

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

/** What is wrong with a change of a stored webhook of `kind`: a new URL or token that does not fit. */
export function webhookChangeIssue({
	kind,
	url,
	token
}: {
	kind: WebhookKind;
	url?: string;
	token?: string;
}) {
	return (
		(url === undefined ? undefined : webhookUrlIssue({ kind, url })) ??
		(token === undefined ? undefined : webhookTokenIssue({ kind, token }))
	);
}

/**
 * A webhook as its form enters it, checked as a whole: the URL and token have to fit its kind. When
 * changing one, an empty token keeps the stored one (`tokenRequired: false`).
 */
export function webhookFormSchema({ tokenRequired }: { tokenRequired: boolean }) {
	return z
		.looseObject({
			name: webhookNameSchema,
			kind: z.enum(['CLAUDE_ROUTINE', 'GENERIC']),
			url: z.string().trim(),
			token: z.string().trim()
		})
		.superRefine((input, issues) => {
			const urlIssue = webhookUrlIssue(input);
			if (urlIssue) issues.addIssue({ code: 'custom', path: ['url'], message: urlIssue });
			if (!tokenRequired && input.token === '') return;
			const tokenIssue = webhookTokenIssue(input);
			if (tokenIssue) issues.addIssue({ code: 'custom', path: ['token'], message: tokenIssue });
		});
}

/** A new webhook: everything given. */
export const webhookInputSchema = webhookFormSchema({ tokenRequired: true });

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

const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

/** 4 or 6 for an IP address written as such, 0 for anything else (as `node:net`'s `isIP`). */
export function ipVersion(address: string) {
	if (IPV4.test(address)) return 4;
	return address.includes(':') && /^[0-9a-f:.]+$/i.test(address) ? 6 : 0;
}

/** Whether an IP address (v4 or v6) is one only the network inside reaches. */
export function isPrivateAddress(address: string) {
	const version = ipVersion(address);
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
	if (ipVersion(host)) return isPrivateAddress(host);
	return (
		host === 'localhost' ||
		host.endsWith('.localhost') ||
		host.endsWith('.local') ||
		host.endsWith('.internal') ||
		!host.includes('.')
	);
}

/** A paper a webhook tells of. */

/**
 * What a change of a webhook sends (`updateNotificationWebhook`): only the fields that differ
 * from what is stored, the token only when one was entered.
 */
export function webhookChangeOf({
	stored,
	entered
}: {
	stored: { name: string; url: string };
	entered: { name: string; url: string; token: string };
}) {
	return {
		name: entered.name === stored.name ? undefined : entered.name,
		url: entered.url === stored.url ? undefined : entered.url,
		token: entered.token === '' ? undefined : entered.token
	};
}
