import { describe, expect, test } from 'vitest';
import { canOpenMode, openingMode } from './postalMode';

describe('openingMode', () => {
	test('opens the tab a link asks for, else the one used last', () => {
		expect(openingMode({ requested: 'documents', stored: 'pages', canScan: true })).toBe(
			'documents'
		);
		expect(openingMode({ requested: undefined, stored: 'pages', canScan: true })).toBe('pages');
		expect(openingMode({ requested: 'nonsense', stored: 'files', canScan: true })).toBe('files');
	});

	test('takes in files where nothing usable was asked for or stored', () => {
		expect(openingMode({ requested: undefined, stored: undefined, canScan: true })).toBe('files');
		expect(openingMode({ requested: 'person', stored: 3, canScan: true })).toBe('files');
	});

	test('shows the documents to whoever takes in no scans', () => {
		expect(openingMode({ requested: 'pages', stored: 'files', canScan: false })).toBe('documents');
		expect(openingMode({ requested: undefined, stored: undefined, canScan: false })).toBe(
			'documents'
		);
	});
});

describe('canOpenMode', () => {
	test('leaves taking in scans to participant care', () => {
		expect(canOpenMode({ mode: 'documents', canScan: false })).toBe(true);
		expect(canOpenMode({ mode: 'files', canScan: false })).toBe(false);
		expect(canOpenMode({ mode: 'pages', canScan: true })).toBe(true);
	});
});
