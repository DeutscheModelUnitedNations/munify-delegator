import { describe, expect, it } from 'vitest';
import {
	disabledReasonOf,
	isPrivateAddress,
	isPrivateHost,
	outcomeOf,
	retryAfterOf,
	routineText,
	ROUTINE_TEXT_LIMIT,
	sessionUrlOf,
	webhookInputSchema,
	webhookRequest,
	webhookTokenIssue,
	webhookUrlIssue,
	type WebhookPayload
} from './webhookRules';

const ROUTINE_URL = 'https://api.anthropic.com/v1/claude_code/routines/trig_01ABCDEF/fire';
const ROUTINE_TOKEN = 'sk-ant-oat01-abcDEF_123-xyz';

const paper = {
	paperId: 'p1',
	versionId: 'v1',
	version: 2,
	url: 'https://delegator.example/dashboard/c1/paperhub/p1'
};

const payload: WebhookPayload = {
	conferenceId: 'c1',
	conferenceTitle: 'MUN-SH 2027',
	agendaItemId: 'ai1',
	agendaItemTitle: 'Klimaschutz',
	committeeAbbreviation: 'GV',
	papers: [paper]
};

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
			'::ffff:10.0.0.1'
		]) {
			expect(isPrivateAddress(address)).toBe(true);
		}
		for (const address of ['8.8.8.8', '172.32.0.1', '2001:4860:4860::8888', '::ffff:8.8.8.8']) {
			expect(isPrivateAddress(address)).toBe(false);
		}
		expect(isPrivateAddress('not an address')).toBe(true);
	});

	it('takes host names with a dot as public until they resolve', () => {
		expect(isPrivateHost('api.anthropic.com')).toBe(false);
		expect(isPrivateHost('localhost')).toBe(true);
		expect(isPrivateHost('printer.local')).toBe(true);
		expect(isPrivateHost('[::1]')).toBe(true);
	});
});

describe('webhookRequest', () => {
	it('fires a routine with its headers and the links as text', () => {
		const request = webhookRequest({ kind: 'CLAUDE_ROUTINE', token: ROUTINE_TOKEN, payload });
		expect(request.headers).toMatchObject({
			authorization: `Bearer ${ROUTINE_TOKEN}`,
			'anthropic-version': '2023-06-01',
			'anthropic-beta': 'experimental-cc-routine-2026-04-01',
			'content-type': 'application/json'
		});
		const body: { text: string } = JSON.parse(request.body);
		expect(Object.keys(body)).toEqual(['text']);
		expect(body.text).toContain('Klimaschutz');
		expect(body.text).toContain('agendaItemId: ai1');
		expect(body.text).toContain('https://delegator.example/dashboard/c1/paperhub/p1');
	});

	it('posts JSON with the token as bearer for a generic webhook', () => {
		const request = webhookRequest({ kind: 'GENERIC', token: 'secret-token', payload });
		expect(request.headers).toEqual({
			authorization: 'Bearer secret-token',
			'content-type': 'application/json'
		});
		expect(JSON.parse(request.body)).toEqual({
			source: 'munify-delegator',
			test: false,
			conferenceId: 'c1',
			agendaItemId: 'ai1',
			papers: payload.papers
		});
	});
});

describe('routineText', () => {
	it('says so for a test and names no papers', () => {
		const text = routineText({ ...payload, papers: [], test: true });
		expect(text).toMatch(/test/i);
		expect(text).not.toContain('paperhub');
	});

	it('stays within what a routine takes', () => {
		const papers = Array.from({ length: 2000 }, (_, index) => ({
			...paper,
			paperId: `p${index}`
		}));
		expect(routineText({ ...payload, papers }).length).toBeLessThanOrEqual(ROUTINE_TEXT_LIMIT);
	});
});

describe('outcomeOf', () => {
	it('tells taken, wait, switch off and try again apart', () => {
		expect(outcomeOf(200)).toBe('SENT');
		expect(outcomeOf(204)).toBe('SENT');
		expect(outcomeOf(429)).toBe('WAIT');
		for (const status of [400, 401, 403, 404, 410]) expect(outcomeOf(status)).toBe('DISABLE');
		for (const status of [302, 500, 502, 503]) expect(outcomeOf(status)).toBe('FAILED');
	});
});

describe('retryAfterOf', () => {
	const now = new Date('2026-12-04T12:00:00Z');

	it('reads seconds and dates, a minute without either, six hours at most', () => {
		expect(retryAfterOf({ header: '120', now })).toEqual(new Date('2026-12-04T12:02:00Z'));
		expect(retryAfterOf({ header: 'Fri, 04 Dec 2026 12:10:00 GMT', now })).toEqual(
			new Date('2026-12-04T12:10:00Z')
		);
		expect(retryAfterOf({ header: null, now })).toEqual(new Date('2026-12-04T12:01:00Z'));
		expect(retryAfterOf({ header: 'soon', now })).toEqual(new Date('2026-12-04T12:01:00Z'));
		expect(retryAfterOf({ header: '999999', now })).toEqual(new Date('2026-12-04T18:00:00Z'));
	});
});

describe('sessionUrlOf', () => {
	it("reads a routine's session, nothing from anything else", () => {
		expect(
			sessionUrlOf(
				JSON.stringify({
					type: 'routine_fire',
					claude_code_session_id: 'session_1',
					claude_code_session_url: 'https://claude.ai/code/session_1'
				})
			)
		).toBe('https://claude.ai/code/session_1');
		expect(sessionUrlOf('ok')).toBeUndefined();
		expect(sessionUrlOf('{"claude_code_session_url": 3}')).toBeUndefined();
	});
});

describe('disabledReasonOf', () => {
	it("names the status and the error's message, shortened", () => {
		expect(
			disabledReasonOf({
				status: 401,
				body: JSON.stringify({
					type: 'error',
					error: { type: 'authentication_error', message: 'Invalid token' }
				})
			})
		).toBe('HTTP 401: Invalid token');
		expect(disabledReasonOf({ status: 404, body: '' })).toBe('HTTP 404');
		expect(disabledReasonOf({ status: 400, body: 'x'.repeat(500) }).length).toBeLessThan(220);
	});
});
