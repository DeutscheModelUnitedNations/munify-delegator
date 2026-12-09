import { sortByNames } from '#lib/helpers/formatNames';
import { postalShipmentOf, type PostalShipment } from '#lib/helpers/postalShipment';

/** A supervised person as their supervisor's list of documents in the post shows them. */
export interface StudentShipmentRow {
	participantId: string;
	givenName: string | null;
	familyName: string | null;
	sentAt: Date | null;
	arrivedAt: Date | null;
	shipment: PostalShipment;
}

interface SupervisedRegistration {
	user: { givenName: string | null; familyName: string | null };
	participant: {
		id: string;
		postalSentAt: Date | null;
		postalArrivedAt: Date | null;
		guardianSheets: readonly { supersededAt: Date | null }[];
	};
}

/**
 * The people a supervisor supervises who have a guardian sheet to post (minors who printed one),
 * once each (a person may come in through several of their supervisor registrations), by name, with
 * where their sheet is.
 */
export function studentShipmentRows({
	registrations,
	lostAfterDays,
	now = new Date()
}: {
	registrations: readonly SupervisedRegistration[];
	lostAfterDays: number;
	now?: Date;
}): StudentShipmentRow[] {
	const rows = new Map<string, StudentShipmentRow>();
	for (const { user, participant } of registrations) {
		if (!participant.guardianSheets.some((sheet) => !sheet.supersededAt)) continue;
		rows.set(participant.id, {
			participantId: participant.id,
			givenName: user.givenName,
			familyName: user.familyName,
			sentAt: participant.postalSentAt,
			arrivedAt: participant.postalArrivedAt,
			shipment: postalShipmentOf({
				sentAt: participant.postalSentAt,
				arrivedAt: participant.postalArrivedAt,
				lostAfterDays,
				now
			})
		});
	}
	return [...rows.values()].toSorted(sortByNames);
}

/** Whose documents can still be said to be sent: those nobody reported and that did not arrive. */
export function sendable(rows: readonly StudentShipmentRow[]) {
	return rows.filter((row) => row.shipment === 'NOT_SENT');
}
