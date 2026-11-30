/**
 * Where a person's postal documents are, from what they (or a supervisor) said and what reached
 * the team. The participants table works it out in SQL alike (`postalShipment` in
 * `#api/handlers/dataTable/sources/participants`).
 */
export const POSTAL_SHIPMENTS = ['NOT_SENT', 'IN_TRANSIT', 'POSSIBLY_LOST', 'ARRIVED'] as const;
export type PostalShipment = (typeof POSTAL_SHIPMENTS)[number];

const DAY = 24 * 60 * 60 * 1000;

/** The default of the conference setting `postalLostAfterDays`. */
export const DEFAULT_POSTAL_LOST_AFTER_DAYS = 14;

/** Whole days from `from` to `to`, never below 0. */
export function daysBetween({ from, to }: { from: Date | string; to: Date | string }) {
	return Math.max(0, Math.floor((new Date(to).getTime() - new Date(from).getTime()) / DAY));
}

/**
 * Arrived once anything reached the team, sent or not; in transit after it was said to be sent;
 * possibly lost once that is `lostAfterDays` days ago or more.
 */
export function postalShipmentOf({
	sentAt,
	arrivedAt,
	lostAfterDays,
	now = new Date()
}: {
	sentAt: Date | string | null | undefined;
	arrivedAt: Date | string | null | undefined;
	lostAfterDays: number;
	now?: Date;
}): PostalShipment {
	if (arrivedAt) return 'ARRIVED';
	if (!sentAt) return 'NOT_SENT';
	return daysBetween({ from: sentAt, to: now }) >= lostAfterDays ? 'POSSIBLY_LOST' : 'IN_TRANSIT';
}
