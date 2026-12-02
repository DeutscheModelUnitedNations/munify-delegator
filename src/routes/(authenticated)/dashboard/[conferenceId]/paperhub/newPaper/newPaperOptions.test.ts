import { describe, expect, test } from 'vitest';
import { m } from '#lib/paraglide/messages';
import {
	agendaItemOptions,
	newPaperAgendaItemId,
	newPaperSaveError,
	editorPaperTypes,
	paperTypeOptions
} from './newPaperOptions';

describe('editorPaperTypes', () => {
	test('keeps the types this form writes, without working papers', () => {
		expect(editorPaperTypes(['INTRODUCTION_PAPER', 'POSITION_PAPER', 'WORKING_PAPER'])).toEqual([
			'INTRODUCTION_PAPER',
			'POSITION_PAPER'
		]);
		expect(editorPaperTypes(['WORKING_PAPER'])).toEqual([]);
	});
});

describe('paperTypeOptions', () => {
	test('offers the given types with their labels, in order', () => {
		expect(paperTypeOptions(['INTRODUCTION_PAPER', 'POSITION_PAPER'])).toEqual([
			{ value: 'INTRODUCTION_PAPER', label: m.paperTypeIntroductionPaper() },
			{ value: 'POSITION_PAPER', label: m.paperTypePositionPaper() }
		]);
	});

	test('offers nothing when no type is offered', () => {
		expect(paperTypeOptions([])).toEqual([]);
	});
});

describe('agendaItemOptions', () => {
	const conferenceAgendaItems = [
		{ id: 'b', title: 'Water', committee: { abbreviation: 'SC' } },
		{ id: 'a', title: 'Climate', committee: { abbreviation: 'GA' } }
	];
	const committeeAgendaItems = [{ id: 'c', title: 'Health' }];

	test('non-state actors pick from the whole conference, sorted by label', () => {
		expect(
			agendaItemOptions({
				isNSA: true,
				type: 'INTRODUCTION_PAPER',
				conferenceAgendaItems,
				committeeAgendaItems
			})
		).toEqual([
			{ value: 'a', label: 'GA: Climate' },
			{ value: 'b', label: 'SC: Water' }
		]);
	});

	test('an introduction paper spans committees', () => {
		expect(
			agendaItemOptions({
				isNSA: false,
				type: 'INTRODUCTION_PAPER',
				conferenceAgendaItems,
				committeeAgendaItems
			})
		).toEqual([{ value: 'INTRODUCTION_PAPER', label: m.paperAcrossCommittees() }]);
	});

	test('nations pick from their own committee', () => {
		const options = (items: { id: string; title: string }[] | undefined) =>
			agendaItemOptions({
				isNSA: false,
				type: 'POSITION_PAPER',
				conferenceAgendaItems,
				committeeAgendaItems: items
			});
		expect(options(committeeAgendaItems)).toEqual([{ value: 'c', label: 'Health' }]);
		expect(options(undefined)).toEqual([]);
	});

	test('working papers: nations from their committee, non-state actors from the conference', () => {
		const options = (isNSA: boolean) =>
			agendaItemOptions({
				isNSA,
				type: 'WORKING_PAPER',
				conferenceAgendaItems,
				committeeAgendaItems
			}).map((o) => o.value);
		expect(options(false)).toEqual(['c']);
		expect(options(true)).toEqual(['a', 'b']);
	});
});

describe('newPaperAgendaItemId', () => {
	test('drops the agenda item of introduction papers', () => {
		expect(
			newPaperAgendaItemId({ type: 'INTRODUCTION_PAPER', agendaItemId: 'INTRODUCTION_PAPER' })
		).toBeUndefined();
		expect(newPaperAgendaItemId({ type: 'POSITION_PAPER', agendaItemId: 'a' })).toBe('a');
	});
});

describe('newPaperSaveError', () => {
	test('requires an agenda item except for introduction papers', () => {
		expect(newPaperSaveError({ type: 'POSITION_PAPER', agendaItemId: '', content: {} })).toBe(
			m.paperAgendaItemRequired()
		);
		expect(
			newPaperSaveError({ type: 'INTRODUCTION_PAPER', agendaItemId: '', content: {} })
		).toBeNull();
	});

	test('requires content', () => {
		expect(
			newPaperSaveError({ type: 'POSITION_PAPER', agendaItemId: 'a', content: undefined })
		).toBe(m.paperContentRequired());
	});

	test('accepts a complete paper', () => {
		expect(
			newPaperSaveError({ type: 'POSITION_PAPER', agendaItemId: 'a', content: { type: 'doc' } })
		).toBeNull();
	});
});
