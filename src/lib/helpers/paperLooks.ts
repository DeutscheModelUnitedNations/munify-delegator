import type { PaperstatusEnum, PapertypeEnum } from '#lib/api/rumbleClient/client';
import { getPaperStatusIcon, getPaperTypeIcon } from '#lib/utils/enumIcons';
import { translatePaperStatus, translatePaperType } from '#lib/utils/enumTranslations';

/**
 * How a paper status or type looks wherever it shows: its label, Phosphor icon, daisyUI badge
 * colour, text and background colour, and the colour of its share in an echarts chart. Every
 * badge, table cell, status bar and chart takes it from here, so they cannot drift apart.
 */
export interface PaperLook {
	label: string;
	/** Phosphor class, `ph-…` (use with `ph-duotone`). */
	icon: string;
	/** daisyUI badge colour (`badge-warning`). */
	badge: string;
	/** Text colour (`text-warning`). */
	text: string;
	/** Background colour of a status bar segment or legend swatch (`bg-warning`). */
	bg: string;
	/** Content colour on `bg` (`text-warning-content`). */
	onBg: string;
	/** Chart colour (echarts cannot read daisyUI's variables). */
	chart: string;
}

type Colours = Omit<PaperLook, 'label' | 'icon'>;

const STATUS_COLOURS: Record<PaperstatusEnum, Colours> = {
	DRAFT: {
		badge: 'badge-ghost',
		text: 'text-base-content/50',
		bg: 'bg-base-300',
		onBg: 'text-base-content',
		chart: '#9ca3af'
	},
	SUBMITTED: {
		badge: 'badge-warning',
		text: 'text-warning',
		bg: 'bg-warning',
		onBg: 'text-warning-content',
		chart: '#facc15'
	},
	REVISED: {
		badge: 'badge-info',
		text: 'text-info',
		bg: 'bg-info',
		onBg: 'text-info-content',
		chart: '#38bdf8'
	},
	CHANGES_REQUESTED: {
		badge: 'badge-error',
		text: 'text-error',
		bg: 'bg-error',
		onBg: 'text-error-content',
		chart: '#f87171'
	},
	ACCEPTED: {
		badge: 'badge-success',
		text: 'text-success',
		bg: 'bg-success',
		onBg: 'text-success-content',
		chart: '#4ade80'
	}
};

const TYPE_COLOURS: Record<PapertypeEnum, Colours> = {
	POSITION_PAPER: {
		badge: 'badge-primary',
		text: 'text-primary',
		bg: 'bg-primary',
		onBg: 'text-primary-content',
		chart: '#3b82f6'
	},
	WORKING_PAPER: {
		badge: 'badge-secondary',
		text: 'text-secondary',
		bg: 'bg-secondary',
		onBg: 'text-secondary-content',
		chart: '#8b5cf6'
	},
	INTRODUCTION_PAPER: {
		badge: 'badge-accent',
		text: 'text-accent',
		bg: 'bg-accent',
		onBg: 'text-accent-content',
		chart: '#f59e0b'
	}
};

/** Statuses in the order papers pass through them. */
export const PAPER_STATUSES = [
	'DRAFT',
	'SUBMITTED',
	'REVISED',
	'CHANGES_REQUESTED',
	'ACCEPTED'
] as const satisfies readonly PaperstatusEnum[];

/** The statuses the team works with (drafts are the author's own business). */
export const SUBMITTED_PAPER_STATUSES = [
	'SUBMITTED',
	'REVISED',
	'CHANGES_REQUESTED',
	'ACCEPTED'
] as const satisfies readonly PaperstatusEnum[];

export const PAPER_TYPES = [
	'POSITION_PAPER',
	'WORKING_PAPER',
	'INTRODUCTION_PAPER'
] as const satisfies readonly PapertypeEnum[];

/** A status the client does not know yet (a newer API) looks like a draft. */
export function paperStatusLook(status: PaperstatusEnum): PaperLook {
	return {
		...(STATUS_COLOURS[status] ?? STATUS_COLOURS.DRAFT),
		label: translatePaperStatus(status) ?? status,
		icon: getPaperStatusIcon(status)
	};
}

/** A type the client does not know yet looks like an introduction paper. */
export function paperTypeLook(type: PapertypeEnum): PaperLook {
	return {
		...(TYPE_COLOURS[type] ?? TYPE_COLOURS.INTRODUCTION_PAPER),
		label: translatePaperType(type) ?? type,
		icon: getPaperTypeIcon(type)
	};
}

export type PaperStatusCounts = Record<PaperstatusEnum, number> & { total: number };

/** How many of the papers are in each status, and how many there are. */
export function countPaperStatuses(papers: readonly { status: PaperstatusEnum }[]) {
	const counts: PaperStatusCounts = {
		total: papers.length,
		DRAFT: 0,
		SUBMITTED: 0,
		REVISED: 0,
		CHANGES_REQUESTED: 0,
		ACCEPTED: 0
	};
	for (const { status } of papers) if (status in STATUS_COLOURS) counts[status]++;
	return counts;
}
