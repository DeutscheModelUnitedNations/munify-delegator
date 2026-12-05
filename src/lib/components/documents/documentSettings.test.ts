import { describe, expect, it } from 'vitest';
import { changedSettings, draftStateOf, listFactsOf, settingsOf } from './documentSettings';

const row = {
	title: 'Vertrag',
	audience: ['DELEGATE' as const, 'SINGLE' as const],
	needsGuardianSignature: true,
	guardianCount: 2,
	guardianText: 'Wir stimmen zu.',
	sortOrder: 0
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
		const after = { ...before, guardianText: '  ', guardianCount: 1 as const, sortOrder: 3 };
		expect(changedSettings({ before, after })).toEqual({
			guardianText: null,
			guardianCount: 1,
			sortOrder: 3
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

	it('names audience and signatures only for documents to sign', () => {
		expect(listFactsOf({ document: entry, versioned: true })).toEqual({
			audience: ['DELEGATE'],
			version: 2,
			signatures: 5
		});
		expect(listFactsOf({ document: { ...entry, kind: 'REFERENCE' }, versioned: false })).toEqual({
			audience: undefined,
			version: undefined,
			signatures: undefined
		});
	});
});
