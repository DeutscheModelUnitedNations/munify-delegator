import type {
	AdministrativestatusEnum,
	MediaconsentstatusEnum
} from '#lib/api/rumbleClient/client';
import type { DocumentStatus } from '#lib/documents/status';
import { documentsOpen } from '../participants/dataTransform';

/** The status columns of the participant status export. */
export interface StatusData {
	/** All of the person's application documents as one (`documentsStatusOf`). */
	documentsStatus: DocumentStatus;
	mediaConsentStatus: MediaconsentstatusEnum;
	paymentStatus: AdministrativestatusEnum;
	didAttend: boolean;
}

/** What a person without a status row counts as. */
export const defaultStatus: StatusData = {
	documentsStatus: 'NOT_REQUIRED',
	mediaConsentStatus: 'NOT_SET',
	paymentStatus: 'PENDING',
	didAttend: false
};

/** "Given Family" of every supervisor, comma separated, leaving out nameless ones. */
export function formatSupervisorNames(
	supervisors: Array<{ user: { givenName: string | null; familyName: string | null } }>
): string {
	return supervisors
		.map((s) => `${s.user.givenName ?? ''} ${s.user.familyName ?? ''}`.trim())
		.filter((name) => name.length > 0)
		.join(', ');
}

/** Which of documents and payment are still open, as one label. */
export function calculateCombinedStatus(status: StatusData): string {
	const documentsPending = documentsOpen(status.documentsStatus);
	const paymentPending = status.paymentStatus !== 'DONE';
	if (documentsPending)
		return paymentPending ? 'Documents and Payment pending' : 'Only Documents pending';
	return paymentPending ? 'Only Payment pending' : 'Both not pending';
}

export interface ExportedUser {
	id: string;
	email: string | null;
	givenName: string | null;
	familyName: string | null;
}

/** What a row says about the person's role in the conference. */
export interface RoleColumns {
	roleType: string;
	roleName: string;
	committee?: string;
	supervisors?: string;
}

/** One person's row: who they are, what they are, and where their documents and payment stand. */
export function exportRow({
	user,
	role,
	status
}: {
	user: ExportedUser;
	role: RoleColumns;
	status: StatusData;
}): string[] {
	return [
		user.id,
		user.email ?? '',
		user.givenName ?? '',
		user.familyName ?? '',
		role.roleType,
		role.roleName,
		role.committee ?? '',
		role.supervisors ?? '',
		status.documentsStatus,
		status.mediaConsentStatus,
		status.paymentStatus,
		status.didAttend.toString(),
		calculateCombinedStatus(status)
	];
}
