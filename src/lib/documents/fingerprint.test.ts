import { describe, expect, it } from 'vitest';
import {
	canonicalJson,
	detailsChanged,
	placeholdersOf,
	versionHash,
	type DocumentPlaceholderValues
} from './fingerprint';
import { mediaDocument } from './testContent';

describe('canonicalJson', () => {
	it('ignores key order and undefined values', () => {
		expect(canonicalJson({ b: 1, a: [{ d: 2, c: undefined }] })).toBe(
			canonicalJson({ a: [{ d: 2 }], b: 1 })
		);
	});
});

describe('versionHash', () => {
	it('changes with the text, the title and the pinned references', async () => {
		const content = mediaDocument();
		const hash = await versionHash({ content, title: 'A', referencedHashes: ['x', 'y'] });
		expect(hash).toMatch(/^[0-9a-f]{64}$/);
		expect(await versionHash({ content, title: 'A', referencedHashes: ['y', 'x'] })).toBe(hash);
		expect(await versionHash({ content, title: 'B', referencedHashes: ['x', 'y'] })).not.toBe(hash);
		expect(await versionHash({ content, title: 'A', referencedHashes: ['x'] })).not.toBe(hash);
	});
});

const values = (name: string): DocumentPlaceholderValues => ({
	Name: name,
	Geburtsdatum: '1.1.2010',
	Adresse: 'Straße 1',
	Konferenz: 'MUN',
	Konferenzbeginn: '1.3.',
	Konferenzende: '4.3.',
	Gebühr: '80 €',
	Bankverbindung: 'DE…',
	Postanschrift: 'Postfach'
});

describe('placeholdersOf and detailsChanged', () => {
	it('finds placeholders at any depth', () => {
		const content = {
			type: 'doc' as const,
			content: [
				{
					type: 'paragraph',
					content: [
						{ type: 'placeholder', attrs: { name: 'Name' } },
						{ type: 'placeholder', attrs: { name: 'Other' } }
					]
				}
			]
		};
		expect(placeholdersOf(content)).toEqual(['Name']);
	});

	it('only counts what the document prints, and the minor status', () => {
		const signedOn = { placeholders: values('Ada'), minor: true };
		expect(
			detailsChanged({
				signedOn,
				now: { placeholders: values('Ada B.'), minor: true },
				printed: ['Adresse']
			})
		).toBe(false);
		expect(
			detailsChanged({
				signedOn,
				now: { placeholders: values('Ada B.'), minor: true },
				printed: ['Name']
			})
		).toBe(true);
		expect(detailsChanged({ signedOn, now: { ...signedOn, minor: false }, printed: [] })).toBe(
			true
		);
	});
	it('keeps a signature when only the layout of the bank details changed', () => {
		const bank = (Bankverbindung: string) => ({
			placeholders: { ...values('Ada'), Bankverbindung },
			minor: false
		});
		const oneLine = bank('DMUN e.V., GLS Bank, IBAN DE89370400440532013000, BIC GENODEM1GLS');
		const lines = bank('DMUN e.V.\nGLS Bank\nIBAN DE89 3704 0044 0532 0130 00\nBIC GENODEM1GLS');
		const printed = ['Bankverbindung'] as const;
		expect(detailsChanged({ signedOn: oneLine, now: lines, printed })).toBe(false);
		const otherIban = bank(
			'DMUN e.V.\nGLS Bank\nIBAN DE89 3704 0044 0532 0130 01\nBIC GENODEM1GLS'
		);
		expect(detailsChanged({ signedOn: oneLine, now: otherIban, printed })).toBe(true);
	});
});
