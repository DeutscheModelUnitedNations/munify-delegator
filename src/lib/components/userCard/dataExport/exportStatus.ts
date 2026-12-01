import type { PersonaldataexportstatusEnum } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';

/** How an export's status shows: its badge colour, label, and whether it is still being built. */
export function exportStatusBadge(status: PersonaldataexportstatusEnum) {
	switch (status) {
		case 'QUEUED':
			return { className: 'badge-soft badge-info', label: m.dataExportStatusQueued, busy: true };
		case 'RUNNING':
			return { className: 'badge-soft badge-info', label: m.dataExportStatusRunning, busy: true };
		case 'READY':
			return { className: 'badge-soft badge-success', label: m.dataExportStatusReady, busy: false };
		case 'FAILED':
			return { className: 'badge-soft badge-error', label: m.dataExportStatusFailed, busy: false };
		case 'EXPIRED':
			return { className: 'badge-ghost', label: m.dataExportStatusExpired, busy: false };
	}
}

/** Whether an export is done being built, one way or the other. */
export function isFinished(status: PersonaldataexportstatusEnum) {
	return !exportStatusBadge(status).busy;
}
