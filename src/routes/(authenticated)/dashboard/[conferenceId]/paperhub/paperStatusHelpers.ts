import type { PaperStatusEnum } from '#lib/api/rumbleClient/client';

const statusBadgeClasses: Record<PaperStatusEnum, string> = {
	SUBMITTED: 'badge-warning',
	REVISED: 'badge-info',
	CHANGES_REQUESTED: 'badge-error',
	ACCEPTED: 'badge-success',
	DRAFT: 'badge-ghost',
	NOT_REVIEWED: 'badge-neutral'
};

/**
 * Returns the appropriate DaisyUI badge class for a paper status
 */
export const getStatusBadgeClass = (status: PaperStatusEnum): string =>
	statusBadgeClasses[status] ?? 'badge-ghost';
