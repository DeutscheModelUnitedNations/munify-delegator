import { LIST_LIMITS } from '#lib/api/listLimits';
import { client } from '#lib/api/rumbleClient/client';

/**
 * The conference's payments waiting for a person's decision (`NEEDS_HUMAN_REVIEW`), with what
 * `reviewCases` groups them by, live. The payments page lists the same cases; the overview's
 * widgets only count them.
 */
export function fetchPaymentsInReview(conferenceId: string) {
	return client.subscribe.paymentTransactions({
		__args: {
			where: {
				conference: { id: { eq: conferenceId } },
				paymentFor: { participant: { paymentStatus: { eq: 'NEEDS_HUMAN_REVIEW' } } }
			},
			limit: 500
		},
		amount: true,
		paymentFor: {
			__args: { limit: LIST_LIMITS.paymentCovers },
			conferenceParticipantId: true,
			participant: { paymentStatus: true }
		},
		bankTransfers: {
			__args: { limit: LIST_LIMITS.bankTransfers },
			externalId: true,
			amount: true,
			bookedAt: true,
			result: true
		}
	});
}
