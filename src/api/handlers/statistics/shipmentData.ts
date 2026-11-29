import { db, schema } from '#api/db/db';
import { and, count, eq, exists, isNull, or } from 'drizzle-orm';
import type { PaymentTransferRow, PostalShipmentRow } from './shipmentStats';

/**
 * The rows the shipment statistics are computed from (`shipmentStats.ts`), read from the tables:
 * what is on its way changes by the hour, the statistics views only nightly.
 */

/**
 * Everybody of the conference who owes documents: delegation members, single participants and
 * supervisors who attend (`owesOwnFormalities`).
 */
export async function postalShipmentRowsOf(conferenceId: string): Promise<PostalShipmentRow[]> {
	const p = schema.conferenceParticipant;
	const rows = await db
		.select({
			sentAt: p.postalSentAt,
			arrivedAt: p.postalArrivedAt,
			sentById: p.postalSentById,
			userId: p.userId
		})
		.from(p)
		.where(
			and(
				eq(p.conferenceId, conferenceId),
				or(
					exists(
						db
							.select({ id: schema.delegationMember.id })
							.from(schema.delegationMember)
							.where(eq(schema.delegationMember.conferenceParticipantId, p.id))
					),
					exists(
						db
							.select({ id: schema.singleParticipant.id })
							.from(schema.singleParticipant)
							.where(eq(schema.singleParticipant.conferenceParticipantId, p.id))
					),
					exists(
						db
							.select({ id: schema.conferenceSupervisor.id })
							.from(schema.conferenceSupervisor)
							.where(
								and(
									eq(schema.conferenceSupervisor.conferenceParticipantId, p.id),
									eq(schema.conferenceSupervisor.plansOwnAttendenceAtConference, true)
								)
							)
					)
				)
			)
		);
	return rows.map((row) => ({
		sentAt: row.sentAt,
		arrivedAt: row.arrivedAt,
		sentBySelf: row.sentAt ? row.sentById === row.userId : null
	}));
}

/** The conference's payment references that were not given up, with how many people each covers. */
export async function paymentTransferRowsOf(conferenceId: string): Promise<PaymentTransferRow[]> {
	const t = schema.paymentTransaction;
	const covers = schema.userReferenceInPaymentTransaction;
	const rows = await db
		.select({
			amount: t.amount,
			transferReportedAt: t.transferReportedAt,
			recievedAt: t.recievedAt,
			covered: count(covers.id)
		})
		.from(t)
		.innerJoin(
			schema.conferenceParticipant,
			eq(schema.conferenceParticipant.id, t.payerParticipantId)
		)
		.leftJoin(covers, eq(covers.paymentTransactionId, t.id))
		.where(and(eq(schema.conferenceParticipant.conferenceId, conferenceId), isNull(t.discardedAt)))
		.groupBy(t.id);
	return rows;
}

/** After how many days the conference counts documents in the post as possibly lost. */
export async function postalLostAfterDaysOf(conferenceId: string) {
	const conference = await db.query.conference.findFirst({
		where: { id: conferenceId },
		columns: { postalLostAfterDays: true }
	});
	return conference?.postalLostAfterDays ?? 14;
}
