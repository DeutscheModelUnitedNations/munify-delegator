import { describe, expect, it } from 'vitest';
import {
	changedSettings,
	draftStateOf,
	initialsOf,
	listFactsOf,
	settingsOf
} from './documentSettings';

const row = {
	title: 'Vertrag',
	audience: ['DELEGATE' as const, 'SINGLE' as const],
	needsGuardianSignature: true,
	guardianCount: 2,
	guardianText: 'Wir stimmen zu.'
};

describe('changedSettings', () => {
	it('finds nothing when only the order of the audience or blanks differ', () => {
		const before = settingsOf(row);
		const after = {
			...before,
			title: ' Vertrag ',
			audience: ['SINGLE' as const, 'DELEGATE' as const]
		};
		expect(changedSettings({ before, after })).toEqual({});
	});

	it('names what changed, an emptied guardian text as null', () => {
		const before = settingsOf(row);
		const after = { ...before, guardianText: '  ', guardianCount: 1 as const };
		expect(changedSettings({ before, after })).toEqual({
			guardianText: null,
			guardianCount: 1
		});
		expect(changedSettings({ before, after: { ...before, condition: { minor: true } } })).toEqual({
			condition: { minor: true }
		});
	});

	it('reads a guardian count other than 1 as 2', () => {
		expect(settingsOf({ ...row, guardianCount: 7 }).guardianCount).toBe(2);
	});
});

describe('listed documents', () => {
	const entry = {
		id: 'd',
		title: 'Vertrag',
		kind: 'SIGNED' as const,
		audience: ['DELEGATE' as const],
		needsGuardianSignature: false,
		version: 2,
		unpublishedChanges: true,
		signatures: 5
	};

	it('tells the draft apart from the published version', () => {
		expect(draftStateOf({ document: entry, versioned: true })).toBe('changed');
		expect(
			draftStateOf({ document: { ...entry, unpublishedChanges: false }, versioned: true })
		).toBeUndefined();
		expect(draftStateOf({ document: { ...entry, version: undefined }, versioned: true })).toBe(
			'unpublished'
		);
		expect(draftStateOf({ document: entry, versioned: false })).toBeUndefined();
	});

	it('names audience, condition, guardians and signatures only for documents to sign', () => {
		expect(listFactsOf({ document: entry, versioned: true })).toEqual({
			audience: ['DELEGATE'],
			condition: undefined,
			guardians: false,
			version: 2,
			signatures: 5
		});
		const conditional = { ...entry, condition: { minor: true }, needsGuardianSignature: true };
		expect(listFactsOf({ document: conditional, versioned: true })).toMatchObject({
			condition: { minor: true },
			guardians: true
		});
		expect(
			listFactsOf({ document: { ...conditional, kind: 'REFERENCE' }, versioned: false })
		).toEqual({
			audience: undefined,
			condition: undefined,
			guardians: false,
			version: undefined,
			signatures: undefined
		});
	});

	it('reads only a facts-only condition from the API', () => {
		expect(settingsOf({ ...row, condition: { minor: false } }).condition).toEqual({ minor: false });
		expect(settingsOf({ ...row, condition: { field: 'x', filled: true } }).condition).toBeNull();
		expect(settingsOf(row).condition).toBeNull();
	});
});

describe('initialsOf', () => {
	it('takes the first letters of the longer words', () => {
		expect(initialsOf('Verbindliche Anmeldung')).toBe('VA');
		expect(initialsOf('Einwilligung zur Bildnutzung')).toBe('EB');
		expect(initialsOf('Hinweise für Eltern und Schulen der Teilnehmenden')).toBe('HES');
	});

	it('keeps two letters of a single word and copes with short or odd titles', () => {
		expect(initialsOf('Datenschutzhinweise')).toBe('DA');
		expect(initialsOf('AGB')).toBe('AG');
		expect(initialsOf('Teil A / B')).toBe('TE');
		expect(initialsOf('  ')).toBe('');
	});
});
