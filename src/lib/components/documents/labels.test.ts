import { describe, expect, it } from 'vitest';
import { answerLabel } from './labels';
import type { DocumentField } from '#lib/documents/schema';

const choice: DocumentField = {
	fieldId: 'f',
	fieldType: 'choice',
	label: 'Kanal',
	required: false,
	multiple: true,
	options: [
		{ optionId: 'a', label: 'Website' },
		{ optionId: 'b', label: 'Presse' }
	]
};

describe('answerLabel', () => {
	it('names the chosen options', () => {
		expect(answerLabel({ field: choice, value: ['b', 'a'], locale: 'de' })).toBe('Website, Presse');
	});

	it('writes dates as the calendar day', () => {
		const date: DocumentField = { fieldId: 'd', fieldType: 'date', label: 'Tag', required: false };
		expect(answerLabel({ field: date, value: '2027-03-01', locale: 'de' })).toBe('1.3.2027');
	});

	it('shows a dash without an answer', () => {
		expect(answerLabel({ field: choice, value: [], locale: 'de' })).toBe('–');
	});
});
