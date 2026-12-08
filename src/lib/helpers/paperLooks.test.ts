import { describe, expect, test } from 'vitest';
import { m } from '#lib/paraglide/messages';
import type { PaperstatusEnum, PapertypeEnum } from '#lib/api/rumbleClient/client';
import {
	PAPER_STATUSES,
	PAPER_TYPES,
	SUBMITTED_PAPER_STATUSES,
	countPaperStatuses,
	paperStatusLook,
	paperTypeLook
} from './paperLooks';

describe('paperStatusLook', () => {
	test('labels and icons come from the shared translations and icons', () => {
		expect(paperStatusLook('SUBMITTED')).toMatchObject({
			label: m.paperStatusSubmitted(),
			icon: 'ph-paper-plane-tilt',
			badge: 'badge-warning',
			text: 'text-warning',
			bg: 'bg-warning'
		});
		expect(paperStatusLook('CHANGES_REQUESTED').label).toBe(m.paperStatusChangesRequested());
	});

	test('every status has its own colour, the same in badge, text and bar', () => {
		const looks = PAPER_STATUSES.map(paperStatusLook);
		expect(new Set(looks.map((look) => look.chart)).size).toBe(PAPER_STATUSES.length);
		for (const look of looks.filter((_, i) => PAPER_STATUSES[i] !== 'DRAFT')) {
			const colour = look.badge.replace('badge-', '');
			expect(look.text).toBe(`text-${colour}`);
			expect(look.bg).toBe(`bg-${colour}`);
		}
	});

	test('the reviewed statuses look as everywhere in the paper hub', () => {
		expect(paperStatusLook('REVISED').badge).toBe('badge-info');
		expect(paperStatusLook('ACCEPTED').badge).toBe('badge-success');
		expect(paperStatusLook('DRAFT').badge).toBe('badge-ghost');
	});

	test('a status the client does not know looks like a draft', () => {
		// TYPE-SAFETY-EXCEPTION: a value a newer API may send
		const unknown = 'ARCHIVED' as PaperstatusEnum;
		expect(paperStatusLook(unknown)).toMatchObject({
			badge: 'badge-ghost',
			icon: 'ph-file-text',
			label: 'ARCHIVED'
		});
	});

	test('the team works with every status but drafts', () => {
		expect(SUBMITTED_PAPER_STATUSES).toEqual(PAPER_STATUSES.filter((s) => s !== 'DRAFT'));
	});
});

describe('paperTypeLook', () => {
	test('every type has a label, icon and its own colour', () => {
		expect(PAPER_TYPES.map((type) => paperTypeLook(type).label)).toEqual([
			m.paperTypePositionPaper(),
			m.paperTypeWorkingPaper(),
			m.paperTypeIntroductionPaper()
		]);
		expect(paperTypeLook('INTRODUCTION_PAPER')).toMatchObject({
			badge: 'badge-accent',
			text: 'text-accent',
			icon: 'ph-megaphone-simple',
			chart: '#f59e0b'
		});
		expect(new Set(PAPER_TYPES.map((type) => paperTypeLook(type).chart)).size).toBe(3);
	});

	test('a type the client does not know falls back', () => {
		// TYPE-SAFETY-EXCEPTION: a value a newer API may send
		const unknown = 'RESOLUTION' as PapertypeEnum;
		expect(paperTypeLook(unknown)).toMatchObject({ icon: 'ph-file-text', label: 'RESOLUTION' });
	});
});

describe('countPaperStatuses', () => {
	test('counts each status and all papers', () => {
		const statuses: PaperstatusEnum[] = ['SUBMITTED', 'REVISED', 'REVISED', 'DRAFT', 'ACCEPTED'];
		expect(countPaperStatuses(statuses.map((status) => ({ status })))).toEqual({
			total: 5,
			DRAFT: 1,
			SUBMITTED: 1,
			REVISED: 2,
			CHANGES_REQUESTED: 0,
			ACCEPTED: 1
		});
	});

	test('nothing to count', () => {
		expect(countPaperStatuses([]).total).toBe(0);
	});
});
