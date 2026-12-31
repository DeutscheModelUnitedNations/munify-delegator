import { describe, expect, it } from 'vitest';
import { webAddressFieldSchema, webAddressOf, webAddressSchema } from './webAddress';

const REFUSED = [
	'javascript:alert(1)',
	' JavaScript:alert(1)',
	'java\tscript:alert(1)',
	'javascript://example.org/%0Aalert(1)',
	'data:text/html,<script>alert(1)</script>',
	'vbscript:msgbox',
	'file:///etc/passwd',
	'https:example.org',
	'//example.org',
	'/dashboard',
	'https://',
	'siehe Homepage',
	'example'
];

describe('webAddressOf', () => {
	it.each(['https://example.org', 'http://example.org/a?b=c#d', 'HTTPS://Example.org'])(
		'keeps %s',
		(address) => expect(webAddressOf(address)).toBe(address)
	);

	it.each([
		['mun-sh.de', 'https://mun-sh.de'],
		[' www.mun-sh.de/info ', 'https://www.mun-sh.de/info'],
		['mun-sh.de:8443/x', 'https://mun-sh.de:8443/x'],
		['schüler-un.de', 'https://schüler-un.de']
	])('completes %s', (typed, address) => expect(webAddressOf(typed)).toBe(address));

	it.each(REFUSED)('refuses %s', (typed) => expect(webAddressOf(typed)).toBeUndefined());

	it('answers nothing for none', () => {
		expect(webAddressOf(null)).toBeUndefined();
		expect(webAddressOf('')).toBeUndefined();
	});
});

describe('webAddressSchema', () => {
	it('stores the completed address, empty as none, and leaves out what was left out', () => {
		expect(webAddressSchema.parse('mun-sh.de')).toBe('https://mun-sh.de');
		expect(webAddressSchema.parse('  ')).toBeNull();
		expect(webAddressSchema.parse(null)).toBeNull();
		expect(webAddressSchema.parse(undefined)).toBeUndefined();
	});

	it.each(REFUSED)('refuses %s', (typed) =>
		expect(webAddressSchema.safeParse(typed).success).toBe(false)
	);
});

describe('webAddressFieldSchema', () => {
	it('takes what the API takes', () => {
		for (const typed of ['', 'mun-sh.de', 'https://mun-sh.de']) {
			expect(webAddressFieldSchema.safeParse(typed).success).toBe(true);
		}
		expect(webAddressFieldSchema.safeParse('javascript:alert(1)').success).toBe(false);
	});
});
