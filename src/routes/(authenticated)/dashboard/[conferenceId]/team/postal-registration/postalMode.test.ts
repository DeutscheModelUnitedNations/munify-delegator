import { describe, expect, test } from 'vitest';
import { openingMode } from './postalMode';

describe('openingMode', () => {
	test('opens the tab used last', () => {
		expect(openingMode('pages')).toBe('pages');
		expect(openingMode('files')).toBe('files');
	});

	test('takes in files where nothing usable was stored', () => {
		expect(openingMode(undefined)).toBe('files');
		expect(openingMode('person')).toBe('files');
		expect(openingMode(3)).toBe('files');
	});
});
