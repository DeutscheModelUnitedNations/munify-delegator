import { describe, expect, test } from 'vitest';
import { cleanedLinkHref } from './linkCleaning';

const at = (href: string) => cleanedLinkHref(new URL(href, 'https://delegator.example'));

describe('cleanedLinkHref', () => {
	test('leaves a clean link alone', () => {
		expect(at('/registration/c1/join-delegation?code=ABC123')).toBeUndefined();
		expect(at('/en/registration/c1/individual')).toBeUndefined();
	});

	test('trims the conference id and the entry code of a pasted link (#779)', () => {
		expect(at('/registration/%20c1/join-delegation?%0Acode=ABC123')).toBe(
			'/registration/c1/join-delegation?code=ABC123'
		);
	});

	test('trims values and keeps the locale prefix', () => {
		expect(at('/en/registration/c1%0A/join-delegation?code=%20ABC123%20')).toBe(
			'/en/registration/c1/join-delegation?code=ABC123'
		);
	});

	test('drops a parameter that is only whitespace', () => {
		expect(at('/registration/c1/join-delegation?%20=x&code=ABC')).toBe(
			'/registration/c1/join-delegation?code=ABC'
		);
	});

	test('keeps a segment that is not valid percent-encoding', () => {
		expect(at('/registration/%E0%A4%A/individual')).toBeUndefined();
	});
});
