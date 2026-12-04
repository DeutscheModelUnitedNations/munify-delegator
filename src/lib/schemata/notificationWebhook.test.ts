import { describe, expect, it } from 'vitest';
import {
	ipVersion,
	ipv6Words,
	isPrivateAddress,
	isPrivateHost,
	webhookChangeIssue,
	webhookChangeOf,
	webhookFormSchema,
	webhookInputSchema,
	webhookOriginOf,
	webhookTokenIssue,
	webhookUrlIssue
} from './notificationWebhook';

const ROUTINE_URL = 'https://api.anthropic.com/v1/claude_code/routines/trig_01ABCDEF/fire';
const ROUTINE_TOKEN = 'sk-ant-oat01-abcDEF_123-xyz';

describe('webhookUrlIssue', () => {
	it("takes only a routine's fire URL for a routine", () => {
		expect(webhookUrlIssue({ kind: 'CLAUDE_ROUTINE', url: ROUTINE_URL })).toBeUndefined();
		expect(
			webhookUrlIssue({ kind: 'CLAUDE_ROUTINE', url: 'https://example.org/hook' })
		).toBeDefined();
		expect(
			webhookUrlIssue({
				kind: 'CLAUDE_ROUTINE',
				url: 'https://api.anthropic.com/v1/claude_code/routines/trig_01ABC/fire/../other'
			})
		).toBeDefined();
	});

	it('takes any public https address for a generic webhook', () => {
		expect(webhookUrlIssue({ kind: 'GENERIC', url: 'https://hooks.example.org/x?y=1' })).toBe(
			undefined
		);
		expect(webhookUrlIssue({ kind: 'GENERIC', url: 'http://hooks.example.org/x' })).toBeDefined();
		expect(webhookUrlIssue({ kind: 'GENERIC', url: 'not a url' })).toBeDefined();
		expect(
			webhookUrlIssue({ kind: 'GENERIC', url: 'https://user:pw@hooks.example.org/' })
		).toBeDefined();
	});

	it('refuses addresses inside a private network', () => {
		for (const url of [
			'https://localhost/x',
			'https://127.0.0.1/x',
			'https://10.1.2.3/x',
			'https://192.168.0.5/x',
			'https://[::1]/x',
			'https://db/x',
			'https://postgres.internal/x'
		]) {
			expect(webhookUrlIssue({ kind: 'GENERIC', url })).toBeDefined();
		}
	});
});

describe('webhookTokenIssue', () => {
	it("wants a routine's token to look like one", () => {
		expect(webhookTokenIssue({ kind: 'CLAUDE_ROUTINE', token: ROUTINE_TOKEN })).toBeUndefined();
		expect(webhookTokenIssue({ kind: 'CLAUDE_ROUTINE', token: 'xoxb-12345678' })).toBeDefined();
	});

	it('takes any token without spaces for a generic webhook', () => {
		expect(webhookTokenIssue({ kind: 'GENERIC', token: 'abcdefgh' })).toBeUndefined();
		expect(webhookTokenIssue({ kind: 'GENERIC', token: 'abc def gh' })).toBeDefined();
		expect(webhookTokenIssue({ kind: 'GENERIC', token: 'short' })).toBeDefined();
	});
});

describe('webhookInputSchema', () => {
	it('checks address and token against the kind', () => {
		expect(
			webhookInputSchema.safeParse({
				name: ' Korrektur ',
				kind: 'CLAUDE_ROUTINE',
				url: ROUTINE_URL,
				token: ROUTINE_TOKEN
			})
		).toMatchObject({ success: true, data: { name: 'Korrektur' } });
		const result = webhookInputSchema.safeParse({
			name: 'Korrektur',
			kind: 'CLAUDE_ROUTINE',
			url: 'https://example.org',
			token: 'nope nope'
		});
		expect(result.success).toBe(false);
		expect(result.error?.issues.map((issue) => issue.path[0]).toSorted()).toEqual(['token', 'url']);
	});

	it('wants a name', () => {
		expect(
			webhookInputSchema.safeParse({
				name: '  ',
				kind: 'GENERIC',
				url: 'https://example.org',
				token: 'abcdefgh'
			}).success
		).toBe(false);
	});
});

describe('isPrivateAddress / isPrivateHost', () => {
	it('knows the private and special ranges', () => {
		for (const address of [
			'0.0.0.0',
			'10.0.0.1',
			'100.64.0.1',
			'127.0.0.1',
			'169.254.169.254',
			'172.16.0.1',
			'172.31.255.255',
			'192.168.1.1',
			'224.0.0.1',
			'::1',
			'fd00::1',
			'fe80::1',
			'::ffff:10.0.0.1',
			// as the URL parser writes them
			'::ffff:7f00:1',
			'::ffff:a9fe:a9fe',
			'0:0:0:0:0:0:0:1',
			'::',
			'::127.0.0.1',
			'64:ff9b::a00:1',
			'2002:c0a8:101::1',
			'2001:0:4136:e378::1',
			'fc00::1',
			'febf::1',
			'ff02::1',
			'192.0.0.8'
		]) {
			expect(isPrivateAddress(address)).toBe(true);
		}
		for (const address of [
			'8.8.8.8',
			'172.32.0.1',
			'2001:4860:4860::8888',
			'::ffff:8.8.8.8',
			'::ffff:808:808',
			'64:ff9b::808:808',
			'2002:808:808::1',
			'2a00:1450:4001::1'
		]) {
			expect(isPrivateAddress(address)).toBe(false);
		}
		expect(isPrivateAddress('not an address')).toBe(true);
		expect(isPrivateAddress('1:2:3:4:5:6:7:8:9')).toBe(true);
		expect(isPrivateAddress('1::2::3')).toBe(true);
		expect(isPrivateAddress('::ffff:999.0.0.1')).toBe(true);
	});

	it('takes host names with a dot as public until they resolve', () => {
		expect(isPrivateHost('api.anthropic.com')).toBe(false);
		expect(isPrivateHost('localhost')).toBe(true);
		expect(isPrivateHost('printer.local')).toBe(true);
		expect(isPrivateHost('[::1]')).toBe(true);
		expect(isPrivateHost(new URL('https://[::ffff:127.0.0.1]/').hostname)).toBe(true);
		expect(isPrivateHost(new URL('https://[::ffff:169.254.169.254]/').hostname)).toBe(true);
	});
});

describe('webhookFormSchema', () => {
	it('keeps the stored token when a change leaves it empty', () => {
		const change = { name: 'Korrektur', kind: 'CLAUDE_ROUTINE', url: ROUTINE_URL, token: '' };
		expect(webhookFormSchema({ tokenRequired: false }).safeParse(change).success).toBe(true);
		expect(webhookFormSchema({ tokenRequired: true }).safeParse(change).success).toBe(false);
		expect(
			webhookFormSchema({ tokenRequired: false }).safeParse({ ...change, token: 'xoxb-12345678' })
				.success
		).toBe(false);
	});
});

describe('ipv6Words', () => {
	it('reads every way of writing an IPv6 address', () => {
		expect(ipv6Words('::1')).toEqual([0, 0, 0, 0, 0, 0, 0, 1]);
		expect(ipv6Words('::ffff:10.0.0.1')).toEqual([0, 0, 0, 0, 0, 0xffff, 0x0a00, 1]);
		expect(ipv6Words('2001:DB8::')).toEqual([0x2001, 0xdb8, 0, 0, 0, 0, 0, 0]);
		expect(ipv6Words('1:2:3:4:5:6:7:8')).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect(ipv6Words('12345::')).toBeUndefined();
		expect(ipv6Words('1:2:3')).toBeUndefined();
	});
});

describe('ipVersion', () => {
	it('tells IPv4, IPv6 and names apart', () => {
		expect(ipVersion('10.0.0.1')).toBe(4);
		expect(ipVersion('256.0.0.1')).toBe(0);
		expect(ipVersion('::1')).toBe(6);
		expect(ipVersion('fe80::1')).toBe(6);
		expect(ipVersion('::ffff:10.0.0.1')).toBe(6);
		expect(ipVersion('example.org')).toBe(0);
		expect(ipVersion('db')).toBe(0);
	});
});

describe('webhookChangeOf', () => {
	it('sends only what differs, the token only when entered', () => {
		const stored = { name: 'Korrektur', url: ROUTINE_URL };
		expect(
			webhookChangeOf({ stored, entered: { name: 'Korrektur', url: ROUTINE_URL, token: '' } })
		).toEqual({ name: undefined, url: undefined, token: undefined });
		expect(
			webhookChangeOf({ stored, entered: { name: 'Neu', url: ROUTINE_URL, token: 'abc' } })
		).toEqual({ name: 'Neu', url: undefined, token: 'abc' });
	});
});

describe('webhookChangeIssue', () => {
	it('checks only what the change gives, against the stored kind', () => {
		expect(webhookChangeIssue({ kind: 'CLAUDE_ROUTINE' })).toBeUndefined();
		expect(webhookChangeIssue({ kind: 'CLAUDE_ROUTINE', url: ROUTINE_URL })).toBeUndefined();
		expect(webhookChangeIssue({ kind: 'CLAUDE_ROUTINE', url: 'https://example.org/x' })).toBe(
			webhookUrlIssue({ kind: 'CLAUDE_ROUTINE', url: 'https://example.org/x' })
		);
		expect(webhookChangeIssue({ kind: 'CLAUDE_ROUTINE', token: ROUTINE_TOKEN })).toBeUndefined();
		expect(webhookChangeIssue({ kind: 'CLAUDE_ROUTINE', token: 'generic-token' })).toBe(
			webhookTokenIssue({ kind: 'CLAUDE_ROUTINE', token: 'generic-token' })
		);
		expect(webhookChangeIssue({ kind: 'GENERIC', token: 'generic-token' })).toBeUndefined();
	});
});

describe('webhookOriginOf', () => {
	it('keeps the scheme and host, drops what may carry a secret', () => {
		expect(webhookOriginOf('https://hooks.example.org/x/s3cret?key=abc')).toBe(
			'https://hooks.example.org'
		);
		expect(webhookOriginOf('not a url')).toBe('');
	});
});
