import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/api/rumbleClient/client', () => ({ client: {} }));

const { existingPaperWhere } = await import('./existingPaper');

const own = { userId: 'u1', delegationId: 'd1' };

describe('existingPaperWhere', () => {
	it("matches the author's paper of the type on the agenda item", () => {
		expect(existingPaperWhere({ ...own, type: 'POSITION_PAPER', agendaItemId: 'a1' })).toEqual({
			delegationId: { eq: 'd1' },
			author: { id: { eq: 'u1' } },
			type: { eq: 'POSITION_PAPER' },
			NOT: { status: { eq: 'NOT_REVIEWED' } },
			agendaItemId: { eq: 'a1' }
		});
	});

	it('leaves out papers sent back without a review', () => {
		expect(
			existingPaperWhere({ ...own, type: 'INTRODUCTION_PAPER', agendaItemId: null })
		).toMatchObject({ NOT: { status: { eq: 'NOT_REVIEWED' } } });
	});

	it('has nothing to compare while no agenda item is picked', () => {
		expect(
			existingPaperWhere({ ...own, type: 'POSITION_PAPER', agendaItemId: '' })
		).toBeUndefined();
		expect(existingPaperWhere({ ...own, type: 'POSITION_PAPER' })).toBeUndefined();
	});

	it('matches introduction papers without an agenda item, whatever the form holds', () => {
		expect(
			existingPaperWhere({ ...own, type: 'INTRODUCTION_PAPER', agendaItemId: 'INTRODUCTION_PAPER' })
		).toMatchObject({ type: { eq: 'INTRODUCTION_PAPER' }, agendaItemId: { isNull: true } });
	});
});
