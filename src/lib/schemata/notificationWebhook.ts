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

/** The scheme and host of a webhook's address, without the path or query that may carry a secret. */
export function webhookOriginOf(url: string) {
	try {
		return new URL(url).origin;
	} catch {
		return '';
	}
}

/** A new webhook: everything given. */
export const webhookInputSchema = webhookFormSchema({ tokenRequired: true });

/**
 * The IPv4 ranges nobody outside reaches, as [first address, prefix length]: this network,
 * private, shared (carrier-grade NAT), loopback, link-local, IETF protocol assignments,
 * benchmarking, multicast and reserved.
 */
const PRIVATE_IPV4: readonly [string, number][] = [
	['0.0.0.0', 8],
	['10.0.0.0', 8],
	['100.64.0.0', 10],
	['127.0.0.0', 8],
	['169.254.0.0', 16],
	['172.16.0.0', 12],
	['192.0.0.0', 24],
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

/** An IPv6 address with a dotted IPv4 tail (`::ffff:1.2.3.4`) written in hex words only. */
function withoutIpv4Tail(address: string) {
	const tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(address);
	if (!tail?.[1]) return address;
	if (!IPV4.test(tail[1])) return undefined;
	const value = ipv4Number(tail[1]);
	const high = Math.floor(value / 0x10000).toString(16);
	return `${address.slice(0, tail.index)}${high}:${(value % 0x10000).toString(16)}`;
}

const HEX_WORD = /^[0-9a-f]{1,4}$/;

/** The eight 16-bit words of an IPv6 address, however it is written; undefined when it is none. */
export function ipv6Words(address: string): number[] | undefined {
	const text = withoutIpv4Tail(address.toLowerCase());
	const halves = text?.split('::') ?? [];
	if (halves.length < 1 || halves.length > 2) return undefined;
	const [head, rest] = halves.map((half) => (half ? half.split(':') : []));
	const gap = halves.length === 2 ? 8 - (head?.length ?? 0) - (rest?.length ?? 0) : 0;
	const words = [...(head ?? []), ...Array.from({ length: gap }, () => '0'), ...(rest ?? [])];
	if (words.length !== 8 || !words.every((word) => HEX_WORD.test(word))) return undefined;
	return words.map((word) => parseInt(word, 16));
}

/** The IPv4 address two 16-bit words hold. */
const ipv4Of = (high: number, low: number) =>
	[Math.floor(high / 256), high % 256, Math.floor(low / 256), low % 256].join('.');

const allZero = (words: readonly number[]) => words.every((word) => word === 0);

/**
 * The IPv4 address an IPv6 address stands for, which decides for it: unspecified, loopback,
 * compatible and mapped (`::a.b.c.d`, `::ffff:a.b.c.d`), NAT64 (`64:ff9b::/96`), 6to4 (`2002::/16`).
 */
function embeddedIpv4(words: readonly number[]) {
	const [w0 = 0, w1 = 0, w2 = 0, , , w5 = 0, w6 = 0, w7 = 0] = words;
	if (allZero(words.slice(0, 5)) && (w5 === 0 || w5 === 0xffff)) return ipv4Of(w6, w7);
	if (w0 === 0x64 && w1 === 0xff9b && allZero(words.slice(2, 6))) return ipv4Of(w6, w7);
	if (w0 === 0x2002) return ipv4Of(w1, w2);
	return undefined;
}

/**
 * The IPv6 ranges nobody outside reaches, as [first word, mask of it]: Teredo (`2001::/32`, its
 * second word 0, checked apart), unique local (`fc00::/7`), link-local (`fe80::/10`), multicast.
 */
const PRIVATE_IPV6_FIRST_WORD: readonly [number, number][] = [
	[0xfc00, 0xfe00],
	[0xfe80, 0xffc0],
	[0xff00, 0xff00]
];

function isPrivateIpv6(words: readonly number[]) {
	const embedded = embeddedIpv4(words);
	if (embedded) return isPrivateIpv4(embedded);
	const [w0 = 0, w1 = 0] = words;
	if (w0 === 0x2001 && w1 === 0) return true;
	return PRIVATE_IPV6_FIRST_WORD.some(
		([first, mask]) => Math.floor(w0 / (0x10000 - mask)) === Math.floor(first / (0x10000 - mask))
	);
}

/** Whether an IP address (v4 or v6) is one only the network inside reaches. */
export function isPrivateAddress(address: string) {
	const version = ipVersion(address);
	if (version === 4) return isPrivateIpv4(address);
	if (version !== 6) return true;
	const words = ipv6Words(address);
	return words ? isPrivateIpv6(words) : true;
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
