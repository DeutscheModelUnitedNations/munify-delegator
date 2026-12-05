import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { afterEach, describe, expect, it, vi } from 'vitest';

type Resolved = { address: string; family: number }[];
const resolved = vi.hoisted(() => {
	const addresses: { address: string; family: number }[] = [];
	return { addresses };
});
vi.mock('node:dns', () => ({
	lookup: (
		_host: string,
		_options: unknown,
		callback: (error: Error | null, addresses: Resolved) => void
	) => callback(null, resolved.addresses)
}));

/** What the generic call was made with, and the answer the target gives. */
const https = vi.hoisted(() => {
	const calls: { url: string; options: Record<string, unknown> }[] = [];
	const headers: Record<string, string> = {};
	return { calls, answer: { status: 204, body: '', headers } };
});
vi.mock('node:https', () => ({
	request: (
		url: string,
		options: Record<string, unknown>,
		onResponse: (
			response: Readable & { statusCode: number; headers: Record<string, string> }
		) => void
	) => {
		https.calls.push({ url, options });
		const call = new EventEmitter();
		return Object.assign(call, {
			end: () => {
				const response = Object.assign(Readable.from([Buffer.from(https.answer.body)]), {
					statusCode: https.answer.status,
					headers: https.answer.headers
				});
				onResponse(response);
			}
		});
	}
}));

import { callWebhook, publicLookup } from './webhookCall';
import type { WebhookPayload } from './webhookRules';

const payload: WebhookPayload = {
	conferenceId: 'c1',
	conferenceTitle: 'MUN-SH 2027',
	agendaItemId: 'ai1',
	agendaItemTitle: 'Klimaschutz',
	committeeAbbreviation: 'GV',
	papers: [{ paperId: 'p1', versionId: 'v1', version: 1, url: 'https://delegator.example/p1' }]
};

const GENERIC: { kind: 'GENERIC'; url: string; token: string } = {
	kind: 'GENERIC',
	url: 'https://hooks.example.org/x',
	token: 'secret-token'
};

/** What `publicLookup` answers for the host, as the connection asks it. */
const lookedUp = (all: boolean) =>
	new Promise<{ error: Error | null; address: unknown }>((resolve) =>
		publicLookup('hooks.example.org', { all }, (error, address) => resolve({ error, address }))
	);

afterEach(() => {
	vi.restoreAllMocks();
	https.calls = [];
	https.answer = { status: 204, body: '', headers: {} };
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
		expect(https.calls).toEqual([]);
	});

	it('keeps only the start of a long answer', async () => {
		vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('x'.repeat(100_000)));
		const answer = await callWebhook({
			kind: 'CLAUDE_ROUTINE',
			url: 'https://api.anthropic.com/v1/claude_code/routines/trig_01X/fire',
			token: 'sk-ant-oat01-abc',
			payload
		});
		expect(answer.body).toHaveLength(4096);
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

	it('calls a generic host through the checked resolution, never by fetch', async () => {
		const fetch = vi.spyOn(globalThis, 'fetch');
		https.answer = { status: 429, body: 'slow down', headers: { 'retry-after': '120' } };
		const answer = await callWebhook({ ...GENERIC, payload });
		expect(answer).toEqual({ status: 429, body: 'slow down', retryAfter: '120' });
		expect(fetch).not.toHaveBeenCalled();
		expect(https.calls).toHaveLength(1);
		expect(https.calls[0]?.options).toMatchObject({ method: 'POST', lookup: publicLookup });
	});

	it('refuses a generic address written into a private network without connecting', async () => {
		const answer = await callWebhook({ ...GENERIC, url: 'https://[::ffff:7f00:1]/x', payload });
		expect(answer.status).toBe(0);
		expect(https.calls).toEqual([]);
	});
});

describe('publicLookup', () => {
	it('refuses a host when any of its addresses is private', async () => {
		resolved.addresses = [
			{ address: '93.184.216.34', family: 4 },
			{ address: '10.0.0.5', family: 4 }
		];
		expect((await lookedUp(false)).error?.message).toMatch(/private network/);
		resolved.addresses = [];
		expect((await lookedUp(true)).error).not.toBeNull();
	});

	it('answers the public addresses the connection is made to', async () => {
		resolved.addresses = [
			{ address: '93.184.216.34', family: 4 },
			{ address: '2606:2800:220:1::1', family: 6 }
		];
		expect(await lookedUp(false)).toEqual({ error: null, address: '93.184.216.34' });
		expect(await lookedUp(true)).toEqual({ error: null, address: resolved.addresses });
	});
});
