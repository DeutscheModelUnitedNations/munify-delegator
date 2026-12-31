import type { PaperStatusEnum, PaperTypeEnum } from '#lib/api/rumbleClient/client';

const paperTypeIcons: Record<PaperTypeEnum, string> = {
	POSITION_PAPER: 'ph-file',
	WORKING_PAPER: 'ph-scroll',
	INTRODUCTION_PAPER: 'ph-megaphone-simple'
};

const paperStatusIcons: Record<PaperStatusEnum, string> = {
	SUBMITTED: 'ph-paper-plane-tilt',
	REVISED: 'ph-arrows-clockwise',
	CHANGES_REQUESTED: 'ph-warning',
	ACCEPTED: 'ph-check-circle',
	DRAFT: 'ph-file-text',
	NOT_REVIEWED: 'ph-prohibit'
};

/** A value the client does not know yet (a newer API) falls back to a plain document. */
export function getPaperTypeIcon(type: PaperTypeEnum) {
	return paperTypeIcons[type] ?? 'ph-file-text';
}

export function getPaperStatusIcon(s: PaperStatusEnum) {
	return paperStatusIcons[s] ?? 'ph-file-text';
}
