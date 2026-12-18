import { db } from '#api/db/db';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	PARTICIPANT_CARE_ROLES,
	hasTeamPermission,
	idIn,
	isTeamMemberOfConference,
	ownParticipantIds,
	participantIdsOf,
	systemAdmin,
	hop
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import { callerAsThemselves, callerAsParticipant } from '#api/services/authHelper/utils';
import { assertFindFirstExists } from '@m1212e/rumble';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';

/**
 * For the rows about a payment (whom it covers, the bank transfers matched to it): participant care
 * (project management and participant care) of the payment's conference (its payer's).
 */
export const careOfThePayment = () =>
	liveWhere((args) => {
		const payer = isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES });
		return hop(payer, (payer) => ({ paymentTransaction: { payer } }));
	});

/** The abilities of payment references. Nobody but a system admin deletes one. */
export function registerPaymentTransactionAbilities() {
	abilityBuilder.paymentTransaction.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Participant care (project management and participant care) reads and updates the payments of
	// its conference (through the payer's part in it, which holds the conference).
	abilityBuilder.paymentTransaction.allow(['read', 'update']).when(
		liveWhere((args) => {
			const payer = isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES });
			return hop(payer, (payer) => ({ payer }));
		})
	);

	// The payer reads their own payments: `createPaymentTransaction` hands the new row back to them,
	// and its transfer reference is the whole point of the payment pages. Whoever a payment covers
	// reads it too, so their payment page says that somebody pays for them and how far that is.
	abilityBuilder.paymentTransaction.allow('read').when(
		liveWhere((args) => {
			const ids = ownParticipantIds(args);
			if (!ids) return undefined;
			const own = idIn(ids);
			return {
				OR: [{ payerParticipantId: own }, { paymentFor: { conferenceParticipantId: own } }]
			};
		})
	);
}

/**
 * Refuses unless the caller may make a payment in `conferenceId`, paid by `userId`, for the users
 * `paymentFor`: whoever holds `manageParticipants` (project management and participant care) for
 * anybody, everybody else only in their own name (FORBIDDEN otherwise) and for people they know in
 * the conference (themselves, their delegation, the participants they supervise, the supervisors
 * they share a student with; FORBIDDEN otherwise). The payer has to have a participant row in the
 * conference and everybody covered a registration there (INVALID_INPUT otherwise). Returns their
 * participant row ids.
 */
export async function assertCanCreatePaymentTransaction({
	ctx,
	args
}: {
	ctx: ApiContext;
	args: { conferenceId: string; userId: string; paymentFor: readonly string[] };
}) {
	ctx.mustBeLoggedIn();

	if (
		!(await hasTeamPermission({
			ctx,
			conferenceId: args.conferenceId,
			permission: 'manageParticipants'
		}))
	) {
		const caller = callerAsParticipant(ctx);
		if (args.userId !== caller) {
			throw apiError({ code: 'FORBIDDEN', message: m.paymentOnlyOwnName() });
		}
		// in this conference: whom the caller knows from another one is no reason to pay for them here
		const paymentFor = [...new Set(args.paymentFor)];
		const own = await db.query.conferenceParticipant.findMany({
			where: {
				conferenceId: args.conferenceId,
				userId: { in: paymentFor },
				OR: [
					{ userId: caller },
					{ delegationMember: { delegation: { members: { participant: { userId: caller } } } } },
					{ supervisors: { participant: { userId: caller } } },
					// a supervisor sharing a student with the caller
					{
						conferenceSupervisor: {
							supervised: { supervisors: { participant: { userId: caller } } }
						}
					}
				]
			},
			columns: { id: true }
		});
		if (own.length !== paymentFor.length) {
			throw apiError({ code: 'FORBIDDEN', message: m.paymentOnlyForOwn() });
		}
	}
	const payer = await db.query.conferenceParticipant.findFirst({
		where: { conferenceId: args.conferenceId, userId: args.userId },
		columns: { id: true }
	});
	if (!payer) {
		throw apiError({ code: 'INVALID_INPUT', message: m.paymentPayerNotParticipant() });
	}
	const covered = await participantIdsOf({
		conferenceId: args.conferenceId,
		userIds: args.paymentFor
	});
	return {
		payerParticipantId: payer.id,
		coveredParticipantIds: [...covered.values()]
	};
}

/**
 * Refuses (NOT_FOUND) unless the caller's update ability reaches the payment: participant care
 * (project management and participant care) of its conference. Returns it with whom it covers.
 */
export async function assertCanUpdatePaymentTransaction({
	ctx,
	id
}: {
	ctx: ApiContext;
	id: string;
}) {
	const updatable = (await ctx.abilities.paymentTransaction.filter('update')).merge({
		where: { id }
	});

	return db.query.paymentTransaction
		.findFirst({ ...updatable.query.single, with: { paymentFor: true } })
		.then(assertFindFirstExists);
}

/**
 * Refuses unless the caller is the payer of the payment, acting for themselves: only they know
 * whether they transferred the money or want to start over. FORBIDDEN for an AI assistant and while
 * impersonating, NOT_FOUND for a payment that is not theirs.
 */
export async function assertCanActAsPayer({ ctx, id }: { ctx: ApiContext; id: string }) {
	ctx.mustBeLoggedIn();
	const userId = callerAsThemselves(ctx);
	if (!userId) throw apiError({ code: 'FORBIDDEN', message: m.paymentOnlyPayer() });
	await db.query.paymentTransaction
		.findFirst({ where: { id, payer: { userId } }, columns: { id: true } })
		.then(assertFindFirstExists);
}
