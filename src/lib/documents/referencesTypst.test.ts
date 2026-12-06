import { describe, expect, it } from 'vitest';
import { referencesToTypst, typstReferences } from './referencesTypst';

const labels = { version: 'Fassung', references: 'Verwiesene Dokumente' };
const terms = { title: 'Vertragsbedingungen', number: 3, hash: '0123456789abcdef', body: '§ 1' };

describe('typstReferences', () => {
	it('sets each document under its title with version and hash, below the heading', () => {
		const source = typstReferences({ references: [terms], labels });
		expect(source).toContain('#heading(level: 1)[Verwiesene Dokumente]');
		expect(source).toContain('[Vertragsbedingungen #h(1fr)');
		expect(source).toContain('Fassung 3 · 01234567');
		expect(source).toContain('§ 1');
	});

	it('is nothing without documents', () => {
		expect(typstReferences({ references: [], labels })).toBe('');
	});
});

describe('referencesToTypst', () => {
	it('is a document of its own, with the conference in the footer', () => {
		const source = referencesToTypst({
			brand: 'dmun',
			lang: 'de',
			conference: 'MUN-SH 2027',
			references: [terms],
			labels
		});
		expect(source).toContain('#set page(paper: "a4"');
		expect(source).toContain('MUN\\-SH 2027 · Verwiesene Dokumente');
	});
});
