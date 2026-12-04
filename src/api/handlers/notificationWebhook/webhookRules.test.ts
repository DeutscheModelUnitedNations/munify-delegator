import { describe, expect, it } from 'vitest';
import {
	answerChangeOf,
	disabledReasonOf,
	fireLogOf,
	outcomeOf,
	retryAfterOf,
	routineText,
	ROUTINE_TEXT_LIMIT,
	sessionUrlOf,
	switchedOf,
	testResultOf,
	webhookRequest,
	webhookUpdateArgsOf,
	type WebhookPayload
} from './webhookRules';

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

	it('takes an empty header as none, and only whole seconds as seconds', () => {
		const minute = new Date('2026-12-04T12:01:00Z');
		expect(retryAfterOf({ header: '', now })).toEqual(minute);
		expect(retryAfterOf({ header: '   ', now })).toEqual(minute);
		expect(retryAfterOf({ header: '0x10', now })).toEqual(minute);
		expect(retryAfterOf({ header: '0', now })).toEqual(now);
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
		expect(sessionUrlOf('{"claude_code_session_url": "javascript:alert(1)"}')).toBeUndefined();
		expect(sessionUrlOf('{"claude_code_session_url": "http://claude.ai/code/s"}')).toBeUndefined();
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

describe('answerChangeOf', () => {
	const now = new Date('2026-12-01T10:00:00Z');
	const session = '{"claude_code_session_url":"https://claude.ai/code/s"}';

	it('notes the call and keeps the session a routine started', () => {
		expect(
			answerChangeOf({ answer: { status: 200, body: session, retryAfter: null }, now })
		).toEqual({
			outcome: 'SENT',
			reason: null,
			sessionUrl: 'https://claude.ai/code/s',
			set: { lastFiredAt: now, lastStatus: 200, updatedAt: now }
		});
	});

	it('waits after a 429 as long as asked', () => {
		const change = answerChangeOf({ answer: { status: 429, body: '', retryAfter: '120' }, now });
		expect(change.outcome).toBe('WAIT');
		expect(change.set).toMatchObject({ retryAfter: new Date('2026-12-01T10:02:00Z') });
		expect(change.sessionUrl).toBeUndefined();
	});

	it('switches it off, with the reason, when it is wrong for good', () => {
		const change = answerChangeOf({
			answer: { status: 401, body: '{"error":{"message":"Invalid token"}}', retryAfter: null },
			now
		});
		expect(change.reason).toBe('HTTP 401: Invalid token');
		expect(change.set).toMatchObject({
			disabledAt: now,
			disabledReason: 'HTTP 401: Invalid token'
		});
	});

	it('counts nobody answering as a failure, tried again later', () => {
		const change = answerChangeOf({
			answer: { status: 0, body: 'timeout', retryAfter: null },
			now
		});
		expect(change.outcome).toBe('FAILED');
		expect(change.set).not.toHaveProperty('disabledAt');
	});
});

describe('testResultOf', () => {
	it('answers the session of a test taken, the shortened answer of one refused', () => {
		expect(
			testResultOf({
				status: 200,
				body: '{"claude_code_session_url":"https://claude.ai/code/s"}',
				retryAfter: null
			})
		).toEqual({
			status: 200,
			outcome: 'SENT',
			sessionUrl: 'https://claude.ai/code/s',
			message: null
		});
		expect(testResultOf({ status: 204, body: '', retryAfter: null }).sessionUrl).toBeNull();
		expect(testResultOf({ status: 403, body: 'nope', retryAfter: null })).toEqual({
			status: 403,
			outcome: 'DISABLE',
			sessionUrl: null,
			message: 'HTTP 403: nope'
		});
		expect(testResultOf({ status: 0, body: 'down', retryAfter: null }).outcome).toBe('FAILED');
	});
});

describe('fireLogOf', () => {
	it('ends the log row as sent or failed, with the session when there is one', () => {
		expect(
			fireLogOf({ outcome: 'SENT', status: 200, sessionUrl: 'https://claude.ai/code/s' })
		).toEqual({
			status: 'SENT',
			httpStatus: 200,
			sessionUrl: 'https://claude.ai/code/s'
		});
		expect(fireLogOf({ outcome: 'DISABLE', status: 401, sessionUrl: undefined })).toEqual({
			status: 'FAILED',
			httpStatus: 401,
			sessionUrl: null
		});
	});
});

describe('switchedOf', () => {
	const now = new Date('2026-12-01T10:00:00Z');
	it('switches on forgetting why it was off and the wait, off from now, or leaves it', () => {
		expect(switchedOf({ enabled: true, now })).toEqual({
			disabledAt: null,
			disabledReason: null,
			retryAfter: null
		});
		expect(switchedOf({ enabled: false, now })).toEqual({ disabledAt: now, disabledReason: null });
		expect(switchedOf({ enabled: undefined, now })).toEqual({});
	});
});

describe('webhookUpdateArgsOf', () => {
	it('leaves out what was not given and trims the address and token', () => {
		expect(
			webhookUpdateArgsOf({
				name: null,
				url: ' https://x.example/h ',
				token: ' t0ken-123 ',
				enabled: null
			})
		).toEqual({
			name: undefined,
			url: 'https://x.example/h',
			token: 't0ken-123',
			enabled: undefined
		});
		expect(webhookUpdateArgsOf({ name: 'Korrektur', enabled: false })).toEqual({
			name: 'Korrektur',
			url: undefined,
			token: undefined,
			enabled: false
		});
	});
});
