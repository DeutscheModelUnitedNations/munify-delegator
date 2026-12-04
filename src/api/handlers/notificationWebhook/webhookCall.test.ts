import { afterEach, describe, expect, it, vi } from 'vitest';

const lookup = vi.hoisted(() => vi.fn());
vi.mock('node:dns/promises', () => ({ lookup }));

import { callWebhook } from './webhookCall';
import type { WebhookPayload } from './webhookRules';

const payload: WebhookPayload = {
	conferenceId: 'c1',
	conferenceTitle: 'MUN-SH 2027',
	agendaItemId: 'ai1',
	agendaItemTitle: 'Klimaschutz',
	committeeAbbreviation: 'GV',
	papers: [{ paperId: 'p1', versionId: 'v1', version: 1, url: 'https://delegator.example/p1' }]
};

afterEach(() => {
	vi.restoreAllMocks();
	lookup.mockReset();
});

describe('callWebhook', () => {
	it('fires a routine once, without following redirects, and keeps its answer', async () => {
		const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
			new Response('{"claude_code_session_url":"https://claude.ai/code/s"}', {
				status: 200,
				headers: { 'retry-after': '30' }
			})
		);
		const answer = await callWebhook({
			kind: 'CLAUDE_ROUTINE',
			url: 'https://api.anthropic.com/v1/claude_code/routines/trig_01X/fire',
			token: 'sk-ant-oat01-abc',
			payload
		});
		expect(answer).toEqual({
			status: 200,
			body: '{"claude_code_session_url":"https://claude.ai/code/s"}',
			retryAfter: '30'
		});
		expect(fetch).toHaveBeenCalledTimes(1);
		const [, init] = fetch.mock.calls[0] ?? [];
		expect(init).toMatchObject({ method: 'POST', redirect: 'manual' });
		expect(lookup).not.toHaveBeenCalled();
	});

	it('refuses a generic host resolving into a private network, without calling it', async () => {
		const fetch = vi.spyOn(globalThis, 'fetch');
		lookup.mockResolvedValue([{ address: '10.0.0.5', family: 4 }]);
		const answer = await callWebhook({
			kind: 'GENERIC',
			url: 'https://hooks.example.org/x',
			token: 'secret-token',
			payload
		});
		expect(answer.status).toBe(0);
		expect(fetch).not.toHaveBeenCalled();
	});

	it('calls a generic host resolving publicly', async () => {
		const fetch = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValue(new Response(null, { status: 204 }));
		lookup.mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);
		const answer = await callWebhook({
			kind: 'GENERIC',
			url: 'https://hooks.example.org/x',
			token: 'secret-token',
			payload
		});
		expect(answer.status).toBe(204);
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it('answers status 0 when nobody answered', async () => {
		vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('connect ECONNREFUSED'));
		const answer = await callWebhook({
			kind: 'CLAUDE_ROUTINE',
			url: 'https://api.anthropic.com/v1/claude_code/routines/trig_01X/fire',
			token: 'sk-ant-oat01-abc',
			payload
		});
		expect(answer).toEqual({ status: 0, body: 'connect ECONNREFUSED', retryAfter: null });
	});
});
