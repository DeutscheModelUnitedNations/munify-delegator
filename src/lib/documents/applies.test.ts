import { describe, expect, it } from 'vitest';
import type { DocumentContent } from './schema';
import { contentFactKeys, publishedFacts, showsAnythingFor } from './applies';
import { visibleDocument } from './answers';
import { contentIssues } from './schema';

const doc = (...content: DocumentContent['content'] & object): DocumentContent => ({
	type: 'doc',
	content
});
const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const info = (condition: object, text: string) => ({
	type: 'documentInfo',
	attrs: { infoId: '00000000-0000-4000-8000-000000000001', condition },
	content: [paragraph(text)]
});
const field = (condition?: object) => ({
	type: 'documentField',
	attrs: {
		fieldId: '00000000-0000-4000-8000-000000000002',
		label: 'Foto',
		fieldType: 'checkbox',
		required: false,
		condition
	}
});

describe('showsAnythingFor', () => {
	const minor = { participation: 'DELEGATE', minor: true } as const;
	const adult = { participation: 'DELEGATE', minor: false } as const;

	it('counts text outside conditions for everyone', () => {
		expect(showsAnythingFor({ content: doc(paragraph('Hallo')), facts: adult })).toBe(true);
	});

	it('skips a document whose every part is for minors when the person is of age', () => {
		const content = doc(info({ minor: true }, 'Nur für Minderjährige'), field({ minor: true }));
		expect(showsAnythingFor({ content, facts: minor })).toBe(true);
		expect(showsAnythingFor({ content, facts: adult })).toBe(false);
	});

	it('does not count empty paragraphs or an empty document', () => {
		expect(showsAnythingFor({ content: doc(paragraph('  ')), facts: adult })).toBe(false);
		expect(showsAnythingFor({ content: doc(), facts: adult })).toBe(false);
	});
});

describe('contentFactKeys', () => {
	it('is null when the document shows for everyone, else the keys it shows for', () => {
		expect(contentFactKeys(doc(paragraph('Hallo')))).toBeNull();
		expect(contentFactKeys(doc(field({ participation: ['SUPERVISOR'] })))).toEqual([
			'SUPERVISOR:true',
			'SUPERVISOR:false'
		]);
	});
});

const consent = ({
	fieldType = 'checkbox',
	condition,
	required = false
}: {
	fieldType?: 'checkbox' | 'text';
	condition?: object;
	required?: boolean;
} = {}) => ({
	type: 'documentField',
	attrs: {
		fieldId: '00000000-0000-4000-8000-000000000003',
		label: 'Fotos dürfen gezeigt werden.',
		fieldType,
		required,
		...(fieldType === 'text' ? { multiline: false, maxLength: 200 } : {}),
		guardianConsent: true,
		condition
	}
});

describe('guardians signing', () => {
	const minor = { participation: 'SINGLE', minor: true } as const;
	const adult = { participation: 'SINGLE', minor: false } as const;
	const consentId = '00000000-0000-4000-8000-000000000003';

	it("follows the document's setting, for a signed document only", () => {
		const content = doc(paragraph('Vertrag'));
		expect(publishedFacts({ content, kind: 'SIGNED', guardiansSign: true })).toMatchObject({
			needsGuardianSignature: true,
			guardianText: null,
			audience: ['DELEGATE', 'SINGLE', 'SUPERVISOR']
		});
		expect(publishedFacts({ content, kind: 'SIGNED', guardiansSign: false })).toMatchObject({
			needsGuardianSignature: false
		});
		expect(publishedFacts({ content, kind: 'REFERENCE', guardiansSign: true })).toMatchObject({
			needsGuardianSignature: false
		});
	});

	it('ignores fields an older text marked for their consent', () => {
		expect(
			publishedFacts({ content: doc(consent()), kind: 'SIGNED', guardiansSign: false })
		).toMatchObject({ needsGuardianSignature: false });
	});

	it('a field an older text marked stays valid content, under any condition', () => {
		const kind = 'SIGNED' as const;
		for (const marked of [
			consent(),
			consent({ fieldType: 'text' }),
			consent({ condition: { minor: false } }),
			consent({ condition: { participation: ['SINGLE'] }, required: true })
		])
			expect(contentIssues({ content: doc(marked), kind })).toEqual([]);
	});

	it('are answered by the person, minor or of age', () => {
		const content = doc(field(), consent());
		for (const facts of [minor, adult])
			expect(visibleDocument({ content, facts, answers: {} }).fields.map((f) => f.fieldId)).toEqual(
				['00000000-0000-4000-8000-000000000002', consentId]
			);
	});
});
