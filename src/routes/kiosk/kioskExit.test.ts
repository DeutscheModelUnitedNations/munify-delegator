import { afterEach, describe, expect, test, vi } from 'vitest';
import { leaveKioskMode } from './kioskExit';

function answer({ status, body }: { status: number; body: unknown }) {
	const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('leaveKioskMode', () => {
	test('posts the PIN and answers where to go next', async () => {
		const fetchMock = answer({ status: 200, body: { left: true, next: '/dashboard' } });
		await expect(leaveKioskMode({ pin: '1234' })).resolves.toEqual({ next: '/dashboard' });
		expect(fetchMock).toHaveBeenCalledWith(
			'/kiosk/exit',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify({ pin: '1234', signOut: false })
			})
		);
	});

	test('answers how many PINs are left after a wrong one', async () => {
		answer({ status: 403, body: { left: false, attemptsLeft: 3 } });
		await expect(leaveKioskMode({ pin: '0000' })).resolves.toEqual({ attemptsLeft: 3 });
	});

	test('fails on anything else', async () => {
		answer({ status: 500, body: 'oops' });
		await expect(leaveKioskMode({ signOut: true })).rejects.toThrow('500');
	});
});
