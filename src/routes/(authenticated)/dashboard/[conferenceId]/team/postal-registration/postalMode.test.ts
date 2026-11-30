import { describe, expect, test } from 'vitest';
import { openingMode } from './postalMode';

describe('openingMode', () => {
	test('opens the tab used last', () => {
		expect(openingMode({ stored: 'pages', personInLink: false })).toBe('pages');
		expect(openingMode({ stored: 'files', personInLink: false })).toBe('files');
	});

	test('opens the person a link names, whatever was used last', () => {
		expect(openingMode({ stored: 'pages', personInLink: true })).toBe('person');
	});

	test('checks a person where nothing usable was stored', () => {
		expect(openingMode({ stored: undefined, personInLink: false })).toBe('person');
		expect(openingMode({ stored: 'camera', personInLink: false })).toBe('person');
		expect(openingMode({ stored: 3, personInLink: false })).toBe('person');
	});
});
