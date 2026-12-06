import { describe, expect, it } from 'vitest';
import { guardianMediaDocument, ID, mediaDocument } from '#lib/documents/testContent';
import { guardianSheetInput } from './guardianSheetPdf';

const signed = ({ title, sortOrder }: { title: string; sortOrder: number }) => ({
	signature: {
		answers: {},
		detailsSnapshot: null,
		signedAt: new Date('2027-03-01T23:30:00Z'),
		version: { number: 1, hash: 'h', title, content: mediaDocument() },
		document: { id: `document-${sortOrder}`, guardianText: null, sortOrder }
	}
});

const sheet = {
	guardianNames: ['Erika Muster'],
	participant: {
		user: {
			givenName: 'Max',
			familyName: 'Muster',
			birthday: new Date('2011-05-04T00:00:00Z'),
			street: 'Hauptstr. 1',
			apartment: null,
			zip: '24103',
			city: 'Kiel',
			country: 'DEU'
		},
		conference: { title: 'MUN-SH 2027', timezone: 'Europe/Berlin' },
		delegationMember: { id: 'm' },
		singleParticipant: null,
		conferenceSupervisor: null
	},
	signatures: [signed({ title: 'Zwei', sortOrder: 2 }), signed({ title: 'Eins', sortOrder: 1 })]
};

describe('guardianSheetInput', () => {
	it('lists the child, the documents in order and the guardians', () => {
		const input = guardianSheetInput({ sheet, branding: undefined });
		expect(input.child).toEqual({
			name: 'Max Muster',
			birthday: '04.05.2011',
			address: 'Hauptstr. 1, 24103 Kiel, DEU'
		});
		expect(input.documents.map((document) => document.title)).toEqual(['Eins', 'Zwei']);
		expect(input.documents[0].signedAt).toBe('02.03.2027');
		expect(input.guardians).toEqual(['Erika Muster']);
		expect(input.brand).toBe('dmun');
	});

	it('prints each document in full as answered, nothing marked, fields an older text marked too', () => {
		const one = signed({ title: 'Eins', sortOrder: 1 });
		const input = guardianSheetInput({
			sheet: {
				...sheet,
				signatures: [
					{
						signature: {
							...one.signature,
							version: { ...one.signature.version, content: guardianMediaDocument() },
							answers: { [ID.photo]: true, [ID.press]: true, [ID.channel]: [ID.optWeb] }
						}
					}
				]
			},
			branding: undefined
		});
		const body = input.documents[0].blocks.join('\n\n');
		expect(body).toContain('Hiermit willige ich ein');
		expect(body).toContain('Fotos');
		expect(body).toContain('Website');
		expect(body).not.toContain('dmun-accent');
		// answered by the child alone, shown all the same
		expect(body).toContain('Presse');
	});

	it('adds the documents referred to, with their text', () => {
		const input = guardianSheetInput({
			sheet,
			references: [{ title: 'AGB', number: 4, hash: 'abc', content: mediaDocument() }],
			branding: undefined
		});
		expect(input.references).toHaveLength(1);
		expect(input.references[0]).toMatchObject({ title: 'AGB', number: 4, hash: 'abc' });
		expect(input.references[0].body).toContain('Fotos');
	});

	it('leaves out what is not known', () => {
		const user = {
			...sheet.participant.user,
			birthday: null,
			street: null,
			zip: null,
			city: null,
			country: null
		};
		const input = guardianSheetInput({
			sheet: { ...sheet, participant: { ...sheet.participant, user } },
			branding: { brand: 'munbw', lang: 'en' }
		});
		expect(input.child.birthday).toBe('–');
		expect(input.child.address).toBe('');
		expect(input.lang).toBe('en');
	});
});
