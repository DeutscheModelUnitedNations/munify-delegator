import { describe, expect, test } from 'vitest';
import { createSecurityHeadersHandle, securityHeaders, wantsHsts } from './securityHeaders';

describe('securityHeaders', () => {
	test('sets HSTS only where asked', () => {
		expect(securityHeaders({ hsts: true })['strict-transport-security']).toContain('max-age=');
		expect(securityHeaders({ hsts: false })).not.toHaveProperty('strict-transport-security');
	});
});

describe('wantsHsts', () => {
	test('for https, never for this machine or plain http', () => {
		expect(wantsHsts(new URL('https://delegator.example/x'))).toBe(true);
		expect(wantsHsts(new URL('https://localhost:4173/'))).toBe(false);
		expect(wantsHsts(new URL('https://127.0.0.1:5173/'))).toBe(false);
		expect(wantsHsts(new URL('http://delegator.example/'))).toBe(false);
	});
});

describe('createSecurityHeadersHandle', () => {
	const handle = createSecurityHeadersHandle({ production: true });
	// TYPE-SAFETY-EXCEPTION: the handle reads only the event's URL, a stand-in is enough
	const event = { url: new URL('https://delegator.example/') } as Parameters<
		typeof handle
	>[0]['event'];

	test('adds the headers to an answer', async () => {
		const response = await handle({ event, resolve: async () => new Response('ok') });
		expect(response.headers.get('x-content-type-options')).toBe('nosniff');
		expect(response.headers.get('x-frame-options')).toBe('SAMEORIGIN');
		expect(response.headers.get('strict-transport-security')).toContain('includeSubDomains');
	});

	test('keeps a header the route set itself', async () => {
		const response = await handle({
			event,
			resolve: async () => new Response('ok', { headers: { 'referrer-policy': 'no-referrer' } })
		});
		expect(response.headers.get('referrer-policy')).toBe('no-referrer');
	});

	test('leaves an answer with immutable headers as it is', async () => {
		const passed = Response.redirect('https://example.org/', 302);
		const response = await handle({ event, resolve: async () => passed });
		expect(response).toBe(passed);
	});
});

test('sends no HSTS outside production', async () => {
	const handle = createSecurityHeadersHandle({ production: false });
	// TYPE-SAFETY-EXCEPTION: the handle reads only the event's URL, a stand-in is enough
	const event = { url: new URL('https://delegator.example/') } as Parameters<
		typeof handle
	>[0]['event'];
	const response = await handle({ event, resolve: async () => new Response('ok') });
	expect(response.headers.has('strict-transport-security')).toBe(false);
	expect(response.headers.get('x-content-type-options')).toBe('nosniff');
});
