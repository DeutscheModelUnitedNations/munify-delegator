import { describe, expect, it } from 'vitest';
import { documentChecklist } from './documentChecklist';

const titles: Record<string, string> = { contract: 'Vertrag', media: 'Medien' };
const titleOf = (id: string) => titles[id];

describe('documentChecklist', () => {
	it('names each document the person signs, with where they stand', () => {
		expect(
			documentChecklist({
				unlocked: true,
				titleOf,
				entries: [
					{ documentId: 'contract', status: 'COMPLETE' },
					{ documentId: 'media', status: 'AWAITING_GUARDIAN' },
					{ documentId: 'other', status: 'NOT_REQUIRED' }
				]
			})
		).toEqual([
			{ task: 'Vertrag', status: 'DONE' },
			{ task: 'Medien', status: 'PENDING' }
		]);
	});

	it('reads a problem as a problem', () => {
		expect(
			documentChecklist({
				unlocked: true,
				titleOf,
				entries: [{ documentId: 'contract', status: 'PROBLEM' }]
			})
		).toEqual([{ task: 'Vertrag', status: 'PROBLEM' }]);
	});

	it('is one step until the documents are unlocked or published', () => {
		expect(documentChecklist({ unlocked: false, titleOf, entries: [] })).toMatchObject([
			{ status: 'NOT_YET_POSSIBLE' }
		]);
		expect(documentChecklist({ unlocked: true, titleOf, entries: [] })).toMatchObject([
			{ status: 'PENDING' }
		]);
	});
});
