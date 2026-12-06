import { describe, expect, it } from 'vitest';
import {
	changedSettings,
	draftStateOf,
	initialsOf,
	listFactsOf,
	settingsOf
} from './documentSettings';

describe('changedSettings', () => {
	it('finds nothing when only blanks around the title differ', () => {
		const before = settingsOf({ title: 'Vertrag', guardiansSign: false });
		expect(changedSettings({ before, after: { ...before, title: ' Vertrag ' } })).toEqual({});
		expect(changedSettings({ before, after: { ...before, title: 'Zustimmung ' } })).toEqual({
			title: 'Zustimmung'
		});
	});

	it('names whether guardians sign once it changed', () => {
		const before = settingsOf({ title: 'Vertrag', guardiansSign: false });
		expect(changedSettings({ before, after: { ...before, guardiansSign: true } })).toEqual({
			guardiansSign: true
		});
	});
});

describe('listed documents', () => {
	const entry = {
		id: 'd',
		title: 'Vertrag',
		kind: 'SIGNED' as const,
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

	it('never calls a locked step a draft, even unpublished and edited', () => {
		const locked = { ...entry, version: undefined, step: 'DETAILS' as const, edited: true };
		expect(draftStateOf({ document: locked, versioned: true })).toBeUndefined();
		expect(
			draftStateOf({ document: { ...locked, step: 'GUARDIAN_SHEET' as const }, versioned: true })
		).toBe('unpublished');
	});

	it('names guardians and signatures only for documents to sign', () => {
		expect(listFactsOf({ document: entry, versioned: true })).toEqual({
			guardians: false,
			version: 2,
			signatures: 5
		});
		const withGuardians = { ...entry, needsGuardianSignature: true };
		expect(listFactsOf({ document: withGuardians, versioned: true })).toMatchObject({
			guardians: true
		});
		expect(
			listFactsOf({ document: { ...withGuardians, kind: 'REFERENCE' }, versioned: false })
		).toEqual({
			guardians: false,
			version: undefined,
			signatures: undefined
		});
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
