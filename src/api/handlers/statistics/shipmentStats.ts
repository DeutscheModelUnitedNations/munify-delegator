import { daysBetween, postalShipmentOf, type PostalShipment } from '#lib/helpers/postalShipment';

/**
 * What is on its way to the team: postal documents said to be in the post and transfers said to be
 * made. Computed from the tables themselves, not the statistics views, so they are current.
 */

/** A person expected to send documents, as far as their shipment goes. */
export interface PostalShipmentRow {
	sentAt: Date | null;
	arrivedAt: Date | null;
	/** Whether they said so themselves rather than a supervisor; null while nobody did. */
	sentBySelf: boolean | null;
}

/** A payment reference not given up, as far as its transfer goes. */
export interface PaymentTransferRow {
	amount: number;
	transferReportedAt: Date | null;
	recievedAt: Date | null;
	/** The people it covers. */
	covered: number;
}

/** How many days post or a transfer took, in the buckets the charts show; the last is open. */
const TRANSIT_BUCKETS = [
	{ key: '0-2', from: 0, to: 2 },
	{ key: '3-5', from: 3, to: 5 },
	{ key: '6-9', from: 6, to: 9 },
	{ key: '10-14', from: 10, to: 14 },
	{ key: '15+', from: 15, to: Infinity }
] as const;

/** The days of the timelines: the last ones up to today. */
const TIMELINE_DAYS = 42;

/** Whole days taken, by bucket. */
function bucketCounts(days: readonly number[]) {
	return TRANSIT_BUCKETS.map((bucket) => ({
		bucket: bucket.key,
		count: days.filter((day) => day >= bucket.from && day <= bucket.to).length
	}));
}

/** The middle value; null for none. */
export function median(values: readonly number[]) {
	if (values.length === 0) return null;
	const sorted = values.toSorted((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const dayKey = (date: Date) => date.toISOString().slice(0, 10);

/** The last `TIMELINE_DAYS` days up to `now`, each with the sum of every series on it. */
function timeline<T, K extends string>({
	now,
	rows,
	series
}: {
	now: Date;
	rows: readonly T[];
	series: Record<K, (row: T) => { at: Date | null; weight?: number }>;
}) {
	const names = Object.keys(series).filter((name): name is K => name in series);
	const start = new Date(now);
	start.setUTCHours(0, 0, 0, 0);
	start.setUTCDate(start.getUTCDate() - (TIMELINE_DAYS - 1));
	const days = Array.from({ length: TIMELINE_DAYS }, (_, index) => {
		const day = new Date(start);
		day.setUTCDate(start.getUTCDate() + index);
		return dayKey(day);
	});
	const sums = new Map<string, number>();
	const at = (name: K, date: string) => `${name}:${date}`;
	for (const row of rows) {
		for (const name of names) {
			const { at: when, weight = 1 } = series[name](row);
			if (!when || when < start) continue;
			const key = at(name, dayKey(when));
			sums.set(key, (sums.get(key) ?? 0) + weight);
		}
	}
	return days.map((date) => ({
		date,
		sum: (name: K) => Math.round((sums.get(at(name, date)) ?? 0) * 100) / 100
	}));
}

/** Where the documents of everybody expected to send them are, and how long post takes. */
export function postalShipmentStatsOf({
	rows,
	lostAfterDays,
	now = new Date()
}: {
	rows: readonly PostalShipmentRow[];
	lostAfterDays: number;
	now?: Date;
}) {
	const shipments = rows.map((row) => postalShipmentOf({ ...row, lostAfterDays, now }));
	const count = (shipment: PostalShipment) => shipments.filter((s) => s === shipment).length;
	const reported = rows.filter((row) => row.sentAt);
	const arrivedAfterReport = reported.filter((row) => row.arrivedAt);
	const transitDays = arrivedAfterReport.flatMap((row) =>
		row.sentAt && row.arrivedAt && row.arrivedAt >= row.sentAt
			? [daysBetween({ from: row.sentAt, to: row.arrivedAt })]
			: []
	);
	const waitingDays = reported
		.filter((row) => !row.arrivedAt)
		.flatMap((row) => (row.sentAt ? [daysBetween({ from: row.sentAt, to: now })] : []));
	const arrived = count('ARRIVED');
	return {
		expected: rows.length,
		notSent: count('NOT_SENT'),
		inTransit: count('IN_TRANSIT'),
		possiblyLost: count('POSSIBLY_LOST'),
		arrived,
		arrivedAfterReport: arrivedAfterReport.length,
		arrivedWithoutReport: arrived - arrivedAfterReport.length,
		reportedBySupervisor: reported.filter((row) => row.sentBySelf === false).length,
		lostAfterDays,
		medianTransitDays: median(transitDays),
		transitDays: bucketCounts(transitDays),
		waitingDays: bucketCounts(waitingDays),
		timeline: timeline({
			now,
			rows,
			series: {
				sent: (row) => ({ at: row.sentAt }),
				arrived: (row) => ({ at: row.arrivedAt })
			}
		}).map((day) => ({ date: day.date, sent: day.sum('sent'), arrived: day.sum('arrived') }))
	};
}

/** Transfers said to be made that have not arrived after this many days are overdue. */
const TRANSFER_OVERDUE_DAYS = 7;

/** The money on its way: reported transfers not received yet, and how long transfers take. */
export function paymentTransferStatsOf({
	rows,
	now = new Date()
}: {
	rows: readonly PaymentTransferRow[];
	now?: Date;
}) {
	const open = rows.filter((row) => row.transferReportedAt && !row.recievedAt);
	const overdue = open.filter(
		(row) =>
			row.transferReportedAt &&
			daysBetween({ from: row.transferReportedAt, to: now }) >= TRANSFER_OVERDUE_DAYS
	);
	const sum = (list: readonly PaymentTransferRow[]) =>
		Math.round(list.reduce((total, row) => total + row.amount, 0) * 100) / 100;
	const transferDays = rows.flatMap((row) =>
		row.transferReportedAt && row.recievedAt && row.recievedAt >= row.transferReportedAt
			? [daysBetween({ from: row.transferReportedAt, to: row.recievedAt })]
			: []
	);
	const unreported = rows.filter((row) => !row.transferReportedAt && !row.recievedAt);
	return {
		inTransitCount: open.length,
		inTransitAmount: sum(open),
		inTransitPeople: open.reduce((total, row) => total + row.covered, 0),
		overdueCount: overdue.length,
		overdueAmount: sum(overdue),
		overdueAfterDays: TRANSFER_OVERDUE_DAYS,
		unreportedCount: unreported.length,
		unreportedAmount: sum(unreported),
		receivedAmount: sum(rows.filter((row) => row.recievedAt)),
		medianTransferDays: median(transferDays),
		transferDays: bucketCounts(transferDays),
		timeline: timeline({
			now,
			rows,
			series: {
				reported: (row) => ({ at: row.transferReportedAt, weight: row.amount }),
				received: (row) => ({ at: row.recievedAt, weight: row.amount })
			}
		}).map((day) => ({
			date: day.date,
			reported: day.sum('reported'),
			received: day.sum('received')
		}))
	};
}
